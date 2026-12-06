import { AsyncLocalStorage } from "node:async_hooks";

export type Dispose = () => void | Promise<void>;

export type Plugin<S, D extends keyof S = never> = {
  readonly name: string;
  readonly inject?: readonly D[];
  readonly apply: (ctx: Context<S, D>) => void | Promise<void>;
};

type PluginState = "inactive" | "active" | "failed" | "disposed";

export type Handle = {
  readonly name: string;
  readonly state: PluginState;
  readonly error: Error | undefined;
  dispose(): Promise<void>;
};

type Context<S, D extends keyof S = never> = {
  use<K extends D>(name: K): S[K];
  effect(setup: () => Dispose | Promise<Dispose>): Promise<void>;
  provide<K extends keyof S>(name: K, service: S[K]): Promise<void>;
  plugin<P extends keyof S>(plugin: Plugin<S, P>): Promise<Handle>;
};

export type App<S> = Context<S> & { dispose(): Promise<void> };

type ErrorReporter = (plugin: string, error: Error) => void;

type Binding<T> = { value: T; id: number };

type Bindings<S> = { [K in keyof S]?: Binding<S[K]>[] };

type View<S> = { [K in keyof S]?: Binding<S[K]> };

type Link = {
  readonly name: string;
  readonly syncing: boolean;
  readonly inject: readonly PropertyKey[];
  readonly parent: Link | undefined;
};

const loading = new AsyncLocalStorage<readonly Link[]>();

type Dependent<S> = {
  readonly inject: readonly (keyof S)[];
  readonly syncing: boolean;
  refresh(): Promise<void>;
};

class Registry<S> {
  private readonly bindings: Bindings<S> = {};
  private nextId = 1;
  readonly dependents = new Set<Dependent<S>>();

  constructor(readonly report: ErrorReporter) {}

  bind<K extends keyof S>(name: K, value: S[K]): number {
    const id = this.nextId++;
    const stack = this.bindings[name] ?? [];

    stack.push({ value, id });
    this.bindings[name] = stack;

    return id;
  }

  unbind(name: keyof S, id: number): boolean {
    const stack = this.bindings[name] ?? [];
    const index = stack.findIndex((binding) => binding.id === id);

    if (index === -1) return false;

    stack.splice(index, 1);

    return index === stack.length;
  }

  async notify(name: keyof S): Promise<void> {
    const refreshes: Promise<void>[] = [];

    for (const dependent of this.dependents) {
      if (!dependent.inject.includes(name)) continue;

      if (dependent.syncing) void dependent.refresh();
      else refreshes.push(dependent.refresh());
    }

    await Promise.all(refreshes);
  }

  signature(inject: readonly (keyof S)[]): string | undefined {
    const ids: number[] = [];

    for (const name of inject) {
      const binding = this.bindings[name]?.at(-1);

      if (!binding) return undefined;

      ids.push(binding.id);
    }

    return ids.join(",");
  }

  view(inject: readonly (keyof S)[]): View<S> {
    const view: View<S> = {};

    for (const name of inject) expose(view, this.bindings, name);

    return view;
  }
}

function expose<S>(view: View<S>, bindings: Bindings<S>, name: keyof S): void {
  view[name] = bindings[name]?.at(-1);
}

class Fiber<S, D extends keyof S> implements Context<S, D>, Handle, Link {
  state: PluginState = "inactive";
  error: Error | undefined;
  syncing = false;
  readonly inject: readonly D[];
  private effects: Dispose[] = [];
  private provided: { name: keyof S; id: number }[] = [];
  private view: View<S> = {};
  private target: string | undefined;
  private generation: number | undefined;
  private nextGeneration = 1;
  private disposed = false;
  private queue = Promise.resolve();

  constructor(
    private readonly registry: Registry<S>,
    private readonly definition: Plugin<S, D>,
    readonly parent: Link | undefined,
  ) {
    this.inject = definition.inject ?? [];
  }

  get name(): string {
    return this.definition.name;
  }

  use<K extends D>(name: K): S[K] {
    const binding = this.view[name];

    if (!binding)
      throw new Error(
        `Plugin "${this.name}" used "${String(name)}" while it was not active`,
      );

    return binding.value;
  }

  async effect(setup: () => Dispose | Promise<Dispose>): Promise<void> {
    const generation = this.live();
    const dispose = await setup();

    if (this.generation === generation) this.effects.push(dispose);
    else await this.run(dispose);
  }

  async provide<K extends keyof S>(name: K, service: S[K]): Promise<void> {
    this.live();

    const consumer = upstreamConsumer(this, name);

    if (consumer)
      throw new Error(
        `Plugin "${this.name}" cannot provide "${String(name)}": "${consumer}" injects it and this plugin runs inside it or loads because of it`,
      );

    this.provided.push({ name, id: this.registry.bind(name, service) });
    await this.registry.notify(name);
  }

  async plugin<P extends keyof S>(plugin: Plugin<S, P>): Promise<Handle> {
    this.live();

    const child = new Fiber<S, P>(this.registry, plugin, this);

    this.registry.dependents.add(child);
    await this.effect(() => () => child.dispose());
    await child.refresh();

    return child;
  }

  refresh(): Promise<void> {
    const next = this.queue.then(() => this.sync());

    this.queue = next.catch(() => {});

    return next;
  }

  async dispose(): Promise<void> {
    this.disposed = true;
    this.registry.dependents.delete(this);

    const done = this.refresh();

    if (!loadingNow().includes(this)) await done;
  }

  private live(): number {
    if (this.generation === undefined)
      throw new Error(`Plugin "${this.name}" is not active`);

    return this.generation;
  }

  private wanted(): string | undefined {
    return this.disposed ? undefined : this.registry.signature(this.inject);
  }

  private sync(): Promise<void> {
    if (this.wanted() === this.target) {
      if (this.disposed) this.state = "disposed";

      return Promise.resolve();
    }

    return loading.run([...(loading.getStore() ?? []), this], () =>
      this.resync(),
    );
  }

  private async resync(): Promise<void> {
    this.syncing = true;

    try {
      if (this.generation !== undefined) await this.unload();

      this.target = this.wanted();

      if (this.target !== undefined) await this.load();

      if (this.disposed) this.state = "disposed";
    } finally {
      this.syncing = false;
    }
  }

  private async load(): Promise<void> {
    this.generation = this.nextGeneration++;
    this.view = this.registry.view(this.inject);

    try {
      await this.definition.apply(this);
      this.state = "active";
      this.error = undefined;
    } catch (cause) {
      await this.unload();
      this.state = "failed";
      this.error = toError(cause);
      this.registry.report(this.name, this.error);
    }
  }

  private async unload(): Promise<void> {
    const effects = this.effects.splice(0).toReversed();
    const provided = this.provided.splice(0).toReversed();

    this.generation = undefined;

    for (const { name, id } of provided)
      await this.run(async () => {
        if (this.registry.unbind(name, id)) await this.registry.notify(name);
      });

    for (const dispose of effects) await this.run(dispose);

    this.view = {};
    this.state = this.disposed ? "disposed" : "inactive";
  }

  private async run(dispose: Dispose): Promise<void> {
    try {
      await dispose();
    } catch (cause) {
      this.registry.report(this.name, toError(cause));
    }
  }
}

function loadingNow(): Link[] {
  const chain: Link[] = [];

  for (const link of loading.getStore() ?? [])
    if (link.syncing) chain.push(link);

  return chain;
}

function upstreamConsumer(link: Link, name: PropertyKey): string | undefined {
  const upstream = new Set(loadingNow());

  for (let scope: Link | undefined = link; scope; scope = scope.parent)
    upstream.add(scope);

  for (const scope of upstream)
    if (scope.inject.includes(name)) return scope.name;

  return undefined;
}

function toError(cause: unknown): Error {
  return cause instanceof Error ? cause : new Error(String(cause));
}

export function definePlugin<S, D extends keyof S = never>(
  plugin: Plugin<S, D>,
): Plugin<S, D> {
  return plugin;
}

export async function createApp<S>(
  report: ErrorReporter = (plugin, error) =>
    console.error(`[${plugin}]`, error),
): Promise<App<S>> {
  const root = new Fiber<S, never>(
    new Registry<S>(report),
    { name: "app", apply: () => {} },
    undefined,
  );

  await root.refresh();

  return root;
}

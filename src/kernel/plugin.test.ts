import { describe, expect, it } from "vitest";

import { createApp, definePlugin, type Handle, type Plugin } from "./plugin.ts";

type Services = {
  clock: { now: () => number };
  greeter: { greet: (name: string) => string };
};

function recorder() {
  const log: string[] = [];
  const errors: string[] = [];

  return {
    log,
    errors,
    app: () =>
      createApp<Services>((plugin, error) =>
        errors.push(`${plugin}: ${error.message}`),
      ),
  };
}

function clockPlugin(log: string[], now = 1): Plugin<Services> {
  return definePlugin<Services>({
    name: "clock",
    async apply(ctx) {
      log.push(`clock up ${now}`);

      await ctx.effect(() => () => {
        log.push(`clock down ${now}`);
      });

      await ctx.provide("clock", { now: () => now });
    },
  });
}

function greeterPlugin(log: string[]) {
  return definePlugin<Services, "clock">({
    name: "greeter",
    inject: ["clock"],
    async apply(ctx) {
      const clock = ctx.use("clock");

      log.push(`greeter up at ${clock.now()}`);

      await ctx.effect(() => () => {
        log.push(`greeter down, clock still ${ctx.use("clock").now()}`);
      });

      await ctx.provide("greeter", { greet: (name) => `hi ${name}` });
    },
  });
}

describe("plugins", () => {
  it("reverts effects newest first when disposed", async () => {
    const { log, app } = recorder();
    const root = await app();

    const handle = await root.plugin(
      definePlugin<Services>({
        name: "effects",
        async apply(ctx) {
          for (const step of ["a", "b", "c"])
            await ctx.effect(() => {
              log.push(`+${step}`);

              return () => {
                log.push(`-${step}`);
              };
            });
        },
      }),
    );

    expect(handle.state).toBe("active");
    await handle.dispose();
    expect(handle.state).toBe("disposed");
    expect(log).toEqual(["+a", "+b", "+c", "-c", "-b", "-a"]);
  });

  it("waits for injected services, in any load order", async () => {
    const { log, app } = recorder();
    const root = await app();
    const greeter = await root.plugin(greeterPlugin(log));

    expect(greeter.state).toBe("inactive");

    await root.plugin(clockPlugin(log));

    expect(greeter.state).toBe("active");
    expect(log).toEqual(["clock up 1", "greeter up at 1"]);
  });

  it("unloads dependents before their provider, with services still usable", async () => {
    const { log, app } = recorder();
    const root = await app();
    const clock = await root.plugin(clockPlugin(log));
    const greeter = await root.plugin(greeterPlugin(log));

    log.length = 0;
    await clock.dispose();

    expect(greeter.state).toBe("inactive");
    expect(log).toEqual(["greeter down, clock still 1", "clock down 1"]);
  });

  it("unloads dependents before undoing effects made after provide", async () => {
    const { log, app } = recorder();
    const root = await app();
    let open = false;

    const clock = await root.plugin(
      definePlugin<Services>({
        name: "clock",
        async apply(ctx) {
          await ctx.provide("clock", { now: () => (open ? 1 : 0) });

          await ctx.effect(() => {
            open = true;

            return () => {
              open = false;
              log.push("clock closed");
            };
          });
        },
      }),
    );

    const reader = await root.plugin(
      definePlugin<Services, "clock">({
        name: "reader",
        inject: ["clock"],
        async apply(ctx) {
          const time = ctx.use("clock");

          await ctx.effect(() => () => {
            log.push(`reader down at ${time.now()}`);
          });
        },
      }),
    );

    await clock.dispose();

    expect(reader.state).toBe("inactive");
    expect(log).toEqual(["reader down at 1", "clock closed"]);
  });

  it("reloads dependents when a provider is replaced", async () => {
    const { log, app } = recorder();
    const root = await app();
    const first = await root.plugin(clockPlugin(log, 1));

    await root.plugin(greeterPlugin(log));
    await first.dispose();
    await root.plugin(clockPlugin(log, 2));

    expect(log).toEqual([
      "clock up 1",
      "greeter up at 1",
      "greeter down, clock still 1",
      "clock down 1",
      "clock up 2",
      "greeter up at 2",
    ]);
  });

  it("contains a failing plugin and reverts what it had done", async () => {
    const { log, errors, app } = recorder();
    const root = await app();

    const broken = await root.plugin(
      definePlugin<Services>({
        name: "broken",
        async apply(ctx) {
          await ctx.effect(() => () => {
            log.push("cleaned up");
          });

          throw new Error("boom");
        },
      }),
    );

    const clock = await root.plugin(clockPlugin(log));

    expect(broken.state).toBe("failed");
    expect(broken.error?.message).toBe("boom");
    expect(errors).toEqual(["broken: boom"]);
    expect(log).toEqual(["cleaned up", "clock up 1"]);
    expect(clock.state).toBe("active");
  });

  it("disposes child plugins with their parent", async () => {
    const { log, app } = recorder();
    const root = await app();

    const parent = await root.plugin(
      definePlugin<Services>({
        name: "parent",
        async apply(ctx) {
          await ctx.plugin(clockPlugin(log));
          await ctx.plugin(greeterPlugin(log));
        },
      }),
    );

    await parent.dispose();

    expect(log).toEqual([
      "clock up 1",
      "greeter up at 1",
      "greeter down, clock still 1",
      "clock down 1",
    ]);
  });

  it("refuses a plugin that provides a service it injects", async () => {
    const { log, errors, app } = recorder();
    const root = await app();

    await root.plugin(clockPlugin(log));

    const wrapper = await root.plugin(
      definePlugin<Services, "clock">({
        name: "wrapper",
        inject: ["clock"],
        async apply(ctx) {
          const clock = ctx.use("clock");

          await ctx.provide("clock", { now: () => clock.now() + 1 });
        },
      }),
    );

    expect(wrapper.state).toBe("failed");

    expect(errors).toEqual([
      'wrapper: Plugin "wrapper" cannot provide "clock": "wrapper" injects it and this plugin runs inside it or loads because of it',
    ]);
  });

  it("refuses a child that provides a service its parent injects", async () => {
    const { log, app } = recorder();
    const root = await app();

    await root.plugin(clockPlugin(log, 1));

    let child: Handle | undefined;

    const parent = await root.plugin(
      definePlugin<Services, "clock">({
        name: "parent",
        inject: ["clock"],
        async apply(ctx) {
          child = await ctx.plugin(clockPlugin(log, 2));
        },
      }),
    );

    expect(parent.state).toBe("active");
    expect(child?.state).toBe("failed");
  });

  it("falls back to the earlier provider when the latest one leaves", async () => {
    const { log, app } = recorder();
    const root = await app();

    await root.plugin(clockPlugin(log, 1));

    const second = await root.plugin(clockPlugin(log, 2));
    const greeter = await root.plugin(greeterPlugin(log));

    await second.dispose();

    expect(greeter.state).toBe("active");

    expect(log.slice(-3)).toEqual([
      "greeter down, clock still 2",
      "greeter up at 1",
      "clock down 2",
    ]);
  });

  it("moves dependents to the earlier provider before the leaving one undoes its effects", async () => {
    const { log, app } = recorder();
    const root = await app();

    await root.plugin(clockPlugin(log, 1));

    const second = await root.plugin(
      definePlugin<Services>({
        name: "clock",
        async apply(ctx) {
          await ctx.provide("clock", { now: () => 2 });

          await ctx.effect(() => () => {
            log.push("second closed");
          });
        },
      }),
    );

    await root.plugin(greeterPlugin(log));
    await second.dispose();

    expect(log.slice(-3)).toEqual([
      "greeter down, clock still 2",
      "greeter up at 1",
      "second closed",
    ]);
  });

  it("unloads dependents of a provider that fails after providing, before reverting it", async () => {
    const { log, errors, app } = recorder();
    const root = await app();
    const greeter = await root.plugin(greeterPlugin(log));

    const failing = await root.plugin(
      definePlugin<Services>({
        name: "clock",
        async apply(ctx) {
          await ctx.effect(() => () => {
            log.push("opened first, closed last");
          });

          await ctx.provide("clock", { now: () => 3 });

          await ctx.effect(() => () => {
            log.push("opened after provide, closed");
          });

          throw new Error("boom");
        },
      }),
    );

    expect(failing.state).toBe("failed");
    expect(greeter.state).toBe("inactive");
    expect(errors).toEqual(["clock: boom"]);

    expect(log).toEqual([
      "greeter up at 3",
      "greeter down, clock still 3",
      "opened after provide, closed",
      "opened first, closed last",
    ]);
  });

  it("stops a failed plugin from providing anything later", async () => {
    const { log, app } = recorder();
    const root = await app();
    let late: (() => Promise<void>) | undefined;

    await root.plugin(
      definePlugin<Services>({
        name: "failing",
        apply(ctx) {
          late = () => ctx.provide("clock", { now: () => 9 });
          throw new Error("boom");
        },
      }),
    );

    const greeter = await root.plugin(greeterPlugin(log));

    await expect(late?.()).rejects.toThrow('Plugin "failing" is not active');
    expect(greeter.state).toBe("inactive");
  });

  it("tears down a child that is still loading when its parent is disposed", async () => {
    const { log, app } = recorder();
    const root = await app();
    const gate = Promise.withResolvers<void>();
    const opened = Promise.withResolvers<void>();

    const loading = root.plugin(
      definePlugin<Services>({
        name: "slow",
        async apply(ctx) {
          await ctx.effect(() => {
            log.push("open");
            opened.resolve();

            return () => {
              log.push("close");
            };
          });

          await gate.promise;
        },
      }),
    );

    await opened.promise;

    const disposed = root.dispose().then(() => log.push("disposed"));

    gate.resolve();
    await Promise.all([loading, disposed]);

    expect(log).toEqual(["open", "close", "disposed"]);
  });

  it("does not start a child from a context that is no longer active", async () => {
    const { log, app } = recorder();
    const root = await app();
    let start: (() => Promise<Handle>) | undefined;

    const parent = await root.plugin(
      definePlugin<Services>({
        name: "parent",
        apply(ctx) {
          start = () => ctx.plugin(greeterPlugin(log));
        },
      }),
    );

    await parent.dispose();
    await expect(start?.()).rejects.toThrow('Plugin "parent" is not active');
    await root.plugin(clockPlugin(log));

    expect(log).toEqual(["clock up 1"]);
  });

  it("refuses a provider that would feed back into the plugin that loaded it", async () => {
    const { log, errors, app } = recorder();
    const root = await app();

    await root.plugin(clockPlugin(log, 1));

    await root.plugin(
      definePlugin<Services, "greeter">({
        name: "second-clock",
        inject: ["greeter"],
        async apply(ctx) {
          await ctx.provide("clock", { now: () => 2 });
        },
      }),
    );

    const greeter = await root.plugin(greeterPlugin(log));

    expect(greeter.state).toBe("active");

    expect(errors).toEqual([
      'second-clock: Plugin "second-clock" cannot provide "clock": "greeter" injects it and this plugin runs inside it or loads because of it',
    ]);
  });

  it("lets a plugin dispose itself while it reloads", async () => {
    const { log, app } = recorder();
    const root = await app();
    const first = await root.plugin(clockPlugin(log, 1));
    let self: Handle | undefined;

    self = await root.plugin(
      definePlugin<Services, "clock">({
        name: "one-shot",
        inject: ["clock"],
        async apply(ctx) {
          if (ctx.use("clock").now() === 2) await self?.dispose();
        },
      }),
    );

    await first.dispose();
    await root.plugin(clockPlugin(log, 2));

    expect(self.state).toBe("disposed");
  });

  it("marks a failed or waiting plugin as disposed", async () => {
    const { log, app } = recorder();
    const root = await app();

    const failed = await root.plugin(
      definePlugin<Services>({
        name: "failing",
        apply() {
          throw new Error("boom");
        },
      }),
    );

    const waiting = await root.plugin(greeterPlugin(log));

    await failed.dispose();
    await waiting.dispose();

    expect(failed.state).toBe("disposed");
    expect(waiting.state).toBe("disposed");
  });

  it("waits for teardown when work started during loading disposes later", async () => {
    const { log, app } = recorder();
    const root = await app();
    const gate = Promise.withResolvers<void>();
    let self: Handle | undefined;
    let later: Promise<void> | undefined;

    self = await root.plugin(
      definePlugin<Services>({
        name: "deferred",
        async apply(ctx) {
          await ctx.effect(() => async () => {
            await new Promise((resolve) => setTimeout(resolve, 10));
            log.push("torn down");
          });

          later = gate.promise.then(() => self?.dispose());
        },
      }),
    );

    gate.resolve();
    await later;

    expect(self.state).toBe("disposed");
    expect(log).toEqual(["torn down"]);
  });
});

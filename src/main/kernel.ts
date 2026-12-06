import type { Plugin } from "@/kernel/plugin.ts";

export interface Services {}

type MainPlugin<D extends keyof Services = never> = Plugin<Services, D>;

export function definePlugin<D extends keyof Services = never>(
  plugin: MainPlugin<D>,
): MainPlugin<D> {
  return plugin;
}

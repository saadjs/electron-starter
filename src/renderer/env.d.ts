import type { Bridge } from "@/shared/rpc.ts";

declare global {
  interface Window {
    api: Bridge;
  }
}

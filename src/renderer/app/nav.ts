import type { Icon } from "@phosphor-icons/react";
import type { LinkProps } from "@tanstack/react-router";

import type { Shortcut } from "./chords.ts";

export type NavItem = {
  readonly key: string;
  readonly title: string;
  readonly icon: Icon;
  readonly link: LinkProps;
  readonly keys?: Shortcut;
};

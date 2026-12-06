import { create } from "zustand";

export type Output =
  | { readonly state: "running"; readonly title: string }
  | {
      readonly state: "done";
      readonly title: string;
      readonly markdown: string;
    }
  | {
      readonly state: "failed";
      readonly title: string;
      readonly error: string;
    };

type PaletteState = {
  open: boolean;
  output: Output | undefined;
  shortcutsOpen: boolean;
  setOpen: (open: boolean) => void;
  toggle: () => void;
  show: (output: Output) => void;
  setShortcutsOpen: (open: boolean) => void;
};

export const usePalette = create<PaletteState>()((set) => ({
  open: false,
  output: undefined,
  shortcutsOpen: false,
  setOpen: (open) => set({ open, output: undefined }),
  toggle: () => set((state) => ({ open: !state.open, output: undefined })),
  show: (output) => set({ open: true, output }),
  setShortcutsOpen: (shortcutsOpen) => set({ shortcutsOpen }),
}));

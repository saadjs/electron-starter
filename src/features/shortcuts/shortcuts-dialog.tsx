import { usePalette } from "@/renderer/app/palette-store.ts";
import { Dialog, DialogContent } from "@/renderer/ui/dialog.tsx";

import { ShortcutEditor } from "./shortcut-editor.tsx";

export function ShortcutsDialog() {
  const open = usePalette((state) => state.shortcutsOpen);
  const setOpen = usePalette((state) => state.setShortcutsOpen);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent
        title="Keyboard shortcuts"
        description="Click a shortcut to change it."
      >
        <div className="-mx-1 max-h-[60vh] overflow-auto px-1">
          <ShortcutEditor />
        </div>
      </DialogContent>
    </Dialog>
  );
}

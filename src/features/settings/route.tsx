import { Gear } from "@phosphor-icons/react";
import { createRoute } from "@tanstack/react-router";

import { ApiKeyForm } from "@/features/api-key/api-key-form.tsx";
import { apiKeyStatusQuery } from "@/features/api-key/queries.ts";
import { themeQuery } from "@/features/appearance/queries.ts";
import { ThemePicker } from "@/features/appearance/theme-picker.tsx";
import { ExtensionList } from "@/features/extensions/extension-list.tsx";
import { extensionsQuery } from "@/features/extensions/queries.ts";
import { bindingsQuery } from "@/features/shortcuts/queries.ts";
import { ShortcutEditor } from "@/features/shortcuts/shortcut-editor.tsx";
import { rootRoute } from "@/renderer/app/root-route.tsx";

export const settingsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/settings",
  staticData: {
    title: "Settings",
    nav: { icon: Gear, placement: "bottom", keys: "Mod+[Comma]" },
  },
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(apiKeyStatusQuery),
      context.queryClient.ensureQueryData(themeQuery),
      context.queryClient.ensureQueryData(extensionsQuery),
      context.queryClient.ensureQueryData(bindingsQuery),
    ]),
  component: SettingsPage,
});

function SettingsPage() {
  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-8 p-8">
      <section className="flex flex-col gap-1.5">
        <h2 className="font-medium">Appearance</h2>
        <ThemePicker />
      </section>
      <ApiKeyForm />
      <ExtensionList />
      <section className="flex flex-col gap-1.5">
        <h2 className="font-medium">Keyboard shortcuts</h2>
        <ShortcutEditor />
      </section>
    </div>
  );
}

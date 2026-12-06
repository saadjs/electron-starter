import { Radio } from "@base-ui/react/radio";
import { RadioGroup } from "@base-ui/react/radio-group";
import { Desktop, Moon, Sun, type Icon } from "@phosphor-icons/react";
import { useQuery } from "@tanstack/react-query";

import { Theme } from "./contract.ts";
import { themeQuery, useSetTheme } from "./queries.ts";

const OPTIONS: { value: Theme; label: string; icon: Icon }[] = [
  { value: "system", label: "System", icon: Desktop },
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
];

export function ThemePicker() {
  const { data: theme } = useQuery(themeQuery);
  const setTheme = useSetTheme();

  return (
    <RadioGroup
      aria-label="Theme"
      value={theme}
      onValueChange={(value) => setTheme.mutate(Theme.parse(value))}
      className="grid grid-cols-3 gap-2"
    >
      {OPTIONS.map(({ value, label, icon: OptionIcon }) => (
        <Radio.Root
          key={value}
          value={value}
          className="flex flex-col items-center gap-1.5 rounded-lg border border-line px-3 py-3 text-muted transition outline-none hover:bg-hover focus-visible:ring-2 focus-visible:ring-accent/50 data-[checked]:border-accent data-[checked]:text-fg"
        >
          <OptionIcon size={20} />
          {label}
        </Radio.Root>
      ))}
    </RadioGroup>
  );
}

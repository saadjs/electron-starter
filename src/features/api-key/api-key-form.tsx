import { useQuery } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";

import { errorMessage } from "@/renderer/lib/api.ts";
import { Button } from "@/renderer/ui/button.tsx";
import { Field, Input } from "@/renderer/ui/field.tsx";

import { apiKeyStatusQuery, useClearApiKey, useSaveApiKey } from "./queries.ts";

type Status = { available: boolean; saved: boolean };

function describe(status: Status | undefined): string {
  if (!status) return "";

  if (!status.available) return "No keychain available";

  return status.saved ? "A key is saved" : "No key saved";
}

export function ApiKeyForm() {
  const { data: status } = useQuery(apiKeyStatusQuery);
  const save = useSaveApiKey();
  const clear = useClearApiKey();
  const [value, setValue] = useState("");

  const submit = (event: FormEvent) => {
    event.preventDefault();
    save.mutate(value, { onSuccess: () => setValue("") });
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-3">
      <Field
        label="API key"
        description="Encrypted with the system keychain (Electron safeStorage). The window can save or clear it but never read it back; only the main process can."
        error={save.isError ? errorMessage(save.error) : undefined}
      >
        <Input
          type="password"
          autoComplete="off"
          placeholder={status?.saved ? "Saved" : "Not set"}
          value={value}
          onChange={(event) => setValue(event.target.value)}
        />
      </Field>
      <div className="flex items-center gap-2">
        <Button
          type="submit"
          variant="primary"
          disabled={!value || !status?.available || save.isPending}
        >
          Save
        </Button>
        <Button
          disabled={!status?.saved || clear.isPending}
          onClick={() => clear.mutate()}
        >
          Clear
        </Button>
        <span className="text-xs text-muted" data-testid="secret-status">
          {describe(status)}
        </span>
      </div>
    </form>
  );
}

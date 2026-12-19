import { cpSync, mkdirSync, mkdtempSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { _electron as electron } from "playwright-core";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const shots = path.join(root, "e2e/output");
const data = mkdtempSync(path.join(os.tmpdir(), "electron-starter-e2e-"));

rmSync(shots, { recursive: true, force: true });
mkdirSync(shots, { recursive: true });

cpSync(
  path.join(root, "extensions/hello"),
  path.join(data, "extensions/hello-copy"),
  { recursive: true },
);

const env = { ...process.env, APP_DATA_DIR: data };
delete env.ELECTRON_RUN_AS_NODE;
delete env.ELECTRON_RENDERER_URL;

const app = await electron.launch({
  args: [root],
  env,
  colorScheme: null,
});

const page = await app.firstWindow();

const problems = [];
const results = [];

page.on("pageerror", (error) => problems.push(`page error: ${error.message}`));

page.on("console", (message) => {
  if (message.type() === "error") problems.push(`console: ${message.text()}`);
});

async function step(name, run) {
  const started = Date.now();

  try {
    await run();
    results.push({ name, ok: true, ms: Date.now() - started });
  } catch (error) {
    results.push({ name, ok: false, ms: Date.now() - started, error });

    await page.screenshot({
      path: path.join(shots, `failed-${results.length}.png`),
    });
  }
}

const mod = process.platform === "darwin" ? "Meta" : "Control";

function expect(condition, message) {
  if (!condition) throw new Error(message);
}

const shot = (name) =>
  page.screenshot({
    path: path.join(shots, `${name}.png`),
    animations: "disabled",
  });

const nav = (label) =>
  page.getByRole("link", { name: label, exact: true }).click();

await step("home shows versions from the main process", async () => {
  await page.getByTestId("version-Electron").waitFor();
  const version = await page.getByTestId("version-Electron").textContent();
  const actual = await app.evaluate(() => process.versions.electron);
  expect(version === actual, `showed ${version}, Electron is ${actual}`);

  const name = await app.evaluate(({ app: electronApp }) =>
    electronApp.getName(),
  );

  expect(name === "Electron Starter", `app name is ${name}`);
  await shot("home-system");
});

await step("window is locked down", async () => {
  const report = await page.evaluate(async () => ({
    platform: window.api.platform,
    require: typeof globalThis.require,
    process: typeof globalThis.process,
    origin: location.origin,
    policy: (await fetch("/")).headers.get("content-security-policy") ?? "",
  }));

  expect(
    report.platform === process.platform,
    `window.api.platform is ${report.platform}`,
  );

  expect(report.require === "undefined", "require is exposed");
  expect(report.process === "undefined", "process is exposed");
  expect(report.origin === "app://bundle", `origin is ${report.origin}`);

  expect(
    report.policy.includes("script-src 'self'"),
    `content security policy is "${report.policy}"`,
  );

  const malformed = await app.evaluate(({ net }) =>
    net.fetch("app://bundle/%E0%A4%A").then(
      (response) => response.status,
      (failure) => String(failure),
    ),
  );

  expect(malformed === 404, `a malformed path answered ${malformed}`);
});

await step("main process rejects invalid input", async () => {
  const error = await page.evaluate(() =>
    window.api.invoke("notes.add", { title: "   ", body: "" }).then(
      () => "accepted",
      (failure) => String(failure),
    ),
  );

  expect(
    error.endsWith("Error: title: Give the note a title"),
    `got: ${error}`,
  );
});

await step("dialog opens, traps focus and closes on Escape", async () => {
  await page.getByRole("button", { name: "Open dialog" }).click();
  const dialog = page.getByRole("dialog", { name: "A Base UI dialog" });
  await dialog.waitFor();
  await shot("dialog");
  await page.keyboard.press("Escape");
  await dialog.waitFor({ state: "detached" });
});

await step("menu item runs its action", async () => {
  await page.getByRole("button", { name: "Menu" }).click();
  await page.getByRole("menuitem", { name: "Delete" }).click();
  await page.getByTestId("menu-picked").getByText("Picked: Delete").waitFor();
});

await step("tooltip shows on hover", async () => {
  await page.getByRole("button", { name: "Hover me" }).hover();
  await page.getByText("Tooltips open on hover and keyboard focus").waitFor();
  await page.mouse.move(0, 400);
});

await step("sidebar collapses and remembers it after reload", async () => {
  await page.getByRole("button", { name: "Toggle sidebar" }).click();
  await page
    .getByRole("link", { name: "Notes", exact: true })
    .waitFor({ state: "detached" });
  await page.reload();
  await page.getByRole("button", { name: "Toggle sidebar" }).waitFor();

  const visible = await page
    .getByRole("link", { name: "Notes", exact: true })
    .count();

  expect(visible === 0, "sidebar came back after reload");
  await page.getByRole("button", { name: "Toggle sidebar" }).click();
  await page.getByRole("link", { name: "Notes", exact: true }).waitFor();
});

await step("window controls stay put and history works", async () => {
  const toggle = page.getByRole("button", { name: "Toggle sidebar" });

  const heading = (name) =>
    page.getByRole("heading", { level: 1, name, exact: true });

  const open = await toggle.boundingBox();

  await page.keyboard.press(`${mod}+Backslash`);
  await page
    .getByRole("link", { name: "Home", exact: true })
    .waitFor({ state: "detached" });

  const closed = await toggle.boundingBox();

  expect(
    open?.x === closed?.x && open?.y === closed?.y,
    `toggle moved from ${JSON.stringify(open)} to ${JSON.stringify(closed)}`,
  );

  await shot("sidebar-closed");
  await page.keyboard.press(`${mod}+Backslash`);
  await nav("Long list");
  await nav("Worker");
  await page.getByRole("button", { name: "Back" }).click();
  await heading("Long list").waitFor();
  await page.getByRole("button", { name: "Forward" }).click();
  await heading("Worker").waitFor();

  expect(
    await page.getByRole("button", { name: "Forward" }).isDisabled(),
    "Forward is enabled with nothing ahead",
  );

  await page.keyboard.press(`${mod}+BracketLeft`);
  await heading("Long list").waitFor();
  await page.keyboard.press(`${mod}+BracketRight`);
  await heading("Worker").waitFor();
  await nav("Home");
});

await step("welcome note renders Markdown with highlighted code", async () => {
  await nav("Notes");
  await page.getByTestId("note-list").getByText("Welcome").click();
  await page.getByRole("heading", { name: "Welcome" }).waitFor();
  await page.locator(".markdown table").waitFor();
  await page.locator(".markdown pre.shiki").waitFor();

  const colored = await page
    .locator(".markdown pre.shiki span[style*='--shiki-light']")
    .count();

  expect(colored > 5, `only ${colored} coloured spans`);
  const checkbox = await page.locator(".markdown input[type=checkbox]").count();
  expect(checkbox === 2, `expected 2 task checkboxes, saw ${checkbox}`);

  const target = await page
    .locator(".markdown a[href^='https://electronjs.org']")
    .getAttribute("target");

  expect(target === "_blank", "web links don't open outside the app");

  await page.locator(".markdown sup a").click();
  await page.getByRole("heading", { name: "Welcome" }).waitFor();
  expect(/#\/notes\/\d+$/.test(page.url()), `footnote went to ${page.url()}`);
});

await step("new note validates, saves and opens", async () => {
  await page.getByRole("button", { name: "New" }).click();
  await page.getByRole("button", { name: "Save" }).click();
  await page.getByText("Give the note a title").waitFor();
  await page.getByLabel("Title").fill("Groceries");
  await page
    .getByLabel("Body")
    .fill("- [ ] milk\n\n```python\nprint('hi')\n```");
  await page.getByRole("button", { name: "Save" }).click();
  await page.getByRole("heading", { name: "Groceries" }).waitFor();
  expect(/#\/notes\/\d+$/.test(page.url()), `url is ${page.url()}`);
  await page.locator(".markdown pre.shiki").waitFor();
});

await step("deep link survives a reload from the page", async () => {
  await page.evaluate(() => {
    document.body.dataset.stale = "true";
    setTimeout(() => location.reload());
  });

  await page.locator("body:not([data-stale])").waitFor();
  await page.getByRole("heading", { name: "Groceries" }).waitFor();
});

await step("note can be deleted from its menu", async () => {
  await page.getByRole("button", { name: "Note actions" }).click();
  await page.getByRole("menuitem", { name: "Delete note" }).click();
  await page.getByText("Pick a note, or make a new one.").waitFor();
  const items = await page.getByTestId("note-list").locator("li").count();
  expect(items === 1, `expected 1 note left, saw ${items}`);
});

await step("long list keeps only visible rows in the page", async () => {
  await nav("Long list");
  const status = await page.getByTestId("list-status").textContent();
  const inPage = Number(/(\d+) in the page/.exec(status ?? "")?.[1]);
  expect(inPage > 0 && inPage < 80, `status: ${status}`);

  await page.getByTestId("list-scroller").evaluate((element) => {
    element.scrollTop = element.scrollHeight;
  });

  await page.getByText("Row 10,000", { exact: true }).waitFor();
});

await step("worker counts primes off the main thread", async () => {
  await nav("Worker");
  await page.getByRole("status", { name: "Idle" }).waitFor();
  await page.getByLabel("Count primes up to").fill("20000000");
  await page.getByRole("button", { name: "Run" }).click();
  await page
    .getByTestId("worker-result")
    .getByText("1,270,607 primes up to 20,000,000")
    .waitFor({ timeout: 30_000 });
  await page.getByRole("status", { name: "Idle" }).waitFor();
  await shot("worker");
});

await step("secret saves encrypted and clears", async () => {
  await nav("Settings");
  const status = page.getByTestId("secret-status");
  await status.getByText(/No key saved|No keychain available/).waitFor();

  if ((await status.textContent()) === "No keychain available") return;

  await page.getByLabel("API key").fill("e2e-placeholder-value");
  await page.getByRole("button", { name: "Save" }).click();
  await status.getByText("A key is saved").waitFor();
  const field = await page.getByLabel("API key").inputValue();
  expect(field === "", "the field still holds the secret");
  await page.getByRole("button", { name: "Clear" }).click();
  await status.getByText("No key saved").waitFor();
});

await step("theme setting switches light and dark", async () => {
  const dark = () =>
    page.evaluate(() => matchMedia("(prefers-color-scheme: dark)").matches);

  await nav("Settings");
  await page.getByRole("radio", { name: "Dark" }).click();
  await page.getByRole("radio", { name: "Dark", checked: true }).waitFor();

  await page.waitForFunction(
    () => matchMedia("(prefers-color-scheme: dark)").matches,
  );

  await shot("settings-dark");
  await nav("Notes");
  await page.getByTestId("note-list").getByText("Welcome").click();
  await page.locator(".markdown pre.shiki").waitFor();
  await shot("note-dark");

  await page.reload();
  await page.locator(".markdown pre.shiki").waitFor();
  expect(await dark(), "dark theme was not kept after reload");

  await nav("Settings");
  await page.getByRole("radio", { name: "Light" }).click();
  await page.getByRole("radio", { name: "Light", checked: true }).waitFor();

  await page.waitForFunction(
    () => !matchMedia("(prefers-color-scheme: dark)").matches,
  );

  await shot("settings-light");
  await nav("Notes");
  await page.getByTestId("note-list").getByText("Welcome").click();
  await page.locator(".markdown pre.shiki").waitFor();
  await shot("note-light");
  await nav("Settings");
  await page.getByRole("radio", { name: "System" }).click();

  await page.getByRole("radio", { name: "System", checked: true }).waitFor();
});

await step(
  "extension adds a page and answers from its own process",
  async () => {
    await nav("Hello");
    await page.getByText("Hello from an extension").waitFor();
    await page.getByRole("heading", { level: 1, name: "Hello" }).waitFor();
    await page.getByRole("button", { name: "Say hello" }).click();

    const result = page.getByTestId("command-result");

    await result.getByText("Answered by process").waitFor();

    const text = await result.textContent();
    const extensionPid = Number(text?.match(/process (\d+)/)?.[1]);
    const mainPid = await app.evaluate(() => process.pid);

    expect(
      extensionPid > 0 && extensionPid !== mainPid,
      `extension pid ${extensionPid}, main pid ${mainPid}`,
    );

    await shot("extension");
  },
);

await step(
  "a duplicate extension is refused without hiding the first",
  async () => {
    await nav("Settings");
    await page
      .getByText("Another extension already uses the id hello.")
      .waitFor();
    await page.getByTestId("extension-hello").getByText("running").waitFor();
    await nav("Hello");
    await page.getByText("Hello from an extension").waitFor();
  },
);

await step(
  "a crashed extension leaves the app running and restarts",
  async () => {
    await page.getByRole("button", { name: "Crash" }).click();
    await page.getByTestId("extension-status").getByText("crashed").waitFor();
    await nav("Settings");

    const row = page.getByTestId("extension-hello");

    await row.getByText("crashed").waitFor();
    await row.getByRole("button", { name: "Restart" }).click();
    await row.getByText("running").waitFor();
    await nav("Hello");
    await page.getByText("Hello from an extension").waitFor();
  },
);

await step(
  "command palette navigates, switches theme and runs commands",
  async () => {
    const palette = page.getByRole("dialog", { name: "Command palette" });
    const runFromPalette = async (query) => {
      await page.keyboard.press(`${mod}+KeyK`);
      await palette.getByPlaceholder("Type a command").fill(query);
      await page.keyboard.press("Enter");
    };

    await runFromPalette("go to notes");
    await palette.waitFor({ state: "hidden" });
    await page.getByRole("heading", { level: 1, name: "Notes" }).waitFor();

    await runFromPalette("dark theme");
    await page.waitForFunction(
      () => matchMedia("(prefers-color-scheme: dark)").matches,
    );

    await page.keyboard.press(`${mod}+KeyK`);
    await palette.getByPlaceholder("Type a command").fill("the");
    await shot("palette-dark");
    await page.keyboard.press("Escape");
    await palette.waitFor({ state: "hidden" });

    await runFromPalette("say hello");
    await palette
      .getByTestId("command-output")
      .getByText("Answered by process")
      .waitFor();
    await shot("palette-output");
    await page.keyboard.press("Escape");
    await palette.waitFor({ state: "hidden" });

    await runFromPalette("system theme");
    await nav("Settings");
    await page.getByRole("radio", { name: "System", checked: true }).waitFor();
  },
);

await step("feature shortcuts open their screens", async () => {
  await page.keyboard.press(`${mod}+KeyN`);
  await page.getByRole("dialog", { name: "New note" }).waitFor();
  await page.keyboard.press("Escape");
  await page
    .getByRole("dialog", { name: "New note" })
    .waitFor({ state: "hidden" });
  await page.keyboard.press(`${mod}+Comma`);
  await page.getByRole("heading", { level: 1, name: "Settings" }).waitFor();
});

await step(
  "recording protects typing, cancels and clears bindings",
  async () => {
    const row = page.getByTestId("shortcut-window.sidebar");
    const change = row.getByRole("button", {
      name: "Change shortcut for Toggle sidebar",
    });

    await page.keyboard.press(`${mod}+Comma`);
    await change.click();
    await page.keyboard.press("KeyB");
    await row.getByRole("alert").getByText("Shortcuts need").waitFor();
    await page.keyboard.press("Escape");
    await row.locator("kbd").waitFor();
    await change.click();
    await page.keyboard.press("Backspace");
    await change.getByText("Not set").waitFor();
    await page.keyboard.press(`${mod}+Backslash`);
    expect(await page.locator("aside").isVisible(), "cleared shortcut fired");
    await row.getByRole("button", { name: "Reset Toggle sidebar" }).click();
    await row.locator("kbd").waitFor();
  },
);

await step("shortcuts can be changed, are kept and reset", async () => {
  const sidebar = page.locator("aside");
  const row = page.getByTestId("shortcut-window.sidebar");
  const change = row.getByRole("button", {
    name: "Change shortcut for Toggle sidebar",
  });

  await page.keyboard.press(`${mod}+Comma`);
  await change.click();
  await page.keyboard.press(`${mod}+KeyK`);
  await row.getByRole("alert").getByText("Show command palette").waitFor();
  expect(
    !(await page.getByRole("dialog", { name: "Command palette" }).isVisible()),
    "recording a shortcut also ran it",
  );

  await page.keyboard.press(`${mod}+Shift+KeyB`);
  await change
    .getByText(process.platform === "darwin" ? "⇧⌘B" : "Ctrl+Shift+B")
    .waitFor();
  await shot("shortcuts-settings");

  await page.reload();
  await page.getByRole("heading", { level: 1, name: "Settings" }).waitFor();
  await page.keyboard.press(`${mod}+Backslash`);
  expect(
    await sidebar.isVisible(),
    "the old shortcut still toggles the sidebar",
  );
  await page.keyboard.down(mod);
  await page.keyboard.down("Shift");
  await page.keyboard.down("KeyB");
  await page.keyboard.down("KeyB");
  await page.keyboard.up("KeyB");
  await page.keyboard.up("Shift");
  await page.keyboard.up(mod);
  await sidebar.waitFor({ state: "hidden" });
  await page.keyboard.press(`${mod}+Shift+KeyB`);
  await sidebar.waitFor();

  await row.getByRole("button", { name: "Reset Toggle sidebar" }).click();
  await change
    .getByText(process.platform === "darwin" ? "⌘\\" : "Ctrl+\\")
    .waitFor();
  await page.keyboard.press(`${mod}+Backslash`);
  await sidebar.waitFor({ state: "hidden" });
  await page.keyboard.press(`${mod}+Backslash`);
  await sidebar.waitFor();
});

await step("shortcut list opens anywhere and filters", async () => {
  const dialog = page.getByRole("dialog", { name: "Keyboard shortcuts" });

  await nav("Home");
  await page.keyboard.press(`${mod}+Slash`);
  await dialog.waitFor();
  await dialog.getByText("Say hello").waitFor();
  await shot("shortcuts-dialog");
  await dialog
    .getByRole("searchbox", { name: "Search shortcuts" })
    .fill("theme");
  await dialog.getByText("Use dark theme").waitFor();
  expect(
    !(await dialog.getByText("Say hello").isVisible()),
    "filter kept other commands",
  );
  await page.keyboard.press("Escape");
  await dialog.waitFor({ state: "hidden" });
});

await step("no errors in the window", async () => {
  expect(problems.length === 0, problems.join("\n"));
});

await step("app quits within five seconds", async () => {
  const child = app.process();
  const timeout = new Promise((resolve) => setTimeout(resolve, 5000));

  await Promise.race([app.close(), timeout]);

  const exited = child.exitCode !== null;

  if (!exited) child.kill();

  expect(exited, "the app was still running after app.quit()");
});

rmSync(data, { recursive: true, force: true });

for (const result of results)
  console.log(
    `${result.ok ? "✓" : "✗"} ${result.name} (${result.ms} ms)${
      result.ok
        ? ""
        : `\n    ${String(result.error?.message ?? result.error)
            .split("\n")
            .join("\n    ")}`
    }`,
  );

const failed = results.filter((result) => !result.ok).length;

console.log(
  `\n${results.length - failed}/${results.length} passed. Screenshots: ${path.relative(process.cwd(), shots)}/`,
);

process.exit(failed ? 1 : 0);

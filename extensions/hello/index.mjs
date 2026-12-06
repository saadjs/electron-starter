export function activate(api) {
  api.commands.register(
    "hello.welcome",
    () =>
      "## Hello from an extension\n\nThis page comes from the **hello** extension in `extensions/hello`. It runs in its own process, so a crash or a hang there never takes the app down.",
  );

  api.commands.register(
    "hello.greet",
    () => `Hello! Answered by process ${process.pid}.`,
  );

  api.commands.register("hello.crash", () => process.exit(1));
}

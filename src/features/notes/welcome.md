This note is stored in SQLite (`node:sqlite`) by the main process and rendered with **react-markdown** + **remark-gfm**.

## GitHub-flavoured Markdown

| Feature                               | Works |
| ------------------------------------- | ----- |
| Tables                                | yes   |
| ~~Strikethrough~~                     | yes   |
| Autolinks like https://electronjs.org | yes   |

- [x] Task lists
- [ ] Footnotes[^1]

## Code, coloured by Shiki

```ts
export function greet(name: string): string {
  return `Hello, ${name}!`;
}
```

[^1]: Like this one.

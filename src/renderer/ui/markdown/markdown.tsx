import type { Properties } from "hast";
import Markdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import { z } from "zod";

import { CodeBlock } from "./code-block.tsx";

const REMARK_PLUGINS = [remarkGfm];

const ClassNames = z.array(z.string()).catch([]);

const COMPONENTS: Components = {
  a: ({ href, children }) =>
    href?.startsWith("#") ? (
      <a
        href={href}
        onClick={(event) => {
          event.preventDefault();
          reveal(event.currentTarget, href.slice(1));
        }}
      >
        {children}
      </a>
    ) : (
      <a href={href} target="_blank" rel="noreferrer">
        {children}
      </a>
    ),
  pre: ({ node, children }) => {
    const code = node?.children[0];

    if (code?.type !== "element" || code.tagName !== "code")
      return <pre>{children}</pre>;

    const text = code.children
      .map((child) => (child.type === "text" ? child.value : ""))
      .join("")
      .replace(/\n$/, "");

    return (
      <CodeBlock code={text} language={languageOf(code.properties.className)} />
    );
  },
};

function reveal(link: HTMLAnchorElement, id: string): void {
  link
    .closest(".markdown")
    ?.querySelector(`#${CSS.escape(id)}`)
    ?.scrollIntoView({ block: "nearest" });
}

function languageOf(className: Properties[string]): string | undefined {
  return ClassNames.parse(className)
    .find((name) => name.startsWith("language-"))
    ?.slice("language-".length);
}

export function MarkdownView({ children }: { children: string }) {
  return (
    <div className="markdown">
      <Markdown remarkPlugins={REMARK_PLUGINS} components={COMPONENTS}>
        {children}
      </Markdown>
    </div>
  );
}

import { useQuery } from "@tanstack/react-query";

import { highlight } from "./highlight.ts";

export function CodeBlock({
  code,
  language,
}: {
  code: string;
  language?: string;
}) {
  const { data: html } = useQuery({
    queryKey: ["highlight", language, code],
    queryFn: () => highlight(code, language),
    staleTime: Infinity,
  });

  if (html === undefined)
    return (
      <pre>
        <code>{code}</code>
      </pre>
    );

  return <div dangerouslySetInnerHTML={{ __html: html }} />;
}

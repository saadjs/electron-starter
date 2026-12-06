import { stat } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";

import { net, protocol } from "electron";

const SCHEME = "app";

export const APP_ORIGIN = `${SCHEME}://bundle`;

const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "font-src 'self' data:",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'none'",
  "frame-ancestors 'none'",
].join("; ");

export function registerScheme(): void {
  protocol.registerSchemesAsPrivileged([
    {
      scheme: SCHEME,
      privileges: { standard: true, secure: true, supportFetchAPI: true },
    },
  ]);
}

export function serveFiles(root: string): () => void {
  protocol.handle(SCHEME, async (request) => {
    const url = new URL(request.url);

    if (url.host !== "bundle") return notFound();

    const pathname = decode(url.pathname);

    if (pathname === undefined) return notFound();

    const file = path.join(root, pathname === "/" ? "index.html" : pathname);

    if (!file.startsWith(root + path.sep) || !(await isFile(file)))
      return notFound();

    const response = await net.fetch(pathToFileURL(file).toString());
    const headers = new Headers(response.headers);

    if (file.endsWith(".html"))
      headers.set("Content-Security-Policy", CONTENT_SECURITY_POLICY);

    return new Response(response.body, { status: response.status, headers });
  });

  return () => protocol.unhandle(SCHEME);
}

function decode(pathname: string): string | undefined {
  try {
    return decodeURIComponent(pathname);
  } catch {
    return undefined;
  }
}

async function isFile(file: string): Promise<boolean> {
  try {
    return (await stat(file)).isFile();
  } catch {
    return false;
  }
}

function notFound(): Response {
  return new Response("Not found", { status: 404 });
}

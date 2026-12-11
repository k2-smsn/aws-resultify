// The dev server also serves what the local runner published, so `npm run dev` shows real games.
import { createReadStream, existsSync, statSync } from "node:fs";
import { resolve } from "node:path";
import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";

const LOCAL_SITE = resolve(import.meta.dirname, "../local-content/site");

export default defineConfig({
  plugins: [react(), serveLocalContent()],
});

// Serves `/content/*` from `local-content/site/content`. A missing file is a 404, as it is on S3.
function serveLocalContent(): Plugin {
  return {
    name: "serve-local-content",
    configureServer(server) {
      server.middlewares.use("/content", (request, response) => {
        const file = localFile(request.url ?? "");
        if (!file) return void response.writeHead(404).end();
        response.setHeader("Content-Type", "application/json");
        createReadStream(file).pipe(response);
      });
    },
  };
}

// Undefined for a path outside the content folder or a file that does not exist.
function localFile(url: string): string | undefined {
  const path = decodeURIComponent(url.split("?")[0] ?? "");
  const file = resolve(LOCAL_SITE, `content${path}`);
  const inside = file.startsWith(resolve(LOCAL_SITE, "content"));
  return inside && existsSync(file) && statSync(file).isFile() ? file : undefined;
}

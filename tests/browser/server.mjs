import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import process from "node:process";
import { fileURLToPath, URL } from "node:url";

const root = fileURLToPath(new URL("../..", import.meta.url));

const html = `<!doctype html>
<html>
  <body>
    <script type="module" src="/dist/index.js"></script>
  </body>
</html>`;

const server = createServer(async (request, response) => {
  const url = new URL(request.url ?? "/", "http://127.0.0.1");

  if (url.pathname === "/") {
    response.writeHead(200, { "content-type": "text/html" });
    response.end(html);
    return;
  }

  if (url.pathname === "/dist/index.js") {
    try {
      const source = await readFile(join(root, "dist", "index.js"), "utf8");
      response.writeHead(200, { "content-type": "text/javascript" });
      response.end(source);
    } catch {
      response.writeHead(404);
      response.end("Build output not found");
    }
    return;
  }

  if (url.pathname === "/api/ok") {
    response.writeHead(200, {
      "content-type": "application/json",
      "x-netchaos-test": "browser",
    });
    response.end(JSON.stringify({ ok: true }));
    return;
  }

  if (url.pathname === "/api/slow") {
    response.writeHead(200, { "content-type": "text/plain" });
    response.end("slow response");
    return;
  }

  if (url.pathname === "/api/native-error") {
    request.socket.destroy();
    return;
  }

  response.writeHead(404);
  response.end("Not found");
});

server.listen(4173, "127.0.0.1", () => {
  process.stdout.write("NetChaos browser test server listening\n");
});

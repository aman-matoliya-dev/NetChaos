import { createServer } from "node:http";
import { createNetChaos } from "netchaos";

const server = createServer((_request, response) => {
  response.writeHead(200, { "content-type": "application/json" });
  response.end(JSON.stringify({ ok: true }));
});

await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const address = server.address();
const port = typeof address === "object" && address ? address.port : 0;

const chaos = createNetChaos({ profile: "fast" });
const response = await chaos.fetch(`http://127.0.0.1:${String(port)}/api/users`);
globalThis.console.log(response.status);

server.close();

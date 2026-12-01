import { createServer } from "node:http";
import { createNetChaos } from "netchaos";

const server = createServer((_request, response) => {
  response.writeHead(200, { "content-type": "text/plain" });
  response.end("ok");
});

await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const address = server.address();
const port = typeof address === "object" && address ? address.port : 0;

const random = () => 0.5;

const chaos = createNetChaos({
  profile: "unstable",
  latency: 10,
  failureRate: 0.5,
  random,
});

const response = await chaos.fetch(`http://127.0.0.1:${String(port)}/api/data`);
globalThis.console.log(response.status);

server.close();

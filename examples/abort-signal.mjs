import { createNetChaos } from "netchaos";

const chaos = createNetChaos({ profile: "slow-3g", latency: 5000 });
const controller = new globalThis.AbortController();

const request = chaos.fetch("https://example.com", { signal: controller.signal });
controller.abort();

try {
  await request;
} catch (error) {
  globalThis.console.log(error.name);
}

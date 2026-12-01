import { createNetChaos } from "netchaos";

const chaos = createNetChaos({ profile: "offline" });

try {
  await chaos.fetch("https://example.com");
} catch (error) {
  globalThis.console.error(error.code);
}

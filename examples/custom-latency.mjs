import { createNetChaos } from "netchaos";

const chaos = createNetChaos({ profile: "fast", latency: 1500, failureRate: 0.1 });

globalThis.console.log(chaos.getConfig());

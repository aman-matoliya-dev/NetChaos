# NetChaos

[![npm version](https://img.shields.io/npm/v/netchaos)](https://www.npmjs.com/package/netchaos)
[![npm downloads](https://img.shields.io/npm/dm/netchaos)](https://www.npmjs.com/package/netchaos)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Node.js](https://img.shields.io/badge/node-%3E%3D18-brightgreen)](https://nodejs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-supported-blue)](https://www.typescriptlang.org/)

**Break your network before it breaks your application.**

NetChaos is a Fetch-level network condition simulator for browser and Node.js applications. It helps developers test how their applications behave under slow, unstable, and unavailable network conditions.

NetChaos works through an explicit Fetch wrapper. It does not modify or monkey-patch global `fetch`.

---

## Why NetChaos?

Most apps are tested on fast, reliable networks — but real users aren't. Slow 3G connections, unstable Wi-Fi, and sudden network drops are everyday realities.

NetChaos lets you:

- **Reproduce flaky network bugs** that only appear in the field
- **Test loading states and error handling** under realistic conditions
- **Write deterministic tests** for retry logic and timeout behavior
- **Switch conditions at runtime** without restarting or touching DevTools

No global patching. No DevTools dependency. Just `chaos.fetch()` instead of `fetch()`.

---

## Features

- Simulate slow and unreliable network conditions.
- Inject artificial latency and request failures.
- Switch network profiles at runtime.
- Configure custom latency and failure rates.
- Test offline behavior.
- Support browser and Node.js Fetch APIs.
- Preserve native Fetch `AbortSignal` behavior.
- Use independent NetChaos instances.
- No automatic retries or global network modifications.

---

## Installation

```bash
npm install netchaos
```

**Requirements:** Node.js 18 or later, or a browser environment with Fetch API support.

---

## Quick Start

```javascript
import { createNetChaos } from "netchaos";

const chaos = createNetChaos({
  profile: "slow-3g",
});

// Use chaos.fetch instead of global fetch.
try {
  const response = await chaos.fetch("https://api.example.com/users");
  const data = await response.json();

  console.log(data);
} catch (error) {
  console.error("Request failed:", error);
}
```

NetChaos only affects requests made through `chaos.fetch()`.

---

## Built-in Network Profiles

NetChaos provides five built-in profiles.

| Profile        | Base latency | Failure rate | Description                                |
| -------------- | -----------: | -----------: | ------------------------------------------ |
| `fast`         |         0 ms |           0% | Healthy network                            |
| `slow-3g`      |      2000 ms |           0% | Slow mobile network                        |
| `unstable`     |       800 ms |          30% | Variable latency and intermittent failures |
| `high-latency` |      3000 ms |           0% | Consistently high latency                  |
| `offline`      |         0 ms |         100% | Immediate simulated failure                |

### Profile behavior

- `fast`: No additional latency or simulated failures.
- `slow-3g`: Adds a fixed 2,000 ms latency before the request is forwarded.
- `unstable`: Uses an 800 ms base latency, with internal jitter of up to ±600 ms, and a 30% failure probability.
- `high-latency`: Adds a fixed 3,000 ms latency.
- `offline`: Immediately rejects every request without forwarding it to the underlying Fetch implementation.

The `slow-3g` profile is a latency-only approximation. It does not model bandwidth throttling, upload/download throughput, packet loss, or real cellular radio behavior. It should be treated as a simple, reproducible placeholder for slow mobile conditions rather than a complete Slow 3G network simulation.

The jitter configuration is internal and is not part of the public API.

---

## Runtime Profile Switching

You can change the active profile without creating a new instance.

```javascript
import { createNetChaos } from "netchaos";

const chaos = createNetChaos({
  profile: "fast",
});

// Start testing with a slow network.
chaos.setProfile("slow-3g");

// Switch to an unstable network.
chaos.setProfile("unstable");

// Simulate complete network failure.
chaos.setProfile("offline");

// Restore a healthy network.
chaos.setProfile("fast");
```

Profile changes affect future requests. Requests already in progress retain the configuration they started with.

---

## Custom Network Conditions

You can override the latency and failure rate when creating an instance.

```javascript
const chaos = createNetChaos({
  profile: "fast",
  latency: 1500,
  failureRate: 0.2,
});
```

| Option        | Type     | Description                                                          |
| ------------- | -------- | -------------------------------------------------------------------- |
| `latency`     | `number` | Additional latency in milliseconds. Must be finite and non-negative. |
| `failureRate` | `number` | Probability of simulated failure, from `0` to `1`.                   |

Custom overrides replace the selected profile's corresponding values.

### Overrides persist across profile switches

```javascript
const chaos = createNetChaos({
  profile: "slow-3g",
  latency: 4000,
});

chaos.setProfile("fast");

// Custom latency remains 4000 ms.
console.log(chaos.getConfig());
```

### Clearing overrides

Use `clearOverrides()` to restore the active profile's default values.

```javascript
chaos.clearOverrides();
```

This affects future requests only.

**Offline exception:** The `offline` profile always fails immediately. Custom overrides cannot change its behavior. Previously configured overrides remain stored and can apply again after switching to another profile.

---

## API Reference

### `createNetChaos(options?)`

Creates and returns an independent NetChaos instance.

```javascript
const chaos = createNetChaos({
  profile: "unstable",
});
```

Equivalent to:

```javascript
import { NetChaos } from "netchaos";

const chaos = new NetChaos({
  profile: "unstable",
});
```

### `chaos.fetch(input, init?)`

A Fetch-compatible function that applies the active network conditions before forwarding surviving requests to the underlying Fetch implementation.

```javascript
const response = await chaos.fetch("/api/data");
```

### `chaos.setProfile(profile)`

Changes the active network profile.

```javascript
chaos.setProfile("high-latency");
```

Unknown profile names throw `NetChaosConfigError`.

### `chaos.clearOverrides()`

Removes custom latency and failure-rate overrides.

```javascript
chaos.clearOverrides();
```

### `chaos.getConfig()`

Returns the effective conditions currently applied to new requests.

```javascript
console.log(chaos.getConfig());
```

The returned configuration contains:

- `profile`
- `latency`
- `failureRate`

### `chaos.profile`

A read-only property containing the currently active profile.

```javascript
console.log(chaos.profile);
```

---

## Advanced Configuration

### Custom Fetch implementation

You can provide your own Fetch-compatible implementation.

```javascript
const chaos = createNetChaos({
  profile: "slow-3g",
  fetch: myCustomFetch,
});
```

If no custom implementation is provided, NetChaos captures the global Fetch implementation when the instance is created.

If no Fetch implementation is available, requests fail with `NetChaosConfigError`.

### Deterministic randomness

For testing, you can provide a custom random-number generator.

```javascript
const chaos = createNetChaos({
  profile: "unstable",
  random: () => 0.5,
});
```

The function must return a number in the range `[0, 1)`. NetChaos uses the value to decide jitter and simulated failure paths, so deterministic generators make tests repeatable and easy to reason about. A fixed value like `0.5` is useful for reproducible checks, but the exact number and draw order depend on the active profile and the request path being exercised.

This makes it easy to verify retry behavior, latency calculations, and failure decisions without relying on ambient randomness.

A runnable deterministic example is available in the [GitHub repository](https://github.com/aman-matoliya-dev/NetChaos/blob/main/examples/deterministic-random.mjs).

---

## Error Handling

NetChaos exports the following error classes:

- `NetChaosError`
- `NetChaosConfigError`
- `SimulatedNetworkError`

Use them to distinguish configuration problems from simulated network failures.

```javascript
import { createNetChaos, NetChaosConfigError, SimulatedNetworkError } from "netchaos";

const chaos = createNetChaos({
  profile: "offline",
});

try {
  await chaos.fetch("/api/data");
} catch (error) {
  if (error instanceof NetChaosConfigError) {
    console.error("Invalid NetChaos configuration:", error.message);
  } else if (error instanceof SimulatedNetworkError) {
    console.error("Simulated network failure:", error.message);
  } else {
    console.error("Request error:", error);
  }
}
```

When the same package is loaded through multiple module boundaries, constructor identity can differ even when the class names match. For the most reliable cross-module checks, prefer a stable error code such as `error.code === "NETCHAOS_SIMULATED_FAILURE"` instead of relying only on `instanceof`.

---

## AbortSignal Support

NetChaos supports Fetch request cancellation through `AbortSignal`.

```javascript
const controller = new AbortController();

const request = chaos.fetch("/api/data", {
  signal: controller.signal,
});

controller.abort();

try {
  await request;
} catch (error) {
  console.error("Request was aborted:", error);
}
```

Abort signals can cancel requests during simulated latency and are forwarded to the underlying Fetch implementation for actual network requests.

---

## TypeScript Support

NetChaos includes TypeScript declarations.

```typescript
import { createNetChaos, type NetworkProfile, type NetChaosConfig } from "netchaos";

const profile: NetworkProfile = "slow-3g";

const chaos = createNetChaos({ profile });

const config: NetChaosConfig = chaos.getConfig();

console.log(config);
```

---

## Important Limitations

- NetChaos only affects requests explicitly made through `chaos.fetch()`.
- It does not modify global `fetch`.
- It does not simulate operating-system-level network failures.
- It does not change browser DevTools network conditions.
- It does not automatically retry failed requests.
- It does not affect requests made through unrelated HTTP clients.
- Each instance maintains its own profile and configuration.

---

## Development

Clone the repository and install dependencies:

```bash
git clone https://github.com/aman-matoliya-dev/NetChaos.git
cd NetChaos
npm install
```

Run the standard development checks:

```bash
npm run typecheck
npm run lint
npm run format:check
npm run build
npm test
```

Run the package validation and release checks:

```bash
npm run test:package
npm run pack:check
```

Run the complete project verification pipeline:

```bash
npm run check
```

Run tests with coverage:

```bash
npm run test:coverage
```

The `check` command is the default local validation path for linting, formatting, TypeScript, the build, and the full test suite. `test:package` verifies the built package exports and dist metadata after a build, and `pack:check` performs the tarball dry-run validation used for release preparation.

Browser compatibility is verified by Playwright Chromium and Firefox suites in `tests/browser/`. Run them locally with:

```bash
npx playwright install chromium firefox
npm run test:browser
```

The suite uses a local HTTP server and verifies Fast, offline, latency, response pass-through, AbortSignal, native Fetch errors, and custom Fetch injection in Chromium and Firefox. Safari/WebKit is not yet verified.

---

## License

MIT

---

<p align="center">
  Built by <a href="https://github.com/aman-matoliya-dev">aman-matoliya-dev</a> · 
  <a href="https://www.npmjs.com/package/netchaos">npm</a> · 
  <a href="https://github.com/aman-matoliya-dev/NetChaos/issues">Report a bug</a>
</p>

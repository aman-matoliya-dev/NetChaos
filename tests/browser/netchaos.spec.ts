import { expect, test } from "@playwright/test";
import type * as NetChaosApi from "../../src";

type BrowserGlobal = typeof globalThis & {
  NetChaosBrowser: typeof NetChaosApi;
};

async function loadNetChaos(page: import("@playwright/test").Page): Promise<void> {
  await page.goto("/");
  await page.addScriptTag({
    type: "module",
    content: `
      const module = await import("/dist/index.js");
      globalThis.NetChaosBrowser = module;
    `,
  });
}

test.beforeEach(async ({ page }) => {
  await loadNetChaos(page);
});

test("fast profile forwards Fetch requests and leaves responses untouched", async ({ page }) => {
  const result = await page.evaluate(async () => {
    const { createNetChaos } = (globalThis as BrowserGlobal).NetChaosBrowser;
    const response = await createNetChaos({ profile: "fast" }).fetch("/api/ok");
    return {
      status: response.status,
      header: response.headers.get("x-netchaos-test"),
      bodyUsed: response.bodyUsed,
      body: (await response.json()) as unknown,
    };
  });

  expect(result).toEqual({
    status: 200,
    header: "browser",
    bodyUsed: false,
    body: { ok: true },
  });
});

test("offline profile rejects before forwarding", async ({ page }) => {
  const result = await page.evaluate(async () => {
    const { createNetChaos } = (globalThis as BrowserGlobal).NetChaosBrowser;
    let calls = 0;
    const chaos = createNetChaos({
      profile: "offline",
      fetch: () => {
        calls++;
        return Promise.resolve(new Response("unexpected"));
      },
    });
    try {
      await chaos.fetch("/api/ok");
      return { code: null, calls };
    } catch (error: unknown) {
      return { code: (error as { code?: string }).code, calls };
    }
  });

  expect(result).toEqual({ code: "NETCHAOS_SIMULATED_FAILURE", calls: 0 });
});

test("latency delays a real request", async ({ page }) => {
  const elapsed = await page.evaluate(async () => {
    const { createNetChaos } = (globalThis as BrowserGlobal).NetChaosBrowser;
    const started = performance.now();
    await createNetChaos({ profile: "slow-3g", latency: 150 }).fetch("/api/slow");
    return performance.now() - started;
  });

  expect(elapsed).toBeGreaterThanOrEqual(140);
});

test("AbortSignal cancellation stops latency before forwarding", async ({ page }) => {
  const result = await page.evaluate(async () => {
    const { createNetChaos } = (globalThis as BrowserGlobal).NetChaosBrowser;
    const controller = new AbortController();
    let calls = 0;
    const chaos = createNetChaos({
      latency: 1000,
      fetch: () => {
        calls++;
        return Promise.resolve(new Response("unexpected"));
      },
    });
    const pending = chaos
      .fetch("/api/slow", { signal: controller.signal })
      .catch((error: unknown): unknown => error);
    setTimeout(() => {
      controller.abort();
    }, 50);
    const error: unknown = await pending;
    return { name: (error as { name?: string }).name, calls };
  });

  expect(result).toEqual({ name: "AbortError", calls: 0 });
});

test("native and custom Fetch errors propagate without wrapping", async ({ page }) => {
  const result = await page.evaluate(async () => {
    const { createNetChaos } = (globalThis as BrowserGlobal).NetChaosBrowser;

    const nativeError: unknown = await createNetChaos({ profile: "fast" })
      .fetch("/api/native-error")
      .catch((error: unknown): unknown => error);

    const marker = new Error("injected browser fetch error");
    const customError: unknown = await createNetChaos({
      fetch: () => Promise.reject(marker),
    })
      .fetch("/api/ok")
      .catch((error: unknown): unknown => error);

    return {
      nativeIsNative: nativeError instanceof TypeError,
      nativeCode: (nativeError as { code?: string }).code,
      customIdentity: customError === marker,
    };
  });

  expect(result).toEqual({
    nativeIsNative: true,
    nativeCode: undefined,
    customIdentity: true,
  });
});

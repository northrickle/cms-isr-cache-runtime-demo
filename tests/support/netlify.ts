import { NetlifyDev } from "@netlify/dev";
import { vi } from "vitest";
import { sendSignedRequest } from "./cache";
import { siteTest, type Site } from "./site";

function createRequestHandler(netlifyDev: NetlifyDev, nextBase: string) {
  return async (path: string, init: RequestInit = {}) => {
    const url = `http://localhost:8888${path}`;
    const request = new Request(url, init);
    const result = await netlifyDev.handleAndIntrospect(request);
    if (result) {
      return {
        status: result.response.status,
        headers: result.response.headers,
        text: async () => result.response.text(),
        type: result.type,
      };
    }
    const response = await fetch(`${nextBase}${path}`, init);
    return {
      status: response.status,
      headers: response.headers,
      text: async () => response.text(),
      type: "framework-fallback",
    };
  };
}

export function signedOrigin({ base: nextBase, env }: Site) {
  return async (path: string, init: RequestInit) => {
    const req = new Request(nextBase + path, init);
    const res = await sendSignedRequest(req, env.STORYBLOK_WEBHOOK_EDGE_SECRET);
    return {
      status: res.status,
      headers: res.headers,
      text: () => res.text(),
      type: "signed-origin",
    };
  };
}

export function netlifyTest(mode: "preview" | "production") {
  return siteTest(mode, true).extend<{ edgeRequest: ReturnType<typeof createRequestHandler> }>({
    edgeRequest: async ({ site }, runTest) => {
      const emulator = new NetlifyDev({
        edgeFunctions: { enabled: true },
        headers: { enabled: true },
        redirects: { enabled: true },
        serverAddress: site.base,
        projectRoot: site.directory,
      });
      try {
        for (const [key, value] of Object.entries(site.env)) {
          if (process.env[key] !== value) vi.stubEnv(key, value);
        }
        await emulator.start();
        await runTest(createRequestHandler(emulator, site.base));
      } finally {
        try {
          await emulator.stop();
        } finally {
          vi.unstubAllEnvs();
        }
      }
    },
  });
}

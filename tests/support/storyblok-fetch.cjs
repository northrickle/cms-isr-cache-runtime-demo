// Test-only preload: redirect the actual SDK's HTTP requests to a loopback fixture server.
const originalFetch = globalThis.fetch;
globalThis.fetch = (input, init) => {
  const url = new URL(typeof input === "string" || input instanceof URL ? input : input.url);
  if (url.hostname === "api.storyblok.com") {
    return originalFetch(
      new URL(url.pathname + url.search, process.env.STORYBLOK_FIXTURE_URL),
      init,
    );
  }
  return originalFetch(input, init);
};

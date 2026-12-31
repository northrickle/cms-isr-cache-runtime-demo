"use client";

import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

function shouldTriggerGlobalError() {
  const isEnabled =
    process.env.NODE_ENV === "development" || process.env.NEXT_PUBLIC_TEST_GLOBAL_ERROR === "true";

  return isEnabled && new URLSearchParams(window.location.search).get("test-global-error") === "1";
}

export default function GlobalErrorProbe() {
  const shouldThrow = useSyncExternalStore(subscribe, shouldTriggerGlobalError, () => false);
  if (shouldThrow) throw new Error("Test globalnego widoku błędu");

  return null;
}

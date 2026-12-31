"use client";

import { createContext, useContext, type ReactNode } from "react";

const LocaleContext = createContext<string | undefined>(undefined);
const PreviewContext = createContext<boolean | null>(null);

export default function PreviewProvider({
  isPreview,
  locale,
  children,
}: {
  isPreview: boolean;
  locale?: string;
  children: ReactNode;
}) {
  return (
    <PreviewContext value={isPreview}>
      <LocaleContext value={locale}>{children}</LocaleContext>
    </PreviewContext>
  );
}

export function useIsPreview() {
  const isPreview = useContext(PreviewContext);
  if (isPreview === null) throw new Error("useIsPreview must be used within PreviewProvider.");
  return isPreview;
}

export function useSiteLocale() {
  return useContext(LocaleContext);
}

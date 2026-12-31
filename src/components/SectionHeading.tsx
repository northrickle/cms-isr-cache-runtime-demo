import type { ReactNode } from "react";

export default function SectionHeading({ children }: { children: ReactNode }) {
  return (
    <h2 className="mb-6 text-[11px] font-semibold tracking-[0.14em] text-ink-muted uppercase">
      {children}
    </h2>
  );
}

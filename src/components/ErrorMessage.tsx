import type { ReactNode } from "react";

import { privacyPolicyLabels } from "@/lib/errors/privacy-policy";

export default function ErrorMessage({
  title,
  policyUrl,
}: {
  title: ReactNode;
  policyUrl?: string;
}) {
  return (
    <main id="main-content" tabIndex={-1} className="mx-auto max-w-reading p-inset">
      <h1>{title}</h1>
      {policyUrl && (
        <a
          href={policyUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="
            text-inline-link underline
            focus-visible:outline-2 focus-visible:outline-offset-3
          "
        >
          {privacyPolicyLabels.en} / <span lang="pl">{privacyPolicyLabels.pl}</span>
        </a>
      )}
    </main>
  );
}

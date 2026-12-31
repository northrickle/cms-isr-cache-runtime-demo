"use client";

import ErrorMessage from "@/components/ErrorMessage";
import "./globals.css";

export default function GlobalError() {
  return (
    <html lang="en">
      <body>
        <ErrorMessage
          title={
            <>
              We couldn’t display this page / <span lang="pl">Nie udało się wyświetlić strony</span>
            </>
          }
          policyUrl={process.env.ERROR_PAGE_PRIVACY_POLICY_URL}
        />
      </body>
    </html>
  );
}

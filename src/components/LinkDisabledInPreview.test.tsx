import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import PreviewProvider from "./PreviewProvider";
import LinkDisabledInPreview from "./LinkDisabledInPreview";

function renderLinks(isPreview: boolean) {
  return renderToStaticMarkup(
    <PreviewProvider isPreview={isPreview}>
      <LinkDisabledInPreview
        href="/contact"
        aria-current="page"
        className="link"
        inactiveClassName="label"
      >
        Contact
      </LinkDisabledInPreview>
      <LinkDisabledInPreview href="mailto:test@example.com">Send an email</LinkDisabledInPreview>
    </PreviewProvider>,
  );
}

test("production renders internal and email links with the current page marker", () => {
  const html = renderLinks(false);

  expect(html).toContain('href="/contact"');
  expect(html).toContain('href="mailto:test@example.com"');
  expect(html).toContain('aria-current="page"');
});

test("preview renders labels without destinations or current page markers", () => {
  const html = renderLinks(true);

  expect(html).not.toContain("<a ");
  expect(html).not.toContain("href=");
  expect(html).not.toContain("aria-current");
  expect(html).toContain('<span class="label">Contact</span>');
});

import LinkDisabledInPreview from "./LinkDisabledInPreview";

interface NavigationLink {
  id: string;
  label: string;
  href?: string;
  target?: string;
  children?: NavigationLink[];
}

export default function NavigationLinks({ links }: { links: NavigationLink[] }) {
  if (!links.length) return null;

  return (
    <ul className="list-disc ps-6">
      {links.map(({ id, label, href, target, children }) => (
        <li key={id}>
          <LinkDisabledInPreview
            href={href}
            target={target}
            className="
              text-inline-link underline
              focus-visible:outline-2 focus-visible:outline-offset-3
            "
            inactiveClassName=""
          >
            {label}
          </LinkDisabledInPreview>
          {children && <NavigationLinks links={children} />}
        </li>
      ))}
    </ul>
  );
}

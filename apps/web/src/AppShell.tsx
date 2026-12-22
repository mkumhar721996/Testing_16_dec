import { type ReactNode, useState } from 'react';

const LINKS = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'projects', label: 'Projects' },
  { id: 'reports', label: 'Reports' },
  { id: 'settings', label: 'Settings' },
];

/** A record is a detail reached from a list, so Projects stays the current item. */
const CURRENT = 'projects';

export function AppShell({ children }: { children: ReactNode }) {
  const [navOpen, setNavOpen] = useState(false);
  return (
    <div className="np-app">
      <header className="np-header">
        <button
          className="btn btn-ghost np-menu"
          type="button"
          aria-controls="np-nav"
          aria-expanded={navOpen}
          aria-label="Menu"
          onClick={() => setNavOpen((open) => !open)}
        >
          Menu
        </button>
        <span className="np-brand">Care Portal</span>
        <a className="btn btn-secondary btn-sm np-link" href="#account">
          Account
        </a>
      </header>
      <div className="np-body">
        <nav className="np-nav" id="np-nav" aria-label="Main" hidden={!navOpen}>
          {LINKS.map((link) => (
            <a
              key={link.id}
              href={`#${link.id}`}
              className="np-link"
              aria-current={link.id === CURRENT ? 'page' : undefined}
            >
              {link.label}
            </a>
          ))}
        </nav>
        <main className="np-main">{children}</main>
      </div>
    </div>
  );
}

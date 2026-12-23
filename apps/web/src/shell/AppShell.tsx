import { useState, type ReactNode } from 'react';

const NAV = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'projects', label: 'Projects' },
  { id: 'reports', label: 'Reports' },
  { id: 'settings', label: 'Settings' },
];

/** Header, sidebar and footer; My medications is shown under Projects, as in the approved design. */
export function AppShell({ children }: { children: ReactNode }) {
  const [menuOpen, setMenuOpen] = useState(false);
  return (
    <div className="app">
      <header className="app-header">
        <button
          className="btn btn-ghost btn-icon app-menu-button"
          type="button"
          aria-controls="main-nav"
          aria-expanded={menuOpen}
          aria-label="Menu"
          onClick={() => setMenuOpen((open) => !open)}
        >
          ☰
        </button>
        <span className="app-brand">Clinic</span>
        <a className="btn btn-secondary btn-sm" href="#account">
          Account
        </a>
      </header>
      <div className="app-body">
        <nav className="app-nav" id="main-nav" aria-label="Main" hidden={!menuOpen}>
          {NAV.map((item) => (
            <a key={item.id} href={`#${item.id}`} aria-current={item.id === 'projects' ? 'page' : undefined}>
              {item.label}
            </a>
          ))}
        </nav>
        <main className="app-main">{children}</main>
      </div>
      <footer className="app-footer">
        <span>&copy; Clinic</span>
      </footer>
    </div>
  );
}

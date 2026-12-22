import { useState, type ReactNode } from 'react';

const NAV = [
  { id: 'dashboard', label: 'Dashboard', current: false },
  { id: 'projects', label: 'Projects', current: true },
  { id: 'reports', label: 'Reports', current: false },
  { id: 'settings', label: 'Settings', current: false },
];

export function AppShell({ children }: { children: ReactNode }) {
  const [navOpen, setNavOpen] = useState(false);
  return (
    <div className="app">
      <header className="app-head">
        <div className="cluster">
          <button
            className="btn btn-secondary btn-sm app-menu-btn"
            type="button"
            aria-expanded={navOpen}
            aria-controls="main-nav"
            onClick={() => setNavOpen((open) => !open)}
          >
            Menu
          </button>
          <strong>Patient portal</strong>
        </div>
        <button className="btn btn-secondary btn-sm" type="button">
          Account
        </button>
      </header>
      <div className="app-body">
        <nav className={`app-nav${navOpen ? ' is-open' : ''}`} id="main-nav" aria-label="Main">
          {NAV.map((item) =>
            item.current ? (
              <a key={item.id} href="#/profile" aria-current="page">
                {item.label}
              </a>
            ) : (
              <a key={item.id} aria-disabled="true">
                {item.label}
              </a>
            ),
          )}
        </nav>
        <main className="app-main">{children}</main>
      </div>
    </div>
  );
}

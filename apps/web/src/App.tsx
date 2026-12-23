import { ResultsPage } from './results/ResultsPage';
import './results/shell.css';

const NAV = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'projects', label: 'Projects' },
  { id: 'reports', label: 'Reports' },
  { id: 'settings', label: 'Settings' },
];

export function App() {
  return (
    <div className="app">
      <header className="app-header">
        <span className="app-brand">Clinic</span>
        <a className="btn btn-secondary btn-sm" href="#account">
          Account
        </a>
      </header>
      <div className="app-body">
        <nav className="app-nav" aria-label="Main">
          {NAV.map((item) => (
            <a key={item.id} href={`#${item.id}`} aria-current={item.id === 'projects' ? 'page' : undefined}>
              {item.label}
            </a>
          ))}
        </nav>
        <main className="app-main">
          <ResultsPage />
        </main>
      </div>
    </div>
  );
}

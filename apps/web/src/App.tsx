import { ReadingsPage } from './readings/ReadingsPage';

export function App() {
  return (
    <div className="app-shell">
      <header className="app-header">
        <span className="app-brand">Workspace</span>
      </header>
      <main className="app-main">
        <ReadingsPage />
      </main>
    </div>
  );
}

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { EnvSessionProvider } from './session';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <EnvSessionProvider>
      <App />
    </EnvSessionProvider>
  </StrictMode>,
);

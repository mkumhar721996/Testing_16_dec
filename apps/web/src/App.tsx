import { useState } from 'react';
import './adherence/adherence.css';
import { DosesScreen } from './adherence/DosesScreen';
import { HistoryScreen } from './adherence/HistoryScreen';
import { MedicationsScreen } from './adherence/MedicationsScreen';
import type { Screen } from './adherence/screens';

export function App() {
  const [screen, setScreen] = useState<Screen>('doses');

  return (
    <main className="app-main">
      {screen === 'doses' && <DosesScreen onNavigate={setScreen} />}
      {screen === 'medications' && <MedicationsScreen onNavigate={setScreen} />}
      {screen === 'history' && <HistoryScreen onNavigate={setScreen} />}
    </main>
  );
}

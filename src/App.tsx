import { useEffect } from 'react';
import MergeGame from './components/MergeGame';
import Feedback from './components/Feedback';
import StatsPanel from './components/StatsPanel';
import { track } from './analytics/analytics';

export default function App() {
  // App mounted / page loaded — the first event of a visit.
  useEffect(() => {
    track('load');
  }, []);

  return (
    <main className="app">
      <header className="app__header">
        <h1 className="app__title">
          J<span className="app__amp">&amp;</span>C Studio
        </h1>
        <p className="app__tagline">Interactive entertainment for the world.</p>
      </header>

      <MergeGame />

      <Feedback />

      <StatsPanel />

      <footer className="app__footer">
        <p>Merge · Vite + React + TypeScript · Tested with Vitest · Shipped via GitHub Actions</p>
      </footer>
    </main>
  );
}

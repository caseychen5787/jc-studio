import MergeGame from './components/MergeGame';

export default function App() {
  return (
    <main className="app">
      <header className="app__header">
        <h1 className="app__title">
          J<span className="app__amp">&amp;</span>C Studio
        </h1>
        <p className="app__tagline">Interactive entertainment for the world.</p>
      </header>

      <MergeGame />

      <footer className="app__footer">
        <p>Merge · Vite + React + TypeScript · Tested with Vitest · Shipped via GitHub Actions</p>
      </footer>
    </main>
  );
}

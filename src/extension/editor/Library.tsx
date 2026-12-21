import { useEffect, useState } from 'preact/hooks';
import { parseProject } from '../../core/project';
import type { Demo } from '../../core/types';
import { deleteDemo, listDemos, saveDemo } from '../storage';
import { ThemeToggle } from './ThemeToggle';

const date = (t: number) =>
  new Date(t).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });

export function Library() {
  const [demos, setDemos] = useState<Demo[]>();

  useEffect(() => {
    document.title = 'Your demos · Clicktour';
    listDemos().then(setDemos);
  }, []);

  async function importFile(e: Event) {
    const input = e.currentTarget as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    try {
      const demo = await saveDemo(parseProject(await file.text()));
      location.hash = demo.id;
    } catch (err) {
      alert((err as Error).message);
    }
  }

  async function remove(d: Demo) {
    if (!confirm(`Delete “${d.title}”? This cannot be undone.`)) return;
    await deleteDemo(d.id);
    setDemos((ds) => ds?.filter((x) => x.id !== d.id));
  }

  return (
    <div class="library">
      <header class="topbar">
        <div class="brand">
          <img src="icons/icon-48.png" alt="" />
          Clicktour
        </div>
        <span class="chip">Stored only in this browser</span>
        <ThemeToggle />
        <label class="btn">
          Import project
          <input type="file" accept=".json,application/json" hidden onChange={importFile} />
        </label>
      </header>
      <main class="library-main">
        <h1>Your demos</h1>
        {demos && !demos.length && (
          <div class="empty">
            <img src="icons/icon-128.png" alt="" />
            <h2>Record your first demo</h2>
            <p>
              Open your product in a tab, click the Clicktour icon in the toolbar and press{' '}
              <b>Start recording</b>. Every click becomes a step.
            </p>
          </div>
        )}
        <ul class="grid">
          {demos?.map((d) => (
            <li class="card" key={d.id}>
              <a class="card-thumb" href={`#${d.id}`}>
                {d.steps[0] && <img src={d.steps[0].image} alt="" />}
              </a>
              <div class="card-body">
                <a class="card-title" href={`#${d.id}`}>
                  {d.title}
                </a>
                <div class="card-meta">
                  {d.steps.length} {d.steps.length === 1 ? 'step' : 'steps'} · {date(d.updatedAt)}
                </div>
              </div>
              <button
                type="button"
                class="icon-btn"
                aria-label={`Delete ${d.title}`}
                title="Delete"
                onClick={() => remove(d)}
              >
                ✕
              </button>
            </li>
          ))}
        </ul>
      </main>
    </div>
  );
}

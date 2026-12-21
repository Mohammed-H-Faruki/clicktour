import { render } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { followTheme } from '../theme';
import { Editor } from './Editor';
import { Library } from './Library';

followTheme();

const currentId = () => decodeURIComponent(location.hash.slice(1));

function App() {
  const [id, setId] = useState(currentId);
  useEffect(() => {
    const onHash = () => setId(currentId());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);
  return id ? <Editor key={id} id={id} /> : <Library />;
}

const root = document.getElementById('app');
if (root) render(<App />, root);

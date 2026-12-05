import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './index.css';
import { injectPalette } from './lib/palette';
import { prepareHostSaver } from './lib/saveFile';

injectPalette();
// when hosted as a Claude artifact, ask for the downloads capability early (no-op elsewhere)
window.setTimeout(() => void prepareHostSaver(), 0);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

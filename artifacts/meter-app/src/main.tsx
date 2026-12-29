import { createRoot } from 'react-dom/client';
import { setBaseUrl } from '@workspace/api-client-react';

import App from './App';

import './index.css';

// In production this app is expected to be served from the same origin
// as the API (a reverse proxy in front of both), so requests default to
// relative paths. For local development against a separately-running
// backend, set VITE_API_BASE_URL (e.g. in a .env.local file) to point
// the client at it.
const apiBaseUrl = import.meta.env.VITE_API_BASE_URL as string | undefined;
if (apiBaseUrl) {
  setBaseUrl(apiBaseUrl);
}

createRoot(document.getElementById('root')!).render(<App />);

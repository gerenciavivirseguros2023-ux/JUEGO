import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { lazy, Suspense } from 'react';
import App from './App';
const Lab = lazy(() => import('./scene/Lab'));
const lab = new URLSearchParams(location.search).get('lab');
import './styles.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {lab ? <Suspense fallback={null}><Lab /></Suspense> : <App />}
  </StrictMode>,
);

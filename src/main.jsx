import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './styles/index.css';

const rootEl = document.getElementById('root');
const isSsrPublic =
  rootEl?.dataset?.ssr === 'true' &&
  !window.location.pathname.startsWith('/admin') &&
  !window.location.hash.startsWith('#admin');

const app = (
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

if (isSsrPublic) {
  ReactDOM.hydrateRoot(rootEl, app);
} else {
  ReactDOM.createRoot(rootEl).render(app);
}

import React from 'react';
import { renderToString } from 'react-dom/server';
import App from './App';

export function render(initialRoute = 'public') {
  return renderToString(
    <React.StrictMode>
      <App initialRoute={initialRoute} />
    </React.StrictMode>
  );
}

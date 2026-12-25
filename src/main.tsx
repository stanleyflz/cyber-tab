import '@fontsource-variable/inter';
import '@fontsource-variable/jetbrains-mono';
import 'react-grid-layout/css/styles.css';
import './index.css';

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerBuiltinWidgets } from '@/widgets';
import App from './App';

registerBuiltinWidgets();

const container = document.getElementById('root');
if (!container) {
  throw new Error('Root mount element #root not found');
}

createRoot(container).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

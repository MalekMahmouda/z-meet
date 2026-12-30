import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import './styles/global.css';

const container = document.getElementById('root');
if (!container) throw new Error('Z-Meet could not find its root element.');

createRoot(container).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

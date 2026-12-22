import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from '@/App';
import { wakeWorker } from '@/shared/utils/wakeWorker';

wakeWorker();

const root = document.getElementById('root');
if (!root) throw new Error('index.html has no #root element');

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

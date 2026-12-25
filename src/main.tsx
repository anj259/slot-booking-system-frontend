import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Provider } from 'react-redux';
import { Toaster } from 'react-hot-toast';
import { store } from '@/src/store';
import App from '@/src/App';
import '@/src/index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Provider store={store}>
      <App />
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 3800,
          style: {
            borderRadius: '10px',
            border: '1px solid #e2e8f0',
            background: '#ffffff',
            color: '#0f172a',
            fontSize: '13px',
            boxShadow: '0 4px 16px rgba(15, 23, 42, 0.08)',
          },
        }}
      />
    </Provider>
  </StrictMode>
);

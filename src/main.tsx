// The Realm's two faces: Alegreya for titles, Alegreya Sans for everything you read and tap.
import '@fontsource-variable/alegreya';
import '@fontsource/alegreya-sans/400.css';
import '@fontsource/alegreya-sans/400-italic.css';
import '@fontsource/alegreya-sans/500.css';
import '@fontsource/alegreya-sans/700.css';
import './index.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createBrowserRouter, RouterProvider } from 'react-router';
import { installErrorLogging, recordError } from '@/app/diagnostics';
import { listenForInstallPrompt } from '@/app/pwa-install';
import { routes } from '@/app/routes';
import { db } from '@/core/db';
import { getDeviceId } from '@/core/device';
import { autoPurgeTrash } from '@/core/repos/trash';
import { requestPersistentStorage } from '@/core/storage';

installErrorLogging();
listenForInstallPrompt();

// Open the local database early and make sure this device has an id.
void getDeviceId(db)
  // Remove anything that has been in the Trash longer than you chose to keep it (30 days by default).
  .then(() => autoPurgeTrash())
  .catch((err: unknown) => {
    console.error('Could not open local database', err);
    recordError('database', err);
  });
// Ask the browser to keep our data (silently granted in Chrome for installed/engaged apps).
void requestPersistentStorage();

const router = createBrowserRouter(routes);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
);

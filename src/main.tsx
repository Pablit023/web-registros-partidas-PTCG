import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createBrowserRouter, RouterProvider } from 'react-router';
import { Layout } from './components/Layout';
import { DecksPage } from './pages/DecksPage';
import { GamePage } from './pages/GamePage';
import { HistoryPage } from './pages/HistoryPage';
import { MetaPage } from './pages/MetaPage';
import { NewGamePage } from './pages/NewGamePage';
import { ProfilePage } from './pages/ProfilePage';
import { ProfilesPage } from './pages/ProfilesPage';
import { SettingsPage } from './pages/SettingsPage';
import { StatsPage } from './pages/StatsPage';
import { TournamentPage } from './pages/TournamentPage';
import { TournamentsPage } from './pages/TournamentsPage';
// Letras para leer mejor, servidas con la app (ver src/typography.ts).
import '@fontsource/atkinson-hyperlegible/400.css';
import '@fontsource/atkinson-hyperlegible/700.css';
import '@fontsource/opendyslexic/400.css';
import '@fontsource/opendyslexic/700.css';
import './styles.css';

const router = createBrowserRouter([
  {
    element: <Layout />,
    children: [
      { path: '/', element: <HistoryPage /> },
      { path: '/partidas/nueva', element: <NewGamePage /> },
      { path: '/partidas/:id', element: <GamePage /> },
      { path: '/mazos', element: <DecksPage /> },
      { path: '/meta', element: <MetaPage /> },
      { path: '/estadisticas', element: <StatsPage /> },
      { path: '/torneos', element: <TournamentsPage /> },
      { path: '/torneos/:id', element: <TournamentPage /> },
      { path: '/perfiles', element: <ProfilesPage /> },
      { path: '/perfiles/:usuario', element: <ProfilePage /> },
      { path: '/ajustes', element: <SettingsPage /> },
    ],
  },
]);

const root = document.getElementById('root');
if (!root) throw new Error('Falta el elemento #root en index.html');

createRoot(root).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
);

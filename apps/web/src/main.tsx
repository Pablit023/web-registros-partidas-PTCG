import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createBrowserRouter, RouterProvider } from 'react-router';
import { Layout } from './components/Layout';
import { PublicLayout } from './components/PublicLayout';
import { refreshSession } from './data/session';
import {
  ForgotPasswordPage,
  ResetPasswordPage,
  VerifyEmailPage,
} from './modules/account/RecoveryPages';
import { PrivacyPage } from './modules/account/PrivacyPage';
import { MaybeAccount, RequireAccount } from './modules/account/RequireAccount';
import { SignInPage } from './modules/account/SignInPage';
import { SignUpPage } from './modules/account/SignUpPage';
import { AddManyPage } from './modules/cards/AddManyPage';
import { CardPage } from './modules/cards/CardPage';
import { CollectionPage } from './modules/cards/CollectionPage';
import { ImportPage } from './modules/cards/ImportPage';
import { WantsPage } from './modules/cards/WantsPage';
import { ImagesPage } from './modules/create/ImagesPage';
import { ProxiesPage } from './modules/create/ProxiesPage';
import { SearchPage } from './modules/cards/SearchPage';
import { HomePage } from './modules/home/HomePage';
import { DecksPage } from './modules/decks/DecksPage';
import { HandsPage } from './modules/decks/HandsPage';
import { GamePage } from './modules/games/GamePage';
import { HistoryPage } from './modules/games/HistoryPage';
import { MetaPage } from './modules/games/MetaPage';
import { NewGamePage } from './modules/games/NewGamePage';
import { ProfilePage } from './modules/profiles/ProfilePage';
import { ProfilesPage } from './modules/profiles/ProfilesPage';
import { FriendsPage } from './modules/people/FriendsPage';
import { PublicProfilePage } from './modules/people/PublicProfilePage';
import { MyReplayPage, SharedReplayPage } from './modules/replays/ReplayPage';
import { ReplaysPage } from './modules/replays/ReplaysPage';
import { SettingsPage } from './modules/settings/SettingsPage';
import { StatsPage } from './modules/games/StatsPage';
import { TournamentPage } from './modules/games/TournamentPage';
import { TournamentsPage } from './modules/games/TournamentsPage';
// Letras para leer mejor, servidas con la app (ver src/typography.ts).
import '@fontsource/atkinson-hyperlegible/400.css';
import '@fontsource/atkinson-hyperlegible/700.css';
import '@fontsource/opendyslexic/400.css';
import '@fontsource/opendyslexic/700.css';
import './styles.css';

const router = createBrowserRouter([
  {
    element: <PublicLayout />,
    children: [
      { path: '/entrar', element: <SignInPage /> },
      { path: '/registro', element: <SignUpPage /> },
      { path: '/verificar', element: <VerifyEmailPage /> },
      { path: '/recuperar', element: <ForgotPasswordPage /> },
      { path: '/restablecer', element: <ResetPasswordPage /> },
    ],
  },
  {
    element: <MaybeAccount />,
    children: [
      { path: '/u/:usuario', element: <PublicProfilePage /> },
      { path: '/u/:usuario/repeticiones/:id', element: <SharedReplayPage /> },
      { path: '/privacidad', element: <PrivacyPage /> },
    ],
  },
  {
    element: <RequireAccount />,
    children: [
      {
        element: <Layout />,
        children: [
          { path: '/', element: <HomePage /> },
          { path: '/partidas', element: <HistoryPage /> },
          { path: '/partidas/nueva', element: <NewGamePage /> },
          { path: '/partidas/:id', element: <GamePage /> },
          { path: '/repeticiones', element: <ReplaysPage /> },
          { path: '/repeticiones/:id', element: <MyReplayPage /> },
          { path: '/repeticiones/:usuario/:id', element: <SharedReplayPage /> },
          { path: '/mazos', element: <DecksPage /> },
          { path: '/manos', element: <HandsPage /> },
          { path: '/meta', element: <MetaPage /> },
          { path: '/estadisticas', element: <StatsPage /> },
          { path: '/torneos', element: <TournamentsPage /> },
          { path: '/torneos/:id', element: <TournamentPage /> },
          { path: '/cartas', element: <SearchPage /> },
          { path: '/cartas/:id', element: <CardPage /> },
          { path: '/coleccion', element: <CollectionPage /> },
          { path: '/coleccion/importar', element: <ImportPage /> },
          { path: '/coleccion/anadir', element: <AddManyPage /> },
          { path: '/wants', element: <WantsPage /> },
          { path: '/imagenes', element: <ImagesPage /> },
          { path: '/proxies', element: <ProxiesPage /> },
          { path: '/perfil', element: <PublicProfilePage /> },
          { path: '/amigos', element: <FriendsPage /> },
          { path: '/perfiles', element: <ProfilesPage /> },
          { path: '/perfiles/:usuario', element: <ProfilePage /> },
          { path: '/ajustes', element: <SettingsPage /> },
        ],
      },
    ],
  },
]);

const root = document.getElementById('root');
if (!root) throw new Error('Falta el elemento #root en index.html');

void refreshSession();

createRoot(root).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
);

import { Route, Routes } from 'react-router';
import { LandingPage } from './pages/LandingPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { LoginPage, SignupPage } from './pages/auth/AuthPages';
import { OnboardingPage } from './pages/OnboardingPage';
import { DiscoverPage } from './pages/DiscoverPage';
import { MatchesPage } from './pages/MatchesPage';
import { ChatPage } from './pages/ChatPage';
import { NewRoomPage, RoomDetailPage, RoomsPage } from './pages/RoomsPages';
import { ProfilePage } from './pages/ProfilePage';
import { AdminPage } from './pages/AdminPage';
import { ScreenSwitcher } from './components/dev/ScreenSwitcher';

/**
 * All routes. Screens currently use sample data from src/mocks;
 * each stage connects them to the API (and Stage 1 adds route protection).
 */
export function App() {
  return (
    <>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/signup" element={<SignupPage />} />
        <Route path="/onboarding" element={<OnboardingPage />} />
        <Route path="/discover" element={<DiscoverPage />} />
        <Route path="/matches" element={<MatchesPage />} />
        <Route path="/chat" element={<ChatPage />} />
        <Route path="/chat/:id" element={<ChatPage />} />
        <Route path="/rooms" element={<RoomsPage />} />
        <Route path="/rooms/new" element={<NewRoomPage />} />
        <Route path="/rooms/:id" element={<RoomDetailPage />} />
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="/admin" element={<AdminPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
      {import.meta.env.VITE_SCREEN_SWITCHER === 'true' && <ScreenSwitcher />}
    </>
  );
}

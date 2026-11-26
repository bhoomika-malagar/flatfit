import { Route, Routes } from 'react-router';
import { LandingPage } from './pages/LandingPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { LoginPage, SignupPage } from './pages/auth/AuthPages';
import { OnboardingPage } from './pages/OnboardingPage';
import { DiscoverPage } from './pages/DiscoverPage';
import { MatchesPage } from './pages/MatchesPage';
import { ChatPage } from './pages/ChatPage';
import { EditRoomPage, NewRoomPage, RoomDetailPage, RoomsPage } from './pages/RoomsPages';
import { ProfilePage } from './pages/ProfilePage';
import { AdminPage } from './pages/AdminPage';
import { ScreenSwitcher } from './components/dev/ScreenSwitcher';
import { AuthBootstrap, DEMO_MODE, GuestOnly, RequireAuth } from './components/auth/AuthGate';

/**
 * Routes are grouped by who may see them.
 * Screens not yet connected to the API still use sample data from src/mocks.
 */
export function App() {
  return (
    <AuthBootstrap>
      <Routes>
        {/* Anyone */}
        <Route path="/" element={<LandingPage />} />

        {/* Only when logged out */}
        <Route element={<GuestOnly />}>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/signup" element={<SignupPage />} />
        </Route>

        {/* Only when logged in */}
        <Route element={<RequireAuth />}>
          <Route path="/onboarding" element={<OnboardingPage />} />
          <Route path="/discover" element={<DiscoverPage />} />
          <Route path="/matches" element={<MatchesPage />} />
          <Route path="/chat" element={<ChatPage />} />
          <Route path="/chat/:id" element={<ChatPage />} />
          <Route path="/rooms" element={<RoomsPage />} />
          <Route path="/rooms/new" element={<NewRoomPage />} />
          <Route path="/rooms/:id" element={<RoomDetailPage />} />
          <Route path="/rooms/:id/edit" element={<EditRoomPage />} />
          <Route path="/profile" element={<ProfilePage />} />
          {/* Stage 6 adds an admin-only role check */}
          <Route path="/admin" element={<AdminPage />} />
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
      {DEMO_MODE && <ScreenSwitcher />}
    </AuthBootstrap>
  );
}

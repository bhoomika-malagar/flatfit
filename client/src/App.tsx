import { Route, Routes } from 'react-router';
import { LandingPage } from './pages/LandingPage';
import { PrivacyPage } from './pages/PrivacyPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { ForgotPasswordPage, LoginPage, SignupPage, VerifyEmailPage } from './pages/auth/AuthPages';
import { OnboardingPage } from './pages/OnboardingPage';
import { DiscoverPage } from './pages/DiscoverPage';
import { MatchesPage } from './pages/MatchesPage';
import { ChatPage } from './pages/ChatPage';
import { EditRoomPage, NewRoomPage, RoomDetailPage, RoomsPage } from './pages/RoomsPages';
import { ProfilePage } from './pages/ProfilePage';
import { AdminPage } from './pages/AdminPage';
import {
  AuthBootstrap,
  GuestOnly,
  RequireAdmin,
  RequireAuth,
  RequireSession,
} from './components/auth/AuthGate';
import { RealtimeBridge } from './components/realtime/RealtimeBridge';

/**
 * Routes are grouped by who may see them.
 */
export function App() {
  return (
    <AuthBootstrap>
      <RealtimeBridge />
      <Routes>
        {/* Anyone */}
        <Route path="/" element={<LandingPage />} />
        <Route path="/privacy" element={<PrivacyPage />} />

        {/* Only when logged out */}
        <Route element={<GuestOnly />}>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/signup" element={<SignupPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        </Route>

        {/* Logged in, email not confirmed yet */}
        <Route element={<RequireSession />}>
          <Route path="/verify-email" element={<VerifyEmailPage />} />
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
          {/* Only for role ADMIN */}
          <Route element={<RequireAdmin />}>
            <Route path="/admin" element={<AdminPage />} />
          </Route>
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </AuthBootstrap>
  );
}

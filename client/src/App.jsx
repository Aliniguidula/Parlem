import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import BottomNav from './components/BottomNav'
import Login from './pages/Login'
import Onboarding from './pages/Onboarding'
import Home from './pages/Home'
import Profile from './pages/Profile'
import MatchDetail from './pages/MatchDetail'
import Connections from './pages/Connections'
import Explore from './pages/Explore'
import Conversations from './pages/Conversations'
import Chat from './pages/Chat'
import Settings from './pages/Settings'
import ForgotPassword from './pages/ForgotPassword'
import VerifyCode from './pages/VerifyCode'
import ResetPassword from './pages/ResetPassword'
import GoogleCallback from './pages/GoogleCallback'
import TermsOfService from './pages/TermsOfService'

function Spinner() {
  return (
    <div className="min-h-screen bg-cream flex items-center justify-center">
      <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary" />
    </div>
  )
}

function PrivateRoute({ children }) {
  const { token, user, loading } = useAuth()
  const location = useLocation()
  if (loading) return <Spinner />
  if (!token) return <Navigate to="/login" replace />
  if (user && !user.native_language && location.pathname !== '/onboarding') {
    return <Navigate to="/onboarding" replace />
  }
  return children
}

function AppLayout({ children }) {
  return (
    <div className="min-h-screen bg-cream flex flex-col max-w-lg mx-auto relative">
      <div className="flex-1 pb-20 overflow-y-auto">{children}</div>
      <BottomNav />
    </div>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/verify-code" element={<VerifyCode />} />
          <Route path="/reset-password" element={<ResetPassword />} />
          <Route path="/auth/google/callback" element={<GoogleCallback />} />
          <Route path="/terms" element={<TermsOfService />} />
          <Route path="/onboarding" element={<PrivateRoute><Onboarding /></PrivateRoute>} />
          <Route path="/" element={<PrivateRoute><AppLayout><Home /></AppLayout></PrivateRoute>} />
          <Route path="/profile" element={<PrivateRoute><AppLayout><Profile /></AppLayout></PrivateRoute>} />
          <Route path="/user/:id" element={<PrivateRoute><AppLayout><MatchDetail /></AppLayout></PrivateRoute>} />
          <Route path="/connections" element={<PrivateRoute><AppLayout><Connections /></AppLayout></PrivateRoute>} />
          <Route path="/requests" element={<Navigate to="/connections" replace />} />
          <Route path="/explore" element={<PrivateRoute><AppLayout><Explore /></AppLayout></PrivateRoute>} />
          <Route path="/conversations" element={<PrivateRoute><AppLayout><Conversations /></AppLayout></PrivateRoute>} />
          <Route path="/conversations/:id" element={<PrivateRoute><AppLayout><Chat /></AppLayout></PrivateRoute>} />
          <Route path="/settings" element={<PrivateRoute><AppLayout><Settings /></AppLayout></PrivateRoute>} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}

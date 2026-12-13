import { Link, Navigate, Route, Routes } from 'react-router';
import { useAuth } from './context/AuthContext.jsx';
import AuthPage from './pages/AuthPage.jsx';
import GroupsPage from './pages/GroupsPage.jsx';
import GroupPage from './pages/GroupPage.jsx';
import StatusMessage from './components/StatusMessage.jsx';

// Pages that need a login send visitors to /login.
function RequireLogin({ children }) {
  const { user } = useAuth();
  return user ? children : <Navigate to="/login" replace />;
}

// Login and register send logged-in users to their groups.
function GuestOnly({ children }) {
  const { user } = useAuth();
  return user ? <Navigate to="/groups" replace /> : children;
}

export default function App() {
  const { user, checking, logout } = useAuth();

  return (
    <>
      <header className="topbar">
        <Link to="/groups" className="brand">
          Hisaab
        </Link>
        {user && (
          <div className="topbar-user">
            <span>{user.name}</span>
            <button type="button" className="button-link" onClick={logout}>
              Log out
            </button>
          </div>
        )}
      </header>

      <main className="page">
        {checking ? (
          <StatusMessage type="loading">Checking your login…</StatusMessage>
        ) : (
          <Routes>
            <Route path="/login" element={<GuestOnly><AuthPage key="login" mode="login" /></GuestOnly>} />
            <Route path="/register" element={<GuestOnly><AuthPage key="register" mode="register" /></GuestOnly>} />
            <Route path="/groups" element={<RequireLogin><GroupsPage /></RequireLogin>} />
            <Route path="/groups/:groupId" element={<RequireLogin><GroupPage /></RequireLogin>} />
            <Route path="*" element={<Navigate to="/groups" replace />} />
          </Routes>
        )}
      </main>
    </>
  );
}

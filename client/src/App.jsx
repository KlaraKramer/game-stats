import { useEffect, useState } from "react";
import { Routes, Route, Navigate, Outlet, useNavigate, Link } from "react-router-dom";
import { useAuth } from "./AuthContext";
import Login from "./pages/Login";
import Landing from "./pages/Landing";
import Today from "./pages/Today";
import GameStats from "./pages/GameStats";
import Achievements from "./pages/Achievements";

function RequireAuth() {
  const { user, loading } = useAuth();
  if (loading) return <div className="center-screen">Loading…</div>;
  if (!user) return <Navigate to="/login" replace />;
  return <Outlet />;
}

function Layout() {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (!menuOpen) return;

    const closeOnEscape = (event) => {
      if (event.key === "Escape") setMenuOpen(false);
    };

    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [menuOpen]);

  const openAchievements = () => {
    setMenuOpen(false);
    navigate("/achievements");
  };

  return (
    <div className="page">
      <header className="topbar">
        <span className="brand">
          <Link className="brand-home-link" to="/" aria-label="GameStats landing page">
            <img className="app-icon" src="/game-stats-icon.png" alt="" />
          </Link>
          GameStats
        </span>
        <div className="topbar-right">
          <button
            className="topbar-button today-button"
            onClick={() => navigate("/today")}
          >
            Today
          </button>
          <div className="burger-wrap">
            <button
              className="burger-button"
              type="button"
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              aria-expanded={menuOpen}
              aria-controls="topbar-menu"
              onClick={() => setMenuOpen((open) => !open)}
            >
              <span />
              <span />
              <span />
            </button>
            {menuOpen && (
              <div className="burger-menu" id="topbar-menu">
                <button type="button" onClick={openAchievements}>Achievements</button>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    logout();
                    navigate("/login");
                  }}
                >
                  Log out
                </button>
              </div>
            )}
          </div>
        </div>
      </header>
      <main className="content">
        <Outlet />
      </main>
    </div>
  );
}

export default function App() {
  const { user, loading } = useAuth();
  return (
    <Routes>
      <Route
        path="/login"
        element={
          loading ? (
            <div className="center-screen">Loading…</div>
          ) : user ? (
            <Navigate to="/" replace />
          ) : (
            <Login />
          )
        }
      />
      <Route element={<RequireAuth />}>
        <Route element={<Layout />}>
          <Route path="/" element={<Landing />} />
          <Route path="/today" element={<Today />} />
          <Route path="/achievements" element={<Achievements />} />
          <Route path="/game/:gameId" element={<GameStats />} />
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

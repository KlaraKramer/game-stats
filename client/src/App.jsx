import { useEffect, useRef, useState } from "react";
import { Routes, Route, Navigate, Outlet, useLocation, useNavigate, Link } from "react-router-dom";
import { useAuth } from "./AuthContext";
import api from "./api";
import Login from "./pages/Login";
import Landing from "./pages/Landing";
import Today from "./pages/Today";
import GameStats from "./pages/GameStats";
import Achievements from "./pages/Achievements";
import Comparison from "./pages/Comparison";
import Profile from "./pages/Profile";

function RequireAuth() {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <div className="center-screen">Loading…</div>;
  if (!user) return <Navigate to="/login" state={{ from: location }} replace />;
  return <Outlet />;
}

function decodeVapidPublicKey(base64String) {
  const padding = "=".repeat((4 - base64String.length % 4) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  return Uint8Array.from(window.atob(base64), (character) => character.charCodeAt(0));
}

async function savePushSubscription(registration) {
  let subscription = await registration.pushManager.getSubscription();
  if (!subscription) {
    const { data } = await api.get("/api/push/public-key");
    subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: decodeVapidPublicKey(data.publicKey),
    });
  }
  await api.post("/api/push/subscriptions", subscription.toJSON());
}

function Layout() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const presenceId = useRef(crypto.randomUUID()).current;
  const [menuOpen, setMenuOpen] = useState(false);
  const [incomingRequest, setIncomingRequest] = useState(null);
  const [pushInvitationId, setPushInvitationId] = useState(null);
  const [comparisonNotice, setComparisonNotice] = useState("");
  const [pushPromptOpen, setPushPromptOpen] = useState(false);
  const [pushSetupError, setPushSetupError] = useState("");
  const [featureAlertOpen, setFeatureAlertOpen] = useState(false);
  const [usStatesAlertOpen, setUsStatesAlertOpen] = useState(false);

  useEffect(() => {
    setFeatureAlertOpen(Boolean(user && !user.profileFeatureAnnouncementShown));
    setUsStatesAlertOpen(Boolean(user && user.profileFeatureAnnouncementShown && !user.usStatesAnnouncementShown));
  }, [user]);

  useEffect(() => {
    if (!menuOpen) return;

    const closeOnEscape = (event) => {
      if (event.key === "Escape") setMenuOpen(false);
    };

    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [menuOpen]);

  useEffect(() => {
    if (!user) return;
    const isInstalledAndroid = /Android/i.test(navigator.userAgent)
      && window.matchMedia("(display-mode: standalone)").matches;
    if (!isInstalledAndroid || !window.isSecureContext || !("Notification" in window) || !("serviceWorker" in navigator)) return;

    let cancelled = false;
    const setupNotifications = async () => {
      await navigator.serviceWorker.register("/service-worker.js");
      const registration = await navigator.serviceWorker.ready;
      if (cancelled) return;

      const subscription = await registration.pushManager.getSubscription();
      if (Notification.permission === "granted" && subscription) {
        await api.post("/api/push/subscriptions", subscription.toJSON());
        return;
      }

      setPushPromptOpen(true);
    };

    setupNotifications().catch(() => {
      if (!cancelled) {
        setPushSetupError("Could not set up push notifications. You can try enabling them again.");
        setPushPromptOpen(true);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [user]);

  useEffect(() => {
    if (!user) return;

    const updatePresence = (visible) => {
      api.post("/api/comparisons/presence", { sessionId: presenceId, visible }).catch(() => {
        setComparisonNotice("Could not update app status. Comparison requests may arrive as notifications.");
      });
    };
    const onVisibilityChange = () => updatePresence(document.visibilityState === "visible");

    updatePresence(document.visibilityState === "visible");
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => document.removeEventListener("visibilitychange", onVisibilityChange);
  }, [user, presenceId]);

  useEffect(() => {
    const handleServiceWorkerMessage = (event) => {
      if (event.data?.type === "comparison-notification-click" && typeof event.data.invitationId === "string") {
        setPushInvitationId(event.data.invitationId);
      }
    };
    navigator.serviceWorker?.addEventListener("message", handleServiceWorkerMessage);
    return () => navigator.serviceWorker?.removeEventListener("message", handleServiceWorkerMessage);
  }, []);

  useEffect(() => {
    const invitationId = pushInvitationId || new URLSearchParams(location.search).get("comparisonRequest");
    if (!user || !invitationId || incomingRequest) return;

    let cancelled = false;
    api
      .get(`/api/comparisons/pending/${encodeURIComponent(invitationId)}`)
      .then(({ data }) => {
        if (!cancelled) {
          setIncomingRequest({
            type: "comparison-request",
            invitationId: data.invitationId,
            requesterName: data.requesterName,
          });
        }
      })
      .catch((error) => {
        if (!cancelled) setComparisonNotice(error.response?.data?.error || "Could not load comparison request");
      })
      .finally(() => {
        if (!cancelled) {
          setPushInvitationId(null);
          if (new URLSearchParams(location.search).has("comparisonRequest")) {
            navigate({ pathname: location.pathname, hash: location.hash }, { replace: true });
          }
        }
      });

    return () => {
      cancelled = true;
    };
  }, [user, location.pathname, location.search, location.hash, incomingRequest, pushInvitationId, navigate]);

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) return;

    const baseURL = import.meta.env.VITE_API_URL || "http://localhost:5000";
    const params = new URLSearchParams({
      token,
      sessionId: presenceId,
      visible: String(document.visibilityState === "visible"),
    });
    const eventSource = new EventSource(`${baseURL}/api/comparisons/stream?${params}`);

    eventSource.onmessage = (event) => {
      let data;
      try {
        data = JSON.parse(event.data);
      } catch {
        return;
      }
      if (data.type === "comparison-request") setIncomingRequest(data);
      if (data.type === "comparison-accepted") {
        setIncomingRequest(null);
        navigate(`/compare/${data.invitationId}`, { state: { usernames: data.usernames } });
      }
      if (data.type === "comparison-rejected") {
        setIncomingRequest(null);
        setComparisonNotice(`${data.recipientName} rejected your comparison request.`);
      }
    };

    return () => eventSource.close();
  }, [navigate, presenceId]);

  const openAchievements = () => {
    setMenuOpen(false);
    navigate("/achievements");
  };

  const openComparison = () => {
    setMenuOpen(false);
    navigate("/compare");
  };

  const openProfile = () => {
    setMenuOpen(false);
    navigate("/profile");
  };

  const handleAcceptRequest = async () => {
    if (!incomingRequest) return;
    try {
      await api.post(`/api/comparisons/accept/${incomingRequest.invitationId}`);
      setIncomingRequest(null);
    } catch (err) {
      setComparisonNotice(err.response?.data?.error || "Could not accept the request");
      setIncomingRequest(null);
    }
  };

  const handleRejectRequest = async () => {
    if (!incomingRequest) return;
    try {
      await api.post(`/api/comparisons/reject/${incomingRequest.invitationId}`);
    } catch {
      // The request will remain removed from this screen even if the server call fails.
    }
    setIncomingRequest(null);
  };

  const handleEnableNotifications = async () => {
    setPushSetupError("");
    if (Notification.permission === "denied") {
      setPushSetupError("Notifications are blocked. Allow them in your browser or Android app settings, then restart GameStats.");
      return;
    }
    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setPushSetupError("Notification permission was not granted. You can try again next time you open GameStats.");
        return;
      }
      const registration = await navigator.serviceWorker.ready;
      await savePushSubscription(registration);
      setPushPromptOpen(false);
      setComparisonNotice("Notifications enabled.");
    } catch {
      setPushSetupError("Could not enable push notifications. Please try again later.");
    }
  };

  const closeFeatureAlert = async () => {
    setFeatureAlertOpen(false);
    if (!user?.usStatesAnnouncementShown) setUsStatesAlertOpen(true);
    try {
      await api.post("/api/auth/profile-feature-announcement-shown");
    } catch {
      setComparisonNotice("Could not save the feature announcement status.");
    }
  };

  const closeUsStatesAlert = async () => {
    setUsStatesAlertOpen(false);
    try {
      await api.post("/api/auth/us-states-announcement-shown");
    } catch {
      setComparisonNotice("Could not save the US States announcement status.");
    }
  };

  return (
    <div className="page">
      <header className="topbar">
        <span className="brand">
          <Link className="brand-home-link" to="/" aria-label="GameStats landing page">
            <img className="app-icon" src="/game-stats-icon.png" alt="" />
            <span>GameStats</span>
          </Link>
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
                <button type="button" onClick={openComparison}>Compare to a Friend</button>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    navigate("/profile");
                  }}
                >
                  Profile
                </button>
              </div>
            )}
          </div>
        </div>
      </header>
      <main className="content">
        {featureAlertOpen && !incomingRequest && !pushPromptOpen && (
          <div className="modal-backdrop" role="presentation">
            <div
              className="highscore-modal feature-alert-modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby="feature-alert-title"
            >
              <h2 id="feature-alert-title">New Game available: Guess the Capital</h2>
              <button type="button" className="btn btn-primary highscore-close" onClick={closeFeatureAlert}>
                Close
              </button>
            </div>
          </div>
        )}
        {usStatesAlertOpen && !incomingRequest && !pushPromptOpen && (
          <div className="modal-backdrop" role="presentation">
            <div
              className="highscore-modal feature-alert-modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby="us-states-alert-title"
            >
              <h2 id="us-states-alert-title">New game: US States</h2>
              <button type="button" className="btn btn-primary highscore-close" onClick={closeUsStatesAlert}>
                Close
              </button>
            </div>
          </div>
        )}
        {pushPromptOpen && !incomingRequest && (
          <div className="modal-backdrop" role="presentation">
            <div className="highscore-modal push-opt-in-modal" role="dialog" aria-modal="true" aria-labelledby="push-opt-in-title">
              <h2 id="push-opt-in-title">Enable notifications?</h2>
              <p>Get notified when someone wants to compare scores with you, even when GameStats is closed.</p>
              {pushSetupError && <p className="error" role="alert">{pushSetupError}</p>}
              <div className="push-opt-in-actions">
                <button type="button" className="push-opt-in-enable" onClick={handleEnableNotifications}>Enable</button>
                <button type="button" className="push-opt-in-later" onClick={() => setPushPromptOpen(false)}>Not now</button>
              </div>
            </div>
          </div>
        )}
        {incomingRequest && (
          <div className="modal-backdrop" role="presentation">
            <div className="highscore-modal comparison-invite-modal" role="dialog" aria-modal="true" aria-labelledby="comparison-invite-title">
              <h2 id="comparison-invite-title">Comparison Request</h2>
              <p><strong>{incomingRequest.requesterName}</strong> wants to compare with you.</p>
              <div className="comparison-invite-actions">
                <button type="button" className="comparison-accept" onClick={handleAcceptRequest}>Accept</button>
                <button type="button" className="comparison-reject" onClick={handleRejectRequest}>Reject</button>
              </div>
            </div>
          </div>
        )}
        {comparisonNotice && !incomingRequest && (
          <div className="comparison-notice" role="status">
            <span>{comparisonNotice}</span>
            <button type="button" aria-label="Close notice" onClick={() => setComparisonNotice("")}>×</button>
          </div>
        )}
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
          <Route path="/compare" element={<Comparison />} />
          <Route path="/compare/:comparisonId" element={<Comparison />} />
          <Route path="/profile" element={<Profile />} />
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

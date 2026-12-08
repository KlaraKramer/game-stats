import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../AuthContext";
import api from "../api";
import { GAMES } from "../games";
import GameIcon from "../components/GameIcon";

export default function Profile() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [events, setEvents] = useState([]);
  const [eventsLoading, setEventsLoading] = useState(true);
  const [eventsError, setEventsError] = useState("");
  const [hasLoadedMoreEvents, setHasLoadedMoreEvents] = useState(false);

  useEffect(() => {
    let cancelled = false;

    api
      .get("/api/events")
      .then(({ data }) => {
        if (!cancelled) setEvents(data);
      })
      .catch(() => {
        if (!cancelled) setEventsError("Could not load profile events");
      })
      .finally(() => {
        if (!cancelled) setEventsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const createdAt = user?.createdAt ? new Date(user.createdAt) : null;
  const joiningDate =
    createdAt && !Number.isNaN(createdAt.getTime())
      ? createdAt.toISOString().slice(0, 10)
      : "2026-12-01";

  return (
    <div className="profile-page">
      <h1 className="profile-greeting">Hello {user?.username}</h1>
      <p className="profile-member-since">
        GameStats member since {joiningDate}
      </p>
      <section className="profile-events" aria-label="Recent highscores and achievements">
        {eventsLoading ? (
          <p className="muted">Loading events…</p>
        ) : eventsError ? (
          <p className="error">{eventsError}</p>
        ) : (
          <>
            {events.slice(0, hasLoadedMoreEvents ? 20 : 10).map((event) => {
              const achievedDate = new Date(event.achievedAt).toISOString().slice(0, 10);
              const game = event.type === "highscore" ? GAMES[event.game] : null;

              return (
                <article className="profile-event-tile" key={event._id}>
                  <div className="profile-event-confetti" aria-hidden="true">🎉</div>
                  {event.type === "highscore" ? (
                    <>
                      <h2>New Highscore: {event.score}</h2>
                      {game && (
                        <p className="profile-event-game">
                          <GameIcon game={game} />
                          <span>{game.name}</span>
                        </p>
                      )}
                    </>
                  ) : (
                    <>
                      <h2>New Achievement Unlocked:</h2>
                      <div className="profile-event-icon" aria-hidden="true">{event.icon}</div>
                      <h2>{event.title}</h2>
                    </>
                  )}
                  <p className="profile-event-date">Achieved {achievedDate}</p>
                </article>
              );
            })}
            {events.length > 10 && !hasLoadedMoreEvents && (
              <button
                type="button"
                className="btn btn-primary profile-load-more"
                onClick={() => setHasLoadedMoreEvents(true)}
              >
                Load 10 more
              </button>
            )}
          </>
        )}
      </section>
      <button
        type="button"
        className="profile-logout-button"
        onClick={handleLogout}
      >
        Log out
      </button>
    </div>
  );
}

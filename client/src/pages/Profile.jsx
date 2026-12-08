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
  const [eventView, setEventView] = useState("my");
  const [eventsLoading, setEventsLoading] = useState(true);
  const [eventsError, setEventsError] = useState("");
  const [friendEvents, setFriendEvents] = useState([]);
  const [friendEventsLoaded, setFriendEventsLoaded] = useState(false);
  const [friendEventsLoading, setFriendEventsLoading] = useState(false);
  const [friendEventsError, setFriendEventsError] = useState("");
  const [hasLoadedMoreEvents, setHasLoadedMoreEvents] = useState(false);
  const [friends, setFriends] = useState([]);
  const [friendsLoading, setFriendsLoading] = useState(true);
  const [friendsError, setFriendsError] = useState("");
  const [selectedFriend, setSelectedFriend] = useState(null);
  const [friendActionLoading, setFriendActionLoading] = useState(false);
  const [friendActionError, setFriendActionError] = useState("");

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

  useEffect(() => {
    if (eventView !== "friend" || friendEventsLoaded) return;
    let cancelled = false;
    setFriendEventsLoading(true);

    api
      .get("/api/events/friends")
      .then(({ data }) => {
        if (!cancelled) {
          setFriendEvents(data);
          setFriendEventsLoaded(true);
          setFriendEventsError("");
        }
      })
      .catch(() => {
        if (!cancelled) setFriendEventsError("Could not load friend events");
      })
      .finally(() => {
        if (!cancelled) setFriendEventsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [eventView, friendEventsLoaded]);

  useEffect(() => {
    let cancelled = false;

    api
      .get("/api/friends")
      .then(({ data }) => {
        if (!cancelled) setFriends(data);
      })
      .catch(() => {
        if (!cancelled) setFriendsError("Could not load friends");
      })
      .finally(() => {
        if (!cancelled) setFriendsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const removeFriend = async () => {
    if (!selectedFriend || friendActionLoading) return;
    setFriendActionLoading(true);
    setFriendActionError("");
    try {
      await api.delete(`/api/friends/${selectedFriend.id}`);
      setFriends((current) => current.filter((friend) => friend.id !== selectedFriend.id));
      setFriendEvents((current) => current.filter((event) => event.friendId !== selectedFriend.id));
      setSelectedFriend(null);
    } catch (error) {
      setFriendActionError(error.response?.data?.error || "Could not remove friend");
    } finally {
      setFriendActionLoading(false);
    }
  };

  const compareScores = async () => {
    if (!selectedFriend || friendActionLoading) return;
    setFriendActionLoading(true);
    setFriendActionError("");
    try {
      const { data } = await api.post("/api/comparisons/request", {
        username: selectedFriend.username,
      });
      navigate("/compare", {
        state: {
          waitingInvitationId: data.invitationId,
          waitingName: data.recipientName,
        },
      });
    } catch (error) {
      setFriendActionError(error.response?.data?.error || "Could not send comparison request");
    } finally {
      setFriendActionLoading(false);
    }
  };

  const createdAt = user?.createdAt ? new Date(user.createdAt) : null;
  const joiningDate =
    createdAt && !Number.isNaN(createdAt.getTime())
      ? createdAt.toISOString().slice(0, 10)
      : "2026-12-01";
  const activeEvents = eventView === "my" ? events : friendEvents;
  const activeEventsLoading = eventView === "my"
    ? eventsLoading
    : friendEventsLoading || (!friendEventsLoaded && !friendEventsError);
  const activeEventsError = eventView === "my" ? eventsError : friendEventsError;
  const visibleEvents = activeEvents.slice(0, hasLoadedMoreEvents ? 20 : 10);
  const eventGroups = visibleEvents.reduce((groups, event) => {
    const date = new Date(event.achievedAt).toISOString().slice(0, 10);
    let group = groups[groups.length - 1];
    if (!group || group.date !== date) {
      group = { date, events: [] };
      groups.push(group);
    }
    group.events.push(event);
    return groups;
  }, []);

  return (
    <div className="profile-page">
      <h1 className="profile-greeting">Hello {user?.username}</h1>
      <p className="profile-member-since">
        GameStats member since {joiningDate}
      </p>
      <div className="comparison-toggle profile-events-toggle" role="group" aria-label="Profile events">
        <button
          type="button"
          className={eventView === "my" ? "active" : ""}
          aria-pressed={eventView === "my"}
          onClick={() => setEventView("my")}
        >
          My events
        </button>
        <button
          type="button"
          className={eventView === "friend" ? "active" : ""}
          aria-pressed={eventView === "friend"}
          onClick={() => setEventView("friend")}
        >
          Friend events
        </button>
      </div>
      <section className="profile-events" aria-label="Recent highscores and achievements">
        {activeEventsLoading ? (
          <p className="muted">Loading events…</p>
        ) : activeEventsError ? (
          <p className="error">{activeEventsError}</p>
        ) : (
          <>
            {eventGroups.map(({ date, events: groupedEvents }) => (
              <div className="profile-event-group" key={date}>
                <p className="profile-event-group-date">{date}</p>
                <div className="profile-event-group-tiles">
                  {groupedEvents.map((event) => {
                    const game = event.type === "highscore" ? GAMES[event.game] : null;

                    return (
                      <article className="profile-event-tile" key={event._id}>
                        {eventView === "friend" && <p className="profile-event-username">{event.username}</p>}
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
                      </article>
                    );
                  })}
                </div>
              </div>
            ))}
            {activeEvents.length > 10 && !hasLoadedMoreEvents && (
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
      <hr className="profile-divider" />
      <section className="profile-friends" aria-labelledby="profile-friends-title">
        <h2 id="profile-friends-title">Friends</h2>
        {friendsLoading ? (
          <p className="muted">Loading friends…</p>
        ) : friendsError ? (
          <p className="error">{friendsError}</p>
        ) : friends.length === 0 ? (
          <p className="muted">No friends yet.</p>
        ) : (
          <div className="profile-friend-list">
            {friends.map((friend) => (
              <button
                type="button"
                className="profile-friend-avatar"
                key={friend.id}
                aria-label={`View ${friend.username}`}
                title={friend.username}
                onClick={() => {
                  setFriendActionError("");
                  setSelectedFriend(friend);
                }}
              >
                {friend.username.charAt(0).toUpperCase()}
              </button>
            ))}
          </div>
        )}
      </section>
      {selectedFriend && (
        <div className="modal-backdrop" role="presentation">
          <div
            className="highscore-modal profile-friend-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="profile-friend-title"
          >
            <div className="profile-friend-avatar profile-friend-modal-avatar" aria-hidden="true">
              {selectedFriend.username.charAt(0).toUpperCase()}
            </div>
            <h2 id="profile-friend-title">{selectedFriend.username}</h2>
            <p className="profile-friend-since">
              Friends since {new Date(selectedFriend.createdAt).toISOString().slice(0, 10)}
            </p>
            {friendActionError && <p className="error" role="alert">{friendActionError}</p>}
            <div className="profile-friend-actions">
              <button
                type="button"
                className="btn btn-primary"
                onClick={removeFriend}
                disabled={friendActionLoading}
              >
                Remove friend
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={compareScores}
                disabled={friendActionLoading}
              >
                Compare scores
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => setSelectedFriend(null)}
                disabled={friendActionLoading}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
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

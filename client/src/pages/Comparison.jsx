import { useEffect, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import api from "../api";
import { GAMES } from "../games";
import GameIcon from "../components/GameIcon";
import { useAuth } from "../AuthContext";

export default function Comparison() {
  const { user } = useAuth();
  const { comparisonId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const [username, setUsername] = useState("");
  const [waitingName, setWaitingName] = useState(location.state?.waitingName || "");
  const [waitingInvitationId, setWaitingInvitationId] = useState(location.state?.waitingInvitationId || null);
  const [usernames, setUsernames] = useState(location.state?.usernames || null);
  const [todayScores, setTodayScores] = useState(null);
  const [todayError, setTodayError] = useState("");
  const [highscores, setHighscores] = useState(null);
  const [highscoreError, setHighscoreError] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(Boolean(comparisonId));
  const [comparisonView, setComparisonView] = useState("today");

  useEffect(() => {
    if (!comparisonId) return;
    if (location.state?.usernames) {
      setUsernames(location.state.usernames);
      setLoading(false);
      return;
    }
    api
      .get(`/api/comparisons/${comparisonId}`)
      .then(({ data }) => setUsernames(data.usernames))
      .catch((err) => setError(err.response?.data?.error || "Comparison not found"))
      .finally(() => setLoading(false));
  }, [comparisonId, location.state]);

  useEffect(() => {
    if (!waitingInvitationId) return;

    let cancelled = false;
    let timeoutId;
    const checkInvitationStatus = async () => {
      try {
        const { data } = await api.get(`/api/comparisons/status/${waitingInvitationId}`);
        if (cancelled) return;
        if (data.status === "accepted") {
          navigate(`/compare/${data.invitationId}`, { state: { usernames: data.usernames }, replace: true });
          return;
        }
        if (data.status === "rejected" || data.status === "expired") {
          setWaitingInvitationId(null);
          setWaitingName("");
          setError(data.status === "rejected" ? `${data.recipientName} rejected your comparison request.` : "Comparison request expired.");
          return;
        }
      } catch {
        if (cancelled) return;
      }
      if (!cancelled) timeoutId = setTimeout(checkInvitationStatus, 3000);
    };

    timeoutId = setTimeout(checkInvitationStatus, 3000);
    return () => {
      cancelled = true;
      clearTimeout(timeoutId);
    };
  }, [waitingInvitationId, navigate]);

  useEffect(() => {
    if (!comparisonId || !usernames) return;

    let cancelled = false;
    api
      .get(`/api/comparisons/${comparisonId}/today`)
      .then(({ data }) => {
        if (!cancelled) setTodayScores(data.scores);
      })
      .catch((err) => {
        if (!cancelled) setTodayError(err.response?.data?.error || "Could not load today's scores");
      });

    return () => {
      cancelled = true;
    };
  }, [comparisonId, usernames]);

  useEffect(() => {
    if (!comparisonId || !usernames) return;

    let cancelled = false;
    api
      .get(`/api/comparisons/${comparisonId}/highscores`)
      .then(({ data }) => {
        if (!cancelled) setHighscores(data.highscores);
      })
      .catch((err) => {
        if (!cancelled) setHighscoreError(err.response?.data?.error || "Could not load highscores");
      });

    return () => {
      cancelled = true;
    };
  }, [comparisonId, usernames]);

  const sendRequest = async (event) => {
    event.preventDefault();
    setError("");
    setWaitingName("");
    try {
      const { data } = await api.post("/api/comparisons/request", { username });
      setWaitingName(data.recipientName);
      setWaitingInvitationId(data.invitationId);
    } catch (err) {
      setError(err.response?.data?.error || "Could not send request");
    }
  };

  const renderTodayTile = (gameId, scores, isWinner = false) => {
    const game = GAMES[gameId];
    const entry = scores[gameId];
    if (entry === undefined) {
      return (
        <div key={gameId} className="comparison-tile comparison-tile-not-played">
          <GameIcon game={game} />
          <span className="tile-name">{game.name}</span>
          <span className="tile-unit">not played yet</span>
        </div>
      );
    }
    return (
      <div
        key={gameId}
        className={`comparison-tile${isWinner ? " comparison-tile-winner" : ""}`}
        style={{ "--tile-color": game.color }}
      >
        <GameIcon game={game} />
        <span className="tile-name">{game.name}</span>
        <span className="tile-score" style={{ color: game.color }}>
          {entry.score} {game.unit}
        </span>
        {entry.neededHelp && (gameId === "georoute" || gameId === "geodle") && (
          <span className="comparison-needed-help">Needed help</span>
        )}
      </div>
    );
  };

  const renderHighscoreTile = (gameId, scores, isWinner = false) => {
    const game = GAMES[gameId];
    const entry = scores[gameId];
    if (!entry) {
      return (
        <div key={gameId} className="comparison-tile comparison-tile-not-played">
          <GameIcon game={game} />
          <span className="tile-name">{game.name}</span>
          <span className="tile-unit">not played yet</span>
        </div>
      );
    }

    const formatDate = (date) =>
      new Date(`${date}T00:00:00`).toLocaleDateString(undefined, {
        month: "short",
        day: "numeric",
        year: "numeric",
      });

    return (
      <div
        key={gameId}
        className={`comparison-tile${isWinner ? " comparison-tile-winner" : ""}`}
        style={{ "--tile-color": game.color }}
      >
        <GameIcon game={game} />
        <span className="tile-name">{game.name}</span>
        <span className="tile-score" style={{ color: game.color }}>
          {entry.score} {game.unit}
        </span>
        <span className="tile-unit">Achieved {formatDate(entry.date)}</span>
      </div>
    );
  };

  if (comparisonId) {
    if (loading) return <p className="muted">Loading comparison…</p>;
    if (error) return <p className="comparison-error">{error}</p>;

    const [left, right] = (() => {
      const first = usernames?.[0] || "";
      const second = usernames?.[1] || "";
      const loggedInName = user?.username || "";

      if (!loggedInName) return [first, second];

      const firstMatches = first.toLowerCase() === loggedInName.toLowerCase();
      const secondMatches = second.toLowerCase() === loggedInName.toLowerCase();

      if (firstMatches) return [first, second];
      if (secondMatches) return [second, first];
      return [first, second];
    })();

    const leftScores = todayScores?.[left] || {};
    const rightScores = todayScores?.[right] || {};
    const leftHighscores = highscores?.[left] || {};
    const rightHighscores = highscores?.[right] || {};
    const playedGameIds = Object.keys(GAMES).filter(
      (gameId) => leftScores[gameId] !== undefined || rightScores[gameId] !== undefined
    );
    const highscoreGameIds = Object.keys(GAMES).filter(
      (gameId) => leftHighscores[gameId] !== undefined || rightHighscores[gameId] !== undefined
    );

    const isWinningScore = (gameId, score, otherScore) => {
      if (score === undefined) return false;
      if (otherScore === undefined) return true;

      const game = GAMES[gameId];
      const lowerIsBetter = game.lowerIsBetter ?? game.yMin !== undefined;
      const numericScore = Number(score);
      const numericOtherScore = Number(otherScore);

      return lowerIsBetter
        ? numericScore < numericOtherScore
        : numericScore > numericOtherScore;
    };

    const isTodayWinner = (gameId, side) => {
      const leftScore = leftScores[gameId]?.score;
      const rightScore = rightScores[gameId]?.score;
      const score = side === "left" ? leftScore : rightScore;
      const otherScore = side === "left" ? rightScore : leftScore;

      return isWinningScore(gameId, score, otherScore);
    };

    const isHighscoreWinner = (gameId, side) => {
      const leftEntry = leftHighscores[gameId];
      const rightEntry = rightHighscores[gameId];
      const entry = side === "left" ? leftEntry : rightEntry;
      const otherEntry = side === "left" ? rightEntry : leftEntry;

      if (!entry) return false;
      if (!otherEntry) return true;

      return isWinningScore(gameId, entry.score, otherEntry.score);
    };

    return (
      <div className="comparison-page">
        <h2 className="page-title">Comparison</h2>
        <div className="comparison-toggle" role="group" aria-label="Comparison view">
          <button
            type="button"
            className={comparisonView === "today" ? "active" : ""}
            aria-pressed={comparisonView === "today"}
            onClick={() => setComparisonView("today")}
          >
            Today
          </button>
          <button
            type="button"
            className={comparisonView === "highscore" ? "active" : ""}
            aria-pressed={comparisonView === "highscore"}
            onClick={() => setComparisonView("highscore")}
          >
            Highscore
          </button>
        </div>
        <div className="comparison-grid" data-view={comparisonView}>
          <section className="comparison-column">
            <h3>{left}</h3>
            {comparisonView === "today" ? (
              <div className="comparison-tile-list">
                {todayError ? (
                  <p className="comparison-loading">{todayError}</p>
                ) : todayScores === null ? (
                  <p className="comparison-loading">Loading…</p>
                ) : playedGameIds.length === 0 ? (
                  <p className="comparison-loading">No games played today</p>
                ) : (
                  playedGameIds.map((gameId) =>
                    renderTodayTile(gameId, leftScores, isTodayWinner(gameId, "left"))
                  )
                )}
              </div>
            ) : (
              <div className="comparison-tile-list">
                {highscoreError ? (
                  <p className="comparison-loading">{highscoreError}</p>
                ) : highscores === null ? (
                  <p className="comparison-loading">Loading…</p>
                ) : highscoreGameIds.length === 0 ? (
                  <p className="comparison-loading">No highscores found</p>
                ) : (
                  highscoreGameIds.map((gameId) =>
                    renderHighscoreTile(gameId, leftHighscores, isHighscoreWinner(gameId, "left"))
                  )
                )}
              </div>
            )}
          </section>
          <section className="comparison-column">
            <h3>{right}</h3>
            {comparisonView === "today" ? (
              <div className="comparison-tile-list">
                {todayError ? (
                  <p className="comparison-loading">{todayError}</p>
                ) : todayScores === null ? (
                  <p className="comparison-loading">Loading…</p>
                ) : playedGameIds.length === 0 ? (
                  <p className="comparison-loading">No games played today</p>
                ) : (
                  playedGameIds.map((gameId) =>
                    renderTodayTile(gameId, rightScores, isTodayWinner(gameId, "right"))
                  )
                )}
              </div>
            ) : (
              <div className="comparison-tile-list">
                {highscoreError ? (
                  <p className="comparison-loading">{highscoreError}</p>
                ) : highscores === null ? (
                  <p className="comparison-loading">Loading…</p>
                ) : highscoreGameIds.length === 0 ? (
                  <p className="comparison-loading">No highscores found</p>
                ) : (
                  highscoreGameIds.map((gameId) =>
                    renderHighscoreTile(gameId, rightHighscores, isHighscoreWinner(gameId, "right"))
                  )
                )}
              </div>
            )}
          </section>
        </div>
        <div className="comparison-actions">
          <button type="button" className="btn btn-primary" onClick={() => navigate("/")}>
            Exit
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="comparison-page">
      <h2 className="page-title">Compare to a Friend</h2>
      <form className="comparison-form" onSubmit={sendRequest}>
        <label htmlFor="friend-username">Friend&apos;s username</label>
        <input
          id="friend-username"
          value={username}
          onChange={(event) => setUsername(event.target.value)}
          placeholder="Enter username"
          autoComplete="off"
        />
        <button className="btn btn-primary" type="submit" disabled={!username.trim()}>
          Send request
        </button>
      </form>
      {waitingName && (
        <p className="comparison-status" role="status">
          Waiting for <strong>{waitingName}</strong> to accept…
        </p>
      )}
      {error && <p className="comparison-error">{error}</p>}
    </div>
  );
}

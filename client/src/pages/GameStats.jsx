import { useEffect, useMemo, useState } from "react";
import { useParams, Link } from "react-router-dom";
import api from "../api";
import { GAMES } from "../games";
import ScoreChart from "../components/ScoreChart";
import GameIcon from "../components/GameIcon";

const isNewHighscore = (value, priorScores, lowerIsBetter) => {
  if (priorScores.length === 0) return true;
  if (lowerIsBetter) return value < Math.min(...priorScores.map((entry) => entry.score));
  return value > Math.max(...priorScores.map((entry) => entry.score));
};

export default function GameStats() {
  const { gameId } = useParams();
  const game = GAMES[gameId];
  const supportsNeededHelp = gameId === "georoute" || gameId === "geodle";
  const [scores, setScores] = useState(null);
  const [scoreInput, setScoreInput] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [pastOpen, setPastOpen] = useState(false);
  const [pastDate, setPastDate] = useState("");
  const [pastInput, setPastInput] = useState("");
  const [pastMessage, setPastMessage] = useState("");
  const [pastError, setPastError] = useState("");
  const [range, setRange] = useState("all");
  const [neededHelp, setNeededHelp] = useState(false);
  const [highscore, setHighscore] = useState(null);
  const [unlockedAchievements, setUnlockedAchievements] = useState([]);

  const today = new Date().toISOString().slice(0, 10);
  const todayEntry = useMemo(() => scores?.find((s) => s.date === today), [scores, today]);
  const pastEntry = useMemo(() => scores?.find((s) => s.date === pastDate), [scores, pastDate]);

  const filteredScores = useMemo(() => {
    if (!scores || range === "all") return scores;
    const cutoff = new Date(Date.now() - Number(range) * 86400000).toISOString().slice(0, 10);
    return scores.filter((s) => s.date >= cutoff);
  }, [scores, range]);

  useEffect(() => {
    if (!game) return;
    setScores(null);
    setMessage("");
    setError("");
    setHighscore(null);
    setNeededHelp(false);
    setUnlockedAchievements([]);
    api
      .get(`/api/scores/${gameId}`)
      .then((res) => {
        setScores(res.data);
        setNeededHelp(Boolean(res.data.find((entry) => entry.date === today)?.neededHelp));
      })
      .catch(() => setError("Could not load scores"));
  }, [gameId]);

  if (!game) return <p>Unknown game.</p>;

  const saveScore = async (scoreValue, date, helpNeeded = false) => {
    const scoreData = { game: gameId, score: scoreValue, date };
    if (supportsNeededHelp) scoreData.neededHelp = helpNeeded;
    const { data } = await api.post("/api/scores", scoreData);
    const newlyUnlocked = (data.newlyUnlockedBadges || []).filter(Boolean);
    if (newlyUnlocked.length > 0) {
      setUnlockedAchievements((current) => [...current, ...newlyUnlocked]);
    }
    setScores((prev) => {
      const rest = (prev || []).filter((s) => s.date !== data.date);
      return [...rest, data].sort((a, b) => a.date.localeCompare(b.date));
    });
    return data;
  };

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");
    const value = Number(scoreInput);
    if (!Number.isFinite(value) || value < 0) {
      setError("Enter a valid non-negative number");
      return;
    }
    setBusy(true);
    try {
      const lowerIsBetter = game.lowerIsBetter ?? game.yMin !== undefined;
      const priorScores = (scores || []).filter((entry) => entry.date !== today && !entry.neededHelp);
      const isHighscore = !neededHelp && isNewHighscore(value, priorScores, lowerIsBetter);

      await saveScore(value, undefined, neededHelp);
      setMessage(todayEntry ? "Today's score updated!" : "Score saved!");
      setScoreInput("");
      if (isHighscore) setHighscore(value);
    } catch (err) {
      setError(err.response?.data?.error || "Could not save score");
    } finally {
      setBusy(false);
    }
  };

  const submitPast = async (e) => {
    e.preventDefault();
    setPastError("");
    setPastMessage("");
    if (!pastDate) {
      setPastError("Pick a date");
      return;
    }
    const value = Number(pastInput);
    if (!Number.isFinite(value) || value < 0) {
      setPastError("Enter a valid non-negative number");
      return;
    }
    setBusy(true);
    try {
      const lowerIsBetter = game.lowerIsBetter ?? game.yMin !== undefined;
      const priorScores = (scores || []).filter((entry) => entry.date !== pastDate && !entry.neededHelp);
      const helpNeededForDate = supportsNeededHelp && (pastDate === today ? neededHelp : Boolean(pastEntry?.neededHelp));
      const isHighscore = !helpNeededForDate && isNewHighscore(value, priorScores, lowerIsBetter);

      await saveScore(value, pastDate, helpNeededForDate);
      setPastMessage(pastEntry ? "Score updated!" : "Score saved!");
      setPastInput("");
      if (isHighscore) setHighscore(value);
    } catch (err) {
      setPastError(err.response?.data?.error || "Could not save score");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <Link to="/" className="back-link">← All games</Link>
      <h2 className="page-title game-title" style={{ color: game.color, textAlign: "center" }}>
        <GameIcon game={game} /> {game.name}
      </h2>

      <div className="card history-card">
        <h3 className="section-title">Score history</h3>
        {scores === null ? (
          <p className="muted">Loading…</p>
        ) : scores.length === 0 ? (
          <p className="muted">No scores yet — enter today's score below to start the chart.</p>
        ) : (
          <>
            <div className="range-picker">
              {[
                ["7", "1W"],
                ["30", "1M"],
                ["90", "3M"],
                ["all", "All"],
              ].map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  className={range === key ? "active" : ""}
                  onClick={() => setRange(key)}
                >
                  {label}
                </button>
              ))}
            </div>
            {filteredScores.length === 0 ? (
              <p className="muted">No scores in this period.</p>
            ) : (
              <ScoreChart data={filteredScores} unit={game.unit} yMax={game.yMax} yMin={game.yMin} reversed={game.reversed} color={game.color} />
            )}
          </>
        )}
      </div>

      <div className="card play-card">
        {game.link ? (
          <a className="btn-play" href={game.link} target="_blank" rel="noreferrer" style={{ "--play-color": game.color }}>
            <span className="btn-play-icon">▶</span> Play {game.name}
          </a>
        ) : (
          <p className="muted">Game link coming soon.</p>
        )}

        <h3 className="section-title score-section-title">Enter today's score</h3>
        <form className="score-form" onSubmit={submit}>
          <div className="score-input-group">
            <label className="score-label">
              {game.unit.charAt(0).toUpperCase() + game.unit.slice(1)}
              <input
                type="number"
                min="0"
                step="any"
                value={scoreInput}
                onChange={(e) => setScoreInput(e.target.value)}
                placeholder={todayEntry ? String(todayEntry.score) : "e.g. 42"}
              />
            </label>
            {supportsNeededHelp && (
              <label className="needed-help-control">
                <input type="checkbox" checked={neededHelp} onChange={(e) => setNeededHelp(e.target.checked)} />
                Needed help
              </label>
            )}
          </div>
          <button className="btn btn-primary" style={{ color: game.color }} disabled={busy}>
            {busy ? "Saving…" : todayEntry ? "Update today" : "Save"}
          </button>
        </form>
        {gameId === "geodecide" && (
          <p className="hint geodecide-score-hint">
            Points are calculated by adding the round achieved to the hearts still remaining at the end of the game. The highest score achievable is thus:
            <br />
            15 (round) + 3 (hearts) = 18
          </p>
        )}
        {todayEntry && <p className="hint">You already saved {todayEntry.score} {game.unit} today — saving again will overwrite it.</p>}
        {message && <p className="success">{message}</p>}
        {error && <p className="error">{error}</p>}

        <button type="button" className="past-toggle" onClick={() => setPastOpen((o) => !o)}>
          {pastOpen ? "hide past scores" : "enter past scores"}
        </button>

        {pastOpen && (
          <div className="past-section">
            <h3 className="section-title">Enter a past score</h3>
            <form className="score-form" onSubmit={submitPast}>
              <label className="score-label">
                Date
                <input
                  type="date"
                  value={pastDate}
                  max={today}
                  onChange={(e) => setPastDate(e.target.value)}
                  required
                />
              </label>
              <label className="score-label">
                {game.unit.charAt(0).toUpperCase() + game.unit.slice(1)}
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={pastInput}
                  onChange={(e) => setPastInput(e.target.value)}
                  placeholder={pastEntry ? String(pastEntry.score) : "e.g. 42"}
                  required
                />
              </label>
              <button className="btn btn-primary" style={{ color: game.color }} disabled={busy}>
                {busy ? "Saving…" : "Save"}
              </button>
            </form>
            {pastEntry && <p className="hint">A score of {pastEntry.score} already exists for this date — saving will overwrite it.</p>}
            {pastMessage && <p className="success">{pastMessage}</p>}
            {pastError && <p className="error">{pastError}</p>}
          </div>
        )}
      </div>

      {highscore !== null ? (
        <div className="modal-backdrop" role="presentation" style={{ "--tile-color": game.color }}>
          <div className="highscore-modal" role="dialog" aria-modal="true" aria-labelledby="highscore-title">
            <div className="highscore-confetti" aria-hidden="true">🎉</div>
            <h2 id="highscore-title">New Highscore: {highscore}</h2>
            <p className="highscore-game"><GameIcon game={game} /><span>{game.name}</span></p>
            <button type="button" className="btn btn-primary highscore-close" onClick={() => setHighscore(null)}>
              Close
            </button>
          </div>
        </div>
      ) : unlockedAchievements.length > 0 ? (
        <div className="modal-backdrop" role="presentation" style={{ "--tile-color": game.color }}>
          <div className="highscore-modal achievement-modal" role="dialog" aria-modal="true" aria-labelledby="achievement-title">
            <div className="highscore-confetti" aria-hidden="true">🎉</div>
            <h2 id="achievement-title">New Achievement Unlocked:</h2>
            <div className="achievement-modal-icon" aria-hidden="true">{unlockedAchievements[0].icon}</div>
            <h2>{unlockedAchievements[0].title}</h2>
            <button
              type="button"
              className="btn btn-primary highscore-close"
              onClick={() => setUnlockedAchievements((current) => current.slice(1))}
            >
              Close
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

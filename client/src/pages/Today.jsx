import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api";
import { GAMES } from "../games";
import GameIcon from "../components/GameIcon";

export default function Today() {
  const [completedGames, setCompletedGames] = useState(null);

  useEffect(() => {
    let cancelled = false;
    const today = new Date().toISOString().slice(0, 10);

    Promise.all(
      Object.keys(GAMES).map(async (id) => {
        try {
          const { data } = await api.get(`/api/scores/${id}`);
          return [id, data.some((score) => score.date === today)];
        } catch {
          return [id, false];
        }
      })
    ).then((entries) => {
      if (!cancelled) setCompletedGames(new Set(entries.filter(([, completed]) => completed).map(([id]) => id)));
    });

    return () => {
      cancelled = true;
    };
  }, []);

  const remainingGames = Object.entries(GAMES).filter(([id]) => !completedGames?.has(id));

  return (
    <div>
      <h2 className="page-title">Today's games</h2>
      {completedGames === null ? (
        <p className="muted">Loading…</p>
      ) : remainingGames.length === 0 ? (
        <div className="card today-complete">
          <p className="today-complete-title">You're all caught up!</p>
          <p className="muted">You have entered a score for every game today.</p>
        </div>
      ) : (
        <div className="tile-grid">
          {remainingGames.map(([id, game]) => (
            <Link key={id} to={`/game/${id}`} className="tile" style={{ "--tile-color": game.color }}>
              <GameIcon game={game} />
              <span className="tile-name">{game.name}</span>
              <span className="tile-unit">Not scored today</span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

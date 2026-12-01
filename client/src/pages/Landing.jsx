import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api";
import { GAMES } from "../games";
import GameIcon from "../components/GameIcon";

export default function Landing() {
  const [bestScores, setBestScores] = useState({});

  useEffect(() => {
    let cancelled = false;

    Promise.all(
      Object.entries(GAMES).map(async ([id, game]) => {
        try {
          const { data } = await api.get(`/api/scores/${id}`);
          if (!data.length) return [id, null];

          const lowerIsBetter = game.lowerIsBetter ?? game.yMin !== undefined;
          const best = data.reduce((current, score) =>
            lowerIsBetter
              ? (score.score < current.score ? score : current)
              : (score.score > current.score ? score : current)
          );
          return [id, best];
        } catch {
          return [id, null];
        }
      })
    ).then((entries) => {
      if (!cancelled) setBestScores(Object.fromEntries(entries));
    });

    return () => {
      cancelled = true;
    };
  }, []);

  const formatDate = (date) =>
    new Date(`${date}T00:00:00`).toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
      year: "numeric",
    });

  return (
    <div>
      <h2 className="page-title">Your games</h2>
      <div className="tile-grid">
        {Object.entries(GAMES).map(([id, g]) => {
          const best = bestScores[id];
          return (
            <Link key={id} to={`/game/${id}`} className="tile" style={{ "--tile-color": g.color }}>
              <GameIcon game={g} />
              <span className="tile-name">{g.name}</span>
              {best ? (
                <>
                  <span className="tile-score" style={{ color: g.color }}>🏆 {best.score} {g.unit}</span>
                  <span className="tile-unit">{formatDate(best.date)}</span>
                </>
              ) : (
                <span className="tile-unit">No scores yet</span>
              )}
            </Link>
          );
        })}
      </div>
    </div>
  );
}

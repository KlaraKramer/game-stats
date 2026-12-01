import { Link } from "react-router-dom";
import { GAMES } from "../games";
import GameIcon from "../components/GameIcon";

export default function Landing() {
  return (
    <div>
      <h2 className="page-title">Your games</h2>
      <div className="tile-grid">
        {Object.entries(GAMES).map(([id, g]) => (
          <Link key={id} to={`/game/${id}`} className="tile" style={{ "--tile-color": g.color }}>
            <GameIcon game={g} />
            <span className="tile-name">{g.name}</span>
            <span className="tile-unit">{g.unit}</span>
          </Link>
        ))}
      </div>
    </div>
  );
}

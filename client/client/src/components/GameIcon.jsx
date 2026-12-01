export default function GameIcon({ game }) {
  if (game.letter) {
    return <span className="letter-tile">{game.letter}</span>;
  }
  return <span className="tile-emoji">{game.emoji}</span>;
}

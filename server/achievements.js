const Achievement = require("./models/Achievement");
const Score = require("./models/Score");
const { GAMES } = require("./games");

async function syncAchievements(userId) {
  const scores = await Score.find({ user: userId }).select("game date");
  const won = new Set();

  const playedGames = new Set(scores.map((score) => score.game));
  if (Object.keys(GAMES).every((game) => playedGames.has(game))) {
    won.add("play-each-game");
  }

  const uniqueDates = [...new Set(scores.map((score) => score.date))].sort();
  let longestRun = 0;
  let currentRun = 0;
  let previousTime = null;

  for (const date of uniqueDates) {
    const time = new Date(`${date}T00:00:00Z`).getTime();
    if (previousTime !== null && time - previousTime === 86400000) {
      currentRun += 1;
    } else {
      currentRun = 1;
    }
    longestRun = Math.max(longestRun, currentRun);
    previousTime = time;
  }

  if (longestRun >= 7) won.add("7-day-streak");
  if (longestRun >= 30) won.add("30-day-streak");

  await Promise.all(
    [...won].map((badge) =>
      Achievement.updateOne(
        { user: userId, badge },
        { $setOnInsert: { earnedAt: new Date() } },
        { upsert: true }
      )
    )
  );

  return [...won];
}

module.exports = { syncAchievements };

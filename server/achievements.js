const Achievement = require("./models/Achievement");
const Score = require("./models/Score");
const { GAMES } = require("./games");

async function syncAchievements(userId) {
  const scores = await Score.find({ user: userId }).select("game date score");
  const won = new Set();

  const playedGames = new Set(scores.map((score) => score.game));
  if (Object.keys(GAMES).every((game) => playedGames.has(game))) {
    won.add("play-each-game");
  }

  if (scores.some((entry) => entry.game === "chronophoto" && entry.score >= 3000)) {
    won.add("chronophoto-3000");
  }
  if (scores.some((entry) => entry.game === "chronophoto" && entry.score >= 4000)) {
    won.add("chronophoto-4000");
  }
  if (scores.some((entry) => entry.game === "chronophoto" && entry.score === 5000)) {
    won.add("chronophoto-perfect");
  }
  if (scores.some((entry) => entry.game === "geopaint" && entry.score >= 45)) {
    won.add("geopaint-45");
  }
  if (scores.some((entry) => entry.game === "geopaint" && entry.score >= 47)) {
    won.add("geopaint-47");
  }
  if (scores.some((entry) => entry.game === "geopaint" && entry.score >= 49)) {
    won.add("geopaint-49");
  }
  if (scores.some((entry) => entry.game === "geopaint" && entry.score === 50)) {
    won.add("geopaint-perfect");
  }
  if (scores.some((entry) => entry.game === "wordle" && entry.score >= 2)) {
    won.add("wordle-2-rows");
  }
  if (scores.some((entry) => entry.game === "wordle" && entry.score >= 3)) {
    won.add("wordle-3-rows");
  }
  if (scores.some((entry) => entry.game === "wordle" && entry.score >= 4)) {
    won.add("wordle-4-rows");
  }
  if (scores.some((entry) => entry.game === "wordle" && entry.score >= 5)) {
    won.add("wordle-1-try");
  }
  if (scores.some((entry) => entry.game === "extraplot" && entry.score >= 3000)) {
    won.add("extraplot-3000");
  }
  if (scores.some((entry) => entry.game === "extraplot" && entry.score >= 4000)) {
    won.add("extraplot-4000");
  }
  if (scores.some((entry) => entry.game === "extraplot" && entry.score >= 4500)) {
    won.add("extraplot-4500");
  }
  if (scores.some((entry) => entry.game === "worldwarp" && entry.score === 5)) {
    won.add("worldwarp-5");
  }
  if (scores.some((entry) => entry.game === "geomoment" && entry.score >= 40)) {
    won.add("geomoment-40");
  }
  if (scores.some((entry) => entry.game === "geomoment" && entry.score >= 45)) {
    won.add("geomoment-45");
  }
  if (scores.some((entry) => entry.game === "geomoment" && entry.score >= 47)) {
    won.add("geomoment-47");
  }
  if (scores.some((entry) => entry.game === "georoute" && entry.score === 0)) {
    won.add("georoute-perfect");
  }
  if (scores.some((entry) => entry.game === "georankle" && entry.score >= 500)) {
    won.add("georankle-world-500");
  }
  if (scores.some((entry) => entry.game === "georankle" && entry.score >= 600)) {
    won.add("georankle-world-600");
  }
  if (scores.some((entry) => entry.game === "georankle" && entry.score >= 700)) {
    won.add("georankle-world-700");
  }
  if (scores.some((entry) => entry.game === "georankle" && entry.score >= 800)) {
    won.add("georankle-world-800");
  }
  if (scores.some((entry) => entry.game === "georankle" && entry.score >= 900)) {
    won.add("georankle-world-900");
  }
  if (scores.some((entry) => entry.game === "georankle-europe" && entry.score >= 800)) {
    won.add("georankle-europe-800");
  }
  if (scores.some((entry) => entry.game === "georankle-europe" && entry.score >= 900)) {
    won.add("georankle-europe-900");
  }
  if (scores.some((entry) => entry.game === "geosize" && entry.score >= 30)) {
    won.add("geosize-30");
  }
  if (scores.some((entry) => entry.game === "geosize" && entry.score >= 40)) {
    won.add("geosize-40");
  }
  if (scores.some((entry) => entry.game === "geodecide" && entry.score === 15)) {
    won.add("geodecide-15");
  }
  if (scores.some((entry) => entry.game === "geodle" && entry.score < 10)) {
    won.add("geodle-10");
  }
  if (scores.some((entry) => entry.game === "geodle" && entry.score < 7)) {
    won.add("geodle-7");
  }
  if (scores.some((entry) => entry.game === "geodle" && entry.score < 5)) {
    won.add("geodle-5");
  }
  if (scores.some((entry) => entry.game === "geodle" && entry.score < 3)) {
    won.add("geodle-3");
  }
  if (scores.some((entry) => entry.game === "mapquiz" && entry.score >= 70)) {
    won.add("mapquiz-70");
  }
  if (scores.some((entry) => entry.game === "mapquiz" && entry.score >= 80)) {
    won.add("mapquiz-80");
  }
  if (scores.some((entry) => entry.game === "mapquiz" && entry.score >= 90)) {
    won.add("mapquiz-90");
  }
  if (scores.some((entry) => entry.game === "mapquiz" && entry.score >= 95)) {
    won.add("mapquiz-95");
  }
  if (scores.some((entry) => entry.game === "mapquiz" && entry.score >= 100)) {
    won.add("mapquiz-100");
  }
  if (scores.some((entry) => entry.game === "accentle" && entry.score >= 7000)) {
    won.add("accentle-7000");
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

  const existing = await Achievement.find({ user: userId }).select("badge");
  const existingBadges = new Set(existing.map(({ badge }) => badge));
  const newlyUnlocked = [...won].filter((badge) => !existingBadges.has(badge));

  await Promise.all(
    [...won].map((badge) =>
      Achievement.updateOne(
        { user: userId, badge },
        { $setOnInsert: { earnedAt: new Date() } },
        { upsert: true }
      )
    )
  );

  return { won: [...won], newlyUnlocked };
}

module.exports = { syncAchievements };

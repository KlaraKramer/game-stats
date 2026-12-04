const Achievement = require("./models/Achievement");
const Score = require("./models/Score");
const { GAMES } = require("./games");
const { BADGES } = require("./achievementCatalog");

function matchesRule(entry, rule) {
  if (entry.game !== rule.game) return false;
  if (rule.op === "gte") return entry.score >= rule.value;
  if (rule.op === "lte") return entry.score <= rule.value;
  if (rule.op === "lt") return entry.score < rule.value;
  return entry.score === rule.value;
}

async function syncAchievements(userId) {
  const scores = await Score.find({ user: userId }).select("game date score neededHelp");
  const eligibleScores = scores.filter((score) => !score.neededHelp);
  const won = new Set();

  const playedGames = new Set(eligibleScores.map((score) => score.game));

  const uniqueDates = [...new Set(eligibleScores.map((score) => score.date))].sort();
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

  for (const badge of BADGES) {
    if (!badge.rule) continue;

    if (badge.rule.type === "play-all-games") {
      if (Object.keys(GAMES).every((game) => playedGames.has(game))) won.add(badge.id);
    } else if (badge.rule.type === "streak") {
      if (longestRun >= badge.rule.value) won.add(badge.id);
    } else if (badge.rule.type === "calendar-date") {
      if (eligibleScores.some((entry) => {
        const match = /^\d{4}-(\d{2})-(\d{2})$/.exec(entry.date);
        return match
          && Number(match[1]) === badge.rule.month
          && Number(match[2]) === badge.rule.day;
      })) won.add(badge.id);
    } else if (eligibleScores.some((entry) => matchesRule(entry, badge.rule))) {
      won.add(badge.id);
    }
  }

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

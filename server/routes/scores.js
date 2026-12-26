const router = require("express").Router();
const Score = require("../models/Score");
const UserEvent = require("../models/UserEvent");
const auth = require("../middleware/auth");
const { GAMES } = require("../games");
const { syncAchievements } = require("../achievements");
const { BADGE_BY_ID } = require("../achievementCatalog");

router.get("/:game", auth, async (req, res) => {
  if (!GAMES[req.params.game]) return res.status(404).json({ error: "Unknown game" });
  const scores = await Score.find({ user: req.user._id, game: req.params.game }).sort("date");
  res.json(scores);
});

router.post("/", auth, async (req, res) => {
  const { game, score, date, neededHelp } = req.body;
  if (!GAMES[game]) return res.status(400).json({ error: "Unknown game" });
  if (typeof score !== "number" || !Number.isFinite(score) || score < 0)
    return res.status(400).json({ error: "Score must be a non-negative number" });
  if (GAMES[game].maxScore !== undefined && score > GAMES[game].maxScore)
    return res.status(400).json({ error: `Score cannot exceed ${GAMES[game].maxScore}` });
  if (neededHelp !== undefined && typeof neededHelp !== "boolean")
    return res.status(400).json({ error: "Needed help must be a boolean" });
  if (neededHelp && !["georoute", "geodle"].includes(game))
    return res.status(400).json({ error: "Needed help is only available for GeoRoute and Geodle" });
  const today = new Date().toISOString().slice(0, 10);
  let day = today;
  if (date !== undefined) {
    if (
      typeof date !== "string" ||
      !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
      Number.isNaN(new Date(`${date}T00:00:00Z`).getTime())
    )
      return res.status(400).json({ error: "Invalid date (expected YYYY-MM-DD)" });
    if (date > today) return res.status(400).json({ error: "Date cannot be in the future" });
    day = date;
  }
  const update = { score };
  if (neededHelp !== undefined) update.neededHelp = neededHelp;
  const priorScores = await Score.find({
    user: req.user._id,
    game,
    date: { $ne: day },
    neededHelp: { $ne: true },
  }).select("score");
  const lowerIsBetter = Boolean(GAMES[game].lowerIsBetter);
  const isHighscore = !neededHelp && (
    priorScores.length === 0 ||
    (lowerIsBetter
      ? score < Math.min(...priorScores.map((entry) => entry.score))
      : score > Math.max(...priorScores.map((entry) => entry.score)))
  );
  const entry = await Score.findOneAndUpdate(
    { user: req.user._id, game, date: day },
    update,
    { new: true, upsert: true, setDefaultsOnInsert: true }
  );
  const { newlyUnlocked } = await syncAchievements(req.user._id);
  const achievedAt = new Date();
  const newHighscore = isHighscore ? { game, score, achievedAt } : null;
  const newlyUnlockedBadges = newlyUnlocked
    .map((id) => BADGE_BY_ID[id])
    .filter(Boolean)
    .map(({ id, title, icon, description, percent }) => ({
      id,
      title,
      icon,
      description,
      ...(percent ? { percent: true } : {}),
    }));
  const newEvents = [
    ...(newHighscore
      ? [{ user: req.user._id, type: "highscore", game, score, achievedAt }]
      : []),
    ...newlyUnlockedBadges.map(({ title, icon }) => ({
      user: req.user._id,
      type: "achievement",
      title,
      icon,
      achievedAt,
    })),
  ];
  if (newEvents.length > 0) await UserEvent.insertMany(newEvents);

  res.json({
    ...entry.toObject(),
    newlyUnlocked,
    newlyUnlockedBadges,
    newHighscore,
  });
});

module.exports = router;

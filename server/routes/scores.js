const router = require("express").Router();
const Score = require("../models/Score");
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
  const { game, score, date } = req.body;
  if (!GAMES[game]) return res.status(400).json({ error: "Unknown game" });
  if (typeof score !== "number" || !Number.isFinite(score) || score < 0)
    return res.status(400).json({ error: "Score must be a non-negative number" });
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
  const entry = await Score.findOneAndUpdate(
    { user: req.user._id, game, date: day },
    { score },
    { new: true, upsert: true, setDefaultsOnInsert: true }
  );
  const { newlyUnlocked } = await syncAchievements(req.user._id);
  res.json({
    ...entry.toObject(),
    newlyUnlocked,
    newlyUnlockedBadges: newlyUnlocked
      .map((id) => BADGE_BY_ID[id])
      .filter(Boolean)
      .map(({ id, title, icon, description, percent }) => ({
        id,
        title,
        icon,
        description,
        ...(percent ? { percent: true } : {}),
      })),
  });
});

module.exports = router;

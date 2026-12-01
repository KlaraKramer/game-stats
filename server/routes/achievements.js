const router = require("express").Router();
const Achievement = require("../models/Achievement");
const auth = require("../middleware/auth");
const { syncAchievements } = require("../achievements");

router.get("/", auth, async (req, res) => {
  await syncAchievements(req.user._id);
  const earned = await Achievement.find({ user: req.user._id }).select("badge earnedAt");
  res.json({ achievements: earned.map(({ badge, earnedAt }) => ({ badge, earnedAt })) });
});

module.exports = router;

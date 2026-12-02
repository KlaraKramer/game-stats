const router = require("express").Router();
const Achievement = require("../models/Achievement");
const auth = require("../middleware/auth");
const { syncAchievements } = require("../achievements");
const { BADGES, SECTIONS } = require("../achievementCatalog");

const PUBLIC_BADGES = BADGES.map(({ id, title, icon, description, percent }) => ({
  id,
  title,
  icon,
  description,
  ...(percent ? { percent: true } : {}),
}));

router.get("/", auth, async (req, res) => {
  await syncAchievements(req.user._id);
  const earned = await Achievement.find({ user: req.user._id }).select("badge earnedAt");
  res.json({
    achievements: earned.map(({ badge, earnedAt }) => ({ badge, earnedAt })),
    badges: PUBLIC_BADGES,
    sections: SECTIONS,
  });
});

module.exports = router;

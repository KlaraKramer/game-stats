const router = require("express").Router();
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const auth = require("../middleware/auth");

const signToken = (id) => jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: "7d" });
const publicUser = (u) => ({
  id: u._id.toString(),
  username: u.username,
  createdAt: u.createdAt || null,
  pushPromptShown: Boolean(u.pushPromptShownAt),
  profileFeatureAnnouncementShown: Boolean(u.profileFeatureAnnouncementShownAt),
  usStatesAnnouncementShown: Boolean(u.usStatesAnnouncementShownAt),
});

router.post("/signup", async (req, res) => {
  try {
    const { username, password } = req.body;
    if (!username || typeof username !== "string" || username.trim().length < 3)
      return res.status(400).json({ error: "Username must be at least 3 characters" });
    if (!password || typeof password !== "string" || password.length < 4)
      return res.status(400).json({ error: "Password must be at least 4 characters" });
    if (await User.exists({ username: username.toLowerCase().trim() }))
      return res.status(409).json({ error: "Username already taken" });
    const user = await User.create({ username, password });
    res.status(201).json({ token: signToken(user._id), user: publicUser(user) });
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

router.post("/login", async (req, res) => {
  try {
    const { username, password } = req.body;
    const user = await User.findOne({ username: (username || "").toLowerCase().trim() }).select("+password");
    if (!user || !(await user.comparePassword(password || "")))
      return res.status(401).json({ error: "Invalid username or password" });
    res.json({ token: signToken(user._id), user: publicUser(user) });
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

router.get("/me", auth, (req, res) => {
  res.json({ user: publicUser(req.user) });
});

router.post("/push-prompt-shown", auth, async (req, res) => {
  if (!req.user.pushPromptShownAt) {
    req.user.pushPromptShownAt = new Date();
    await req.user.save();
  }
  res.json({ pushPromptShown: true });
});

router.post("/profile-feature-announcement-shown", auth, async (req, res) => {
  if (!req.user.profileFeatureAnnouncementShownAt) {
    req.user.profileFeatureAnnouncementShownAt = new Date();
    await req.user.save();
  }
  res.json({ profileFeatureAnnouncementShown: true });
});

router.post("/us-states-announcement-shown", auth, async (req, res) => {
  if (!req.user.usStatesAnnouncementShownAt) {
    req.user.usStatesAnnouncementShownAt = new Date();
    await req.user.save();
  }
  res.json({ usStatesAnnouncementShown: true });
});

module.exports = router;

const router = require("express").Router();
const PushSubscription = require("../models/PushSubscription");
const auth = require("../middleware/auth");

router.get("/public-key", (req, res) => {
  const publicKey = process.env.VAPID_PUBLIC_KEY;
  if (!publicKey) return res.status(503).json({ error: "Push notifications are not configured" });
  res.json({ publicKey });
});

router.post("/subscriptions", auth, async (req, res) => {
  const { endpoint, expirationTime = null, keys } = req.body;
  if (
    typeof endpoint !== "string" ||
    !endpoint.startsWith("https://") ||
    !keys ||
    typeof keys.p256dh !== "string" ||
    typeof keys.auth !== "string"
  ) {
    return res.status(400).json({ error: "Invalid push subscription" });
  }
  if (!process.env.VAPID_PUBLIC_KEY || !process.env.VAPID_PRIVATE_KEY || !process.env.VAPID_SUBJECT) {
    return res.status(503).json({ error: "Push notifications are not configured" });
  }

  await PushSubscription.deleteMany({ endpoint, user: { $ne: req.user._id } });
  await PushSubscription.findOneAndUpdate(
    { endpoint },
    { user: req.user._id, endpoint, expirationTime, keys },
    { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true }
  );
  res.status(204).end();
});

router.delete("/subscriptions", auth, async (req, res) => {
  const { endpoint } = req.body;
  if (typeof endpoint !== "string") return res.status(400).json({ error: "Invalid push endpoint" });
  await PushSubscription.deleteOne({ user: req.user._id, endpoint });
  res.status(204).end();
});

module.exports = router;

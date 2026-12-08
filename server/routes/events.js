const router = require("express").Router();
const UserEvent = require("../models/UserEvent");
const auth = require("../middleware/auth");

router.get("/", auth, async (req, res) => {
  const events = await UserEvent.find({ user: req.user._id })
    .sort({ achievedAt: -1, _id: -1 })
    .lean();
  res.json(events);
});

module.exports = router;

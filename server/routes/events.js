const router = require("express").Router();
const UserEvent = require("../models/UserEvent");
const UserFriend = require("../models/UserFriend");
const auth = require("../middleware/auth");

router.get("/friends", auth, async (req, res) => {
  const friendships = await UserFriend.find({ user: req.user._id }).select("friend").lean();
  const friendIds = friendships.map(({ friend }) => friend);
  if (friendIds.length === 0) return res.json([]);

  const events = await UserEvent.find({ user: { $in: friendIds } })
    .sort({ achievedAt: -1, _id: -1 })
    .populate("user", "username")
    .lean();
  res.json(
    events
      .filter(({ user }) => user)
      .map(({ user, ...event }) => ({
        ...event,
        friendId: user._id.toString(),
        username: user.username,
      }))
  );
});

router.get("/", auth, async (req, res) => {
  const events = await UserEvent.find({ user: req.user._id })
    .sort({ achievedAt: -1, _id: -1 })
    .lean();
  res.json(events);
});

module.exports = router;

const router = require("express").Router();
const UserFriend = require("../models/UserFriend");
const auth = require("../middleware/auth");

router.get("/", auth, async (req, res) => {
  const friendships = await UserFriend.find({ user: req.user._id })
    .sort({ createdAt: -1, _id: -1 })
    .populate("friend", "username")
    .lean();
  res.json(
    friendships
      .filter(({ friend }) => friend)
      .map(({ friend }) => ({ id: friend._id, username: friend.username }))
  );
});

module.exports = router;

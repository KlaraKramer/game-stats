const router = require("express").Router();
const mongoose = require("mongoose");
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
      .map(({ friend, createdAt }) => ({
        id: friend._id,
        username: friend.username,
        createdAt,
      }))
  );
});

router.delete("/:friendId", auth, async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.friendId)) {
    return res.status(400).json({ error: "Invalid friend" });
  }

  const result = await UserFriend.deleteMany({
    $or: [
      { user: req.user._id, friend: req.params.friendId },
      { user: req.params.friendId, friend: req.user._id },
    ],
  });
  if (result.deletedCount === 0) return res.status(404).json({ error: "Friend not found" });
  res.status(204).end();
});

module.exports = router;

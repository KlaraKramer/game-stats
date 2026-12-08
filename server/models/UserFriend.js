const mongoose = require("mongoose");

const userFriendSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  friend: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  createdAt: { type: Date, required: true, default: Date.now },
});

userFriendSchema.index({ user: 1, friend: 1 }, { unique: true });

module.exports = mongoose.model("UserFriend", userFriendSchema);

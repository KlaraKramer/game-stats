const mongoose = require("mongoose");
const { BADGES } = require("../achievementCatalog");

const achievementSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  badge: {
    type: String,
    required: true,
    enum: BADGES.map((badge) => badge.id),
  },
  earnedAt: { type: Date, required: true, default: Date.now },
});

achievementSchema.index({ user: 1, badge: 1 }, { unique: true });

module.exports = mongoose.model("Achievement", achievementSchema);

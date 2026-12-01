const mongoose = require("mongoose");

const achievementSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  badge: {
    type: String,
    required: true,
    enum: [
      "play-each-game",
      "7-day-streak",
      "30-day-streak",
      "chronophoto-3000",
      "geopaint-45",
      "wordle-2-rows",
      "wordle-3-rows",
      "extraplot-3000",
    ],
  },
  earnedAt: { type: Date, required: true, default: Date.now },
});

achievementSchema.index({ user: 1, badge: 1 }, { unique: true });

module.exports = mongoose.model("Achievement", achievementSchema);

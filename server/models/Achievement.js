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
      "worldwarp-5",
      "geomoment-40",
      "georoute-perfect",
      "georankle-world-500",
      "georankle-europe-800",
      "geosize-30",
      "geosize-40",
      "geodecide-15",
      "geodle-10",
      "geodle-7",
      "geodle-5",
      "geodle-3",
    ],
  },
  earnedAt: { type: Date, required: true, default: Date.now },
});

achievementSchema.index({ user: 1, badge: 1 }, { unique: true });

module.exports = mongoose.model("Achievement", achievementSchema);

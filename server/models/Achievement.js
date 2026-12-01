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
      "chronophoto-4000",
      "chronophoto-perfect",
      "accentle-7000",
      "geopaint-45",
      "geopaint-47",
      "geopaint-49",
      "geopaint-perfect",
      "wordle-2-rows",
      "wordle-3-rows",
      "wordle-4-rows",
      "wordle-1-try",
      "extraplot-3000",
      "extraplot-4000",
      "extraplot-4500",
      "worldwarp-5",
      "geomoment-40",
      "geomoment-45",
      "geomoment-47",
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
      "mapquiz-70",
      "mapquiz-80",
      "mapquiz-90",
      "mapquiz-95",
      "mapquiz-100",
    ],
  },
  earnedAt: { type: Date, required: true, default: Date.now },
});

achievementSchema.index({ user: 1, badge: 1 }, { unique: true });

module.exports = mongoose.model("Achievement", achievementSchema);

const mongoose = require("mongoose");

const scoreSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  game: {
    type: String,
    required: true,
    enum: ["geopaint", "chronophoto", "wordle", "extraplot", "worldwarp", "geomoment", "georoute", "georankle", "georankle-europe", "geosize", "geodecide", "geodle", "mapquiz", "accentle", "flagquiz", "guesscapital", "us-states"],
  },
  date: { type: String, required: true },
  score: { type: Number, required: true, min: 0 },
  neededHelp: { type: Boolean, default: false },
});

scoreSchema.index({ user: 1, game: 1, date: 1 }, { unique: true });

module.exports = mongoose.model("Score", scoreSchema);

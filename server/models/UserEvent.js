const mongoose = require("mongoose");

const userEventSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  type: { type: String, enum: ["highscore", "achievement"], required: true },
  game: { type: String },
  score: { type: Number },
  title: { type: String },
  icon: { type: String },
  achievedAt: { type: Date, required: true, default: Date.now },
});

userEventSchema.index({ user: 1, achievedAt: -1 });

module.exports = mongoose.model("UserEvent", userEventSchema);

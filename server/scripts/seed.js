require("dotenv").config();
const mongoose = require("mongoose");
const User = require("../models/User");
const Score = require("../models/Score");

const RANGES = {
  geopaint: [55, 95],
  chronophoto: [30, 80],
  wordle: [0, 6],
  extraplot: [20, 70],
};

async function main() {
  await mongoose.connect(process.env.MONGODB_URI);
  let user = await User.findOne({ username: "demo" });
  if (!user) user = await User.create({ username: "demo", password: "demo1234" });

  await Score.deleteMany({ user: user._id });

  const docs = [];
  for (const [game, [min, max]] of Object.entries(RANGES)) {
    for (let i = 13; i >= 0; i--) {
      const date = new Date(Date.now() - i * 86400000).toISOString().slice(0, 10);
      docs.push({
        user: user._id,
        game,
        date,
        score: Math.floor(Math.random() * (max - min + 1)) + min,
      });
    }
  }
  await Score.insertMany(docs);
  console.log(`Seeded ${docs.length} scores for user "demo" (password: demo1234)`);
  await mongoose.disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

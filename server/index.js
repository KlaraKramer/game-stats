require("dotenv").config();
const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const authRoutes = require("./routes/auth");
const scoreRoutes = require("./routes/scores");
const achievementRoutes = require("./routes/achievements");
const eventRoutes = require("./routes/events");
const friendRoutes = require("./routes/friends");
const comparisonRoutes = require("./routes/comparisons");
const pushRoutes = require("./routes/push");

const app = express();

app.use(express.json());
app.use(cors());

app.get("/api/health", (req, res) => res.json({ ok: true }));
app.use("/api/auth", authRoutes);
app.use("/api/scores", scoreRoutes);
app.use("/api/achievements", achievementRoutes);
app.use("/api/events", eventRoutes);
app.use("/api/friends", friendRoutes);
app.use("/api/comparisons", comparisonRoutes);
app.use("/api/push", pushRoutes);

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: "Server error" });
});

const PORT = process.env.PORT || 5000;

mongoose
  .connect(process.env.MONGODB_URI)
  .then(() => {
    console.log("MongoDB connected");
    app.listen(PORT, () => console.log(`Server listening on port ${PORT}`));
  })
  .catch((err) => {
    console.error("MongoDB connection failed:", err.message);
    process.exit(1);
  });

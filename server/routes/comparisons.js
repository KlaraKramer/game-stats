const router = require("express").Router();
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const User = require("../models/User");
const Score = require("../models/Score");
const auth = require("../middleware/auth");

const connections = new Map();
const invitations = new Map();
const comparisons = new Map();

function sendToUser(userId, event) {
  const responses = connections.get(userId);
  if (!responses) return;
  for (const res of responses) {
    res.write(`data: ${JSON.stringify(event)}\n\n`);
  }
}

router.get("/stream", async (req, res) => {
  try {
    const token = req.query.token;
    if (!token) return res.status(401).end();
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(payload.id);
    if (!user) return res.status(401).end();

    res.status(200);
    res.set({
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    });
    res.flushHeaders();

    const userId = user._id.toString();
    const existing = connections.get(userId) || new Set();
    existing.add(res);
    connections.set(userId, existing);

    res.write(`data: ${JSON.stringify({ type: "connected" })}\n\n`);
    const heartbeat = setInterval(() => res.write(": heartbeat\n\n"), 25000);

    req.on("close", () => {
      clearInterval(heartbeat);
      existing.delete(res);
      if (existing.size === 0) connections.delete(userId);
    });
  } catch {
    res.status(401).end();
  }
});

router.post("/request", auth, async (req, res) => {
  const username = String(req.body.username || "").trim().toLowerCase();
  if (!username) return res.status(400).json({ error: "Enter a username" });

  const recipient = await User.findOne({ username });
  if (!recipient) return res.status(404).json({ error: "User not found" });

  const requesterId = req.user._id.toString();
  const recipientId = recipient._id.toString();
  if (requesterId === recipientId) return res.status(400).json({ error: "You cannot compare with yourself" });

  const invitationId = crypto.randomBytes(12).toString("hex");
  const invitation = {
    id: invitationId,
    requesterId,
    recipientId,
    requesterName: req.user.username,
    recipientName: recipient.username,
  };
  invitations.set(invitationId, invitation);

  sendToUser(recipientId, {
    type: "comparison-request",
    invitationId,
    requesterName: req.user.username,
  });

  res.status(201).json({ invitationId, recipientName: recipient.username });
});

router.post("/accept/:invitationId", auth, (req, res) => {
  const invitation = invitations.get(req.params.invitationId);
  if (!invitation) return res.status(404).json({ error: "Invitation not found or expired" });
  if (invitation.recipientId !== req.user._id.toString()) return res.status(403).json({ error: "Not authorized" });

  comparisons.set(invitation.id, {
    id: invitation.id,
    usernames: [invitation.requesterName, invitation.recipientName],
  });
  const event = {
    type: "comparison-accepted",
    invitationId: invitation.id,
    usernames: [invitation.requesterName, invitation.recipientName],
  };
  sendToUser(invitation.requesterId, event);
  sendToUser(invitation.recipientId, event);
  invitations.delete(invitation.id);

  setTimeout(() => comparisons.delete(invitation.id), 60 * 60 * 1000);
  res.json(event);
});

router.post("/reject/:invitationId", auth, (req, res) => {
  const invitation = invitations.get(req.params.invitationId);
  if (!invitation) return res.status(404).json({ error: "Invitation not found or expired" });
  if (invitation.recipientId !== req.user._id.toString()) return res.status(403).json({ error: "Not authorized" });

  sendToUser(invitation.requesterId, {
    type: "comparison-rejected",
    invitationId: invitation.id,
    recipientName: invitation.recipientName,
  });
  invitations.delete(invitation.id);
  res.json({ rejected: true });
});

router.get("/:invitationId", auth, async (req, res) => {
  const comparison = comparisons.get(req.params.invitationId);
  if (!comparison) return res.status(404).json({ error: "Comparison not found or expired" });
  res.json(comparison);
});

router.get("/:invitationId/today", auth, async (req, res) => {
  const comparison = comparisons.get(req.params.invitationId);
  if (!comparison) return res.status(404).json({ error: "Comparison not found or expired" });

  const participants = await User.find({ username: { $in: comparison.usernames } });
  const participantIds = participants.map((participant) => participant._id.toString());
  if (!participantIds.includes(req.user._id.toString())) {
    return res.status(403).json({ error: "Not authorized" });
  }

  const today = new Date().toISOString().slice(0, 10);
  const scores = await Score.find({
    user: { $in: participants.map((participant) => participant._id) },
    date: today,
  }).lean();

  const scoresByUsername = Object.fromEntries(comparison.usernames.map((username) => [username, {}]));
  for (const score of scores) {
    const participant = participants.find((item) => item._id.toString() === score.user.toString());
    if (participant) {
      scoresByUsername[participant.username][score.game] = {
        score: score.score,
        neededHelp: Boolean(score.neededHelp),
      };
    }
  }

  res.json({ date: today, scores: scoresByUsername });
});

router.get("/:invitationId/highscores", auth, async (req, res) => {
  const comparison = comparisons.get(req.params.invitationId);
  if (!comparison) return res.status(404).json({ error: "Comparison not found or expired" });

  const participants = await User.find({ username: { $in: comparison.usernames } });
  const participantIds = participants.map((participant) => participant._id.toString());
  if (!participantIds.includes(req.user._id.toString())) {
    return res.status(403).json({ error: "Not authorized" });
  }

  const scores = await Score.find({
    user: { $in: participants.map((participant) => participant._id) },
  }).sort({ date: 1 }).lean();

  const GAMES = {
    georoute: { lowerIsBetter: true },
    geodle: { lowerIsBetter: true },
  };
  const highscoresByUsername = Object.fromEntries(comparison.usernames.map((username) => [username, {}]));

  for (const score of scores) {
    if (score.neededHelp) continue;
    const participant = participants.find((item) => item._id.toString() === score.user.toString());
    if (!participant) continue;

    const userScores = highscoresByUsername[participant.username];
    const current = userScores[score.game];
    const lowerIsBetter = GAMES[score.game]?.lowerIsBetter === true;
    if (!current || (lowerIsBetter ? score.score < current.score : score.score > current.score)) {
      userScores[score.game] = { score: score.score, date: score.date };
    }
  }

  res.json({ highscores: highscoresByUsername });
});

module.exports = router;

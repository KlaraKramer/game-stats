const router = require("express").Router();
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const User = require("../models/User");
const Score = require("../models/Score");
const ComparisonInvitation = require("../models/ComparisonInvitation");
const UserFriend = require("../models/UserFriend");
const { sendPushToUser } = require("../push");
const auth = require("../middleware/auth");

const connections = new Map();
const visibleSessions = new Map();

async function findAcceptedComparison(invitationId) {
  const invitation = await ComparisonInvitation.findOne({
    id: invitationId,
    status: "accepted",
    expiresAt: { $gt: new Date() },
  }).select("id requester recipient requesterName recipientName");
  if (!invitation) return null;
  return {
    id: invitation.id,
    requesterId: invitation.requester.toString(),
    recipientId: invitation.recipient.toString(),
    usernames: [invitation.requesterName, invitation.recipientName],
  };
}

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
    const sessionId = String(req.query.sessionId || "");
    const existing = connections.get(userId) || new Set();
    existing.add(res);
    connections.set(userId, existing);
    if (sessionId) {
      const sessions = visibleSessions.get(userId) || new Map();
      sessions.set(sessionId, { visible: req.query.visible === "true", response: res });
      visibleSessions.set(userId, sessions);
    }

    res.write(`data: ${JSON.stringify({ type: "connected" })}\n\n`);
    const heartbeat = setInterval(() => res.write(": heartbeat\n\n"), 25000);

    req.on("close", () => {
      clearInterval(heartbeat);
      existing.delete(res);
      if (existing.size === 0) connections.delete(userId);
      if (sessionId) {
        const sessions = visibleSessions.get(userId);
        if (sessions?.get(sessionId)?.response === res) sessions.delete(sessionId);
        if (sessions?.size === 0) visibleSessions.delete(userId);
      }
    });
  } catch {
    res.status(401).end();
  }
});

router.post("/presence", auth, (req, res) => {
  const { sessionId, visible } = req.body;
  if (typeof sessionId !== "string" || !/^[a-z0-9-]{8,64}$/i.test(sessionId) || typeof visible !== "boolean") {
    return res.status(400).json({ error: "Invalid presence update" });
  }
  const userId = req.user._id.toString();
  const sessions = visibleSessions.get(userId) || new Map();
  const currentSession = sessions.get(sessionId);
  sessions.set(sessionId, { visible, response: currentSession?.response });
  visibleSessions.set(userId, sessions);
  res.status(204).end();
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
  const expiresAt = new Date(Date.now() + 60 * 60 * 1000);
  await ComparisonInvitation.create({
    id: invitationId,
    requester: req.user._id,
    recipient: recipient._id,
    requesterName: req.user.username,
    recipientName: recipient.username,
    expiresAt,
  });

  const event = {
    type: "comparison-request",
    invitationId,
    requesterName: req.user.username,
  };
  const recipientIsVisible = Boolean(connections.get(recipientId)?.size)
    && [...(visibleSessions.get(recipientId)?.values() || [])].some((session) => session.visible);
  if (recipientIsVisible) {
    sendToUser(recipientId, event);
  } else {
    try {
      await sendPushToUser(recipientId, event);
    } catch (error) {
      await ComparisonInvitation.deleteOne({ id: invitationId, status: "pending" });
      console.error("Could not send comparison push notification:", error);
      return res.status(503).json({ error: "Could not send push notification. Please try again later." });
    }
  }

  res.status(201).json({ invitationId, recipientName: recipient.username });
});

router.get("/status/:invitationId", auth, async (req, res) => {
  const invitation = await ComparisonInvitation.findOne({ id: req.params.invitationId });
  if (!invitation || invitation.requester.toString() !== req.user._id.toString()) {
    return res.status(404).json({ error: "Invitation not found" });
  }
  if (invitation.expiresAt <= new Date() && invitation.status === "pending") {
    return res.json({ status: "expired" });
  }
  res.json({
    status: invitation.status,
    invitationId: invitation.id,
    usernames: invitation.status === "accepted"
      ? [invitation.requesterName, invitation.recipientName]
      : undefined,
    recipientName: invitation.recipientName,
  });
});

router.get("/pending/:invitationId", auth, async (req, res) => {
  const invitation = await ComparisonInvitation.findOne({
    id: req.params.invitationId,
    recipient: req.user._id,
    status: "pending",
    expiresAt: { $gt: new Date() },
  }).select("id requesterName");
  if (!invitation) return res.status(404).json({ error: "Invitation not found or expired" });
  res.json({ invitationId: invitation.id, requesterName: invitation.requesterName });
});

router.post("/accept/:invitationId", auth, async (req, res) => {
  const invitation = await ComparisonInvitation.findOne({ id: req.params.invitationId });
  if (!invitation || invitation.status !== "pending" || invitation.expiresAt <= new Date()) {
    return res.status(404).json({ error: "Invitation not found or expired" });
  }
  if (invitation.recipient.toString() !== req.user._id.toString()) {
    return res.status(403).json({ error: "Not authorized" });
  }
  const acceptedInvitation = await ComparisonInvitation.findOneAndUpdate(
    { _id: invitation._id, status: "pending", expiresAt: { $gt: new Date() } },
    { $set: { status: "accepted" } },
    { new: true }
  );
  if (!acceptedInvitation) return res.status(404).json({ error: "Invitation not found or expired" });

  const acceptedAt = new Date();
  await UserFriend.bulkWrite([
    {
      updateOne: {
        filter: { user: acceptedInvitation.requester, friend: acceptedInvitation.recipient },
        update: { $setOnInsert: { createdAt: acceptedAt } },
        upsert: true,
      },
    },
    {
      updateOne: {
        filter: { user: acceptedInvitation.recipient, friend: acceptedInvitation.requester },
        update: { $setOnInsert: { createdAt: acceptedAt } },
        upsert: true,
      },
    },
  ]);

  const event = {
    type: "comparison-accepted",
    invitationId: acceptedInvitation.id,
    usernames: [acceptedInvitation.requesterName, acceptedInvitation.recipientName],
  };
  sendToUser(acceptedInvitation.requester.toString(), event);
  sendToUser(acceptedInvitation.recipient.toString(), event);

  res.json(event);
});

router.post("/reject/:invitationId", auth, async (req, res) => {
  const invitation = await ComparisonInvitation.findOne({ id: req.params.invitationId });
  if (!invitation || invitation.status !== "pending" || invitation.expiresAt <= new Date()) {
    return res.status(404).json({ error: "Invitation not found or expired" });
  }
  if (invitation.recipient.toString() !== req.user._id.toString()) {
    return res.status(403).json({ error: "Not authorized" });
  }
  const rejectedInvitation = await ComparisonInvitation.findOneAndUpdate(
    { _id: invitation._id, status: "pending", expiresAt: { $gt: new Date() } },
    { $set: { status: "rejected" } },
    { new: true }
  );
  if (!rejectedInvitation) return res.status(404).json({ error: "Invitation not found or expired" });

  sendToUser(rejectedInvitation.requester.toString(), {
    type: "comparison-rejected",
    invitationId: rejectedInvitation.id,
    recipientName: rejectedInvitation.recipientName,
  });
  res.json({ rejected: true });
});

router.get("/:invitationId", auth, async (req, res) => {
  const comparison = await findAcceptedComparison(req.params.invitationId);
  if (!comparison) return res.status(404).json({ error: "Comparison not found or expired" });
  if (![comparison.requesterId, comparison.recipientId].includes(req.user._id.toString())) {
    return res.status(403).json({ error: "Not authorized" });
  }
  res.json({ id: comparison.id, usernames: comparison.usernames });
});

router.get("/:invitationId/today", auth, async (req, res) => {
  const comparison = await findAcceptedComparison(req.params.invitationId);
  if (!comparison) return res.status(404).json({ error: "Comparison not found or expired" });
  if (![comparison.requesterId, comparison.recipientId].includes(req.user._id.toString())) {
    return res.status(403).json({ error: "Not authorized" });
  }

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
  const comparison = await findAcceptedComparison(req.params.invitationId);
  if (!comparison) return res.status(404).json({ error: "Comparison not found or expired" });
  if (![comparison.requesterId, comparison.recipientId].includes(req.user._id.toString())) {
    return res.status(403).json({ error: "Not authorized" });
  }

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

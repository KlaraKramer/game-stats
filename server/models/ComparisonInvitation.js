const mongoose = require("mongoose");

const comparisonInvitationSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  requester: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  recipient: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  requesterName: { type: String, required: true },
  recipientName: { type: String, required: true },
  status: { type: String, enum: ["pending", "accepted", "rejected"], default: "pending" },
  expiresAt: { type: Date, required: true },
});

comparisonInvitationSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

module.exports = mongoose.model("ComparisonInvitation", comparisonInvitationSchema);

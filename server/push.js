const webpush = require("web-push");
const PushSubscription = require("./models/PushSubscription");

let vapidConfigured = false;

function configureVapid() {
  const { VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT } = process.env;
  if (!VAPID_PUBLIC_KEY || !VAPID_PRIVATE_KEY || !VAPID_SUBJECT) {
    throw new Error("Push notification VAPID settings are missing");
  }
  if (!vapidConfigured) {
    webpush.setVapidDetails(VAPID_SUBJECT, VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY);
    vapidConfigured = true;
  }
}

async function sendPushToUser(userId, payload) {
  const subscriptions = await PushSubscription.find({ user: userId });
  if (subscriptions.length === 0) return 0;

  configureVapid();
  const results = await Promise.all(subscriptions.map(async (storedSubscription) => {
    try {
      await webpush.sendNotification(
        {
          endpoint: storedSubscription.endpoint,
          expirationTime: storedSubscription.expirationTime,
          keys: storedSubscription.keys,
        },
        JSON.stringify(payload),
        { TTL: 60 * 60 }
      );
      return { sent: true };
    } catch (error) {
      if (error.statusCode === 404 || error.statusCode === 410) {
        await storedSubscription.deleteOne();
        return { sent: false };
      }
      return { sent: false, error };
    }
  }));

  const sentCount = results.filter((result) => result.sent).length;
  const failures = results.filter((result) => result.error);
  failures.forEach(({ error }) => console.error("Push delivery failed:", error));
  if (sentCount === 0 && failures.length > 0) throw failures[0].error;
  return sentCount;
}

module.exports = { sendPushToUser };

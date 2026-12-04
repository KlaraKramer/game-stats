self.addEventListener("push", (event) => {
  let payload = {};
  try {
    payload = event.data ? event.data.json() : {};
  } catch {
    return;
  }
  if (payload.type !== "comparison-request" || !payload.invitationId || !payload.requesterName) return;

  event.waitUntil(self.registration.showNotification("GameStats", {
    body: `${payload.requesterName} wants to compare with you`,
    icon: "/game-stats-icon.png",
    data: { invitationId: payload.invitationId },
  }));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const invitationId = event.notification.data?.invitationId;
  if (!invitationId) return;

  event.waitUntil((async () => {
    const targetUrl = new URL(`/?comparisonRequest=${encodeURIComponent(invitationId)}`, self.location.origin);
    const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    const appWindow = windows.find((client) => new URL(client.url).origin === self.location.origin);
    if (appWindow) {
      await appWindow.focus();
      appWindow.postMessage({ type: "comparison-notification-click", invitationId });
    } else {
      await self.clients.openWindow(targetUrl.href);
    }
  })());
});

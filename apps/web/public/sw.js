// 덕킵 서비스 워커: 웹 알림만 맡는다(페이지를 저장해 두지 않는다 — 늘 최신 화면을 받도록).
// 알림 내용: { title, body, url, tag } (apps/web/src/lib/push-config.ts의 PushPayload)

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = { body: event.data ? event.data.text() : "" };
  }
  const title = data.title || "덕킵";
  event.waitUntil(
    self.registration.showNotification(title, {
      body: data.body || "",
      icon: "/icon-192.png",
      // 상태 표시줄의 작은 아이콘: 안드로이드는 모양(투명도)만 쓰므로 흰 오리 D만 남긴 그림
      badge: "/badge-96.png",
      tag: data.tag,
      data: { url: data.url || "/" },
    }),
  );
});

// 알림을 누르면 그 페이지로. 덕킵이 이미 열려 있으면 그 창에서 연다
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const path = (event.notification.data && event.notification.data.url) || "/";
  const target = new URL(path, self.location.origin).href;
  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      for (const client of windows) {
        if (new URL(client.url).origin === self.location.origin && "focus" in client) {
          await client.focus();
          if ("navigate" in client) await client.navigate(target);
          return;
        }
      }
      await self.clients.openWindow(target);
    })(),
  );
});

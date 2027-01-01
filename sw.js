// لا نخزن أي صفحة أو بيانات: الموقع يأتي دائما من الإنترنت، ونعرض رسالة فقط عند انقطاعه.
const OFFLINE = '<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>صلاحكو</title><body style="background:#0a1628;color:#f4f7fc;font-family:system-ui;text-align:center;padding:60px 20px"><h1>مفيش إنترنت</h1><p>اتأكد من الاتصال وحاول تاني.</p><p><a style="color:#f5c518" href="./">إعادة المحاولة</a></p><p><a style="color:#f5c518" href="tel:01202028263">اتصل بصلاحكو</a></p>';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  if (e.request.mode !== 'navigate') return;
  e.respondWith(fetch(e.request).catch(() => new Response(OFFLINE, { headers: { 'Content-Type': 'text/html; charset=utf-8' } })));
});

// Deliberately avoid caching operational data, maps, evidence, tokens or mutations.
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET' || event.request.mode !== 'navigate') return;
  event.respondWith(fetch(event.request).catch(() => new Response(
    '<!doctype html><html lang="en"><meta name="viewport" content="width=device-width,initial-scale=1"><title>SardiSaathi offline</title><main style="margin:10%;font:18px system-ui;color:#172643"><h1>You are offline</h1><p>SardiSaathi needs a connection to check requests, weather and shelter availability. No updates were sent.</p><a href="/">Try again</a></main></html>',
    {headers:{'Content-Type':'text/html;charset=utf-8','Cache-Control':'no-store'}}
  )));
});

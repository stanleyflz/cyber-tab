// Pre-paint cached wallpaper onto <body> before the main React bundle executes,
// eliminating the dark flash on browser toolbar refresh or new tab open (MV3-safe external script).
(function () {
  try {
    var raw = window.localStorage.getItem('cybertab:last-wallpaper-v1');
    if (!raw) return;
    var parsed = JSON.parse(raw);
    if (!parsed || typeof parsed.src !== 'string') return;
    if (!/^https?:\/\//i.test(parsed.src)) return;
    var safeUrl = parsed.src.replace(/["'()\\\r\n]/g, '');
    if (!safeUrl) return;
    var s = document.body.style;
    s.backgroundImage = 'url("' + safeUrl + '")';
    s.backgroundSize = 'cover';
    s.backgroundPosition = 'center';
    s.backgroundAttachment = 'fixed';
  } catch (_) {
    // Ignore storage or JSON errors
  }
})();

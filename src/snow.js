// Decorative falling snow for the Christmas season. Purely cosmetic:
// CSS-only animation (transform/opacity), no loop, no layout reads.
(function () {
  'use strict';
  var SNOW_UNTIL = '2027-01-10';
  var root = document.documentElement;
  if (root.dataset.snow === 'off') return;
  var now = new Date();
  var today = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0') + '-' + String(now.getDate()).padStart(2, '0');
  if (today > SNOW_UNTIL) return;
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  var GLYPHS = ['❄', '❅', '•'];
  function rnd(min, max) {
    return min + Math.random() * (max - min);
  }

  function start() {
    if (document.querySelector('.snow')) return;
    var count = window.innerWidth < 600 ? 14 : 26;
    var layer = document.createElement('div');
    layer.className = 'snow';
    layer.setAttribute('aria-hidden', 'true');
    for (var i = 0; i < count; i++) {
      var f = document.createElement('span');
      var dur = rnd(9, 18);
      f.className = 'snow-flake';
      f.textContent = GLYPHS[i % GLYPHS.length];
      f.style.left = rnd(0, 100).toFixed(1) + '%';
      f.style.fontSize = Math.round(rnd(10, 22)) + 'px';
      f.style.opacity = rnd(0.35, 0.8).toFixed(2);
      f.style.animationDuration = dur.toFixed(1) + 's';
      f.style.animationDelay = '-' + rnd(0, dur).toFixed(1) + 's';
      f.style.setProperty('--sway', Math.round(rnd(12, 40)) * (i % 2 ? 1 : -1) + 'px');
      layer.appendChild(f);
    }
    document.body.appendChild(layer);
    document.addEventListener('visibilitychange', function () {
      layer.classList.toggle('is-paused', document.hidden);
    });
  }

  if (document.readyState === 'complete') start();
  else window.addEventListener('load', start, { once: true });
})();

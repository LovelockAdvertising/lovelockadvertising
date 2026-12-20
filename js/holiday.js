/* Christmas layer: scatters snowflakes in the homepage hero.
   Only runs when <html> has the "xmas" class (1 Dec to 6 Jan). */
(function () {
  if (!document.documentElement.classList.contains('xmas')) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var box = document.querySelector('.xmas-snow');
  if (!box) return;
  var count = window.innerWidth < 768 ? 18 : 36;
  for (var i = 0; i < count; i++) {
    var f = document.createElement('i');
    var size = 3 + Math.random() * 6;
    f.style.left = (Math.random() * 100) + '%';
    f.style.setProperty('--s', size.toFixed(1) + 'px');
    f.style.setProperty('--d', (9 + Math.random() * 10).toFixed(1) + 's');
    f.style.setProperty('--delay', (-Math.random() * 18).toFixed(1) + 's');
    f.style.setProperty('--drift', (Math.random() * 80 - 40).toFixed(0) + 'px');
    f.style.opacity = (0.35 + Math.random() * 0.5).toFixed(2);
    box.appendChild(f);
  }
})();

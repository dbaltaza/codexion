/* Carrossel "O que se pode automatizar": setas e estado dos botões.
   O deslize e o encaixe são CSS (scroll-snap); sem JS continua a deslizar à mão. */
(function () {
  'use strict';
  var track = document.querySelector('[data-carousel]');
  if (!track) return;
  var prev = document.querySelector('.examples__nav [data-dir="-1"]');
  var next = document.querySelector('.examples__nav [data-dir="1"]');
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)');

  function sync() {
    var max = track.scrollWidth - track.clientWidth - 2;
    prev.disabled = track.scrollLeft <= 2;
    next.disabled = track.scrollLeft >= max;
  }
  function step(dir) {
    var card = track.firstElementChild;
    var gap = parseFloat(getComputedStyle(track).columnGap) || 0;
    track.scrollBy({ left: dir * (card.offsetWidth + gap), behavior: calm.matches ? 'auto' : 'smooth' });
  }
  prev.addEventListener('click', function () { step(-1); });
  next.addEventListener('click', function () { step(1); });
  track.addEventListener('scroll', sync, { passive: true });
  track.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowRight') { step(1); e.preventDefault(); }
    if (e.key === 'ArrowLeft') { step(-1); e.preventDefault(); }
  });
  window.addEventListener('resize', sync);
  sync();
})();

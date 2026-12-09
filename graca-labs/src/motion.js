// Movimento progressivo: sem este ficheiro a página aparece completa e estática.
(() => {
  const root = document.documentElement;
  const img = document.querySelector('.hero__art img');

  // A sequência de entrada só começa quando a gravura está pronta a pintar,
  // para a "impressão" não correr sobre um espaço vazio.
  const start = () => root.classList.add('is-ready');
  if (img) (img.decode ? img.decode() : Promise.resolve()).then(start, start);
  else start();
  setTimeout(start, 2500); // rede lenta: não deixar o texto escondido

  const targets = document.querySelectorAll('[data-reveal]');
  if (!('IntersectionObserver' in window)) { targets.forEach(t => t.classList.add('is-in')); return; }
  const io = new IntersectionObserver(entries => {
    for (const e of entries) if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
  }, { rootMargin: '0px 0px -18% 0px' });
  targets.forEach(t => io.observe(t));
})();

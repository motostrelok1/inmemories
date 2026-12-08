/* Слайд-шоу на главной + лайтбокс для галерей */

/* ---------- слайд-шоу ---------- */
var SS = (function () {
  var box = document.getElementById('slideshow');
  if (!box) return { prev: function () {}, next: function () {} };
  var slides = box.querySelectorAll('.slide');
  var i = 0, timer = null;

  function show(n) {
    i = (n + slides.length) % slides.length;
    slides.forEach(function (s, k) { s.classList.toggle('active', k === i); });
  }
  function next() { show(i + 1); }
  function prev() { show(i - 1); }
  function restart() { clearInterval(timer); timer = setInterval(next, 4000); }

  if (slides.length) { show(0); timer = setInterval(next, 4000); }
  return {
    next: function () { next(); restart(); },
    prev: function () { prev(); restart(); }
  };
})();

/* ---------- лайтбокс ---------- */
var LB = (function () {
  var box = document.getElementById('lightbox');
  var img = document.getElementById('lb-img');
  var gallery = document.getElementById('gallery');
  var links = gallery ? Array.prototype.slice.call(gallery.querySelectorAll('.g-item')) : [];
  var i = 0;

  function open(n) {
    if (!links.length) return;
    i = (n + links.length) % links.length;
    img.src = links[i].getAttribute('href');
    img.alt = links[i].querySelector('img') ? links[i].querySelector('img').alt : '';
    box.classList.add('open');
    box.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }
  function close() {
    box.classList.remove('open');
    box.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    img.src = '';
  }

  links.forEach(function (a, n) {
    a.addEventListener('click', function (e) { e.preventDefault(); open(n); });
  });

  document.addEventListener('keydown', function (e) {
    if (!box.classList.contains('open')) return;
    if (e.key === 'Escape') close();
    if (e.key === 'ArrowRight') open(i + 1);
    if (e.key === 'ArrowLeft') open(i - 1);
  });
  box.addEventListener('click', function (e) { if (e.target === box) close(); });

  return {
    close: close,
    next: function () { open(i + 1); },
    prev: function () { open(i - 1); }
  };
})();

/* закрытие мобильного меню при клике на пункт */
document.querySelectorAll('.nav a').forEach(function (a) {
  a.addEventListener('click', function () { document.body.classList.remove('menu-open'); });
});

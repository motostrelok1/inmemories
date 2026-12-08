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

/* ---------- мобильное меню ---------- */
(function () {
  var burger = document.querySelector('.burger');
  var nav = document.querySelector('.nav');
  if (!burger || !nav) return;
  var mobile = window.matchMedia('(max-width: 960px)');
  nav.id = nav.id || 'site-nav';
  burger.removeAttribute('onclick');
  burger.setAttribute('aria-controls', nav.id);
  function setMenu(open) {
    document.body.classList.toggle('menu-open', open);
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
  }
  setMenu(false);
  burger.addEventListener('click', function () {
    setMenu(mobile.matches && !document.body.classList.contains('menu-open'));
  });
  nav.querySelectorAll('a').forEach(function (a) {
    a.addEventListener('click', function () { setMenu(false); });
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && document.body.classList.contains('menu-open')) {
      setMenu(false); burger.focus();
    }
  });
  function onResize(e) { if (!e.matches) setMenu(false); }
  if (mobile.addEventListener) mobile.addEventListener('change', onResize);
  else if (mobile.addListener) mobile.addListener(onResize);
})();

/* ---------- перелистывание фотографий свайпом ---------- */
function bindPhotoSwipe(box, onNext, onPrev) {
  if (!box) return;
  var start = null;
  box.addEventListener('touchstart', function (e) {
    if (e.touches.length !== 1 || e.target.closest('button')) { start = null; return; }
    start = { x: e.touches[0].clientX, y: e.touches[0].clientY };
  }, { passive: true });
  box.addEventListener('touchmove', function (e) {
    if (e.touches.length !== 1) start = null;
  }, { passive: true });
  box.addEventListener('touchcancel', function () { start = null; }, { passive: true });
  box.addEventListener('touchend', function (e) {
    if (!start || e.touches.length || !e.changedTouches.length) { start = null; return; }
    var dx = e.changedTouches[0].clientX - start.x;
    var dy = e.changedTouches[0].clientY - start.y;
    start = null;
    if (Math.abs(dx) < 45 || Math.abs(dx) < Math.abs(dy) * 1.4) return;
    if (dx < 0) onNext(); else onPrev();
  }, { passive: true });
}
bindPhotoSwipe(document.getElementById('slideshow'), SS.next, SS.prev);
bindPhotoSwipe(document.getElementById('lightbox'), LB.next, LB.prev);

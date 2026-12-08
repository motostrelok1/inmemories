/* Слайд-шоу на главной + лайтбокс для галерей */

/* ---------- слайд-шоу ---------- */
var SS = (function () {
  var box = document.getElementById('slideshow');
  if (!box) return { prev: function () {}, next: function () {} };
  var original = Array.from(box.querySelectorAll('.slide'));
  var initial = original.map(function (slide) {
    var img = slide.querySelector('img');
    return { src: img.dataset.src || img.getAttribute('src'), alt: img.alt };
  });
  if (!initial.length) return { prev: function () {}, next: function () {} };

  var buttons = Array.from(document.querySelectorAll('.hero-categories [data-category]'));
  var status = document.querySelector('.hero-category-status');
  var active = original[0];
  active.classList.add('active');
  original.slice(1).forEach(function (slide) { slide.remove(); });
  var spare = document.createElement('div');
  spare.className = 'slide';
  box.insertBefore(spare, box.querySelector('.ss-prev'));

  var photos = initial, index = 0, timer = null, token = 0, selecting = false, selected = '';
  var cache = new Map();
  function message(value) { if (status) status.textContent = value; }
  function schedule() {
    clearTimeout(timer);
    if (!selecting && photos.length > 1) timer = setTimeout(function () { show(index + 1); }, 4000);
  }
  function loadImage(photo) {
    return new Promise(function (resolve, reject) {
      var img = new Image();
      img.alt = photo.alt || '';
      img.onload = function () { resolve(img); };
      img.onerror = function () { reject(new Error('Image load failed')); };
      img.src = photo.src;
    });
  }
  function display(img) {
    spare.replaceChildren(img);
    active.classList.remove('active');
    spare.classList.add('active');
    var previous = active; active = spare; spare = previous;
  }
  function show(n) {
    if (selecting || !photos.length) return;
    clearTimeout(timer);
    var run = ++token;
    index = (n + photos.length) % photos.length;
    loadImage(photos[index]).then(function (img) {
      if (run !== token) return;
      display(img); message(''); schedule();
    }).catch(function () {
      if (run !== token) return;
      message('Фото не загрузилось.'); schedule();
    });
  }
  function getCategory(path) {
    if (!path) return Promise.resolve(initial);
    if (cache.has(path)) return Promise.resolve(cache.get(path));
    return fetch(path).then(function (response) {
      if (!response.ok) throw new Error('Gallery unavailable');
      return response.text();
    }).then(function (source) {
      var doc = new DOMParser().parseFromString(source, 'text/html');
      var items = Array.from(doc.querySelectorAll('#gallery a.g-item[href]')).map(function (link) {
        var thumb = link.querySelector('img');
        return { src: new URL(link.getAttribute('href'), new URL(path, document.baseURI)).href, alt: thumb ? thumb.alt : '' };
      });
      if (!items.length) throw new Error('Empty gallery');
      cache.set(path, items);
      return items;
    });
  }
  function selectCategory(path) {
    if (!selecting && path === selected) return;
    clearTimeout(timer);
    var run = ++token;
    selecting = true;
    box.setAttribute('aria-busy', 'true');
    message('Загрузка…');
    getCategory(path).then(function (items) {
      if (run !== token) return null;
      return loadImage(items[0]).then(function (img) { return { items: items, img: img }; });
    }).then(function (result) {
      if (!result || run !== token) return;
      photos = result.items; index = 0; selected = path;
      display(result.img);
      buttons.forEach(function (button) {
        button.setAttribute('aria-pressed', String(button.dataset.category === path));
      });
      selecting = false; box.removeAttribute('aria-busy'); message(''); schedule();
    }).catch(function () {
      if (run !== token) return;
      selecting = false; box.removeAttribute('aria-busy');
      message('Не удалось загрузить категорию. Попробуйте ещё раз.'); schedule();
    });
  }
  buttons.forEach(function (button) {
    button.addEventListener('click', function () { selectCategory(button.dataset.category); });
  });
  schedule();
  return {
    next: function () { show(index + 1); },
    prev: function () { show(index - 1); }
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

/* Слайд-шоу на главной + лайтбокс для галерей */

/* ---------- слайд-шоу ---------- */
var SS = (function () {
  var box = document.getElementById('slideshow');
  if (!box) return { prev: function () {}, next: function () {} };
  var original = Array.from(box.querySelectorAll('.slide'));
  var initial = original.map(function (slide) {
    var img = slide.querySelector('img');
    var src = img.dataset.src || img.getAttribute('src');
    return { src: src, thumb: src.replace(/^images\//, 'thumbs/'), alt: img.alt };
  });
  if (!initial.length) return { prev: function () {}, next: function () {} };

  var buttons = Array.from(document.querySelectorAll('.hero-categories [data-category]'));
  var status = document.querySelector('.hero-category-status');
  var categoryCards = buttons.map(function (button) {
    return { button: button, path: button.dataset.category,
      title: button.querySelector('span').textContent,
      thumb: button.querySelector('img').getAttribute('src') };
  });
  var homeThumb = initial[0].src;
  function updateCategoryCards(path) {
    categoryCards.forEach(function (card) {
      var isHome = !!path && card.path === path;
      card.button.dataset.category = isHome ? '' : card.path;
      card.button.querySelector('span').textContent = isHome ? 'Главная страница' : card.title;
      card.button.querySelector('img').src = isHome ? homeThumb : card.thumb;
      card.button.setAttribute('aria-pressed', 'false');
      card.button.classList.toggle('is-home', isHome);
    });
  }
  var active = original[0];
  active.classList.add('active');
  original.slice(1).forEach(function (slide) { slide.remove(); });
  var spare = document.createElement('div');
  spare.className = 'slide';
  box.insertBefore(spare, box.querySelector('.ss-prev'));

  var photos = initial, index = 0, timer = null, token = 0, selecting = false, selected = '';
  var cache = new Map();
  var shownIndex = 0, viewed = [];
  var filmstrip = document.getElementById('hero-filmstrip');
  var filmButtons = [];
  function createFilmstrip() {
    if (!filmstrip) return;
    for (var slot = 0; slot < 7; slot++) {
      var button = document.createElement('button');
      button.type = 'button';
      button.className = 'hero-film-thumb';
      button.setAttribute('aria-controls', 'slideshow');
      var img = document.createElement('img');
      img.alt = '';
      img.decoding = 'async';
      button.appendChild(img);
      button.addEventListener('click', function () {
        if (!this.disabled && this.dataset.index !== undefined) {
          var target = Number(this.dataset.index);
          if (target === shownIndex) schedule();
          else show(target);
        }
      });
      filmstrip.appendChild(button);
      filmButtons.push(button);
    }
  }
  function renderFilmstrip() {
    if (!filmButtons.length) return;
    var positions = [null, null, null, shownIndex, null, null, null];
    var past = viewed.slice(-3);
    past.forEach(function (item, i) { positions[3 - past.length + i] = item; });
    for (var offset = 1; offset <= 3 && offset < photos.length; offset++) {
      positions[3 + offset] = (shownIndex + offset) % photos.length;
    }
    filmButtons.forEach(function (button, slot) {
      var item = positions[slot];
      var img = button.querySelector('img');
      if (item === null || !photos[item]) {
        button.disabled = true;
        delete button.dataset.index;
        button.removeAttribute('aria-current');
        button.removeAttribute('aria-label');
        img.onerror = null;
        img.removeAttribute('src');
        delete img.dataset.photoKey;
        return;
      }
      var photo = photos[item];
      button.disabled = false;
      button.dataset.index = String(item);
      button.setAttribute('aria-current', slot === 3 ? 'true' : 'false');
      var label = (slot === 3 ? 'Текущее фото' : slot < 3 ? 'Просмотренное фото' : 'Следующее фото') + ' ' + (item + 1) + ' из ' + photos.length;
      button.setAttribute('aria-label', label);
      button.title = label;
      var key = photo.thumb || photo.src;
      if (img.dataset.photoKey !== key) {
        img.dataset.photoKey = key;
        img.onerror = function () {
          this.onerror = null;
          if (key !== photo.src) this.src = photo.src;
        };
        img.src = key;
      }
    });
  }
  function recordViewed(nextIndex) {
    if (nextIndex !== shownIndex) {
      viewed = viewed.filter(function (item) { return item !== shownIndex && item !== nextIndex; });
      viewed.push(shownIndex);
      viewed = viewed.slice(-3);
      shownIndex = nextIndex;
    }
    renderFilmstrip();
  }
  function message(value) { if (status) status.textContent = value; }
  function schedule() {
    clearTimeout(timer);
    if (!selecting && photos.length > 1) timer = setTimeout(function () { show(index + 1); }, 2800);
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
      display(img); recordViewed(index); message(''); schedule();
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
        var page = new URL(path, document.baseURI);
        var src = new URL(link.getAttribute('href'), page).href;
        var preview = thumb && thumb.getAttribute('src');
        return { src: src, thumb: preview ? new URL(preview, page).href : src, alt: thumb ? thumb.alt : '' };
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
      shownIndex = 0; viewed = [];
      display(result.img); renderFilmstrip();
      updateCategoryCards(path);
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
  /* Полноэкранный режим с запасным вариантом для мобильных браузеров. */
  var fullButton = box.querySelector('.ss-fullscreen');
  var fallbackExpanded = false;
  function isExpanded() { return document.fullscreenElement === box || fallbackExpanded; }
  function syncFullscreen() {
    var expanded = isExpanded();
    var label = expanded ? 'Выйти из полноэкранного режима' : 'На весь экран';
    fullButton.setAttribute('aria-pressed', String(expanded));
    fullButton.setAttribute('aria-label', label);
    fullButton.title = label;
    document.body.classList.toggle('slideshow-expanded', expanded);
  }
  function fallback(open) {
    fallbackExpanded = open;
    box.classList.toggle('is-expanded', open);
    syncFullscreen();
  }
  function closeFullscreen() {
    if (fallbackExpanded) fallback(false);
    else if (document.fullscreenElement === box && document.exitFullscreen) {
      Promise.resolve(document.exitFullscreen()).catch(function () {});
    }
  }
  if (fullButton) {
    fullButton.addEventListener('click', function () {
      if (isExpanded()) { closeFullscreen(); return; }
      if (box.requestFullscreen) {
        try {
          Promise.resolve(box.requestFullscreen()).then(syncFullscreen).catch(function () { fallback(true); });
        } catch (error) { fallback(true); }
      } else { fallback(true); }
    });
    document.addEventListener('fullscreenchange', syncFullscreen);
    document.addEventListener('keydown', function (e) {
      if (!isExpanded()) return;
      if (e.key === 'Escape' && fallbackExpanded) { e.preventDefault(); closeFullscreen(); fullButton.focus(); }
      if (e.key === 'ArrowRight') { e.preventDefault(); show(index + 1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); show(index - 1); }
    });
  }
  createFilmstrip(); renderFilmstrip();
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

(function () {
  'use strict';

  var locales = ['it', 'de', 'fr', 'en'];
  var dictionary = {};
  var currentLocale = 'it';
  var weekdayKeys = ['day_sun', 'day_mon', 'day_tue', 'day_wed', 'day_thu', 'day_fri', 'day_sat'];

  function safeStorageRead(key) {
    try { return window.localStorage.getItem(key); } catch (_) { return null; }
  }

  function safeStorageWrite(key, value) {
    try { window.localStorage.setItem(key, value); } catch (_) { /* Storage can be unavailable in private or restricted contexts. */ }
  }

  function replaceText(node, value) {
    while (node.firstChild) node.removeChild(node.firstChild);
    String(value).replace(/&(amp|lt|gt|quot|#39|nbsp);/g, function (entity) {
      return { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'", '&nbsp;': '\u00a0' }[entity];
    }).split(/<br\s*\/?>/i).forEach(function (part, index) {
      if (index) node.appendChild(document.createElement('br'));
      node.appendChild(document.createTextNode(part));
    });
  }

  function applyTranslations() {
    document.documentElement.lang = currentLocale;
    document.querySelectorAll('[data-i18n]').forEach(function (node) {
      var key = node.getAttribute('data-i18n');
      if (Object.prototype.hasOwnProperty.call(dictionary, key)) replaceText(node, dictionary[key]);
    });
    document.querySelectorAll('[data-i18n-attr]').forEach(function (node) {
      node.getAttribute('data-i18n-attr').split(',').forEach(function (entry) {
        var pair = entry.split(':');
        var attribute = (pair[0] || '').trim();
        var key = (pair[1] || '').trim();
        if (attribute && Object.prototype.hasOwnProperty.call(dictionary, key)) {
          node.setAttribute(attribute, dictionary[key]);
        }
      });
    });
    document.querySelectorAll('[data-lang]').forEach(function (button) {
      var active = button.getAttribute('data-lang') === currentLocale;
      button.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    updateOpenStatus();
    renderReviews();
  }

  var reviewsByLocale = {};

  function isGoogleUrl(value) {
    return typeof value === 'string' && /^https:\/\/(www\.|maps\.)?google\.[a-z.]+\//.test(value);
  }

  function starString(rating) {
    var full = Math.round(Number(rating) || 0);
    return '★★★★★'.slice(0, full) + '☆☆☆☆☆'.slice(0, 5 - full);
  }

  function loadReviews(locale) {
    if (reviewsByLocale[locale] || !document.getElementById('review-list') || !window.fetch) return;
    reviewsByLocale[locale] = 'loading';
    fetch('/api/reviews?lang=' + locale, { credentials: 'same-origin' })
      .then(function (response) {
        if (!response.ok) throw new Error('Reviews unavailable');
        return response.json();
      })
      .then(function (data) {
        if (!data || typeof data.rating !== 'number') throw new Error('Reviews empty');
        reviewsByLocale[locale] = data;
        if (locale === currentLocale) renderReviews();
      })
      .catch(function () { reviewsByLocale[locale] = 'failed'; });
  }

  function renderReviews() {
    var data = reviewsByLocale[currentLocale];
    var list = document.getElementById('review-list');
    if (!list || !data || typeof data !== 'object') return;
    var score = document.getElementById('reviews-score');
    var stars = document.getElementById('reviews-stars');
    var count = document.getElementById('reviews-count');
    var note = document.getElementById('reviews-note');
    var link = document.getElementById('reviews-link');
    var label = dictionary.reviews_stars_label || '{n} stelle su 5';
    score.textContent = new Intl.NumberFormat(currentLocale, { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(data.rating);
    stars.textContent = starString(data.rating);
    stars.setAttribute('aria-label', label.replace('{n}', score.textContent));
    count.textContent = String(data.count || 0);
    if (note) note.textContent = dictionary.reviews_live_note || 'Dati aggiornati automaticamente da Google.';
    if (link && isGoogleUrl(data.mapsUrl)) link.href = data.mapsUrl;

    while (list.firstChild) list.removeChild(list.firstChild);
    (data.reviews || []).slice(0, 3).forEach(function (review) {
      var card = document.createElement('article');
      card.className = 'review-card';
      var cardStars = document.createElement('div');
      cardStars.className = 'review-card__stars';
      cardStars.textContent = starString(review.rating);
      cardStars.setAttribute('aria-label', label.replace('{n}', String(review.rating)));
      var text = document.createElement('p');
      text.className = 'review-card__text';
      text.textContent = review.text;
      var footer = document.createElement('footer');
      footer.className = 'review-card__meta';
      var author = document.createElement(isGoogleUrl(review.authorUrl) ? 'a' : 'span');
      author.className = 'review-card__author';
      author.textContent = review.author;
      if (author.tagName === 'A') {
        author.href = review.authorUrl;
        author.target = '_blank';
        author.rel = 'noopener noreferrer';
      }
      var time = document.createElement('span');
      time.textContent = (review.time ? review.time + ' · ' : '') + (dictionary.reviews_from_google || 'Recensione su Google');
      footer.appendChild(author);
      footer.appendChild(time);
      card.appendChild(cardStars);
      card.appendChild(text);
      card.appendChild(footer);
      list.appendChild(card);
    });
    list.hidden = !list.childNodes.length;
  }

  function selectLocale(locale) {
    if (locales.indexOf(locale) === -1) return;
    currentLocale = locale;
    safeStorageWrite('tm-language', locale);
    loadReviews(locale);
    fetch('lang/' + locale + '.json', { credentials: 'same-origin' })
      .then(function (response) {
        if (!response.ok) throw new Error('Language file unavailable');
        return response.json();
      })
      .then(function (data) {
        dictionary = data && typeof data === 'object' ? data : {};
        applyTranslations();
      })
      .catch(function () {
        if (locale !== 'it') selectLocale('it');
      });
  }

  function zurichTime() {
    try {
      var parts = new Intl.DateTimeFormat('en', {
        timeZone: 'Europe/Zurich', weekday: 'short', hour: '2-digit', minute: '2-digit', hour12: false
      }).formatToParts(new Date());
      var values = {};
      parts.forEach(function (part) { values[part.type] = part.value; });
      var index = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(values.weekday);
      return { day: index, minute: (Number(values.hour) % 24) * 60 + Number(values.minute) };
    } catch (_) {
      var date = new Date();
      return { day: date.getDay(), minute: date.getHours() * 60 + date.getMinutes() };
    }
  }

  function updateOpenStatus() {
    var label = document.getElementById('open-label');
    var dot = document.getElementById('open-dot');
    if (!label || !dot) return;
    var now = zurichTime();
    var hours = { 1: [510, 1080], 2: [510, 1110], 3: [510, 1110], 4: [510, 1110], 5: [510, 1110], 6: [510, 960] };
    var windowToday = hours[now.day];
    var open = Boolean(windowToday && now.minute >= windowToday[0] && now.minute < windowToday[1]);
    var lateThursday = now.day === 4 && now.minute >= 1110 && now.minute < 1230;
    if (lateThursday) open = true;
    dot.classList.toggle('is-open', open);
    if (lateThursday) {
      label.textContent = dictionary.open_thu_evening || 'Giovedì sera · su appuntamento';
      return;
    }
    if (open) {
      label.textContent = (dictionary.open_prefix || 'Aperto · chiude alle ') + formatTime(windowToday[1]);
      return;
    }
    if (windowToday && now.minute < windowToday[0]) {
      label.textContent = (dictionary.closed_prefix || 'Chiuso · apre alle ') + formatTime(windowToday[0]);
      return;
    }
    for (var next = 1; next <= 7; next += 1) {
      var day = (now.day + next) % 7;
      if (hours[day]) {
        var when = next === 1 ? (dictionary.closed_tomorrow || 'domani') : (dictionary[weekdayKeys[day]] || '');
        label.textContent = (dictionary.closed_prefix || 'Chiuso · riapre ') + when + (dictionary.closed_alle || ' alle ') + formatTime(hours[day][0]);
        return;
      }
    }
  }

  function formatTime(minutes) {
    return String(Math.floor(minutes / 60)).padStart(2, '0') + ':' + String(minutes % 60).padStart(2, '0');
  }

  function setupNavigation() {
    var toggle = document.querySelector('.menu-toggle');
    var nav = document.getElementById('site-nav');
    if (!toggle || !nav) return;
    function close() {
      nav.classList.remove('is-open');
      toggle.setAttribute('aria-expanded', 'false');
      toggle.setAttribute('aria-label', currentLocale === 'it' ? 'Apri il menu' : (dictionary.menu_open || 'Open menu'));
    }
    toggle.addEventListener('click', function () {
      var open = toggle.getAttribute('aria-expanded') !== 'true';
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      toggle.setAttribute('aria-label', open ? (dictionary.menu_close || 'Close menu') : (dictionary.menu_open || 'Open menu'));
      nav.classList.toggle('is-open', open);
    });
    nav.querySelectorAll('a').forEach(function (link) { link.addEventListener('click', close); });
    document.addEventListener('keydown', function (event) { if (event.key === 'Escape') close(); });
    window.addEventListener('resize', function () { if (window.innerWidth > 960) close(); }, { passive: true });
  }

  function setupMotion() {
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var revealItems = document.querySelectorAll('.reveal');
    if (!reduce && 'IntersectionObserver' in window && revealItems.length) {
      document.documentElement.classList.add('has-motion');
      var observer = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        });
      }, { threshold: 0.08, rootMargin: '0px 0px -35px 0px' });
      revealItems.forEach(function (item) { observer.observe(item); });
    }

    var header = document.querySelector('.header');
    var progress = document.querySelector('.reading-line span');
    var heroArt = document.querySelector('.hero__art');
    var queued = false;
    function updateScroll() {
      var y = window.scrollY || 0;
      if (header) header.classList.toggle('is-scrolled', y > 10);
      if (header) {
        var maxScroll = document.documentElement.scrollHeight - window.innerHeight;
        header.classList.toggle('is-at-bottom', maxScroll > 0 && y >= maxScroll - 2);
      }
      if (progress) {
        var max = document.documentElement.scrollHeight - window.innerHeight;
        progress.style.transform = 'scaleX(' + (max > 0 ? Math.min(1, y / max) : 0) + ')';
      }
      if (heroArt && !reduce) {
        var scrollRatio = Math.min(1, y / Math.max(window.innerHeight, 1));
        heroArt.style.setProperty('--scroll-drift', (-scrollRatio * 15).toFixed(1) + 'px');
      }
    }
    window.addEventListener('scroll', function () {
      if (queued) return;
      queued = true;
      window.requestAnimationFrame(function () { queued = false; updateScroll(); });
    }, { passive: true });
    window.addEventListener('resize', updateScroll, { passive: true });
    updateScroll();
  }

  function setupDepthMotion() {
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var finePointer = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    if (reduce || !finePointer) return;

    var art = document.querySelector('.hero__art');
    if (art) {
      art.addEventListener('pointermove', function (event) {
        if (event.pointerType === 'touch') return;
        var rect = art.getBoundingClientRect();
        var x = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
        var y = Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height));
        art.style.setProperty('--pointer-x', ((x - .5) * 14).toFixed(1) + 'px');
        art.style.setProperty('--pointer-y', ((y - .5) * 12).toFixed(1) + 'px');
      });
      art.addEventListener('pointerleave', function () {
        art.style.setProperty('--pointer-x', '0px');
        art.style.setProperty('--pointer-y', '0px');
      });
    }

    document.querySelectorAll('.work-tile').forEach(function (tile) {
      tile.addEventListener('pointermove', function (event) {
        if (event.pointerType === 'touch') return;
        var rect = tile.getBoundingClientRect();
        var x = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
        var y = Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height));
        tile.style.setProperty('--tilt-x', ((.5 - y) * 7).toFixed(1) + 'deg');
        tile.style.setProperty('--tilt-y', ((x - .5) * 8).toFixed(1) + 'deg');
      });
      tile.addEventListener('pointerleave', function () {
        tile.style.setProperty('--tilt-x', '0deg');
        tile.style.setProperty('--tilt-y', '0deg');
      });
    });
  }

  function setupGallery() {
    var dialog = document.querySelector('.lightbox');
    var cards = Array.prototype.slice.call(document.querySelectorAll('[data-gallery]'));
    if (!dialog || !cards.length) return;
    var image = dialog.querySelector('.lightbox__image');
    var caption = dialog.querySelector('.lightbox__caption');
    var closeButton = dialog.querySelector('.lightbox__close');
    var previousButton = dialog.querySelector('.lightbox__prev');
    var nextButton = dialog.querySelector('.lightbox__next');
    var activeIndex = 0;
    var returnFocus = null;

    function show(index) {
      activeIndex = (index + cards.length) % cards.length;
      var card = cards[activeIndex];
      var thumbnail = card.querySelector('img');
      var key = card.getAttribute('data-caption');
      image.src = thumbnail.currentSrc || thumbnail.src;
      image.alt = thumbnail.alt;
      caption.textContent = dictionary[key] || key || thumbnail.alt;
    }
    function open(index) {
      returnFocus = document.activeElement;
      show(index);
      if (typeof dialog.showModal === 'function') dialog.showModal();
      else dialog.setAttribute('open', '');
      closeButton.focus();
    }
    function close() {
      if (typeof dialog.close === 'function' && dialog.open) dialog.close();
      else dialog.removeAttribute('open');
      if (returnFocus && typeof returnFocus.focus === 'function') returnFocus.focus();
    }
    cards.forEach(function (card, index) { card.addEventListener('click', function () { open(index); }); });
    closeButton.addEventListener('click', close);
    previousButton.addEventListener('click', function () { show(activeIndex - 1); });
    nextButton.addEventListener('click', function () { show(activeIndex + 1); });
    dialog.addEventListener('click', function (event) { if (event.target === dialog) close(); });
    dialog.addEventListener('keydown', function (event) {
      if (event.key === 'ArrowLeft') show(activeIndex - 1);
      if (event.key === 'ArrowRight') show(activeIndex + 1);
    });
    document.querySelectorAll('[data-lang]').forEach(function (button) {
      button.addEventListener('click', function () {
        window.setTimeout(function () { if (dialog.open) show(activeIndex); }, 0);
      });
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    var year = document.getElementById('year');
    if (year) year.textContent = String(new Date().getFullYear());
    setupNavigation();
    setupMotion();
    setupDepthMotion();
    setupGallery();
    var preferred = safeStorageRead('tm-language');
    if (locales.indexOf(preferred) === -1) preferred = (navigator.language || 'it').slice(0, 2).toLowerCase();
    if (locales.indexOf(preferred) === -1) preferred = 'it';
    document.addEventListener('click', function (event) {
      var button = event.target.closest && event.target.closest('[data-lang]');
      if (button) selectLocale(button.getAttribute('data-lang'));
    });
    selectLocale(preferred);
    window.setInterval(updateOpenStatus, 60000);
  });
})();

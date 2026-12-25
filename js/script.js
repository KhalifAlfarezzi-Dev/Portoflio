/* ==========================================================================
   js/script.js
   Logika interaktif untuk index.html dan projects.html.
   Menambah pengalaman / proyek / sertifikat cukup lewat HTML,
   file ini tidak perlu diubah.
   ========================================================================== */
(function () {
  'use strict';

  /* 0. PENGATURAN */
  var EMAIL = 'muhkhalifalfarezzi@gmail.com';
  var ROLES = ['IT Support Specialist', 'Network Enthusiast', 'Web Developer'];
  var CARDS = '.stat-card, .skill-card, .project-card, .cert-card, .exp-card';
  var HEADINGS = '.hero h1, .page-hero h1, .section-head h2, .contact-info h2';
  var MESSAGES = {
    id: {
      copied: 'Email berhasil disalin!', copyFail: 'Silakan salin email secara manual.',
      empty: 'Mohon lengkapi semua kolom.', badEmail: 'Format email belum benar.',
      opening: 'Membuka aplikasi email Anda...', subject: 'Pesan dari portofolio - ', name: 'Nama'
    },
    en: {
      copied: 'Email copied!', copyFail: 'Please copy the email manually.',
      empty: 'Please fill in all fields.', badEmail: 'That email format is not valid.',
      opening: 'Opening your email app...', subject: 'Message from portfolio - ', name: 'Name'
    }
  };

  // true  = animasi dikurangi kalau pengunjung mengaktifkan "kurangi animasi" di perangkatnya
  // false = semua animasi selalu berjalan
  var IKUTI_KURANGI_ANIMASI = false;

  /* 1. UTILITAS */
  var root = document.documentElement;
  var reducedMotion = IKUTI_KURANGI_ANIMASI && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reducedMotion) root.classList.add('reduce-motion');
  var motion = reducedMotion ? null : window.Motion;
  var gsapLib = reducedMotion ? null : window.gsap;
  var lenis = null;

  function $(id) { return document.getElementById(id); }
  function $$(selector) { return Array.prototype.slice.call(document.querySelectorAll(selector)); }
  function lang() { return root.lang === 'en' ? 'en' : 'id'; }
  function save(key, value) { try { localStorage.setItem(key, value); } catch (e) { /* mode privat */ } }
  function refreshLayout() {
    if (lenis) lenis.resize();
    if (gsapLib && window.ScrollTrigger) window.ScrollTrigger.refresh();
  }

  /* 2. DARK MODE & DUA BAHASA */
  function initThemeAndLang() {
    var themeBtn = $('theme-toggle');
    var langBtn = $('lang-toggle');

    function paintTheme() {
      var dark = root.getAttribute('data-theme') === 'dark';
      themeBtn.querySelector('i').className = dark ? 'fa-solid fa-sun' : 'fa-solid fa-moon';
      themeBtn.querySelector('span').textContent = dark ? 'Light' : 'Dark';
    }

    function paintLang() {
      var current = lang();
      $$('[data-ph-id]').forEach(function (el) { el.placeholder = el.getAttribute('data-ph-' + current); });
      langBtn.querySelector('span').textContent = current === 'id' ? 'EN' : 'ID';
    }

    themeBtn.addEventListener('click', function () {
      var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      function apply() {
        root.setAttribute('data-theme', next);
        save('portfolio_theme', next);
        paintTheme();
      }
      if (reducedMotion || !document.startViewTransition) { apply(); return; }

      var box = themeBtn.getBoundingClientRect();
      var x = box.left + box.width / 2;
      var y = box.top + box.height / 2;
      var radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
      root.classList.add('theme-switching');
      var transition = document.startViewTransition(apply);
      transition.ready.then(function () {
        root.animate(
          { clipPath: ['circle(0px at ' + x + 'px ' + y + 'px)', 'circle(' + radius + 'px at ' + x + 'px ' + y + 'px)'] },
          { duration: 550, easing: 'ease-in-out', pseudoElement: '::view-transition-new(root)' });
      }).catch(function () { /* transisi dilewati, tema tetap berganti */ });
      transition.finished.finally(function () { root.classList.remove('theme-switching'); });
    });

    langBtn.addEventListener('click', function () {
      root.lang = lang() === 'id' ? 'en' : 'id';
      save('portfolio_lang', root.lang);
      paintLang();
      document.dispatchEvent(new CustomEvent('langchange'));
      refreshLayout();
    });

    paintTheme();
    paintLang();
  }

  /* 3. KOMPONEN OTOMATIS (modal, toast, tombol ke atas) */
  function buildComponents() {
    document.body.insertAdjacentHTML('beforeend',
      '<div class="modal-overlay" id="modalOverlay" aria-hidden="true" data-lenis-prevent>' +
        '<div class="modal" role="dialog" aria-modal="true" aria-labelledby="modalTitle">' +
          '<button class="modal-close" id="modalClose" type="button" aria-label="Tutup detail proyek"><i class="fa-solid fa-xmark" aria-hidden="true"></i></button>' +
          '<div id="modalContent"></div>' +
        '</div>' +
      '</div>' +
      '<div class="toast" id="toast" role="status" aria-live="polite"><i class="fa-solid fa-circle-check" aria-hidden="true"></i><span id="toastText"></span></div>' +
      '<button class="to-top" id="toTop" type="button" aria-label="Kembali ke atas"><i class="fa-solid fa-chevron-up" aria-hidden="true"></i></button>');
  }

  var toastTimer;
  function showToast(key) {
    $('toastText').textContent = MESSAGES[lang()][key];
    $('toast').classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { $('toast').classList.remove('show'); }, 2600);
  }

  /* 4. SMOOTH SCROLL (Lenis) */
  function initLenis() {
    if (reducedMotion || !window.Lenis) return;
    lenis = new window.Lenis({ duration: 1.05, smoothWheel: true });

    if (gsapLib && window.ScrollTrigger) {
      lenis.on('scroll', window.ScrollTrigger.update);
      gsapLib.ticker.add(function (time) { lenis.raf(time * 1000); });
      gsapLib.ticker.lagSmoothing(0);
    } else {
      requestAnimationFrame(function raf(time) { lenis.raf(time); requestAnimationFrame(raf); });
    }

    // Link menu (#tentang, dst.) ikut memakai smooth scroll
    document.addEventListener('click', function (e) {
      var link = e.target.closest('a[href*="#"]');
      if (!link || link.pathname !== location.pathname || !link.hash) return;
      var target = document.querySelector(link.hash);
      if (!target) return;
      e.preventDefault();
      lenis.scrollTo(target, { offset: -($('navbar').offsetHeight + 12) });
      history.pushState(null, '', link.hash);
    });
  }

  /* 5. NAVBAR & MENU MOBILE */
  function initNavbar() {
    var navbar = $('navbar');
    var hamburger = $('hamburger');
    var navLinks = $('navLinks');
    var toTop = $('toTop');

    function onScroll() {
      navbar.classList.toggle('scrolled', window.scrollY > 10);
      toTop.classList.toggle('show', window.scrollY > 500);
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    toTop.addEventListener('click', function () {
      if (lenis) lenis.scrollTo(0);
      else window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' });
    });

    function setMenu(open) {
      hamburger.classList.toggle('open', open);
      navLinks.classList.toggle('open', open);
      hamburger.setAttribute('aria-expanded', String(open));
    }
    hamburger.addEventListener('click', function () { setMenu(!navLinks.classList.contains('open')); });
    navLinks.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
    document.addEventListener('click', function (e) { if (!navbar.contains(e.target)) setMenu(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setMenu(false); });
  }

  /* 6. JUDUL MUNCUL PER KATA (GSAP + ScrollTrigger) */
  function splitWords(node) {
    Array.prototype.slice.call(node.childNodes).forEach(function (child) {
      if (child.nodeType === 1) { splitWords(child); return; }
      if (child.nodeType !== 3) return;
      var fragment = document.createDocumentFragment();
      child.textContent.split(/(\s+)/).forEach(function (part) {
        if (!part) return;
        if (/^\s+$/.test(part)) { fragment.appendChild(document.createTextNode(' ')); return; }
        var mask = document.createElement('span');
        var inner = document.createElement('span');
        mask.className = 'word-mask';
        inner.className = 'word-inner';
        inner.textContent = part;
        mask.appendChild(inner);
        fragment.appendChild(mask);
      });
      node.replaceChild(fragment, child);
    });
  }

  function initHeadings() {
    if (!gsapLib || !window.ScrollTrigger) return;
    gsapLib.registerPlugin(window.ScrollTrigger);

    $$(HEADINGS).forEach(function (heading) {
      splitWords(heading);
      // Tiap bahasa dianimasikan sendiri supaya jedanya sama
      var groups = heading.querySelectorAll('.l-id, .l-en');
      (groups.length ? Array.prototype.slice.call(groups) : [heading]).forEach(function (group) {
        gsapLib.from(group.querySelectorAll('.word-inner'), {
          yPercent: 110,
          opacity: 0,
          duration: 0.7,
          ease: 'power3.out',
          stagger: 0.05,
          scrollTrigger: { trigger: heading, start: 'top 88%', once: true }
        });
      });
    });

    window.addEventListener('load', refreshLayout);
    if (document.fonts) document.fonts.ready.then(refreshLayout);
  }

  /* 7. ANIMASI MASUK & HOVER CARD (Motion) */
  function initCards() {
    if (!motion) return;

    $$('.reveal').forEach(function (el) {
      var index = Array.prototype.indexOf.call(el.parentNode.children, el);
      el.style.opacity = '0';
      motion.inView(el, function () {
        if (el.dataset.shown) return;
        el.dataset.shown = 'true';
        motion.animate(el, { opacity: [0, 1], y: [30, 0] }, { duration: 0.6, delay: (index % 3) * 0.09, ease: [0.2, 0.7, 0.2, 1] });
      }, { amount: 0.1 });
    });

    var spring = { type: 'spring', stiffness: 320, damping: 22 };
    motion.hover(CARDS, function (el) {
      motion.animate(el, { y: -6 }, spring);
      return function () { motion.animate(el, { y: 0 }, spring); };
    });
  }

  /* 8. EFEK MENGETIK */
  function initTyping() {
    var target = $('typed');
    if (!target) return;
    var roleIndex = 0, charIndex = 0, deleting = false;

    (function tick() {
      var word = ROLES[roleIndex];
      var delay = deleting ? 38 : 75;
      charIndex += deleting ? -1 : 1;
      target.textContent = word.slice(0, charIndex);
      if (!deleting && charIndex === word.length) { deleting = true; delay = 1700; }
      else if (deleting && charIndex === 0) { deleting = false; roleIndex = (roleIndex + 1) % ROLES.length; delay = 450; }
      setTimeout(tick, delay);
    })();
  }

  /* 9. MODAL PROYEK (isinya dibaca langsung dari kartu) */
  function initModal() {
    var overlay = $('modalOverlay');
    var content = $('modalContent');
    var closeBtn = $('modalClose');
    var opener = null;

    function open(card) {
      var template = card.querySelector('template.project-detail');
      var title = card.querySelector('h3').cloneNode(true);
      title.id = 'modalTitle';
      content.textContent = '';
      content.appendChild(card.querySelector('.project-cat').cloneNode(true));
      content.appendChild(title);
      content.appendChild(card.querySelector('.tags').cloneNode(true));
      if (template) content.appendChild(template.content.cloneNode(true));

      overlay.classList.add('open');
      overlay.setAttribute('aria-hidden', 'false');
      overlay.querySelector('.modal').scrollTop = 0;
      if (lenis) lenis.stop();
      document.body.style.overflow = 'hidden';
      closeBtn.focus({ preventScroll: true });
    }

    function close() {
      overlay.classList.remove('open');
      overlay.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = '';
      if (lenis) lenis.start();
      if (opener) opener.focus({ preventScroll: true });
    }

    document.addEventListener('click', function (e) {
      var button = e.target.closest('[data-detail]');
      if (!button) return;
      opener = button;
      open(button.closest('.project-card'));
    });
    closeBtn.addEventListener('click', close);
    overlay.addEventListener('click', function (e) { if (e.target === overlay) close(); });
    document.addEventListener('keydown', function (e) {
      if (!overlay.classList.contains('open')) return;
      if (e.key === 'Escape') close();
      if (e.key === 'Tab') { e.preventDefault(); closeBtn.focus(); }
    });
  }

  /* 10. FILTER PROYEK */
  function initFilter() {
    var buttons = $$('.filter-btn');
    var cards = $$('.project-card[data-category]');
    var counter = $('filterCount');
    if (!buttons.length || !counter) return;

    function updateCount() {
      var shown = cards.filter(function (c) { return !c.classList.contains('is-hidden'); }).length;
      counter.textContent = lang() === 'en'
        ? 'Showing ' + shown + ' of ' + cards.length + ' projects'
        : 'Menampilkan ' + shown + ' dari ' + cards.length + ' proyek';
    }

    buttons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var filter = btn.getAttribute('data-filter');
        buttons.forEach(function (b) {
          b.classList.toggle('active', b === btn);
          b.setAttribute('aria-pressed', String(b === btn));
        });
        cards.forEach(function (card) {
          var match = filter === 'all' || card.getAttribute('data-category') === filter;
          card.classList.toggle('is-hidden', !match);
          if (match && motion) {
            card.dataset.shown = 'true';
            motion.animate(card, { opacity: [0, 1], y: [18, 0] }, { duration: 0.45 });
          }
        });
        updateCount();
        refreshLayout();
      });
    });
    document.addEventListener('langchange', updateCount);
    updateCount();
  }

  /* 11. SALIN EMAIL & FORM KONTAK */
  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text);
    // Cadangan untuk halaman yang dibuka tanpa HTTPS
    return new Promise(function (resolve, reject) {
      var area = document.createElement('textarea');
      area.value = text;
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.select();
      var ok = document.execCommand('copy');
      area.remove();
      if (ok) resolve(); else reject();
    });
  }

  function initContact() {
    var copyBtn = $('copyEmail');
    if (copyBtn) {
      copyBtn.addEventListener('click', function () {
        copyText(EMAIL).then(function () { showToast('copied'); }, function () { showToast('copyFail'); });
      });
    }

    var form = $('contactForm');
    if (!form) return;
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var name = $('fName').value.trim();
      var email = $('fEmail').value.trim();
      var message = $('fMsg').value.trim();
      if (!name || !email || !message) { showToast('empty'); return; }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { showToast('badEmail'); return; }
      var text = MESSAGES[lang()];
      showToast('opening');
      window.location.href = 'mailto:' + EMAIL +
        '?subject=' + encodeURIComponent(text.subject + name) +
        '&body=' + encodeURIComponent(text.name + ': ' + name + '\nEmail: ' + email + '\n\n' + message);
    });
  }

  /* 12. EFEK TAMBAHAN */

  // Pita teknologi berjalan, isinya otomatis diambil dari daftar keahlian
  function initMarquee() {
    var hero = document.querySelector('.hero');
    var skills = $$('.skill-list li');
    if (reducedMotion || !hero || !skills.length) return;
    var group = '<ul class="marquee-group">' + skills.map(function (li) { return li.outerHTML; }).join('') + '</ul>';
    hero.insertAdjacentHTML('afterend',
      '<div class="marquee" aria-hidden="true"><div class="marquee-track">' + group + group + '</div></div>');
  }

  // Garis progres scroll + penanda menu sesuai bagian yang sedang dibaca
  function initScrollInfo() {
    var bar = document.createElement('div');
    bar.className = 'scroll-progress';
    bar.setAttribute('aria-hidden', 'true');
    document.body.appendChild(bar);

    var spies = $$('.nav-links a').filter(function (a) { return a.pathname === location.pathname && a.hash; })
      .map(function (a) { return { link: a, section: document.querySelector(a.hash) }; })
      .filter(function (s) { return s.section; });

    function update() {
      var max = root.scrollHeight - window.innerHeight;
      bar.style.transform = 'scaleX(' + (max > 0 ? Math.min(window.scrollY / max, 1) : 0) + ')';
      if (!spies.length) return;
      var current = null;
      spies.forEach(function (s) {
        if (s.section.getBoundingClientRect().top <= window.innerHeight * 0.4) current = s;
      });
      if (max > 0 && window.scrollY >= max - 2) current = spies[spies.length - 1];
      spies.forEach(function (s) { s.link.classList.toggle('active', s === current); });
    }
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    update();
  }

  // Bagian hero muncul berurutan saat halaman dibuka
  function initHeroIntro() {
    if (!motion) return;
    $$('.status-badge, .typed-line, .hero .sub, .hero-cta, .hero-visual').forEach(function (el, i) {
      el.style.opacity = '0';
      motion.animate(el, { opacity: [0, 1], y: [24, 0] }, { duration: 0.7, delay: 0.1 + i * 0.1, ease: [0.2, 0.7, 0.2, 1] });
    });
  }

  // Khusus perangkat dengan mouse: sorotan pada kartu dan foto miring 3D
  function initPointerEffects() {
    if (reducedMotion || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;

    document.addEventListener('pointermove', function (e) {
      var card = e.target.closest(CARDS);
      if (!card) return;
      var box = card.getBoundingClientRect();
      card.style.setProperty('--mx', (e.clientX - box.left) + 'px');
      card.style.setProperty('--my', (e.clientY - box.top) + 'px');
    }, { passive: true });

    var photo = document.querySelector('.photo-card');
    if (!photo) return;
    photo.addEventListener('pointermove', function (e) {
      var box = photo.getBoundingClientRect();
      var x = (e.clientX - box.left) / box.width - 0.5;
      var y = (e.clientY - box.top) / box.height - 0.5;
      photo.style.transform = 'perspective(900px) rotateX(' + (-y * 8) + 'deg) rotateY(' + (x * 8) + 'deg)';
    });
    photo.addEventListener('pointerleave', function () { photo.style.transform = ''; });
  }

  /* INISIALISASI (script memakai "defer", jadi HTML sudah siap)
     Tiap fitur dijalankan terpisah: kalau satu gagal (mis. CDN bermasalah),
     fitur lain tetap berjalan. */
  [
    buildComponents, initTyping, initMarquee, initThemeAndLang, initLenis, initNavbar,
    initHeadings, initCards, initModal, initFilter, initContact,
    initScrollInfo, initHeroIntro, initPointerEffects
  ].forEach(function (init) {
    try { init(); } catch (error) { console.error('Gagal menjalankan ' + init.name, error); }
  });
  $$('[data-year]').forEach(function (el) { el.textContent = new Date().getFullYear(); });
})();

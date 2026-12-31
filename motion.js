/* Shawarma Way motion layer (10 effects) — additive only, no pricing/cart/checkout logic.
   Remove: delete the motion.css <link> and motion.js <script> lines in index.html. */
(function () {
  'use strict';
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function vib(p) { try { if (navigator.vibrate) navigator.vibrate(p); } catch (e) {} }
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }

  /* ---------- 6. Haptic detents ---------- */
  document.addEventListener('click', function (e) {
    if (e.target.closest('.fm-tab,.fm-pill,.fm-opt,.qty button,.cqty button,#orderTypeRow button,[data-inc],[data-dec]')) vib(8);
  }, true);

  /* ---------- 2. Tab pill glide ---------- */
  var tabs = document.getElementById('fmTabs');
  var pill = null;
  function movePill() {
    if (!tabs || !pill) return;
    var a = tabs.querySelector('.fm-tab.active');
    if (!a) { pill.style.opacity = '0'; return; }
    pill.style.opacity = '1';
    pill.style.left = a.offsetLeft + 'px';
    pill.style.top = a.offsetTop + 'px';
    pill.style.width = a.offsetWidth + 'px';
    pill.style.height = a.offsetHeight + 'px';
  }
  if (tabs) {
    pill = document.createElement('span');
    pill.className = 'sw-pill';
    pill.setAttribute('aria-hidden', 'true');
    tabs.insertBefore(pill, tabs.firstChild);
    tabs.classList.add('sw-pill-on');
    movePill();
    setTimeout(movePill, 350);
    window.addEventListener('resize', movePill);
    new MutationObserver(movePill).observe(tabs, { attributes: true, subtree: true, attributeFilter: ['class'] });
  }

  /* ---------- 1. Skeleton handoff on category switch ---------- */
  var grid = document.getElementById('fmGrid');
  var skelTimer = null;
  function showSkeleton() {
    if (!grid || reduced) return;
    hideSkeleton(true);
    var wrap = document.createElement('div');
    wrap.className = 'sw-skel-wrap';
    wrap.id = 'swSkel';
    wrap.setAttribute('aria-hidden', 'true');
    for (var i = 0; i < 6; i++) {
      var d = document.createElement('div');
      d.className = 'sw-skel';
      wrap.appendChild(d);
    }
    grid.appendChild(wrap);
    skelTimer = setTimeout(function () {
      hideSkeleton(false);
      $$('.fm-card', grid).filter(function (c) { return c.style.display !== 'none'; })
        .slice(0, 12).forEach(function (c, i) {
          c.classList.remove('sw-card-in');
          void c.offsetWidth;
          c.style.animationDelay = (i * 35) + 'ms';
          c.classList.add('sw-card-in');
        });
    }, 480);
  }
  function hideSkeleton(now) {
    var w = document.getElementById('swSkel');
    if (!w) return;
    if (now) { w.remove(); return; }
    w.style.opacity = '0';
    setTimeout(function () { w.remove(); }, 300);
  }
  if (tabs) tabs.addEventListener('click', function (e) {
    if (e.target.closest('.fm-tab')) { showSkeleton(); setTimeout(movePill, 30); }
  });

  /* ---------- 3. Liquid heart favourites ---------- */
  var FAV_KEY = 'sw_favs_v1';
  function loadFavs() { try { return JSON.parse(localStorage.getItem(FAV_KEY) || '[]'); } catch (e) { return []; } }
  function saveFavs(f) { try { localStorage.setItem(FAV_KEY, JSON.stringify(f)); } catch (e) {} }
  function addHearts() {
    var favs = loadFavs();
    $$('.fm-card,.bs-card').forEach(function (card) {
      if (card.querySelector('.sw-heart')) return;
      var nameEl = card.querySelector('h3,h4');
      if (!nameEl) return;
      var name = nameEl.textContent.trim();
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'sw-heart' + (favs.indexOf(name) > -1 ? ' loved' : '');
      b.textContent = '♥';
      b.setAttribute('aria-label', name + ' favourite karo');
      b.setAttribute('aria-pressed', favs.indexOf(name) > -1 ? 'true' : 'false');
      b.addEventListener('click', function (e) {
        e.stopPropagation();
        var f = loadFavs(), i = f.indexOf(name);
        if (i > -1) f.splice(i, 1); else f.push(name);
        saveFavs(f);
        var loved = f.indexOf(name) > -1;
        $$('.fm-card,.bs-card').forEach(function (c) {
          var n = c.querySelector('h3,h4'), h = c.querySelector('.sw-heart');
          if (n && h && n.textContent.trim() === name) {
            h.classList.toggle('loved', loved);
            h.setAttribute('aria-pressed', loved ? 'true' : 'false');
          }
        });
        b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop');
        vib(loved ? [10, 30, 18] : 8);
      });
      card.appendChild(b);
    });
  }

  /* ---------- 4. Shared element: card image pop + cart bar pop on add ---------- */
  document.addEventListener('click', function (e) {
    var add = e.target.closest('.fm-add');
    if (!add) return;
    var card = add.closest('.fm-card,.bs-card');
    var img = card && card.querySelector('.ph img');
    if (img && !reduced) {
      img.classList.remove('sw-shared-pop'); void img.offsetWidth; img.classList.add('sw-shared-pop');
    }
    vib(12);
    setTimeout(function () {
      var bar = document.getElementById('cartBar');
      if (bar && bar.classList.contains('show') && !reduced) {
        bar.classList.remove('sw-bar-pop'); void bar.offsetWidth; bar.classList.add('sw-bar-pop');
      }
    }, 650);
  }, true);

  /* ---------- 5. Velocity tilt ---------- */
  if (!reduced) {
    var lastY = window.scrollY, lastT = performance.now(), tilt = 0, raf = null;
    function decay() {
      tilt *= 0.82;
      if (Math.abs(tilt) < 0.05) {
        tilt = 0;
        document.body.classList.remove('sw-tilting');
        document.body.style.removeProperty('--sw-tilt');
        raf = null;
        return;
      }
      document.body.style.setProperty('--sw-tilt', tilt.toFixed(2) + 'deg');
      raf = requestAnimationFrame(decay);
    }
    window.addEventListener('scroll', function () {
      var now = performance.now(), y = window.scrollY;
      var v = (y - lastY) / Math.max(1, now - lastT); /* px per ms */
      lastY = y; lastT = now;
      tilt = Math.max(-2.5, Math.min(2.5, v * 1.6));
      if (Math.abs(tilt) > 0.25) {
        document.body.classList.add('sw-tilting');
        document.body.style.setProperty('--sw-tilt', tilt.toFixed(2) + 'deg');
        if (!raf) raf = requestAnimationFrame(decay);
      }
    }, { passive: true });
  }

  /* ---------- 7. Number roll ---------- */
  function rollify(el) {
    if (!el || el.dataset.swRoll) return;
    el.dataset.swRoll = '1';
    el.classList.add('sw-roll');
    var prev = parseFloat((el.textContent || '').replace(/[^0-9.]/g, '')) || 0;
    new MutationObserver(function () {
      var cur = parseFloat((el.textContent || '').replace(/[^0-9.]/g, '')) || 0;
      if (cur !== prev && !reduced) {
        el.style.setProperty('--sw-roll-from', (cur > prev ? 10 : -10) + 'px');
        el.classList.remove('sw-rolling'); void el.offsetWidth; el.classList.add('sw-rolling');
      }
      prev = cur;
    }).observe(el, { childList: true, characterData: true, subtree: true });
  }
  ['cartTotal', 'cartBarTotal', 'cartCount', 'qVal'].forEach(function (id) { rollify(document.getElementById(id)); });
  var cartList = document.getElementById('cartList');
  if (cartList) new MutationObserver(function () {
    $$('.cqty b', cartList).forEach(rollify);
  }).observe(cartList, { childList: true, subtree: true });

  /* ---------- 8. Stack recede when drawer opens ---------- */
  var drawer = document.getElementById('drawer');
  if (drawer) {
    var syncDrawer = function () {
      document.body.classList.toggle('sw-drawer-open', drawer.classList.contains('show'));
    };
    new MutationObserver(syncDrawer).observe(drawer, { attributes: true, attributeFilter: ['class'] });
    syncDrawer();
  }

  /* ---------- 9. Hold to confirm + 10. Button to progress ----------
     Visual gate only: after a ~900ms hold (or keyboard Enter, instantly)
     the original click flows through untouched, exactly once. */
  var btn = document.getElementById('checkoutBtn');
  if (btn) {
    var HOLD_MS = 900;
    var fill = document.createElement('span');
    fill.className = 'sw-hold-fill';
    fill.setAttribute('aria-hidden', 'true');
    btn.appendChild(fill);
    /* Page code sometimes sets btn.textContent (payment toggle) which would
       wipe the fill span — put it back whenever that happens. */
    new MutationObserver(function () {
      if (!btn.contains(fill)) btn.appendChild(fill);
    }).observe(btn, { childList: true });
    btn.title = 'Button dabaye rakho confirm karne ke liye';
    var holdStart = 0, holdDone = false, holdRaf = null, lockUntil = 0, hintTimer = null;

    function setP(p) { btn.style.setProperty('--sw-hold-p', p); }
    function cancelHold() {
      holdStart = 0; holdDone = false;
      if (holdRaf) cancelAnimationFrame(holdRaf);
      holdRaf = null; setP(0);
    }
    function tick() {
      var p = Math.min(1, (Date.now() - holdStart) / HOLD_MS);
      setP(p);
      if (p >= 1) { holdDone = true; vib([14, 40, 14]); return; }
      holdRaf = requestAnimationFrame(tick);
    }
    btn.addEventListener('pointerdown', function (e) {
      if (btn.disabled || e.button > 0) return;
      holdStart = Date.now(); holdDone = false;
      if (holdRaf) cancelAnimationFrame(holdRaf);
      holdRaf = requestAnimationFrame(tick);
    }, true);
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (ev) {
      btn.addEventListener(ev, function () {
        if (!holdDone) cancelHold();
      }, true);
    });
    btn.addEventListener('contextmenu', function (e) { if (!btn.disabled) e.preventDefault(); });

    function startProgress() {
      btn.classList.add('sw-progress');
      lockUntil = Date.now() + 1400;
      setTimeout(function () {
        btn.classList.remove('sw-progress');
        cancelHold();
      }, 3800);
    }
    btn.addEventListener('click', function (e) {
      if (btn.disabled) return;
      if (Date.now() < lockUntil) { e.preventDefault(); e.stopImmediatePropagation(); return; }
      var keyboard = e.detail === 0; /* Enter/Space: instant, accessible */
      if (keyboard || holdDone) { startProgress(); return; }
      /* Not held long enough: block this click, show hint, original flow untouched. */
      e.preventDefault();
      e.stopImmediatePropagation();
      cancelHold();
      vib([22, 34, 22]);
      btn.classList.remove('sw-hint'); void btn.offsetWidth; btn.classList.add('sw-hint');
      var orig = btn.childNodes[0] ? btn.childNodes[0].textContent : '';
      if (btn.childNodes[0]) btn.childNodes[0].textContent = 'Dabaye rakho confirm karne ke liye…';
      clearTimeout(hintTimer);
      hintTimer = setTimeout(function () {
        if (btn.childNodes[0]) btn.childNodes[0].textContent = orig;
      }, 1400);
    }, true);
  }

  /* Hearts: cards are rendered by page scripts; poll briefly until they exist. */
  addHearts();
  var tries = 0;
  var poll = setInterval(function () {
    addHearts();
    movePill();
    if (++tries > 20 || document.querySelector('.sw-heart')) clearInterval(poll);
  }, 300);
})();

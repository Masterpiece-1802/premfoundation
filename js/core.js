/* ==========================================================================
   PREM FOUNDATION — CORE RUNTIME (Theme, Navbar, Experience Years, Animations)
   Lightweight, defensive, 60fps GPU-composited animations, zero errors.
   ========================================================================== */
(function () {
  'use strict';

  const CURRENT_YEAR = new Date().getFullYear();
  const PF_FOUNDED_YEAR = 2012;
  const RAJU_START_YEAR = 1994;

  window.PF_YEARS = {
    current: CURRENT_YEAR,
    foundation: Math.max(14, CURRENT_YEAR - PF_FOUNDED_YEAR),
    raju: Math.max(32, CURRENT_YEAR - RAJU_START_YEAR)
  };

  /* -------------------- Theme Management -------------------- */
  const THEME_KEY = 'pf-theme';

  function getInitialTheme() {
    try {
      const saved = localStorage.getItem(THEME_KEY);
      if (saved === 'light' || saved === 'dark') return saved;
    } catch (e) {}
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches
      ? 'dark'
      : 'light';
  }

  function applyTheme(theme, animate) {
    const html = document.documentElement;
    if (animate) {
      html.classList.add('pf-theme-animating');
      window.setTimeout(() => html.classList.remove('pf-theme-animating'), 350);
    }
    html.setAttribute('data-theme', theme);
    html.setAttribute('data-bs-theme', theme);

    // Sync browser theme-color meta
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', theme === 'dark' ? '#060b18' : '#faf8f4');
    }

    // Update toggle button icon & label
    document.querySelectorAll('[data-theme-toggle]').forEach((btn) => {
      const icon = btn.querySelector('i');
      if (icon) {
        icon.className = theme === 'dark' ? 'fas fa-sun' : 'fas fa-moon';
      }
      btn.setAttribute(
        'aria-label',
        theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'
      );
      btn.setAttribute(
        'title',
        theme === 'dark' ? 'Light Mode' : 'Dark Mode'
      );
    });

    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch (e) {}
  }

  // Apply immediately if inline head snippet wasn't executed
  if (!document.documentElement.getAttribute('data-theme')) {
    applyTheme(getInitialTheme(), false);
  }

  /* -------------------- Toast Helper -------------------- */
  window.pfToast = function (message, icon) {
    let container = document.getElementById('pfToastContainer');
    if (!container) {
      container = document.createElement('div');
      container.id = 'pfToastContainer';
      container.className = 'pf-toast-container';
      document.body.appendChild(container);
    }
    const toast = document.createElement('div');
    toast.className = 'pf-toast';
    toast.innerHTML = `<i class="${icon || 'fas fa-check-circle'}" style="color:#f0c048"></i><span></span>`;
    toast.querySelector('span').textContent = message;
    container.appendChild(toast);
    setTimeout(() => {
      toast.style.transition = 'opacity 0.25s ease, transform 0.25s ease';
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(10px)';
      setTimeout(() => toast.remove(), 260);
    }, 2600);
  };

  /* -------------------- Clipboard Helper -------------------- */
  window.pfCopy = function (text, successMsg) {
    const done = () => window.pfToast(successMsg || 'Copied to clipboard!', 'fas fa-copy');
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(done).catch(() => fallbackCopy(text, done));
    } else {
      fallbackCopy(text, done);
    }
  };

  function fallbackCopy(text, cb) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand('copy');
      cb();
    } catch (e) {}
    ta.remove();
  }

  /* -------------------- Dynamic Experience Years -------------------- */
  function updateDynamicYears() {
    document.querySelectorAll('[data-since]').forEach((el) => {
      const start = parseInt(el.getAttribute('data-since'), 10);
      if (!isNaN(start) && start > 1900 && start <= CURRENT_YEAR) {
        const diff = CURRENT_YEAR - start;
        const suffix = el.getAttribute('data-suffix') ?? '+';
        if (el.hasAttribute('data-target')) {
          el.setAttribute('data-target', String(diff));
        } else {
          el.textContent = `${diff}${suffix}`;
        }
      }
    });
    document.querySelectorAll('[data-current-year]').forEach((el) => {
      el.textContent = String(CURRENT_YEAR);
    });
  }

  /* -------------------- Navbar, Dropdowns, Active Link -------------------- */
  function initNavbar() {
    const nav = document.querySelector('.pf-navbar');
    if (!nav) return;

    const burger = nav.querySelector('[data-nav-burger]');
    const dropdowns = nav.querySelectorAll('.pf-dropdown');

    // Sync active link based on current URL path
    const rawPath = window.location.pathname.replace(/\/+$/, '').replace(/\.html$/, '') || '/';
    const pageKey = rawPath === '/index' ? '/' : rawPath;
    nav.querySelectorAll('a[href]').forEach((link) => {
      const href = link.getAttribute('href');
      if (!href || href.startsWith('#') || href.startsWith('http')) return;
      const norm = href.replace(/\/+$/, '').replace(/\.html$/, '') || '/';
      if (norm === pageKey || (norm === '/' && pageKey === '/')) {
        link.classList.add('active');
        const parentDrop = link.closest('.pf-dropdown');
        if (parentDrop) {
          const toggle = parentDrop.querySelector('.pf-nav-link');
          if (toggle) toggle.classList.add('active');
        }
      }
    });

    if (burger) {
      burger.addEventListener('click', () => {
        const isOpen = nav.classList.toggle('menu-open');
        burger.setAttribute('aria-expanded', String(isOpen));
        const icon = burger.querySelector('i');
        if (icon) icon.className = isOpen ? 'fas fa-times' : 'fas fa-bars';
      });
    }

    dropdowns.forEach((drop) => {
      const btn = drop.querySelector('button.pf-nav-link, a.pf-dropdown-toggle');
      if (!btn) return;
      btn.addEventListener('click', (e) => {
        if (window.innerWidth <= 1120) {
          e.preventDefault();
          const wasOpen = drop.classList.contains('open');
          dropdowns.forEach((d) => d.classList.remove('open'));
          if (!wasOpen) drop.classList.add('open');
        }
      });
    });

    // Close mobile menu when clicking a real link
    nav.querySelectorAll('.pf-nav-menu-wrap a[href]').forEach((a) => {
      if (a.getAttribute('href') === '#') return;
      a.addEventListener('click', () => {
        nav.classList.remove('menu-open');
        if (burger) {
          burger.setAttribute('aria-expanded', 'false');
          const icon = burger.querySelector('i');
          if (icon) icon.className = 'fas fa-bars';
        }
      });
    });

    // Close menu on outside click / Escape
    document.addEventListener('click', (e) => {
      if (!nav.contains(e.target)) {
        nav.classList.remove('menu-open');
        dropdowns.forEach((d) => d.classList.remove('open'));
        if (burger) {
          burger.setAttribute('aria-expanded', 'false');
          const icon = burger.querySelector('i');
          if (icon) icon.className = 'fas fa-bars';
        }
      }
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        nav.classList.remove('menu-open');
        dropdowns.forEach((d) => d.classList.remove('open'));
      }
    });
  }

  /* -------------------- Scroll Effects (Single rAF listener) -------------------- */
  function initScrollEffects() {
    const nav = document.querySelector('.pf-navbar');
    let progressBar = document.querySelector('.pf-scroll-progress');
    if (!progressBar) {
      progressBar = document.createElement('div');
      progressBar.className = 'pf-scroll-progress';
      document.body.prepend(progressBar);
    }

    let backTop = document.getElementById('pfBackToTop');
    if (!backTop) {
      backTop = document.createElement('button');
      backTop.id = 'pfBackToTop';
      backTop.type = 'button';
      backTop.className = 'pf-back-to-top';
      backTop.setAttribute('aria-label', 'Back to top');
      backTop.innerHTML = '<i class="fas fa-arrow-up"></i>';
      document.body.appendChild(backTop);
    }
    backTop.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });

    let ticking = false;
    function onScroll() {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        const y = window.scrollY || document.documentElement.scrollTop;
        const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
        progressBar.style.transform = `scaleX(${Math.min(1, y / max)})`;
        if (nav) nav.classList.toggle('scrolled', y > 36);
        document.body.classList.toggle('pf-scrolled', y > 180);
        backTop.classList.toggle('visible', y > 420);
        ticking = false;
      });
    }

    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  /* -------------------- IntersectionObserver Reveal & Counters -------------------- */
  function initReveals() {
    const items = document.querySelectorAll('[data-reveal]');
    if (!items.length) return;

    if (!('IntersectionObserver' in window)) {
      items.forEach((el) => el.classList.add('revealed'));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const el = entry.target;
            const delay = parseInt(el.getAttribute('data-reveal-delay') || '0', 10);
            if (delay > 0) {
              el.style.transitionDelay = `${delay}ms`;
            }
            el.classList.add('revealed');
            observer.unobserve(el);
          }
        });
      },
      { threshold: 0.1, rootMargin: '0px 0px -40px 0px' }
    );

    items.forEach((el) => observer.observe(el));
  }

  function initCounters() {
    const counters = document.querySelectorAll('[data-counter]');
    if (!counters.length) return;

    const animate = (el) => {
      if (el.dataset.counted === '1') return;
      el.dataset.counted = '1';
      const target = parseFloat(el.getAttribute('data-target') || el.textContent.replace(/[^\d.]/g, '')) || 0;
      const decimals = parseInt(el.getAttribute('data-decimals') || '0', 10);
      const suffix = el.getAttribute('data-counter-suffix') || '';
      const duration = 1500;
      const start = performance.now();

      const tick = (now) => {
        const t = Math.min(1, (now - start) / duration);
        // Cubic ease-out
        const eased = 1 - Math.pow(1 - t, 3);
        const val = target * eased;
        el.textContent = (decimals ? val.toFixed(decimals) : Math.floor(val).toLocaleString('en-IN')) + suffix;
        if (t < 1) requestAnimationFrame(tick);
        else el.textContent = (decimals ? target.toFixed(decimals) : target.toLocaleString('en-IN')) + suffix;
      };
      requestAnimationFrame(tick);
    };

    if (!('IntersectionObserver' in window)) {
      counters.forEach(animate);
      return;
    }

    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            animate(entry.target);
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.35 }
    );
    counters.forEach((el) => obs.observe(el));
  }

  /* -------------------- Initials Avatar Fallback -------------------- */
  function initAvatarFallbacks() {
    document.querySelectorAll('img[data-avatar-name]').forEach((img) => {
      const replace = () => {
        const name = (img.getAttribute('data-avatar-name') || 'PF')
          .replace(/^(Mr\.|Mrs\.|Ms\.|Dr\.|Adv\.|Prof\.)\s*/i, '')
          .trim();
        const parts = name.split(/\s+/).filter(Boolean);
        const initials = ((parts[0]?.[0] || '') + (parts[parts.length - 1]?.[0] || parts[0]?.[1] || '')).toUpperCase();
        const div = document.createElement('div');
        div.className = 'pf-avatar-fallback';
        div.setAttribute('role', 'img');
        div.setAttribute('aria-label', img.alt || name);
        div.textContent = initials || 'PF';
        img.replaceWith(div);
      };
      if (img.complete && img.naturalWidth === 0) {
        replace();
      } else {
        img.addEventListener('error', replace, { once: true });
      }
    });
  }

  /* -------------------- Page-Unique Dynamic Ambient Backdrops -------------------- */
  function detectPageKey() {
    const raw = (window.location.pathname || '/').replace(/\/+$/, '').replace(/\.html$/i, '') || '/';
    if (raw === '/' || raw === '/index') return 'home';
    const slug = raw.split('/').pop().toLowerCase();
    const known = ['about', 'donate', 'premangan', 'projects', 'volunteer', 'contact', 'team', 'updates', 'legal', 'thank-you'];
    return known.includes(slug) ? slug : 'home';
  }

  function initGlobalBackdrop() {
    const page = detectPageKey();
    document.documentElement.setAttribute('data-pf-page', page);
    if (document.querySelector('.pf-bg-fx')) return;

    const fx = document.createElement('div');
    fx.className = `pf-bg-fx pf-fx-${page}`;
    fx.setAttribute('aria-hidden', 'true');

    const motifs = {
      home:
        '<span class="pf-motif pf-m-ring" style="width:420px;height:420px;top:14%;left:-110px"></span>' +
        '<span class="pf-motif pf-m-ring" style="width:320px;height:320px;bottom:10%;right:-80px;animation-direction:reverse"></span>' +
        '<span class="pf-motif pf-m-dot" style="top:24%;right:14%"></span>' +
        '<span class="pf-motif pf-m-dot pf-m-sm" style="top:68%;left:12%;animation-delay:-4s"></span>',
      about:
        '<span class="pf-motif pf-m-arc" style="width:520px;height:520px;top:8%;right:-180px"></span>' +
        '<span class="pf-motif pf-m-arc" style="width:420px;height:420px;bottom:6%;left:-160px;animation-delay:-6s"></span>' +
        '<span class="pf-motif pf-m-line-v" style="left:10%"></span>' +
        '<span class="pf-motif pf-m-line-v" style="right:10%"></span>',
      donate:
        '<span class="pf-motif pf-m-halo" style="width:320px;height:320px;top:16%;left:-80px;opacity:0.5"></span>' +
        '<span class="pf-motif pf-m-halo" style="width:280px;height:280px;bottom:14%;right:-60px;animation-delay:-5s;opacity:0.45"></span>' +
        '<span class="pf-motif pf-m-spark" style="left:12%;animation-delay:-2s"></span>' +
        '<span class="pf-motif pf-m-spark pf-m-spark-coral" style="left:28%;animation-delay:-8s"></span>' +
        '<span class="pf-motif pf-m-spark" style="left:48%;animation-delay:-5s"></span>' +
        '<span class="pf-motif pf-m-spark pf-m-spark-mint" style="left:68%;animation-delay:-11s"></span>' +
        '<span class="pf-motif pf-m-spark" style="left:84%;animation-delay:-3s"></span>' +
        '<span class="pf-motif pf-m-spark pf-m-spark-coral" style="left:92%;animation-delay:-9s"></span>',
      premangan:
        '<span class="pf-motif pf-m-petal" style="top:18%;left:10%;animation-delay:-1s"></span>' +
        '<span class="pf-motif pf-m-petal" style="top:46%;right:9%;animation-delay:-5s"></span>' +
        '<span class="pf-motif pf-m-petal" style="top:74%;left:18%;animation-delay:-8s"></span>' +
        '<span class="pf-motif pf-m-halo" style="width:480px;height:480px;bottom:-160px;left:50%;margin-left:-240px"></span>',
      projects:
        '<span class="pf-motif pf-m-topo" style="width:520px;height:520px;top:12%;left:-160px"></span>' +
        '<span class="pf-motif pf-m-topo" style="width:460px;height:460px;bottom:8%;right:-150px;animation-delay:-8s"></span>' +
        '<span class="pf-motif pf-m-pill-float" style="top:34%;right:10%"></span>' +
        '<span class="pf-motif pf-m-pill-float" style="top:64%;left:8%;animation-delay:-5s"></span>',
      volunteer:
        '<span class="pf-motif pf-m-streak pf-st-1"></span>' +
        '<span class="pf-motif pf-m-streak pf-st-2"></span>' +
        '<span class="pf-motif pf-m-streak pf-st-3"></span>' +
        '<span class="pf-motif pf-m-glow-bar pf-gb-1"></span>' +
        '<span class="pf-motif pf-m-glow-bar pf-gb-2"></span>',
      contact:
        '<span class="pf-motif pf-m-beacon" style="top:28%;left:14%"></span>' +
        '<span class="pf-motif pf-m-beacon" style="bottom:20%;right:14%;animation-delay:-3s"></span>' +
        '<span class="pf-motif pf-m-dot" style="top:28%;left:14%"></span>' +
        '<span class="pf-motif pf-m-dot" style="bottom:20%;right:14%;animation-delay:-3s"></span>',
      team:
        '<span class="pf-motif pf-m-halo" style="width:400px;height:400px;top:10%;left:6%"></span>' +
        '<span class="pf-motif pf-m-halo" style="width:360px;height:360px;bottom:8%;right:6%;animation-delay:-6s"></span>' +
        '<span class="pf-motif pf-m-facet" style="width:68px;height:68px;top:46%;right:12%;animation-delay:-4s"></span>',
      updates:
        '<span class="pf-motif pf-m-pulse-dot" style="top:22%;left:10%"></span>' +
        '<span class="pf-motif pf-m-pulse-dot" style="top:54%;right:11%;animation-delay:-2.5s"></span>' +
        '<span class="pf-motif pf-m-pulse-dot" style="bottom:22%;left:26%;animation-delay:-4.5s"></span>' +
        '<span class="pf-motif pf-m-pill-float" style="top:38%;right:24%;animation-delay:-3s"></span>',
      legal:
        '<span class="pf-motif pf-m-line-v" style="left:8%"></span>' +
        '<span class="pf-motif pf-m-line-v" style="right:8%"></span>' +
        '<span class="pf-motif pf-m-halo" style="width:380px;height:380px;top:18%;right:-120px;opacity:0.45"></span>',
      'thank-you':
        '<span class="pf-motif pf-m-spark" style="left:14%;animation-delay:-1s"></span>' +
        '<span class="pf-motif pf-m-spark" style="left:30%;animation-delay:-4s"></span>' +
        '<span class="pf-motif pf-m-spark" style="left:58%;animation-delay:-2.5s"></span>' +
        '<span class="pf-motif pf-m-spark" style="left:76%;animation-delay:-6s"></span>' +
        '<span class="pf-motif pf-m-spark" style="left:88%;animation-delay:-3.5s"></span>' +
        '<span class="pf-motif pf-m-ring" style="width:460px;height:460px;top:12%;left:50%;margin-left:-230px"></span>'
    };

    fx.innerHTML =
      '<div class="pf-aurora-blob pf-ab-1"></div>' +
      '<div class="pf-aurora-blob pf-ab-2"></div>' +
      '<div class="pf-aurora-blob pf-ab-3"></div>' +
      '<div class="pf-aurora-blob pf-ab-4"></div>' +
      '<div class="pf-bg-grid"></div>' +
      '<div class="pf-bg-motifs">' + (motifs[page] || motifs.home) + '</div>';

    document.body.insertBefore(fx, document.body.firstChild);
  }

  /* -------------------- Bootstrap Smooth Init -------------------- */
  function boot() {
    // Re-sync toggle icon state after DOM loads
    applyTheme(document.documentElement.getAttribute('data-theme') || getInitialTheme(), false);
    initGlobalBackdrop();

    // Wire theme toggles
    document.querySelectorAll('[data-theme-toggle]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const cur = document.documentElement.getAttribute('data-theme') || 'light';
        const next = cur === 'dark' ? 'light' : 'dark';
        applyTheme(next, true);
        if (window.pfToast) {
          const lang = document.documentElement.getAttribute('lang') || 'en';
          const msg =
            lang === 'hi'
              ? next === 'dark' ? 'डार्क मोड चालू' : 'लाइट मोड चालू'
              : lang === 'mr'
              ? next === 'dark' ? 'डार्क मोड सुरू' : 'लाईट मोड सुरू'
              : next === 'dark' ? 'Dark mode enabled' : 'Light mode enabled';
          window.pfToast(msg, next === 'dark' ? 'fas fa-moon' : 'fas fa-sun');
        }
      });
    });

    updateDynamicYears();
    initNavbar();
    initScrollEffects();
    initReveals();
    initCounters();
    initAvatarFallbacks();
    initVisitorCounter();
    initMobileScrollThumb();
    registerServiceWorker();

    // Smooth anchor scrolling for in-page links
    document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
      const id = anchor.getAttribute('href');
      if (!id || id === '#' || id.length < 2) return;
      if (anchor.hasAttribute('data-bs-toggle')) return;
      anchor.addEventListener('click', (e) => {
        const target = document.querySelector(id);
        if (target) {
          e.preventDefault();
          target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      });
    });

    // Safe AOS init if loaded
    if (typeof window.AOS !== 'undefined') {
      window.AOS.init({ duration: 650, easing: 'ease-out-cubic', once: true, offset: 40 });
    }
  }

  /* -------------------- Mobile Fast-Scroll Thumb -------------------- */
  function initMobileScrollThumb() {
    if (!window.matchMedia || !window.matchMedia('(max-width: 991px)').matches) return;
    if (document.body.scrollHeight < window.innerHeight * 2) return;
    if (document.querySelector('.pf-scroll-thumb')) return;

    const thumb = document.createElement('button');
    thumb.type = 'button';
    thumb.className = 'pf-scroll-thumb';
    thumb.setAttribute('aria-label', 'Fast scroll');
    thumb.innerHTML = '<i class="fas fa-arrows-alt-v"></i>';

    const hint = document.createElement('div');
    hint.className = 'pf-scroll-hint';
    document.body.appendChild(thumb);
    document.body.appendChild(hint);

    const TOP_OFF = 72;
    const BOT_OFF = 86;
    const H = 42;
    let dragging = false;
    let hideTimer = null;

    function getHint(ratio) {
      if (ratio <= 0.03) return 'Top';
      if (ratio >= 0.97) return 'Footer';
      const heads = document.querySelectorAll('main h2');
      const pivot = window.innerHeight * 0.35;
      let label = '';
      for (let i = 0; i < heads.length; i++) {
        const r = heads[i].getBoundingClientRect();
        if (r.height > 0 && r.top <= pivot) {
          label = (heads[i].textContent || '').replace(/\s+/g, ' ').trim();
        } else if (r.top > pivot) break;
      }
      const pct = `${Math.round(ratio * 100)}%`;
      if (!label) return pct;
      return `${pct} · ${label.length > 18 ? label.slice(0, 17).trim() + '…' : label}`;
    }

    function sync(show) {
      if (document.body.classList.contains('modal-open')) {
        thumb.classList.remove('is-visible');
        hint.classList.remove('is-visible');
        return;
      }
      const vh = window.innerHeight;
      const max = Math.max(1, document.documentElement.scrollHeight - vh);
      const ratio = Math.min(1, Math.max(0, window.scrollY / max));
      const travel = Math.max(1, vh - TOP_OFF - BOT_OFF - H);
      const y = TOP_OFF + ratio * travel;
      thumb.style.transform = `translate3d(0, ${y}px, 0)`;
      hint.style.top = `${y + H / 2}px`;
      hint.textContent = getHint(ratio);
      if (show) {
        thumb.classList.add('is-visible');
        clearTimeout(hideTimer);
        hideTimer = setTimeout(() => {
          if (!dragging) {
            thumb.classList.remove('is-visible');
            hint.classList.remove('is-visible');
          }
        }, 1400);
      }
    }

    function scrollToClientY(clientY) {
      const vh = window.innerHeight;
      const travel = Math.max(1, vh - TOP_OFF - BOT_OFF - H);
      const ratio = Math.min(1, Math.max(0, (clientY - TOP_OFF - H / 2) / travel));
      const max = Math.max(0, document.documentElement.scrollHeight - vh);
      window.scrollTo({ top: ratio * max, behavior: 'auto' });
      sync(true);
    }

    thumb.addEventListener('touchstart', (e) => {
      dragging = true;
      thumb.classList.add('is-dragging', 'is-visible');
      hint.classList.add('is-visible');
      clearTimeout(hideTimer);
      if (e.touches[0]) scrollToClientY(e.touches[0].clientY);
    }, { passive: true });
    thumb.addEventListener('touchmove', (e) => {
      if (!dragging || !e.touches[0]) return;
      e.preventDefault();
      scrollToClientY(e.touches[0].clientY);
    }, { passive: false });
    const endDrag = () => {
      if (!dragging) return;
      dragging = false;
      thumb.classList.remove('is-dragging');
      hint.classList.remove('is-visible');
      sync(true);
    };
    window.addEventListener('touchend', endDrag, { passive: true });
    window.addEventListener('touchcancel', endDrag, { passive: true });
    window.addEventListener('scroll', () => sync(true), { passive: true });
  }

  /* -------------------- Shared D1 Visitor Counter (Session-Deduplicated) -------------------- */
  function initVisitorCounter() {
    const el = document.getElementById('visitorCounter');
    if (!el) return;
    const out = el.querySelector('.counter-value');

    let alreadyCounted = false;
    try {
      alreadyCounted = sessionStorage.getItem('pf_visited') === '1';
    } catch (e) {}

    fetch('/api/visitors', {
      method: alreadyCounted ? 'GET' : 'POST',
      headers: { Accept: 'application/json' }
    })
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error('non-200'))))
      .then((data) => {
        if (data && data.ok && data.total !== undefined && out) {
          out.textContent = Number(data.total).toLocaleString('en-IN');
          if (!alreadyCounted) {
            try { sessionStorage.setItem('pf_visited', '1'); } catch (e) {}
          }
          return;
        }
        throw new Error('bad payload');
      })
      .catch(() => {
        if (out) out.textContent = '2,620+';
      });
  }

  /* -------------------- Read-Only Offline Service Worker -------------------- */
  function registerServiceWorker() {
    if (!('serviceWorker' in navigator)) return;
    if (location.protocol !== 'https:' && location.hostname !== 'localhost' && location.hostname !== '127.0.0.1') return;
    window.addEventListener('load', () => {
      const hadController = Boolean(navigator.serviceWorker.controller);
      navigator.serviceWorker.register('/sw.js').catch(() => {});
      if (hadController) {
        navigator.serviceWorker.addEventListener('controllerchange', () => {
          if (window.__pfSwToastShown) return;
          window.__pfSwToastShown = true;
          const bar = document.createElement('div');
          bar.className = 'pf-toast';
          bar.style.cssText = 'position:fixed;bottom:20px;left:50%;transform:translateX(-50%);z-index:2200;display:flex;align-items:center;gap:10px;padding:10px 16px';
          bar.innerHTML = '<i class="fas fa-sync-alt" style="color:#f0c048"></i><span>New version ready</span><button type="button" class="btn btn-sm btn-warning fw-bold py-0 px-2" style="border-radius:999px;font-size:0.78rem">Refresh</button>';
          bar.querySelector('button').addEventListener('click', () => location.reload());
          document.body.appendChild(bar);
        });
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();

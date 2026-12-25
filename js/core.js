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

  /* -------------------- Global Dynamic Aurora Backdrop -------------------- */
  function initGlobalBackdrop() {
    if (document.querySelector('.pf-bg-fx')) return;
    const fx = document.createElement('div');
    fx.className = 'pf-bg-fx';
    fx.setAttribute('aria-hidden', 'true');
    fx.innerHTML =
      '<div class="pf-aurora-blob pf-ab-1"></div>' +
      '<div class="pf-aurora-blob pf-ab-2"></div>' +
      '<div class="pf-aurora-blob pf-ab-3"></div>' +
      '<div class="pf-aurora-blob pf-ab-4"></div>' +
      '<div class="pf-bg-grid"></div>' +
      '<div class="pf-bg-floaters">' +
      '<span class="pf-floater pf-fl-1"></span>' +
      '<span class="pf-floater pf-fl-2"></span>' +
      '<span class="pf-floater pf-fl-3"></span>' +
      '<span class="pf-floater pf-fl-4"></span>' +
      '<span class="pf-floater pf-fl-5"></span>' +
      '<span class="pf-floater pf-fl-6"></span>' +
      '</div>';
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

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();

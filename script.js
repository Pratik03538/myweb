(() => {
  const menuButton = document.querySelector('.menu-toggle');
  const menu = document.querySelector('.nav-links');
  const year = document.querySelector('#year');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const closeMenu = () => {
    menuButton?.setAttribute('aria-expanded', 'false');
    menuButton?.setAttribute('aria-label', 'Open navigation');
    menu?.classList.remove('is-open');
  };

  menuButton?.addEventListener('click', () => {
    const open = menuButton.getAttribute('aria-expanded') === 'true';
    menuButton.setAttribute('aria-expanded', String(!open));
    menuButton.setAttribute('aria-label', open ? 'Open navigation' : 'Close navigation');
    menu?.classList.toggle('is-open', !open);
  });
  menu?.querySelectorAll('a').forEach(link => link.addEventListener('click', closeMenu));
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') closeMenu();
  });
  document.addEventListener('click', event => {
    if (menu?.classList.contains('is-open') && !menu.contains(event.target) && !menuButton?.contains(event.target)) closeMenu();
  });
  window.addEventListener('resize', () => {
    if (window.innerWidth > 760) closeMenu();
  });

  if (year) year.textContent = String(new Date().getFullYear());

  // A slim scroll-progress indicator gives the long page a polished sense of movement.
  const progress = document.createElement('div');
  progress.className = 'scroll-progress';
  progress.setAttribute('aria-hidden', 'true');
  document.body.prepend(progress);
  let progressFrame = 0;
  const updateProgress = () => {
    if (progressFrame) return;
    progressFrame = window.requestAnimationFrame(() => {
      const range = document.documentElement.scrollHeight - window.innerHeight;
      const ratio = range > 0 ? Math.min(1, Math.max(0, window.scrollY / range)) : 0;
      progress.style.transform = 'scaleX(' + ratio + ')';
      document.querySelector('.header')?.classList.toggle('is-scrolled', window.scrollY > 8);
      progressFrame = 0;
    });
  };
  window.addEventListener('scroll', updateProgress, { passive: true });
  window.addEventListener('resize', updateProgress, { passive: true });
  updateProgress();

  // Stagger the cards as each section enters the viewport.
  const motionGroups = [
    '.stats-grid > .stat',
    '.skills-grid > .skill-card',
    '.approach-grid > .approach-card',
    '.projects-grid > .project-card',
    '.education-list > .education-item',
    '.cert-list > .cert-item'
  ];
  const motionItems = new Set();
  motionGroups.forEach(selector => {
    document.querySelectorAll(selector).forEach((item, index) => {
      item.classList.add('motion-item');
      item.style.setProperty('--item-delay', Math.min(index, 5) * 85 + 'ms');
      motionItems.add(item);
    });
  });

  const revealItems = [...document.querySelectorAll('.reveal')];
  const allAnimatedItems = [...new Set([...revealItems, ...motionItems])];

  if (!reducedMotion && 'IntersectionObserver' in window) {
    document.body.classList.add('js-motion');
    const revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add(motionItems.has(entry.target) ? 'is-inview' : 'is-visible');
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -38px 0px' });
    allAnimatedItems.forEach(item => revealObserver.observe(item));
  } else {
    allAnimatedItems.forEach(item => {
      item.classList.add(motionItems.has(item) ? 'is-inview' : 'is-visible');
    });
  }

  // Animate the four profile metrics once, preserving their leading zero.
  const countUp = (element) => {
    if (element.dataset.counted) return;
    element.dataset.counted = 'true';
    const original = element.textContent.trim();
    const target = Number(original);
    if (!Number.isFinite(target)) return;
    if (reducedMotion) return;
    const start = performance.now();
    const duration = 950;
    const tick = (now) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      element.textContent = String(Math.round(target * eased)).padStart(original.length, '0');
      if (progress < 1) window.requestAnimationFrame(tick);
      else element.textContent = original;
    };
    window.requestAnimationFrame(tick);
  };

  const stats = document.querySelectorAll('.stat-copy strong');
  if (!reducedMotion && 'IntersectionObserver' in window) {
    const statsObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          countUp(entry.target);
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.65 });
    stats.forEach(stat => statsObserver.observe(stat));
  } else {
    stats.forEach(stat => { stat.dataset.counted = 'true'; });
  }

  // Desktop pointer glow follows the cursor without adding layout movement.
  if (window.matchMedia('(pointer:fine)').matches && !reducedMotion) {
    document.querySelectorAll('.skill-card, .project-card').forEach(card => {
      card.addEventListener('pointermove', event => {
        const rect = card.getBoundingClientRect();
        card.style.setProperty('--spot-x', (event.clientX - rect.left) + 'px');
        card.style.setProperty('--spot-y', (event.clientY - rect.top) + 'px');
      }, { passive: true });
    });
  }

  // Keep the current navigation item subtly highlighted while scrolling.
  const navLinks = [...(menu?.querySelectorAll('a[href^="#"]') || [])];
  const observedSections = navLinks
    .map(link => document.querySelector(link.getAttribute('href')))
    .filter(Boolean);
  if ('IntersectionObserver' in window) {
    const activeObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        navLinks.forEach(link => {
          const active = link.getAttribute('href') === '#' + entry.target.id;
          link.classList.toggle('is-active', active);
        });
      });
    }, { rootMargin: '-25% 0px -65% 0px', threshold: 0 });
    observedSections.forEach(section => activeObserver.observe(section));
  }

  // Local text fallbacks keep technology/social logos tidy if an external icon fails.
  document.querySelectorAll('.skill-brand-row img, .social-icon img').forEach(image => {
    const fallbackIcon = () => {
      if (!image.isConnected || image.dataset.fallbackApplied) return;
      image.dataset.fallbackApplied = 'true';
      const alt = (image.alt || image.closest('a')?.getAttribute('aria-label') || 'Technology').trim();
      const compact = alt.replace(/\s+(profile|logo)$/i, '').split(/[\s-]+/).map(part => part[0]).join('').slice(0, 3).toUpperCase();
      const fallback = document.createElement('span');
      fallback.className = 'brand-fallback';
      fallback.textContent = compact || 'IT';
      fallback.setAttribute('role', 'img');
      fallback.setAttribute('aria-label', alt + ' icon');
      image.replaceWith(fallback);
    };
    image.addEventListener('error', fallbackIcon, { once: true });
    if (image.complete && image.naturalWidth === 0) fallbackIcon();
  });

  // Accessible project screenshot lightbox and local fallback artwork.
  const lightbox = document.querySelector('#project-lightbox');
  const lightboxImage = document.querySelector('#lightbox-image');
  const lightboxCaption = document.querySelector('#lightbox-caption');
  document.querySelectorAll('img[data-fallback-src]').forEach(image => {
    const applyFallback = () => {
      if (image.dataset.fallbackApplied) return;
      image.dataset.fallbackApplied = 'true';
      const fallback = image.dataset.fallbackSrc;
      image.src = fallback;
      const trigger = image.closest('button[data-lightbox-src]');
      if (trigger) {
        trigger.dataset.lightboxSrc = fallback;
        trigger.dataset.lightboxCaption = 'Illustrative project artwork — repository screenshot could not be loaded';
        trigger.setAttribute('aria-label', 'Expand illustrative project artwork');
        const label = trigger.querySelector('.art-label') || trigger.querySelector('span');
        if (label) label.textContent = 'ILLUSTRATIVE PROJECT ARTWORK';
        trigger.classList.add('is-fallback');
      }
    };
    image.addEventListener('error', applyFallback, { once: true });
    if (image.complete && image.naturalWidth === 0) applyFallback();
  });
  document.addEventListener('click', event => {
    const trigger = event.target.closest('[data-lightbox-src]');
    if (trigger && lightbox && lightboxImage) {
      lightboxImage.src = trigger.dataset.lightboxSrc;
      lightboxImage.alt = trigger.querySelector('img')?.alt || trigger.getAttribute('aria-label') || 'Project screenshot';
      if (lightboxCaption) lightboxCaption.textContent = trigger.dataset.lightboxCaption || '';
      if (typeof lightbox.showModal === 'function') lightbox.showModal();
      return;
    }
    if (event.target.closest('.lightbox-close') && lightbox?.open) lightbox.close();
  });
  lightbox?.addEventListener('click', event => {
    if (event.target === lightbox) lightbox.close();
  });
})();
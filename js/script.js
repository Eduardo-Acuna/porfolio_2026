// ============ SCRIPT PRINCIPAL DEL PORTAFOLIO ============

document.addEventListener('DOMContentLoaded', () => {
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const scrollBehavior = () => motion.matches ? 'auto' : 'smooth';
  // ============ MENÚ MÓVIL ============
  const navToggle = document.getElementById('navToggle');
  const navLinks = document.getElementById('navLinks');

  if (navToggle && navLinks) {
    navToggle.addEventListener('click', () => {
      const isOpen = navLinks.classList.toggle('open');
      navToggle.classList.toggle('active', isOpen);
      navToggle.setAttribute('aria-expanded', isOpen);
    });

    navLinks.querySelectorAll('a').forEach(link => {
      link.addEventListener('click', () => {
        navLinks.classList.remove('open');
        navToggle.classList.remove('active');
        navToggle.setAttribute('aria-expanded', 'false');
      });
    });
  }

  // ============ MODO CLARO / OSCURO ============
  const themeToggle = document.getElementById('themeToggle');
  const rootEl = document.documentElement;
  let themeTimer;

  function applyTheme(theme){
    const isDark = theme === 'dark';
    rootEl.setAttribute('data-theme', theme);
    if (themeToggle){
      const label = isDark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro';
      themeToggle.setAttribute('aria-checked', String(isDark));
      themeToggle.setAttribute('aria-label', label);
      themeToggle.setAttribute('title', label);
    }
  }

  applyTheme(rootEl.dataset.theme);

  if (themeToggle){
    themeToggle.addEventListener('click', () => {
      // La clase habilita una transición suave de colores solo durante el cambio
      rootEl.classList.add('theme-transition');
      applyTheme(rootEl.getAttribute('data-theme') === 'dark' ? 'light' : 'dark');
      try {
        if (localStorage.getItem('portfolio-preferences') === 'accepted') {
          localStorage.setItem('portfolio-theme', rootEl.dataset.theme);
        }
      } catch {}
      clearTimeout(themeTimer);
      themeTimer = setTimeout(() => rootEl.classList.remove('theme-transition'), 450);
    });
  }

  // Preferencias de privacidad: solo se recuerda el tema con autorización.
  const privacyBanner = document.getElementById('privacyBanner');
  const privacySettings = document.getElementById('privacySettings');
  let privacyOpenedFromSettings = false;
  let savedPreference = null;
  try { savedPreference = localStorage.getItem('portfolio-preferences'); } catch {}
  if (privacyBanner && savedPreference !== 'accepted' && savedPreference !== 'rejected') {
    privacyBanner.hidden = false;
  }
  privacySettings?.addEventListener('click', () => {
    privacyOpenedFromSettings = true;
    privacyBanner.hidden = false;
    document.getElementById('privacyAccept')?.focus({ preventScroll: true });
  });
  function setPrivacyPreference(accepted) {
    try {
      localStorage.setItem('portfolio-preferences', accepted ? 'accepted' : 'rejected');
      if (accepted) localStorage.setItem('portfolio-theme', rootEl.dataset.theme);
      else localStorage.removeItem('portfolio-theme');
    } catch {}
    privacyBanner.hidden = true;
    const focusTarget = privacyOpenedFromSettings ? privacySettings : document.getElementById('contenido');
    focusTarget?.focus({ preventScroll: true });
    privacyOpenedFromSettings = false;
  }
  document.getElementById('privacyAccept')?.addEventListener('click', () => setPrivacyPreference(true));
  document.getElementById('privacyReject')?.addEventListener('click', () => setPrivacyPreference(false));

  // ============ FILAS DE HABILIDADES Y HERRAMIENTAS ============
  const canHover = window.matchMedia('(hover: hover)');
  const tabletLayout = window.matchMedia('(min-width: 761px) and (max-width: 1199px)');
  document.querySelectorAll('.chip-viewport').forEach(viewport => {
    const track = viewport.querySelector('.chip-box');
    const chips = [...track.children];
    const firstRowCopy = document.createElement('div');
    firstRowCopy.className = 'chip-first-row-copy';
    firstRowCopy.setAttribute('aria-hidden', 'true');
    let chipOffsets = [];
    let rows = [];
    let isVisible = !('IntersectionObserver' in window);
    let timer;
    let slide;

    function stopSlide() {
      slide?.cancel();
      slide = null;
      viewport.classList.remove('is-sliding');
    }

    function advance() {
      const copyOffset = firstRowCopy.offsetTop;
      if (viewport.scrollTop >= copyOffset - 1) viewport.scrollTop = 0;

      const start = viewport.scrollTop;
      const next = rows.find(offset => offset > start + 1);
      const distance = (next ?? copyOffset) - start;
      viewport.classList.add('is-sliding');
      slide = track.animate(
        [{transform: 'translateY(0)'}, {transform: `translateY(-${distance}px)`}],
        {duration: 620, easing: 'cubic-bezier(0.42, 0, 0.24, 1)', fill: 'forwards'}
      );
      slide.onfinish = () => {
        viewport.scrollTop = next ?? 0;
        stopSlide();
        scheduleAdvance();
      };
    }

    function scheduleAdvance() {
      clearTimeout(timer);
      const isInteracting = viewport.matches(':focus-within') || (canHover.matches && viewport.matches(':hover'));
      if (!isVisible || document.hidden || !viewport.classList.contains('is-paged') || isInteracting || slide) return;
      timer = setTimeout(advance, 6000);
    }

    function syncViewport() {
      stopSlide();
      const isPaged = tabletLayout.matches && rows.length > 1 && !motion.matches;
      viewport.classList.toggle('is-paged', isPaged);
      if (isPaged) {
        const firstRow = chips.filter((_, index) => chipOffsets[index] === rows[0]);
        firstRowCopy.replaceChildren(...firstRow.map(chip => chip.cloneNode(true)));
        track.append(firstRowCopy);
        viewport.tabIndex = 0;
      } else {
        firstRowCopy.remove();
        viewport.removeAttribute('tabindex');
      }
      viewport.scrollTop = 0;
      scheduleAdvance();
    }

    function updateRows() {
      const offsets = chips.map(chip => chip.offsetTop);
      if (offsets.every((offset, index) => offset === chipOffsets[index])) return;
      chipOffsets = offsets;
      rows = [...new Set(offsets)];
      syncViewport();
    }

    ['focusin', 'focusout', 'mouseenter', 'mouseleave', 'touchstart'].forEach(event => {
      viewport.addEventListener(event, scheduleAdvance, {passive: true});
    });
    motion.addEventListener('change', syncViewport);
    tabletLayout.addEventListener('change', syncViewport);
    document.addEventListener('visibilitychange', scheduleAdvance);

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([entry]) => {
        isVisible = entry.intersectionRatio >= 0.5;
        scheduleAdvance();
      }, {threshold: 0.5}).observe(viewport);
    }
    if ('ResizeObserver' in window) new ResizeObserver(updateRows).observe(track);
    else window.addEventListener('resize', updateRows);
    updateRows();
  });

  // ============ CARRUSELES (CERTIFICADOS Y PROYECTOS) ============

  function positions(track) {
    const cards = [...track.children];
    const max = Math.max(0, track.scrollWidth - track.clientWidth);
    const first = cards[0].getBoundingClientRect().left;
    const values = [...new Set(cards.map(card => Math.round(Math.min(max, Math.max(0, card.getBoundingClientRect().left - first)))))];
    if (values[values.length - 1] !== max) values.push(max);
    return values;
  }
  function nearest(track, values) {
    return values.reduce((best, value, i) => Math.abs(value - track.scrollLeft) < Math.abs(values[best] - track.scrollLeft) ? i : best, 0);
  }
  function visibleCertificateCount(track) {
    const card = track.querySelector('.cert-card');
    if (!card) return 1;
    if (getComputedStyle(card).scrollSnapAlign === 'center') return 1;
    const style = getComputedStyle(track);
    const gap = parseFloat(style.columnGap) || 0;
    const width = card.getBoundingClientRect().width;
    const available = track.clientWidth - (parseFloat(style.paddingLeft) || 0) - (parseFloat(style.paddingRight) || 0);
    return width > 0 ? Math.max(1, Math.floor((available + gap + 1) / (width + gap))) : 1;
  }
  function certificatePagePositions(track) {
    const values = positions(track);
    const count = visibleCertificateCount(track);
    const pages = values.filter((_, index) => index % count === 0);
    const last = values[values.length - 1];
    if (pages[pages.length - 1] !== last) pages.push(last);
    return pages;
  }
  function makeScrollByCard(track, byVisibleCount = false) {
    return direction => {
      if (!track) return;
      const values = byVisibleCount ? certificatePagePositions(track) : positions(track);
      const index = Math.max(0, Math.min(values.length - 1, nearest(track, values) + direction));
      track.scrollTo({left: values[index], behavior: scrollBehavior()});
    };
  }
  function addCarouselEdgePreview(track, card, side) {
    const preview = document.createElement('div');
    preview.className = `carousel-edge-preview ${side}`;
    preview.inert = true;
    preview.setAttribute('aria-hidden', 'true');
    const copy = card.cloneNode(true);
    copy.querySelectorAll('a').forEach(link => {
      link.removeAttribute('href');
      link.removeAttribute('data-demo-video');
    });
    preview.append(copy);
    track.parentElement.append(preview);
  }

  function setupCarouselDots(track, dots, getPositions = positions) {
    if (!track || !dots) return;
    const prev = document.getElementById(track.id === 'certTrack' ? 'certPrev' : 'proyPrev');
    const next = document.getElementById(track.id === 'certTrack' ? 'certNext' : 'proyNext');
    if (track.childElementCount > 1) {
      addCarouselEdgePreview(track, track.lastElementChild, 'prev');
      addCarouselEdgePreview(track, track.firstElementChild, 'next');
    }
    let values = [];
    function update() {
      const index = nearest(track, values);
      const firstVisible = Math.max(0, Math.min(index - 3, values.length - 7));
      [...dots.children].forEach((dot,i) => {
        // Keep long certificate carousels compact, with the current position visible.
        dot.hidden = i < firstVisible || i >= firstVisible + 7;
        dot.classList.toggle('active', i === index);
        dot.classList.toggle('visited', i < index);
        dot.setAttribute('aria-current', i === index ? 'true' : 'false');
      });
      prev.disabled = track.scrollLeft <= 2;
      next.disabled = track.scrollLeft >= track.scrollWidth - track.clientWidth - 2;
    }
    function build() {
      values = getPositions(track);
      dots.replaceChildren(...values.map((value,i) => {
        const dot = document.createElement('button');
        dot.type = 'button';
        dot.className = 'carousel-dot';
        dot.setAttribute('aria-label', `Ir al grupo ${i+1} de ${values.length}`);
        dot.setAttribute('aria-controls', track.id);
        dot.addEventListener('click', () => track.scrollTo({left: value, behavior: scrollBehavior()}));
        return dot;
      }));
      update();
    }
    track.addEventListener('scroll', update, {passive:true});
    if ('ResizeObserver' in window) new ResizeObserver(build).observe(track);
    else window.addEventListener('resize', build);
    build();
  }

  // --- Certificados ---
  const track = document.getElementById('certTrack');
  const prevBtn = document.getElementById('certPrev');
  const nextBtn = document.getElementById('certNext');
  const certDots = document.getElementById('certDots');
  const scrollByCard = makeScrollByCard(track);
  const scrollByPage = makeScrollByCard(track, true);

  if (prevBtn) prevBtn.addEventListener('click', () => scrollByPage(-1));
  if (nextBtn) nextBtn.addEventListener('click', () => scrollByPage(1));

  if (track) {
    track.addEventListener('keydown', (e) => {
      if (e.target !== track) return;
      if (e.key === 'ArrowLeft') { e.preventDefault(); scrollByCard(-1); }
      if (e.key === 'ArrowRight') { e.preventDefault(); scrollByCard(1); }
    });
    setupCarouselDots(track, certDots, certificatePagePositions);
  }

  // --- Proyectos ---
  const proyTrack = document.getElementById('proyTrack');
  const proyPrevBtn = document.getElementById('proyPrev');
  const proyNextBtn = document.getElementById('proyNext');
  const proyDots = document.getElementById('proyDots');
  const scrollProyByCard = makeScrollByCard(proyTrack);

  if (proyPrevBtn) proyPrevBtn.addEventListener('click', () => scrollProyByCard(-1));
  if (proyNextBtn) proyNextBtn.addEventListener('click', () => scrollProyByCard(1));

  if (proyTrack) {
    proyTrack.addEventListener('keydown', (e) => {
      if (e.target !== proyTrack) return;
      if (e.key === 'ArrowLeft') { e.preventDefault(); scrollProyByCard(-1); }
      if (e.key === 'ArrowRight') { e.preventDefault(); scrollProyByCard(1); }
    });
    setupCarouselDots(proyTrack, proyDots);
  }

  // ============ SCROLL TO TOP ============
  const scrollBtn = document.getElementById('scrollTop');
  if (scrollBtn) {
    scrollBtn.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: scrollBehavior() });
    });

    window.addEventListener('scroll', () => {
      const shouldShow = window.scrollY > 300;
      scrollBtn.style.opacity = shouldShow ? '1' : '0.4';
      scrollBtn.style.transform = shouldShow
        ? 'translateX(-50%) scale(1)'
        : 'translateX(-50%) scale(0.85)';
    });
  }

  // ============ NAV LINKS ACTIVE STATE ============
  const sections = document.querySelectorAll('section[id]');
  const navLinkItems = document.querySelectorAll('.nav-links a');

  if (sections.length && navLinkItems.length) {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          const id = entry.target.id;
          navLinkItems.forEach(link => {
            const isActive = link.getAttribute('href') === `#${id}`;
            link.classList.toggle('active', isActive);
            if (isActive) link.setAttribute('aria-current', 'location');
            else link.removeAttribute('aria-current');
          });
        }
      });
    }, {
      threshold: 0.3,
      rootMargin: '-20px 0px -20px 0px'
    });

    sections.forEach(section => observer.observe(section));
  }

  // ============ ANIMACIÓN DE ENTRADA ============
  function animateOnScroll(selector, delay = 0.08) {
    const elements = document.querySelectorAll(selector);
    if (motion.matches || !elements.length || !('IntersectionObserver' in window)) return;

    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.style.opacity = '1';
          entry.target.style.transform = 'translateY(0)';
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08 });

    elements.forEach((el, index) => {
      el.style.opacity = '0';
      el.style.transform = 'translateY(25px)';
      el.style.transition = `opacity 0.6s cubic-bezier(0.4, 0, 0.2, 1) ${Math.min(index, 3) * delay}s, transform 0.6s cubic-bezier(0.4, 0, 0.2, 1) ${Math.min(index, 3) * delay}s`;
      observer.observe(el);
    });
  }

  animateOnScroll('#proyTrack > .proyecto-card', 0.06);
  animateOnScroll('#certTrack > .cert-card', 0.05);
  animateOnScroll('.skill-block', 0.1);
  animateOnScroll('.sobre-texto, .sobre-fotos', 0.1);
  animateOnScroll('.section-title', 0);
  animateOnScroll('.footer-grid > *', 0.08);

  // ============ BARRA DE PROGRESO DE SCROLL ============
  const progressBar = document.getElementById('scrollProgressBar');
  if (progressBar) {
    const updateProgress = () => {
      const scrollTop = window.scrollY;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const pct = docHeight > 0 ? (scrollTop / docHeight) * 100 : 0;
      progressBar.style.width = `${pct}%`;
    };
    window.addEventListener('scroll', updateProgress, { passive: true });
    window.addEventListener('resize', updateProgress);
    updateProgress();
  }

});

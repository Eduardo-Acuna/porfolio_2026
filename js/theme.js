(() => {
  let theme;
  try {
    if (localStorage.getItem('portfolio-preferences') === 'accepted') {
      theme = localStorage.getItem('portfolio-theme');
    } else {
      localStorage.removeItem('portfolio-theme');
    }
  } catch { /* Storage may be disabled. */ }
  if (theme !== 'light' && theme !== 'dark') {
    theme = 'light';
  }
  document.documentElement.dataset.theme = theme;

  // Show the introduction on the first visit and while initial resources load.
  let finished = false;
  let revealTimer;
  let presentationTimer;
  let pageReady = false;
  let presentationComplete = false;
  let firstVisit = true;
  try { firstVisit = localStorage.getItem('portfolio-intro-seen') !== 'yes'; } catch {}
  presentationComplete = !firstVisit;
  const dismissLoader = () => {
    finished = true;
    clearTimeout(revealTimer);
    clearTimeout(presentationTimer);
    document.documentElement.classList.remove('page-is-loading');
    const loader = document.getElementById('pageLoader');
    if (loader) loader.hidden = true;
  };
  const finishWhenReady = () => {
    if (pageReady && presentationComplete) dismissLoader();
  };
  const ready = async () => {
    if (document.fonts?.ready) await document.fonts.ready.catch(() => {});
    const images = [...document.querySelectorAll('img:not([loading="lazy"])')];
    await Promise.allSettled(images.map(image => image.decode ? image.decode() : Promise.resolve()));
    pageReady = true;
    finishWhenReady();
  };
  if (document.readyState === 'complete') ready();
  else window.addEventListener('load', ready, {once: true});
  window.addEventListener('pageshow', event => {
    if (event.persisted) dismissLoader();
  });
  document.addEventListener('DOMContentLoaded', () => {
    if (finished) return;
    const showLoader = () => {
      if (finished) return;
      const loader = document.getElementById('pageLoader');
      if (!loader) return;
      loader.hidden = false;
      document.documentElement.classList.add('page-is-loading');
    };
    if (firstVisit) {
      showLoader();
      const image = document.querySelector('#pageLoader img');
      const startPresentation = () => {
        if (finished || presentationTimer) return;
        presentationTimer = setTimeout(() => {
          presentationComplete = true;
          try { localStorage.setItem('portfolio-intro-seen', 'yes'); } catch {}
          finishWhenReady();
        }, 2500);
      };
      if (!image || image.complete) startPresentation();
      else {
        image.addEventListener('load', startPresentation, {once: true});
        image.addEventListener('error', startPresentation, {once: true});
      }
    } else {
      revealTimer = setTimeout(showLoader, 180);
    }
  }, {once: true});
})();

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

  // Show loading feedback only while the initial resources are pending.
  let finished = false;
  let revealTimer;
  let fallbackTimer;
  const closeOnEscape = event => {
    if (event.key === 'Escape') dismissLoader();
  };
  const dismissLoader = () => {
    finished = true;
    clearTimeout(revealTimer);
    clearTimeout(fallbackTimer);
    document.removeEventListener('keydown', closeOnEscape);
    document.documentElement.classList.remove('page-is-loading');
    const loader = document.getElementById('pageLoader');
    if (loader) loader.hidden = true;
  };
  const ready = async () => {
    if (document.fonts?.ready) await document.fonts.ready.catch(() => {});
    const images = [...document.querySelectorAll('img:not([loading="lazy"])')];
    await Promise.allSettled(images.map(image => image.decode ? image.decode() : Promise.resolve()));
    dismissLoader();
  };
  if (document.readyState === 'complete') ready();
  else window.addEventListener('load', ready, {once: true});
  window.addEventListener('pageshow', event => {
    if (event.persisted) dismissLoader();
  });
  document.addEventListener('DOMContentLoaded', () => {
    if (finished) return;
    revealTimer = setTimeout(() => {
      if (finished) return;
      const loader = document.getElementById('pageLoader');
      if (!loader) return;
      loader.hidden = false;
      document.documentElement.classList.add('page-is-loading');
      document.addEventListener('keydown', closeOnEscape);
      fallbackTimer = setTimeout(dismissLoader, 1500);
    }, 180);
  }, {once: true});
})();

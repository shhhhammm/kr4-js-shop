// Применяем тему до загрузки стилей, чтобы при переходе страницы не мигали.
(() => {
  const key = 'shop-theme-v1';
  const systemTheme = window.matchMedia('(prefers-color-scheme: dark)');
  const root = document.documentElement;
  const listeners = new Set();

  function parseTheme(value) {
    return value === 'light' || value === 'dark' ? value : null;
  }

  let preference = null;
  try {
    preference = parseTheme(localStorage.getItem(key));
  } catch {
    // Если хранилище недоступно, тема действует на текущей странице.
  }

  function applyTheme() {
    const theme = preference ?? (systemTheme.matches ? 'dark' : 'light');
    if (root.dataset.theme === theme) return;
    root.dataset.theme = theme;
    listeners.forEach(listener => listener());
  }

  window.shopTheme = {
    get: () => root.dataset.theme,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    toggle() {
      preference = root.dataset.theme === 'dark' ? 'light' : 'dark';
      applyTheme();
      try {
        localStorage.setItem(key, preference);
      } catch {
        // Выбранная тема уже применена.
      }
    },
  };

  systemTheme.addEventListener('change', applyTheme);
  window.addEventListener('storage', event => {
    if (event.key !== key && event.key !== null) return;
    preference = parseTheme(event.newValue);
    applyTheme();
  });
  applyTheme();
})();

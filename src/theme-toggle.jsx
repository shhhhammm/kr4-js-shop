import React, { useSyncExternalStore } from 'react';
import { createRoot } from 'react-dom/client';

function ThemeToggle({ theme }) {
  const dark = useSyncExternalStore(theme.subscribe, theme.get) === 'dark';

  return (
    <button
      type="button"
      className="site-shortcut theme-toggle"
      aria-label="Тёмная тема"
      aria-pressed={dark}
      onClick={theme.toggle}
    >
      <span className={`ui-icon ui-icon--${dark ? 'moon' : 'sun'}`} aria-hidden="true" />
      Тема
    </button>
  );
}

export function mountThemeToggle() {
  const target = document.querySelector('.site-header__theme');
  if (target && window.shopTheme) {
    createRoot(target).render(<ThemeToggle theme={window.shopTheme} />);
  }
}

// Light/dark toggle: follows the system until the user picks, then remembers the choice.
const KEY = 'calc2:theme';
const root = document.documentElement;
const systemDark = matchMedia('(prefers-color-scheme: dark)');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');

function saved(): 'light' | 'dark' | null {
  try {
    const t = localStorage.getItem(KEY);
    return t === 'light' || t === 'dark' ? t : null;
  } catch {
    return null;
  }
}

export function initTheme(button: HTMLButtonElement): void {
  const isDark = () => (root.dataset.theme ?? (systemDark.matches ? 'dark' : 'light')) === 'dark';
  const sync = () => button.setAttribute('aria-pressed', String(isDark()));
  sync();
  systemDark.addEventListener('change', () => saved() || sync());
  button.addEventListener('click', () => {
    const next = isDark() ? 'light' : 'dark';
    if (!reduced.matches) {
      root.classList.add('theme-anim');
      setTimeout(() => root.classList.remove('theme-anim'), 350);
    }
    root.dataset.theme = next;
    try {
      localStorage.setItem(KEY, next);
    } catch {
      /* storage unavailable: the choice lasts for this visit */
    }
    sync();
  });
}

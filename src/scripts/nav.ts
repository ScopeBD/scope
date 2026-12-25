/**
 * Mobile full-screen navigation <dialog> controller.
 * Traps focus inside the dialog, closes on Escape or link click, locks body scroll.
 */

export function initNav(): () => void {
  const openBtn = document.querySelector<HTMLButtonElement>('[data-menu-open]');
  const dialog = document.querySelector<HTMLDialogElement>('[data-menu-dialog]');
  if (!openBtn || !dialog) return () => {};

  const closeBtn = dialog.querySelector<HTMLButtonElement>('[data-menu-close]');
  const ac = new AbortController();
  const { signal } = ac;

  function lockScroll(locked: boolean): void {
    document.body.classList.toggle('scroll-locked', locked);
  }

  function getFocusable(): HTMLElement[] {
    return Array.from(
      dialog!.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
      )
    );
  }

  function openMenu(): void {
    if (dialog!.open) return;
    dialog!.showModal();
    openBtn!.setAttribute('aria-expanded', 'true');
    lockScroll(true);
    closeBtn?.focus();
  }

  function closeMenu(): void {
    if (!dialog!.open) return;
    dialog!.close();
    openBtn!.setAttribute('aria-expanded', 'false');
    lockScroll(false);
    openBtn!.focus();
  }

  openBtn.addEventListener('click', openMenu, { signal });
  closeBtn?.addEventListener('click', closeMenu, { signal });

  // Native Escape triggers 'cancel' event; intercept to keep state & scroll clean
  dialog.addEventListener(
    'cancel',
    (e) => {
      e.preventDefault();
      closeMenu();
    },
    { signal }
  );

  // Close when following a link inside the menu
  dialog.addEventListener(
    'click',
    (e) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest('a[href]')) {
        dialog.close();
        openBtn.setAttribute('aria-expanded', 'false');
        lockScroll(false);
      }
    },
    { signal }
  );

  // Strict focus trap inside dialog
  dialog.addEventListener(
    'keydown',
    (e) => {
      if (e.key !== 'Tab' || !dialog.open) return;
      const items = getFocusable();
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    },
    { signal }
  );

  // Automatically close if viewport expands past mobile breakpoint
  const mq = window.matchMedia('(min-width: 760px)');
  mq.addEventListener(
    'change',
    (e) => {
      if (e.matches && dialog.open) {
        dialog.close();
        openBtn.setAttribute('aria-expanded', 'false');
        lockScroll(false);
      }
    },
    { signal }
  );

  return () => {
    ac.abort();
    if (dialog.open) dialog.close();
    lockScroll(false);
  };
}

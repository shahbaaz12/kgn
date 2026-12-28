'use strict';
(() => {
  const menu = document.querySelector('.kgn-menu');
  document.addEventListener('pointerdown', e => {
    if (!menu.contains(e.target)) menu.open = false;
  });
  document.addEventListener('focusin', e => {
    if (!menu.contains(e.target)) menu.open = false;
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && menu.open) {
      menu.open = false;
      menu.querySelector('summary').focus();
      e.stopPropagation();
    }
  }, true);
})();

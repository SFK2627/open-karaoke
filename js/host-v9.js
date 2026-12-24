/* V9 - local Host dashboard tabs. No Firebase changes. */
(() => {
  const tabs = [...document.querySelectorAll('[data-host-tab]')];
  if (!tabs.length) return;
  const panels = new Map(tabs.map(tab => [tab.dataset.hostTab, document.getElementById(tab.getAttribute('aria-controls'))]));
  function selectTab(name, focus = false) {
    tabs.forEach(tab => {
      const active = tab.dataset.hostTab === name;
      tab.setAttribute('aria-selected', String(active));
      tab.tabIndex = active ? 0 : -1;
      const panel = panels.get(tab.dataset.hostTab);
      if (panel) panel.hidden = !active;
      if (active && focus) tab.focus({ preventScroll: true });
    });
  }
  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => selectTab(tab.dataset.hostTab));
    tab.addEventListener('keydown', event => {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight' && event.key !== 'Home' && event.key !== 'End') return;
      event.preventDefault();
      const next = event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1 :
        (index + (event.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
      selectTab(tabs[next].dataset.hostTab, true);
    });
  });
  selectTab('queue');
  // Mirror already-present count labels without extra Firebase listeners.
  const pairs = [
    [document.getElementById('hostQueueCount'), document.getElementById('hostTabQueueCount')],
    [document.getElementById('guestCount'), document.getElementById('hostTabGuestCount')]
  ];
  if (window.MutationObserver) {
    pairs.forEach(([source, dest]) => {
      if (!source || !dest) return;
      const update = () => { dest.textContent = source.textContent.trim() || '0'; };
      new MutationObserver(update).observe(source, { childList: true, characterData: true, subtree: true });
      update();
    });
  }
})();

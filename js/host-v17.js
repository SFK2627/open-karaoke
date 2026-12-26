/* Open Karaoke V17: lightweight horizontal Host management navigation.
 * No Firebase listeners, no observers and no per-card event handlers.
 * Normal mode only; mouse wheel and keyboard can navigate horizontal lists.
 */
(() => {
  const ids = ['hostQueue', 'historyList', 'guestList'];
  for (const id of ids) {
    const list = document.getElementById(id);
    if (!list) continue;
    list.addEventListener('wheel', event => {
      if (document.body.classList.contains('tv-mode')) return;
      if (list.scrollWidth <= list.clientWidth + 2) return;
      if (event.ctrlKey || event.metaKey) return;
      const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
      if (!delta) return;
      list.scrollLeft += delta;
      event.preventDefault();
    }, { passive: false });
    list.addEventListener('keydown', event => {
      if (document.body.classList.contains('tv-mode')) return;
      if (event.target !== list) return; // do not steal arrows from card buttons
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      event.preventDefault();
      list.scrollBy({ left: (event.key === 'ArrowRight' ? 1 : -1) * Math.min(list.clientWidth * 0.75, 315), behavior: 'smooth' });
    });
  }
})();

/* Two-link landing screen: navigate with Smart TV arrows, select with OK. */
(() => {
  const links = Array.from(document.querySelectorAll('.landing-actions a[href]'));
  if (!links.length) return;
  const tvAgent = /smart.?tv|android tv|googletv|tizen|web0s|webos|netcast|bravia|aftb|aftt|aftm|hbbtv|vidaa|viera|opera tv/i;
  if (tvAgent.test(navigator.userAgent)) document.body.classList.add('tv-remote-active');
  document.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const key = event.key;
    const code = Number(event.keyCode || event.which || 0);
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(key) || [37,38,39,40].includes(code)) {
      document.body.classList.add('tv-remote-active');
      event.preventDefault();
      const current = links.indexOf(document.activeElement);
      const forward = ['ArrowRight', 'ArrowDown'].includes(key) || [39,40].includes(code);
      links[current < 0 ? 0 : (current + (forward ? 1 : links.length - 1)) % links.length].focus();
    } else if ((key === 'Enter' || key === 'Select' || code === 13 || code === 23) && !links.includes(document.activeElement)) {
      event.preventDefault();
      links[0].focus();
    }
  });
})();

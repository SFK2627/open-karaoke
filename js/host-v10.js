/* V10: Accessible, compact theme picker. The two original SELECT elements stay
   authoritative and continue to dispatch the same change events to host.js.
   No new Firebase write or session state is introduced here. */
(() => {
  const normalSelect = document.getElementById('tvThemeSelect');
  const quickSelect = document.getElementById('tvThemeQuickSelect');
  const normalButton = document.getElementById('tvThemeTriggerNormal');
  const quickButton = document.getElementById('tvThemeTriggerQuick');
  const menu = document.getElementById('tvThemeMenuV10');
  const optionsHost = document.getElementById('tvThemeMenuOptionsV10');
  if (!normalSelect || !quickSelect || !normalButton || !quickButton || !menu || !optionsHost) return;

  // These swatches use the existing 29 Host theme CSS palettes.
  const palette = {"classic":["#342418","#ff9b28"],"neon":["#251a4a","#8c70e8"],"studio":["#fffaf0","#c08b43"],"disco":["#3a163f","#d85da9"],"ocean":["#16495a","#4fc0d5"],"christmas":["#174936","#d9b85f"],"spider":["#29345a","#d95860"],"gold":["#33291a","#d4ae58"],"pink":["#743b67","#df8fc9"],"minimal":["#ffffff","#1f2937"],"maximal":["#60256d","#d54d9f"],"futuristic":["#123442","#4fd4e7"],"vector":["#286092","#e46656"],"collage":["#f8efdd","#b85249"],"retro":["#74482e","#d87532"],"cyberpunk":["#20242e","#28cbd2"],"popart":["#ffe87a","#d93649"],"glass":["rgba(69,91,128,.88)","#9ebfe8"],"clay":["#f2d8cf","#c46f69"],"pixel":["#292649","#75dc59"],"editorial":["#fffdf7","#a5292e"],"y2k":["#e8f2fb","#7c74dc"],"swiss":["#ffffff","#cf2731"],"surreal":["#57387b","#4fc4aa"],"bohemian":["#79513e","#c77658"],"victorian":["#432728","#9e4050"],"graffiti":["#30333c","#d74a8c"],"aurora":["#183b48","#7574da"],"handwritten":["#fffaf0","#3c64a1"]};
  const allThemes = Array.from(normalSelect.options).map((item) => ({
    value:item.value, name:item.textContent.trim(),
    quickName:quickSelect.querySelector(`option[value="${item.value}"]`)?.textContent.trim() || item.textContent.trim()
  }));
  let openButton = null;
  let activeIndex = 0;
  let selectionSource = null;
  const allButtons = [normalButton, quickButton];

  for (const theme of allThemes) {
    const item = document.createElement('button');
    item.type = 'button';
    item.className = 'tv-theme-choice';
    item.setAttribute('role','option');
    item.setAttribute('aria-selected','false');
    item.tabIndex = -1;
    item.dataset.theme = theme.value;
    const [bg,accent] = palette[theme.value] || ['#263249','#c4b5fd'];
    const swatch = document.createElement('span');
    swatch.className = 'tv-theme-swatch';
    swatch.style.setProperty('--swatch-bg',bg);
    swatch.style.setProperty('--swatch-accent',accent);
    swatch.setAttribute('aria-hidden','true');
    const dot = document.createElement('i');
    swatch.append(dot);
    const name = document.createElement('span');
    name.className = 'tv-theme-choice-name';
    name.textContent = theme.name;
    const mark = document.createElement('span');
    mark.className = 'tv-theme-choice-check';
    mark.setAttribute('aria-hidden','true');
    item.append(swatch,name,mark);
    item.addEventListener('click', () => choose(theme.value));
    optionsHost.append(item);
  }
  const options = Array.from(optionsHost.querySelectorAll('[data-theme]'));
  const themeById = new Map(allThemes.map(t => [t.value,t]));

  function chosenTheme() {
    return document.body.dataset.tvTheme || normalSelect.value || 'classic';
  }
  function syncUI() {
    const selected = chosenTheme();
    const label = themeById.get(selected) || allThemes[0];
    document.getElementById('tvThemeNameNormal').textContent = label.name;
    document.getElementById('tvThemeNameQuick').textContent = label.quickName;
    normalButton.setAttribute('aria-label',`Choose TV Theme. Current: ${label.name}`);
    quickButton.setAttribute('aria-label',`Choose TV Theme. Current: ${label.name}`);
    normalButton.disabled = normalSelect.disabled;
    quickButton.disabled = quickSelect.disabled;
    options.forEach((option,index) => {
      const active = option.dataset.theme === selected;
      option.setAttribute('aria-selected',String(active));
      option.querySelector('.tv-theme-choice-check').textContent = active ? '✓' : '';
      if (active) activeIndex = index;
    });
    if (openButton && openButton.disabled) closeMenu();
  }
  function repositionMenu() {
    if (!openButton || menu.hidden) return;
    const rect = openButton.getBoundingClientRect();
    const width = Math.min(310,window.innerWidth-16);
    const left = Math.max(8,Math.min(rect.right-width,window.innerWidth-width-8));
    // Prefer below the trigger; on TVs with a bottom header, pop upward.
    const maxHeight = Math.min(405,window.innerHeight-16);
    const below = window.innerHeight-rect.bottom-10;
    const above = rect.top-10;
    const openBelow = below >= Math.min(maxHeight,230) || below >= above;
    const height = Math.min(maxHeight, Math.max(160,openBelow ? below : above));
    menu.style.width = `${width}px`;
    menu.style.maxHeight = `${height}px`;
    menu.style.left = `${left}px`;
    if (openBelow) { menu.style.top = `${Math.max(8,rect.bottom+7)}px`; menu.style.bottom = 'auto'; }
    else { menu.style.top = 'auto'; menu.style.bottom = `${Math.max(8,window.innerHeight-rect.top+7)}px`; }
  }
  function focusOption(index) {
    activeIndex = (index+options.length)%options.length;
    options[activeIndex].focus({preventScroll:true});
    options[activeIndex].scrollIntoView({block:'nearest',inline:'nearest'});
  }
  function openMenu(button,source) {
    if (button.disabled) return;
    if (openButton===button && !menu.hidden) { closeMenu(); return; }
    if (openButton) closeMenu(false);
    openButton = button;
    selectionSource = source;
    syncUI();
    menu.hidden = false;
    allButtons.forEach(btn => btn.setAttribute('aria-expanded',String(btn===button)));
    repositionMenu();
    focusOption(activeIndex);
  }
  function closeMenu(restoreFocus=true) {
    if (!openButton) return;
    const previous=openButton;
    openButton = null;
    selectionSource = null;
    menu.hidden = true;
    allButtons.forEach(btn=>btn.setAttribute('aria-expanded','false'));
    if (restoreFocus && previous.isConnected && getComputedStyle(previous).display!=='none') previous.focus({preventScroll:true});
  }
  function choose(value) {
    const source = selectionSource || normalSelect;
    closeMenu();
    if (source.disabled || source.value === value) return;
    source.value = value;
    source.dispatchEvent(new Event('change',{bubbles:true}));
    // applyTvTheme() updates the body's data-tv-theme; observer below syncs the UI.
    queueMicrotask(syncUI);
  }
  normalButton.addEventListener('click', () => openMenu(normalButton,normalSelect));
  quickButton.addEventListener('click', () => openMenu(quickButton,quickSelect));
  document.addEventListener('pointerdown', event => {
    if (!menu.hidden && !menu.contains(event.target) && !allButtons.some(btn=>btn.contains(event.target))) closeMenu(false);
  },true);
  // Run before the existing TV D-pad keydown listener in document capture, so
  // arrows, OK, Back, etc. navigate the popup rather than affecting karaoke.
  window.addEventListener('keydown', event => {
    if (menu.hidden || !openButton) return;
    const key = event.key || '';
    const code = Number(event.keyCode || event.which || 0);
    const down = ['ArrowDown','Down'].includes(key) || code===40 || code===20;
    const up = ['ArrowUp','Up'].includes(key) || code===38 || code===19;
    const right = ['ArrowRight','Right'].includes(key) || code===39 || code===22;
    const left = ['ArrowLeft','Left'].includes(key) || code===37 || code===21;
    const ok = ['Enter','OK','Select','Accept'].includes(key) || code===13 || code===23 || code===66;
    const back = ['Escape','Back','GoBack','BrowserBack','Backspace'].includes(key) || [4,27,461,10009].includes(code);
    const menuKey = ['m','M','Menu','ContextMenu'].includes(key) || code===82 || code===93;
    if (down || up || right || left || ok || back || menuKey || key==='Home' || key==='End' || key===' ' || key==='Spacebar') {
      event.preventDefault(); event.stopImmediatePropagation();
      if (down || right) focusOption(activeIndex+1);
      else if (up || left) focusOption(activeIndex-1);
      else if (key==='Home') focusOption(0);
      else if (key==='End') focusOption(options.length-1);
      else if (ok || key===' ' || key==='Spacebar') choose(options[activeIndex].dataset.theme);
      else closeMenu();
    } else if (key==='Tab') closeMenu(false);
    else if (key.length===1 && /[a-z0-9]/i.test(key)) {
      const next = options.findIndex((option,index)=>index>activeIndex && option.dataset.theme.startsWith(key.toLowerCase()));
      if (next>=0) { event.preventDefault();event.stopImmediatePropagation();focusOption(next); }
    }
  },true);
  window.addEventListener('resize',repositionMenu);
  window.addEventListener('scroll',repositionMenu,true);
  document.addEventListener('fullscreenchange',repositionMenu);
  new MutationObserver(() => {
    syncUI();
    if (openButton && (openButton.closest('[hidden]') || getComputedStyle(openButton).display==='none')) closeMenu(false);
  }).observe(document.body,{attributes:true,attributeFilter:['data-tv-theme','class']});
  new MutationObserver(syncUI).observe(normalSelect,{attributes:true,attributeFilter:['disabled']});
  new MutationObserver(syncUI).observe(quickSelect,{attributes:true,attributeFilter:['disabled']});
  normalSelect.addEventListener('change',syncUI);
  quickSelect.addEventListener('change',syncUI);
  normalSelect.setAttribute('aria-hidden','true'); quickSelect.setAttribute('aria-hidden','true');
  normalSelect.tabIndex=-1; quickSelect.tabIndex=-1;
  document.body.classList.add('tv-v10-theme-ready');
  syncUI();
})();

// V18: fixed, safe, built-in karaoke shoutouts shared by Guest and Host.
// Only IDs travel via Firebase. User text is never accepted as a shoutout.
export const SHOUTOUTS = Object.freeze([
  { id: 'galing',    label: 'GALING!',     icon: '✦' },
  { id: 'bravo',     label: 'BRAVO!',      icon: '✷' },
  { id: 'birit',     label: 'BIRIT PA!',   icon: '♫' },
  { id: 'slay',      label: 'SLAY!',       icon: '♥' },
  { id: 'wow',       label: 'WOW!',        icon: '✸' },
  { id: 'gogo',      label: 'GO GO GO!',   icon: '➤' },
  { id: 'encore',    label: 'ENCORE!',     icon: '♪' },
  { id: 'angganda',  label: 'ANG GANDA!',  icon: '♡' },
  { id: 'sabay',     label: 'SABAY!',      icon: '♬' },
  { id: 'onemore',   label: 'ONE MORE!',   icon: '✧' }
]);
const BY_ID = new Map(SHOUTOUTS.map(item => [item.id,item]));
export function getShoutout(id) { return BY_ID.get(String(id || '')) || null; }
export function mountShoutoutChoices(root) {
  if (!root || root.children.length) return;
  const fragment=document.createDocumentFragment();
  SHOUTOUTS.forEach(({id,label,icon}) => {
    const button=document.createElement('button');
    button.type='button';
    button.className='guest-shoutout-choice';
    button.dataset.shoutout=id;
    button.setAttribute('aria-label', `Send ${label} shoutout`);
    const deco=document.createElement('span'); deco.className='guest-shoutout-deco'; deco.setAttribute('aria-hidden','true'); deco.textContent=icon;
    const word=document.createElement('strong'); word.textContent=label;
    button.append(deco,word);
    fragment.appendChild(button);
  });
  root.appendChild(fragment);
}

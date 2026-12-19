// Cozy Pastel art: small inline SVGs for customers, toppings and chili.
// Everything is drawn in code so the game stays a few files and works offline.
(function () {
  const LINE = '#8a6656';
  const INK = '#6b4a3c';
  const SKIN = ['#ffe0c7', '#f9d1b0', '#f0bf98', '#d9a47c', '#b98463', '#8e6248'];
  const HAIR = ['#5d4034', '#8a5a44', '#c98b6b', '#e8c07a', '#3e3036', '#b8a2d8', '#f4a6a0', '#9a9a9a', '#f3efe8'];
  const SHIRT = ['#a8d5ba', '#f7c6d0', '#b8a2d8', '#ffe3a3', '#a9cfe8', '#f4c7a1', '#d6e6a8', '#f4a6a0'];
  const pick = (a) => a[Math.floor(Math.random() * a.length)];

  function look() {
    return {
      skin: pick(SKIN), hair: pick(HAIR), shirt: pick(SHIRT),
      style: Math.floor(Math.random() * 5), extra: Math.floor(Math.random() * 6),
    };
  }

  function hairBack(l) {
    if (l.style === 3) return '<path d="M18 46 Q16 82 30 86 L70 86 Q84 82 82 46 Z" fill="' + l.hair + '" stroke="' + LINE + '" stroke-width="2.4"/>';
    if (l.style === 2) return '<circle cx="50" cy="10" r="10" fill="' + l.hair + '" stroke="' + LINE + '" stroke-width="2.4"/>';
    return '';
  }
  function hairFront(l) {
    const s = ' fill="' + l.hair + '" stroke="' + LINE + '" stroke-width="2.4" stroke-linejoin="round"';
    switch (l.style) {
      case 1: // spiky
        return '<path d="M19 42 L20 26 L28 30 L32 16 L40 24 L48 12 L55 23 L64 14 L67 27 L76 22 L80 40 Q66 30 50 31 Q32 31 19 42 Z"' + s + '/>';
      case 4: // cap
        return '<path d="M18 38 Q20 12 50 12 Q80 12 82 38 Z" fill="' + l.shirt + '" stroke="' + LINE + '" stroke-width="2.4"/><path d="M14 38 H66 Q66 44 60 44 H18 Q14 44 14 38 Z" fill="' + l.shirt + '" stroke="' + LINE + '" stroke-width="2.4"/>';
      default: // bowl cut, bun and long share a fringe
        return '<path d="M18 46 Q16 14 50 13 Q84 14 82 46 Q74 30 58 30 Q54 38 46 30 Q30 30 18 46 Z"' + s + '/>';
    }
  }

  // A chibi customer. CSS shows the angry face when a parent has .angry.
  function customer(l) {
    l = l || look();
    const glasses = l.extra === 1 ? '<g fill="none" stroke="' + INK + '" stroke-width="2"><circle cx="38" cy="50" r="7"/><circle cx="62" cy="50" r="7"/><path d="M45 50 H55"/></g>' : '';
    return '<svg class="chibi" viewBox="0 0 100 100" aria-hidden="true">' +
      hairBack(l) +
      '<path d="M16 100 Q16 74 50 72 Q84 74 84 100 Z" fill="' + l.shirt + '" stroke="' + LINE + '" stroke-width="2.4"/>' +
      '<path d="M42 73 L50 82 L58 73" fill="#fff" stroke="' + LINE + '" stroke-width="2"/>' +
      '<circle cx="50" cy="46" r="31" fill="' + l.skin + '" stroke="' + LINE + '" stroke-width="2.4"/>' +
      hairFront(l) +
      '<ellipse cx="31" cy="58" rx="6" ry="3.5" fill="#ff9aa2" opacity=".7"/><ellipse cx="69" cy="58" rx="6" ry="3.5" fill="#ff9aa2" opacity=".7"/>' +
      '<g class="face-happy" fill="none" stroke="' + INK + '" stroke-width="2.6" stroke-linecap="round">' +
        '<path d="M33 52 Q38 46 43 52"/><path d="M57 52 Q62 46 67 52"/><path d="M45 61 Q50 66 55 61"/></g>' +
      '<g class="face-angry" fill="none" stroke="' + INK + '" stroke-width="2.6" stroke-linecap="round">' +
        '<path d="M32 44 L43 47"/><path d="M68 44 L57 47"/><circle cx="38" cy="52" r="1.8" fill="' + INK + '"/><circle cx="62" cy="52" r="1.8" fill="' + INK + '"/><path d="M44 65 Q50 60 56 65"/></g>' +
      glasses + '</svg>';
  }

  const ST = ' stroke="' + LINE + '" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"';
  const ICONS = {
    chashu: '<ellipse cx="16" cy="16" rx="12" ry="10" fill="#f2a99a"' + ST + '/><path d="M10 16 q6 -7 9 0 q-2 5 -6 2" fill="none" stroke="#c2705e" stroke-width="2" stroke-linecap="round"/>',
    egg: '<ellipse cx="16" cy="16" rx="10" ry="12.5" fill="#fffaf0"' + ST + '/><circle cx="16" cy="18" r="6" fill="#f7b548"/>',
    negi: '<g fill="#a8dc8f" stroke="#5f9a52" stroke-width="2"><circle cx="11" cy="12" r="4.5"/><circle cx="21" cy="11" r="4.5"/><circle cx="16" cy="20" r="4.5"/><circle cx="23" cy="22" r="3.5"/></g>',
    nori: '<rect x="8" y="5" width="16" height="22" rx="2.5" fill="#3f5248"' + ST + '/><path d="M12 9 V23 M16 9 V23 M20 9 V23" stroke="#5c7266" stroke-width="1.2"/>',
    naruto: '<circle cx="16" cy="16" r="11" fill="#fffdf8"' + ST + '/><path d="M16 16 m-1 0 a2.5 2.5 0 1 1 2.5 2.5 a5 5 0 1 1 -5 -6 a7.5 7.5 0 1 1 8 8" fill="none" stroke="#f08fa8" stroke-width="2.2" stroke-linecap="round"/>',
    menma: '<g fill="#e3b46c"' + ST + '><rect x="7" y="6" width="5" height="20" rx="2" transform="rotate(-10 9 16)"/><rect x="14" y="6" width="5" height="20" rx="2"/><rect x="21" y="6" width="5" height="20" rx="2" transform="rotate(10 23 16)"/></g>',
    corn: '<g fill="#ffd966" stroke="#d9a63a" stroke-width="1.6"><circle cx="10" cy="11" r="3.6"/><circle cx="17" cy="9" r="3.6"/><circle cx="23" cy="13" r="3.6"/><circle cx="12" cy="19" r="3.6"/><circle cx="19" cy="17" r="3.6"/><circle cx="16" cy="25" r="3.6"/><circle cx="23" cy="22" r="3.6"/></g>',
    butter: '<path d="M6 14 L18 8 L27 13 L15 19 Z" fill="#fff3b8"' + ST + '/><path d="M6 14 V21 L15 26 V19 Z" fill="#ffe58a"' + ST + '/><path d="M15 19 V26 L27 20 V13 Z" fill="#f7d76a"' + ST + '/>',
    sprouts: '<g fill="none" stroke="#c9c29a" stroke-width="2.4" stroke-linecap="round"><path d="M8 26 Q10 14 14 7"/><path d="M15 27 Q16 15 20 6"/><path d="M22 26 Q22 16 26 9"/></g><g fill="#e8e3a0" stroke="#a69e6a" stroke-width="1.4"><ellipse cx="14" cy="7" rx="2.6" ry="2"/><ellipse cx="20" cy="6" rx="2.6" ry="2"/><ellipse cx="26" cy="9" rx="2.6" ry="2"/></g>',
    chili: '<path d="M20 6 Q22 4 24 5" fill="none" stroke="#5f9a52" stroke-width="2.4" stroke-linecap="round"/><path d="M19 7 Q26 9 24 18 Q21 26 9 27 Q17 21 17 13 Q17 8 19 7 Z" fill="#f07a6a"' + ST + '/>',
    trash: '<path d="M9 11 H23 L21.5 26 H10.5 Z" fill="#e3d6cf"' + ST + '/><path d="M7 9 H25 M13 9 V6 H19 V9" fill="none"' + ST + '/>',
    bow: '<circle cx="16" cy="9" r="5" fill="#ffe0c7"' + ST + '/><path d="M8 27 Q8 16 16 15 Q24 16 24 27 Z" fill="#f7c6d0"' + ST + '/>',
    bowl: '<path d="M4 14 H28 Q27 26 16 26 Q5 26 4 14 Z" fill="#fff"' + ST + '/><path d="M6 14 Q16 10 26 14" fill="none" stroke="#c98b5b" stroke-width="3"/><path d="M12 9 q-2 -3 0 -5 M18 9 q-2 -3 0 -5" fill="none" stroke="#c9b7ab" stroke-width="1.8" stroke-linecap="round"/>',
  };

  function icon(id, cls) {
    const body = ICONS[id];
    if (!body) return '';
    return '<svg class="ico ' + (cls || '') + '" viewBox="0 0 32 32" aria-hidden="true">' + body + '</svg>';
  }

  window.ART = { look, customer, icon };

  const titleBowl = document.querySelector('.title-bowl');
  if (titleBowl) titleBowl.innerHTML = icon('bowl');
})();

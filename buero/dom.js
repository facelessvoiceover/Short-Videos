// Kleine Helfer für Elemente. Text immer als textContent, nie als HTML.
export const neu = (n, t, k) => { const e = document.createElement(n); if (t != null) e.textContent = t; if (k) e.className = k; return e; };
export const knopf = (text, tat, { warum = '', haupt = false } = {}) => { const b = neu('button', text, haupt && 'haupt'); b.type = 'button'; b.disabled = !!warum; if (warum) b.title = warum; b.onclick = tat; return b; };
export const feld = (name, eingabe, hilfe) => { const l = neu('label', null, 'feld'); l.append(neu('span', name), eingabe); if (hilfe) l.append(hilfe); return l; };
export const eingabe = (typ, wert, x = {}) => Object.assign(neu(typ === 'textarea' ? 'textarea' : 'input'), typ === 'textarea' ? {} : { type: typ }, { value: wert ?? '' }, x);
export const reihe = (...k) => { const r = neu('div', null, 'reihe'); r.append(...k); return r; };
export const extern = (t, u) => { const a = neu('a', t, 'knopf'); a.href = u; a.target = '_blank'; a.rel = 'noopener'; return a; };

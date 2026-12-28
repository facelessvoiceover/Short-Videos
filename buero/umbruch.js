/** Text in Zeilen brechen. breite(text) misst, max ist die erlaubte Breite. */
export function zeilen(text, max, breite) { const l = []; let z = ''; for (const w of text.split(' ')) { const n = z ? `${z} ${w}` : w; if (z && breite(n) > max) { l.push(z); z = w; } else z = n; } if (z) l.push(z); return l; }

// Verbindung zu Shopify: nur die festen Befehle hier unten, nie freier Text. Vor jeder Änderung steht der alte Wert in shoplog.
import { variante, abgleich, eingabeVariante, ohneGewinn, zurueck } from './ladenregeln.js';

export const SHOPIFY = 'Shopify', STUFE = 250;
const L = {
  produkte: 'query($first:Int!,$after:String){products(first:$first,after:$after,sortKey:CREATED_AT,reverse:true){nodes{id title status createdAt totalInventory variantsCount{count} collections(first:20){nodes{id}}}pageInfo{hasNextPage endCursor}}}',
  varianten: 'query($first:Int!,$after:String){productVariants(first:$first,after:$after){nodes{id title price compareAtPrice inventoryQuantity product{id}inventoryItem{unitCost{amount}}}pageInfo{hasNextPage endCursor}}}',
  frisch: 'query($id:ID!,$first:Int!,$after:String){product(id:$id){variants(first:$first,after:$after){nodes{id title price compareAtPrice inventoryQuantity inventoryItem{unitCost{amount}}}pageInfo{hasNextPage endCursor}}}}',
  produkt: 'query($id:ID!){product(id:$id){id title status descriptionHtml collections(first:100){nodes{id}}variants(first:1){nodes{inventoryItem{inventoryLevels(first:3){nodes{location{fulfillmentService{handle}}}}}}}}}',
  rest: 'query{shop{myshopifyDomain}collections(first:100){nodes{id title}}publications(first:10){nodes{id channels(first:3){nodes{handle}}}}orders(first:100,sortKey:CREATED_AT,reverse:true){nodes{name createdAt displayFinancialStatus displayFulfillmentStatus currentTotalPriceSet{shopMoney{amount}}}}offen:orders(first:100,query:"status:open",sortKey:CREATED_AT){nodes{name createdAt displayFinancialStatus displayFulfillmentStatus currentTotalPriceSet{shopMoney{amount}}}}discountNodes(first:100,reverse:true){nodes{id discount{__typename ... on DiscountCodeBasic{title status endsAt codes(first:1){nodes{code}}}}}}}',
  code: 'query($code:String!){codeDiscountNodeByCode(code:$code){id}}',
};
const S = {
  varianten: 'mutation($p:ID!,$v:[ProductVariantsBulkInput!]!){productVariantsBulkUpdate(productId:$p,variants:$v){userErrors{field message}}}',
  produkt: 'mutation($p:ProductUpdateInput!){productUpdate(product:$p){product{id status}userErrors{field message}}}',
  zeigen: 'mutation($id:ID!,$i:[PublicationInput!]!){publishablePublish(id:$id,input:$i){userErrors{field message}}}',
  rabatt: 'mutation($d:DiscountCodeBasicInput!){discountCodeBasicCreate(basicCodeDiscount:$d){codeDiscountNode{id}userErrors{field message}}}',
  rabattAus: 'mutation($id:ID!){discountCodeDeactivate(id:$id){codeDiscountNode{id}userErrors{field message}}}',
};
/** Shopify hat klar abgelehnt: sicher nichts geändert. */
export class Nein extends Error {}
const KLAR = ['server_not_connected', 'needs_reauth', 'consent_required', 'approval_required', 'blocked_by_policy'];

export function erstelleLaden(ctx) {
  const pause = ms => new Promise(ja => setTimeout(ja, ctx.pause ?? ms)), bremst = e => /throttl/i.test(`${e?.code || ''} ${e?.message || ''}`);
  /** «Zu viele Anfragen» heisst: Shopify hat nichts ausgeführt. Darum darf genau dieser Fall nochmals versucht werden. */
  async function ruf(werkzeug, args) { for (let i = 1; ; i++) try { return antwort(await ctx.mcp().callTool(SHOPIFY, werkzeug, args, { cache: false })); } catch (e) { if (!bremst(e)) throw e; if (i > 3) throw new Nein('Shopify bremst gerade. Bitte in einer Minute nochmals.'); await pause(i * 2000); } }
  const antwort = r => { let p = r?.payload; if (typeof p === 'string') { try { p = JSON.parse(p); } catch { throw new Error(p.slice(0, 200)); } } if (p?.error || p?.errors?.length) throw new Error(String(p.error_description || p.errors?.[0]?.message || p.error).slice(0, 250)); const d = p?.data || p; if (!d || typeof d !== 'object') throw new Error('Unerwartete Antwort von Shopify'); return d; };
  const lies = (n, variables = {}) => ruf('graphql_query', { query: L[n], ...('first' in variables && { first: variables.first }), ...(variables.after && { after: variables.after }), variables });
  async function schreib(n, variables) {
    let r; try { r = await ruf('graphql_mutation', { query: S[n], variables }); } catch (e) { if (KLAR.includes(e?.code)) throw Object.assign(new Nein(ctx.fehlertext(e, SHOPIFY)), { alles: true }); throw e; }
    const k = Object.values(r)[0]; if (!k) throw new Error('Antwort ohne Ergebnis'); if (k.userErrors?.length) throw new Nein(k.userErrors.map(x => x.message).join(' ').slice(0, 250)); return k;
  }
  async function seiten(n, holen, x = {}, melde) { const l = []; let after = null; do { const c = holen(await lies(n, { first: 100, after, ...x })); if (!c) throw new Error('Produkt nicht gefunden'); l.push(...c.nodes); after = c.pageInfo.hasNextPage ? c.pageInfo.endCursor : null; melde?.(l.length); } while (after); return l; }
  const produkte = async () => (await seiten('produkte', d => d.products)).map(p => ({ id: p.id, titel: p.title, status: p.status, neu: p.createdAt, bestand: p.totalInventory, anzahl: p.variantsCount?.count || 0, koll: p.collections.nodes.map(k => k.id), varianten: null }));
  const varianten = async melde => { const m = {}; for (const v of await seiten('varianten', d => d.productVariants, {}, melde)) (m[v.product.id] ||= []).push(variante(v)); return m; };
  const frisch = async id => (await seiten('frisch', d => d.product?.variants, { id })).map(variante);
  const produkt = async id => { const p = (await lies('produkt', { id })).product; if (!p) throw new Error('Produkt nicht gefunden'); return { id, title: p.title, status: p.status, descriptionHtml: p.descriptionHtml || '', koll: p.collections.nodes.map(k => k.id), dsers: p.variants.nodes.some(v => v.inventoryItem.inventoryLevels.nodes.some(x => /dsers/.test(x.location?.fulfillmentService?.handle || ''))) }; };
  const doc = id => ctx.db().doc(`shoplog/${id}`);
  const neueNr = () => `${new Date().toISOString().slice(0, 19).replace(/\D/g, '')}-${crypto.randomUUID().slice(0, 4)}`;

  /** Eine Preisänderung an einem Produkt: frisch lesen, alten Wert sichern, schreiben, bei Zweifel nachlesen.
   *  baue liefert {l, fremd}: was zu schreiben ist und wie viel seither anderswo geändert wurde. Ohne p.trotzdem nie ohne Gewinn. */
  async function setzeVarianten(kopf, p, baue) {
    const { l: v, fremd } = baue(await frisch(p.id)); if (!v.length) return { titel: p.titel, zustand: 'nichts', fremd };
    if (!p.trotzdem && ohneGewinn(v).length) return { titel: p.titel, zustand: 'nicht', grund: 'Der Einkaufspreis hat sich geändert, es gäbe keinen Gewinn mehr. Bitte neu laden.' };
    const e = { ...kopf, produkt: p.id, titel: p.titel, art: 'varianten', v: v.map(x => [x.id.split('/').pop(), ...x.alt, ...x.neu]), zustand: 'gesendet', zeit: new Date().toISOString() }, d = doc(`${kopf.gruppe}-${p.id.split('/').pop()}`);
    await d.set(e);                                                    // ohne gesicherten alten Wert keine Änderung
    let zustand = 'da', grund = '', alles = false;
    try { for (let i = 0; i < v.length; i += STUFE) await schreib('varianten', { p: p.id, v: v.slice(i, i + STUFE).map(eingabeVariante) }); }
    catch (x) { grund = x.message; alles = !!x.alles; if (x instanceof Nein && v.length <= STUFE) zustand = 'nicht'; else try { await pause(4000); zustand = abgleich(v, await frisch(p.id)); if (zustand === 'da') grund = ''; if (zustand === 'nicht') zustand = 'unklar'; } catch { zustand = 'unklar'; } }   // noch alt heisst nicht nie: Shopify kann später schreiben
    await d.set({ ...e, zustand, ...(grund && { grund: grund.slice(0, 250) }) }).catch(() => {}); return { titel: p.titel, zustand, grund, alles, fremd };
  }
  /** Titel, Text, Status, Kollektionen eines Produkts. neu enthält nur die geänderten Felder. p.stand: was das Formular geladen hat. */
  async function setzeProdukt(kopf, p, neu) {
    const j = await produkt(p.id), alt = {}, inp = { id: p.id };
    if (p.stand) {
      if (['title', 'descriptionHtml'].some(f => f in neu && j[f] !== p.stand[f])) return { titel: p.titel, zustand: 'nicht', grund: 'Der Text wurde seither anderswo geändert. Bitte das Produkt neu öffnen.' };
      if (neu.koll) neu = { ...neu, koll: [...j.koll.filter(k => neu.koll.includes(k) || !p.stand.koll.includes(k)), ...neu.koll.filter(k => !j.koll.includes(k) && !p.stand.koll.includes(k))] };
    }
    if (neu.status === 'ACTIVE' && j.status !== 'ACTIVE') {
      if (!p.trotzdem && !p.ohneGewinn && (await frisch(p.id)).some(v => v.kosten > 0 && v.preis <= v.kosten)) return { titel: p.titel, zustand: 'nicht', grund: 'Der Preis bringt keinen Gewinn. Zuerst den Preis setzen.' };
      if (!p.trotzdem && !p.ohneLieferant && !j.dsers) return { titel: p.titel, zustand: 'nicht', grund: 'Kein Lieferant verknüpft. Einzeln öffnen, dort kannst du es bestätigen.' };
    }
    for (const f of ['title', 'descriptionHtml', 'status']) if (f in neu && neu[f] !== j[f]) { alt[f] = j[f]; inp[f] = neu[f]; }
    if (neu.koll) { const dazu = neu.koll.filter(k => !j.koll.includes(k)), weg = j.koll.filter(k => !neu.koll.includes(k)); if (dazu.length) inp.collectionsToJoin = dazu; if (weg.length) inp.collectionsToLeave = weg; if (dazu.length || weg.length) alt.koll = j.koll; }
    if (Object.keys(inp).length === 1) return { titel: p.titel, zustand: 'nichts' };
    const nach = { ...neu }; for (const k of Object.keys(nach)) if (!(k in alt)) delete nach[k];
    const e = { ...kopf, produkt: p.id, titel: p.titel, art: 'produkt', alt, neu: nach, zustand: 'gesendet', zeit: new Date().toISOString() }, d = doc(`${kopf.gruppe}-${p.id.split('/').pop()}-p`); await d.set(e);
    let zustand = 'da', grund = '', alles = false;
    try { await schreib('produkt', { p: inp }); } catch (x) { grund = x.message; alles = !!x.alles; if (x instanceof Nein) zustand = 'nicht'; else try { await pause(4000); const n = await produkt(p.id), ok = ['title', 'status'].every(f => !(f in inp) || n[f] === inp[f]) && (!('descriptionHtml' in inp) || n.descriptionHtml !== j.descriptionHtml) && (!alt.koll || gleich(n.koll, neu.koll)); zustand = ok ? 'da' : 'unklar'; if (ok) grund = ''; } catch { zustand = 'unklar'; } }
    if (zustand === 'da' && neu.status === 'ACTIVE') try { await schreib('zeigen', { id: p.id, i: [{ publicationId: ctx.onlineshop() }] }); } catch (x) { grund = `Aktiv, aber im Onlineshop nicht bestätigt: ${x.message}`; }
    if (zustand === 'da' && 'descriptionHtml' in inp) nach.descriptionHtml = (await produkt(p.id).catch(() => null))?.descriptionHtml ?? inp.descriptionHtml;   // Shopify formt den Text um: der gespeicherte Stand entscheidet beim Zurücknehmen
    await d.set({ ...e, neu: nach, zustand, ...(grund && { grund: grund.slice(0, 250) }) }).catch(() => {}); return { titel: p.titel, zustand, grund, alles };
  }
  const gleich = (a, b) => a.length === b.length && a.every(x => b.includes(x));
  /** Nacheinander, damit Shopify nicht bremst und jedes Ergebnis einzeln feststeht. Bei fehlender Verbindung sofort Schluss. */
  async function viele(l, tu, melde) { const r = []; for (const [i, x] of l.entries()) { melde(i, l.length); let e; try { e = await tu(x); } catch (f) { e = { titel: x.titel, zustand: 'nicht', grund: f.message }; } r.push(e); if (e.alles) { for (const y of l.slice(i + 1)) r.push({ titel: y.titel, zustand: 'nicht', grund: 'Nicht mehr versucht' }); break; } } return r; }
  /** Einen Eintrag aus shoplog zurücknehmen. Fremde Änderungen seither bleiben stehen. */
  async function nimmZurueck(e, kopf) {
    const p = { id: e.produkt, titel: e.titel, trotzdem: true }; let fremd = 0, r;
    if (e.art === 'varianten') { const v = e.v.map(([id, a, b, c, d]) => ({ id: `gid://shopify/ProductVariant/${id}`, alt: [a, b], neu: [c, d] })); r = await setzeVarianten(kopf, p, j => zurueck(v, j)); fremd = r.fremd || 0; }
    else {
      const j = await produkt(p.id), neu = {}; for (const f of Object.keys(e.alt)) { const steht = f === 'koll' ? gleich(j.koll, e.neu.koll) : j[f] === e.neu[f]; if (steht) neu[f] = e.alt[f]; else if (f === 'koll' ? !gleich(j.koll, e.alt.koll) : j[f] !== e.alt[f]) fremd++; }
      r = Object.keys(neu).length ? await setzeProdukt(kopf, p, neu) : { titel: p.titel, zustand: 'nichts' };
    }
    if (!fremd && ['da', 'nichts'].includes(r.zustand)) await doc(e.id).update({ zurueck: new Date().toISOString() }).catch(() => {}); return { ...r, fremd };
  }
  async function rabatt({ code, prozent, bis }) {
    let da; try { da = (await lies('code', { code })).codeDiscountNodeByCode; } catch (e) { throw e instanceof Nein ? e : new Nein(`Nicht angelegt. ${ctx.fehlertext(e, SHOPIFY)}`); }
    if (da) throw new Nein(`Den Code ${code} gibt es schon.`);
    try { return await schreib('rabatt', { d: { title: code, code, startsAt: new Date().toISOString(), endsAt: bis, context: { all: 'ALL' }, appliesOncePerCustomer: true, combinesWith: { shippingDiscounts: true }, customerGets: { value: { percentage: prozent / 100 }, items: { all: true } } } }); }
    catch (e) { if (e instanceof Nein) throw e; await pause(4000); const da = await lies('code', { code }).then(r => r.codeDiscountNodeByCode, () => null); if (da) return da; throw new Error('Unklar, ob der Code angelegt ist. Zuerst neu laden.'); }
  }
  return { produkte, varianten, frisch, produkt, rest: () => lies('rest'), setzeVarianten, setzeProdukt, viele, nimmZurueck, rabatt, rabattAus: id => schreib('rabattAus', { id }), neueNr };
}

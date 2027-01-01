// Écrans du mode club : création, page du club, points du joueur, rangs, bilan de saison. Les règles sont dans club.js.
// Tout est gardé dans le navigateur. Dans un salon, la copie du club qui a le plus de matchs joués remplace l'autre.
import { TIERS, ROM, DIVS, TOP, NB, MOVES, ATTS, ATT_MAX, COLORS, rank, pointsPour, cleanAtts, depense, idJoueur, newClub, cleanClub, rename, foe, table, result, member, emblem } from './club.js';
const hex = i => '#' + COLORS[i][1].toString(16).padStart(6, '0'), FOND = ['Autre club', 5];
export function clubUI(J) {
  const { el, btn, choice, menu, page, show, title, toast, carte, osk, mem, keep, opt, set, CHARS, niveau, P } = J, MAX = 5;
  const liste = (Array.isArray(mem('clubs', [])) ? mem('clubs', []) : []).map(cleanClub).filter(Boolean).slice(0, MAX); let choisi = String(mem('club', '') || '');
  const jid = (() => { let i = mem('jid', ''); if (typeof i !== 'string' || i.length < 8) keep('jid', i = idJoueur()); return i; })();
  const garde = () => { keep('clubs', liste); keep('club', choisi); }, actif = () => liste.find(c => c.id === choisi) || liste[0] || null, a = id => liste.some(c => c.id === id);
  const atts = () => cleanAtts(mem('atts', {}), pointsPour(niveau()[0])), libres = () => pointsPour(niveau()[0]) - depense(atts());
  const moi = () => ({ jid, name: J.nom() || 'Joueur', lvl: niveau()[0], atts: atts() });
  const pl = (n, m, x = 's') => `${n} ${m}${n > 1 ? x : ''}`, E = n => n === 1 ? '1er' : n + 'e';

  // ---- Échanges dans un salon ----
  const lu = c => cleanClub(c);
  function recu(c, id) { c = cleanClub(c); if (!c || (id && c.id !== id)) return null; const i = liste.findIndex(x => x.id === c.id); if (i < 0 || liste[i].n >= c.n) return null; liste[i] = c; garde(); return c; }
  function rejoint(c) { c = cleanClub(c); if (!c || a(c.id)) return; if (liste.length >= MAX) return toast('Tu as déjà cinq clubs'); liste.push(c); choisi = c.id; garde(); toast(`Tu fais partie de ${c.name}`, 4000); }
  const salut = c => { const m = moi(), k = c && liste.find(x => x.id === c.id); return { jid: m.jid, lvl: m.lvl, atts: m.atts, ...(k ? { club: k } : {}) }; };
  const invite = d => { const lvl = Math.min(99, Math.max(1, d?.lvl | 0)); return { jid: String(d?.jid || '').replace(/[^a-z0-9]/gi, '').slice(0, 16), lvl, atts: cleanAtts(d?.atts, pointsPour(lvl)) }; };
  // Compte le match : résultat, statistiques de chacun, puis sauvegarde. Rend ce que les invités doivent recevoir.
  function joue(c, us, them, joueurs) { const face = foe(c).n, avant = c.pos; for (const j of joueurs) member(c, j, j.g, j.pd); const fin = result(c, us, them); garde(); return { c: JSON.parse(JSON.stringify(c)), fin, us, them, face, avant }; }
  function fini(b) { b.c = cleanClub(b.c); if (!b.c) return; liste.length ? recu(b.c) : rejoint(b.c); }

  // ---- Dessins ----
  const svg = (s, c) => { const e = el('span', c); e.innerHTML = s; return e; }, logo = (pos, c = '', o) => svg(emblem(pos, o), 'rg ' + c);
  let n = 0; function ecusson(nom, c1, c2, c = '') { // écusson du club : deux couleurs, un motif tiré du nom, et ses initiales
    if (c1 === c2) c2 = c1 === 5 ? 4 : 5; const k = 'q' + n++, h = [...nom].reduce((s, x) => (s * 31 + x.charCodeAt(0)) >>> 0, 7) % 4, A = hex(c1), B = hex(c2), ini = (nom.normalize('NFD').replace(/[^a-z0-9 ]/gi, '').split(/\s+/).filter(Boolean).map(w => w[0]).join('').slice(0, 3) || 'C').toUpperCase();
    const m = [`<path d="M50 0h50v120H50z" fill="${B}"/>`, `<path d="M18 0h14v120H18zM46 0h14v120H46zM74 0h14v120H74z" fill="${B}"/>`, `<path d="M-10 86 100-10l20 26L10 112z" fill="${B}"/>`, `<path d="M0 62 50 92l50-30v26l-50 30L0 88z" fill="${B}"/>`][h];
    return svg(`<svg viewBox="0 0 100 116" aria-hidden="true"><clipPath id="${k}"><path d="M8 10 50 2l42 8v52c0 26-20 41-42 52C28 103 8 88 8 62z"/></clipPath><g clip-path="url(#${k})"><path d="M0 0h100v120H0z" fill="${A}"/>${m}<path d="M0 34h100v34H0z" fill="#0d1428"/></g><path d="M8 10 50 2l42 8v52c0 26-20 41-42 52C28 103 8 88 8 62z" fill="none" stroke="#fff" stroke-width="4"/><text x="50" y="60" text-anchor="middle" font-size="27" font-weight="800" font-family="Barlow Condensed,sans-serif" letter-spacing="1" fill="#fff">${ini}</text></svg>`, 'ec ' + c);
  }
  const blason = (c, x) => ecusson(c.name, c.col, c.short, x), autre = (t, x) => ecusson(t.n, t.c, FOND[1], x);
  function rangDe(pos) { const r = rank(pos), d = el('div', 'rn'); d.append(el('b', '', r.n), el('span', '', r.s || 'Le sommet')); d.firstChild.style.color = TIERS[r.t].c[1]; return d; }
  function tableau(c, T = table(c), nous = c.name) { const t = el('table', 'cl'), h = el('tr'); for (const x of ['', 'Club', 'J', 'G', 'P', 'Diff', 'Pts']) h.append(el('th', '', x)); t.append(h); T.forEach((l, i) => { const r = el('tr', l.me ? 'me' : ''), q = el('td', 'nm'); q.append(l.me ? ecusson(nous, c.col, c.short, 'mi') : autre(l, 'mi'), el('span', '', l.n)); const m = MOVES[i], f = el('td', m > 0 ? 'up' : m < 0 ? 'do' : '', String(i + 1)); f.title = m ? `${m > 0 ? '+' : ''}${m} divisions` : 'maintien'; r.append(f, q, ...[l.j, l.g, l.l, (l.bp - l.bc > 0 ? '+' : '') + (l.bp - l.bc), l.pts].map(x => el('td', '', x))); t.append(r); }); return t; }

  // ---- Écrans ----
  const resume = () => { const c = actif(); return c ? `${c.name}, ${rank(c.pos).n}` : 'Crée ton club et monte de Bronze à Ligue des champions'; };
  function hub(foc) {
    const c = actif(); if (!c) return creer(); const g = el('div', 'prof clu'), A = el('section'), B = el('section'), C = el('section'), f = foe(c), r = rank(c.pos);
    const id = el('div', 'idc'), t = el('div'); t.append(el('b', '', c.name), el('span', '', `Saison ${c.s}, ${pl(c.n, 'match', 'es')}, ${pl(c.w, 'victoire')}`)); id.append(blason(c), t);
    const ra = el('div', 'ra'); ra.append(logo(c.pos), rangDe(c.pos)); const av = el('div', 'xp'); av.append(el('b', '', c.pos >= TOP ? 'Sommet atteint' : `Vers ${rank(Math.min(TOP, (Math.floor(c.pos / DIVS) + 1) * DIVS)).n}`), el('u')); av.lastChild.style.setProperty('--p', (c.pos >= TOP ? 1 : r.d / DIVS) * 100 + '%');
    const ac = menu(btn('Jouer le match', J.solo, undefined, 'go'), btn('Jouer avec mes potes', () => J.SOLO ? toast('Disponible avec la version en ligne') : J.askName(J.salon, hub)), btn('Tous les rangs', rangs)); A.append(id, ra, av, ac);
    const du = el('div', 'du'), x = e => { const d = el('div'); d.append(...e); return d; }; du.append(x([blason(c), el('b', '', c.name)]), el('em', '', 'VS'), x([autre(f), el('b', '', f.n)]));
    B.append(el('h3', '', `Journée ${c.r + 1} sur ${NB - 1}`), du, el('h3', '', 'Classement de la saison'), tableau(c), el('p', 'pt', '1er : 4 divisions gagnées. 2e : 2. 3e : 1. Le 5e en perd 1, le dernier 2.'));
    if (c.log.length) { const l = el('div', 'lg'); for (const m of c.log) l.append(el('span', m.a > m.b ? 'g' : 'p', `${m.a}-${m.b} ${m.n}`)); B.append(l); }
    const at = atts(), li = libres(); C.append(carte(J.nom() || 'Joueur', [P.avatar, P.ban, P.titre], 'gr')); const po = menu(choice('Poste', [1, 2, 3, 4].map(i => [i, `${CHARS[i].name}, ${CHARS[i].role}`]), () => opt.ch, v => { set('ch')(v); J.vitrine(); })); C.append(po, el('h3', '', li ? `${pl(li, 'point')} à placer` : 'Mes points'));
    for (const [k, nom] of ATTS) { const b = el('button', 'att'), s = el('i'); b.dataset.k = 'att' + k; b.append(el('b', '', nom), s, el('span', '', at[k])); s.style.setProperty('--p', at[k] / ATT_MAX * 100 + '%'); b.disabled = !li || at[k] >= ATT_MAX; b.setAttribute('aria-label', `${nom}, ${at[k]} sur ${ATT_MAX}, ajouter un point`); b.onclick = () => { const q = atts(); q[k]++; keep('atts', q); hub('att' + k); }; C.append(b); }
    C.append(el('p', 'pt', li ? 'Choisis un attribut pour y mettre un point.' : 'Chaque niveau du profil donne 2 points. Ils comptent en match de club.')); if (depense(at)) { const b = btn('Redistribuer', () => { keep('atts', {}); hub(); }); C.append(b); }
    const E1 = Object.values(c.mem).sort((p, q) => q.g - p.g || q.pd - p.pd); if (E1.length) { const m = el('table'); m.append(el('tr')); for (const h of ['Effectif', 'Niv.', 'M', 'Buts', 'Passes']) m.firstChild.append(el('th', '', h)); for (const j of E1.slice(0, 8)) { const l = el('tr'); for (const v of [j.name, j.lvl, j.m, j.g, j.pd]) l.append(el('td', '', v)); m.append(l); } C.append(m); }
    const bas = menu(...(liste.length > 1 ? [choice('Club', liste.map(k => [k.id, k.name]), () => c.id, v => { choisi = v; garde(); hub('club'); })] : []), btn('Modifier le club', () => creer(c)), ...(liste.length < MAX ? [btn('Créer un autre club', () => creer())] : [])); bas.classList.add('bas'); if (liste.length > 1) bas.firstChild.dataset.k = 'club';
    g.append(A, B, C); page(6, true, g, bas); if (foc) { const b = [...J.ui.querySelectorAll('[data-k]')].find(b => b.dataset.k === foc); (b && !b.disabled ? b : J.ui.querySelector('.att:not(:disabled), .go'))?.focus({ preventScroll: true }); }
  }
  function creer(c) {
    let c1 = c ? c.col : 0, c2 = c ? c.short : 5; const g = el('div', 'prof clu cr'), A = el('section'), B = el('section'), i = el('input'), l = el('label', '', 'Nom du club'), ap = el('div', 'ap'); i.type = 'text'; i.maxLength = 18; i.id = 'nomclub'; i.value = c ? c.name : ''; l.htmlFor = 'nomclub';
    const voit = () => ap.replaceChildren(ecusson(i.value || 'Mon club', c1, c2)), cols = COLORS.map((x, k) => [k, x[0]]), ok = () => { const v = i.value.replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 18); if (!v) { toast('Donne un nom à ton club'); return i.focus(); } if (c) rename(c, v, c1, c2); else { const k = newClub(v, c1, c2); liste.push(k); choisi = k.id; } garde(); hub(); };
    i.oninput = voit; i.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); ok(); } }; const o = osk(i), es = el('button', 'k w', 'Espace'); es.onclick = () => { if (i.value.length < 18) i.value += ' '; }; o.append(es); o.addEventListener('click', voit);
    A.append(l, i, o); B.append(ap, menu(choice('Couleur', cols, () => c1, v => { c1 = v; voit(); }), choice('Seconde couleur', cols, () => c2, v => { c2 = v; voit(); }), btn(c ? 'Enregistrer' : 'Créer le club', ok, undefined, 'go'), ...(liste.length ? [btn('Retour', () => hub())] : []))); voit(); g.append(A, B);
    page(6, true, el('h2', '', c ? 'MODIFIER LE CLUB' : 'CRÉER TON CLUB'), g, el('p', 'pt', 'Un club se joue seul ou avec tes potes : ouvre un salon de club et ils pourront le rejoindre. Il est gardé dans ce navigateur.')); if (liste.length) J.ui.back = () => hub();
  }
  // Les 22 rangs. `gift` dans club.js recevra la récompense de chacun.
  function rangs() {
    const c = actif(), g = el('div', 'rgs'), t0 = c ? rank(c.best).t : 0; TIERS.forEach((T, t) => { const b = el('button', 'rk' + (c && rank(c.pos).t === t ? ' ici go' : '')), l = el('div'); for (let k = 0; k < (t === 7 ? 1 : 3); k++) { const p = t === 7 ? TOP : t * 12 + k * DIVS, d = el('figure'); d.append(logo(t === 7 ? TOP : p + 3, '', { dim: !c || p > c.best }), el('figcaption', '', t === 7 ? '' : ROM[k])); l.append(d); } b.append(el('b', '', T.n), l, el('span', '', T.gift ? `Récompense : ${T.gift}` : 'Récompense à venir')); b.firstChild.style.color = T.c[1]; b.onclick = () => hub(); if (t <= t0) b.classList.add('ok'); g.append(b); });
    page(6, true, el('h2', '', 'LES 22 RANGS'), g, el('p', 'pt', 'Chaque rang a quatre divisions. Ta place à la fin de la saison décide combien tu en gagnes.'), menu(btn('Retour', () => hub()))); J.ui.back = () => hub();
  }
  // Après un match : classement, ou passage de rang quand la saison est finie.
  function bilan(b, retour) {
    const c = b.c, f = b.fin, p = el('div', 'panel bil'); if (f) {
      const d = f.to - f.from, h = el('div', 'ra'); h.append(logo(f.from, 'pt'), el('em', d > 0 ? 'up' : d < 0 ? 'do' : '', d > 0 ? '▲' : d < 0 ? '▼' : '='), logo(f.to)); const r = rangDe(f.to); r.append(el('span', '', d ? `${d > 0 ? '+' : ''}${d} ${Math.abs(d) > 1 ? 'divisions' : 'division'}` : 'Tu gardes ta division')); h.append(r); p.append(h, el('p', 'pt', 'Récompense de fin de saison : à venir')); p.append(tableau(c, f.T));
    } else p.append(el('p', '', `${c.name} ${b.us} - ${b.them} ${b.face}`), tableau(c), el('p', 'pt', `Journée ${c.r} sur ${NB - 1}, ${rank(c.pos).n} ${rank(c.pos).s}`));
    show(true, title(f ? (f.cl === 1 ? 'CHAMPIONS ! ' : 'FIN DE SAISON ') : 'CLASSEMENT', f ? `${E(f.cl)} sur ${NB}` : ''), p, menu(btn('Continuer', retour, undefined, 'go'))); J.ui.back = retour;
  }
  // Bandeau du club dans le salon
  function affiche(c) { const d = el('div', 'afc'), t = el('div'); t.append(el('b', '', `Journée ${c.r + 1} sur ${NB - 1}, saison ${c.s}`), el('span', '', `${rank(c.pos).n} ${rank(c.pos).s}`)); d.append(blason(c), t, logo(c.pos)); return d; }
  return { hub, resume, actif, moi, a, lu, recu, rejoint, salut, invite, joue, fini, bilan, affiche };
}

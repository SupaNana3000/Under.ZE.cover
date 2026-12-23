'use strict';
/* Undercover : tout le jeu tient ici. Les mots sont dans mots.json, les dessins dans dessins.js. */

const app = document.getElementById('app'), dlg = document.getElementById('dialogue');
const CLE = 'undercover-partie', CLE_VUS = 'undercover-vus', CLE_NOMS = 'undercover-prenoms', CLE_MOTS = 'undercover-mes-mots';
const MAX = 12, MIN = 3;
const POINTS = { civil: 2, undercover: 10, white: 6 };
const THEME_ICONE = { animaux: 'paw', nourriture: 'utensils', maison: 'house', metiers: 'job', sports: 'trophy', 'jeux-video': 'game', films: 'film', lieux: 'pin', musique: 'music', anneaux: 'mount', pokemon: 'zap', zelda: 'shield', minecraft: 'box', hunter: 'target', sheldon: 'bulb', 'modern-family': 'tv', noel: 'sapin' };
const BONUS = {
  inseparables: { nom: 'Les inséparables', desc: 'Deux joueurs liés : si l’un sort, l’autre aussi.', min: 5 },
  vengeur: { nom: 'Le vengeur', desc: 'S’il est éliminé, il emporte quelqu’un.', carte: 'Tu es le vengeur. Si tu es éliminé, tu choisis quelqu’un qui sort avec toi.', min: 5 },
  fantome: { nom: 'Le fantôme', desc: 'Même éliminé, il continue à voter.', carte: 'Tu es le fantôme. Même éliminé, tu continues à voter.', min: 4 },
  justice: { nom: 'La justice', desc: 'En cas d’égalité au vote, elle tranche.', carte: 'Tu es la justice. En cas d’égalité au vote, montre-toi et tranche.', min: 4 }
};

let MOTS = null;      // mots.json, plus les paires ajoutées sur ce téléphone
let BANQUE = [];      // les paires de mots.json seules
let S = neuf();

function neuf() {
  return { ecran: 'accueil', mode: 'famille', tout: true, choix: [], coquin: false, n: 6, u: 1, w: 1, bonus: false, bonusOk: Object.keys(BONUS), noms: [], scores: [], manche: 0, recents: [], g: null };
}

/* ---------- outils ---------- */
const lire = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const ecrire = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* stockage indisponible */ } };
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const hasard = n => Math.floor(Math.random() * n);
const melange = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = hasard(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const ic = (n, t = 20, w = 2.4, st = '') => `<svg width="${t}" height="${t}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="${st}"><path d="${ICONES[n]}"/></svg>`;
const neon = (n, t, col, w, st = '') => ic(n, t, w, `color:${col};overflow:visible;filter:drop-shadow(0 0 5px ${col});${st}`);
function figurine(i, t) {
  const p = FIGURINES[i % 12];
  return `<svg width="${t}" height="${Math.round(t * 1.2)}" viewBox="-3 0 90 108" aria-hidden="true"><rect x="24" y="76" width="36" height="32" rx="12" fill="${p.body}"/><rect x="5" y="14" width="74" height="70" rx="28" fill="${p.skin}"/><path d="${p.hair}" fill="${p.hairColor}"/><circle cx="25" cy="52" r="7.5" fill="#2B1747"/><circle cx="59" cy="52" r="7.5" fill="#2B1747"/><circle cx="27.5" cy="49.5" r="2.4" fill="#fff"/><circle cx="61.5" cy="49.5" r="2.4" fill="#fff"/><path d="${p.mouth}" stroke="#2B1747" stroke-width="3.5" stroke-linecap="round" fill="${p.mouthFill}"/></svg>`;
}
const perso = (i, t) => S.mode === 'famille' ? figurine(i, t) : `<svg width="${Math.round(t * .8)}" height="${Math.round(t * .8)}" viewBox="0 0 24 24" fill="none" stroke="${NEONS[i % 12].color}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="overflow:visible;filter:drop-shadow(0 0 4px ${NEONS[i % 12].color})"><path d="${NEONS[i % 12].icon}"/></svg>`;
const nom = i => S.noms[i] || 'Joueur ' + (i + 1);
const cta = (a, txt, icone, plus = '') => `<button class="cta" data-a="${a}" ${plus}>${txt}${icone ? ic(icone, 24) : ''}</button>`;
const croix = () => `<button class="rond" data-a="quitter" aria-label="Quitter la manche">${ic('x', 24)}</button>`;

const aide = () => `<button class="rond" data-a="regles" aria-label="Règles du jeu">${ic('aide', 26, 2.2)}</button>`;

/* ---------- règles ---------- */
const conseil = n => ({ u: n < 8 ? 1 : n < 11 ? 2 : 3, w: n < 4 ? 0 : n < 11 ? 1 : 2 });
const vivants = () => S.g.j.map((p, i) => i).filter(i => S.g.j[i].vivant);

function tirerPaire() {
  const permis = p => S.mode === 'adulte' || p.public === 'tous';
  const parTheme = {};
  for (const p of MOTS.paires) if (permis(p)) (parTheme[p.theme] ||= []).push(p);
  // « Tout mélangé » ne prend que les catégories classiques. Les sections de fans se choisissent
  // une par une, et « Coquin », une fois choisie, fournit tous les mots.
  const classiques = MOTS.themes.filter(t => t.groupe === 'general').map(t => t.id);
  const themes = S.mode === 'adulte' && S.coquin ? ['coquin']
    : S.tout ? classiques.filter(t => parTheme[t]) : S.choix.filter(t => parTheme[t]);
  const theme = themes[hasard(themes.length)];
  const cle = p => p.theme + '|' + p.mots.join('|');
  let vus = new Set(lire(CLE_VUS, []));
  let libres = parTheme[theme].filter(p => !vus.has(cle(p)));
  if (!libres.length) {
    vus = new Set([...vus].filter(k => !k.startsWith(theme + '|')));
    libres = parTheme[theme];
  }
  // On évite les mots des dernières manches, sinon un groupe reviendrait deux fois de suite.
  const recents = new Set(S.recents), frais = libres.filter(p => !p.mots.some(m => recents.has(simple(m))));
  if (frais.length) libres = frais;
  const p = libres[hasard(libres.length)];
  S.recents = [...S.recents, ...p.mots.map(simple)].slice(-12);
  vus.add(cle(p));
  ecrire(CLE_VUS, [...vus]);
  const [civil, undercover] = Math.random() < .5 ? p.mots : [p.mots[1], p.mots[0]];
  return { civil, undercover };
}

function nouvelleManche() {
  const roles = melange([...Array(S.u).fill('undercover'), ...Array(S.w).fill('white'), ...Array(S.n - S.u - S.w).fill('civil')]);
  const j = roles.map(role => ({ role, vivant: true, bonus: null, lie: null }));
  if (S.bonus) {
    const places = melange(j.map((_, i) => i));
    for (const b of S.bonusOk) {
      if (S.n < BONUS[b].min) continue;
      if (b === 'inseparables') { const x = places.pop(), y = places.pop(); j[x].bonus = j[y].bonus = b; j[x].lie = y; j[y].lie = x; }
      else j[places.pop()].bonus = b;
    }
  }
  while (S.scores.length < S.n) S.scores.push(0);
  S.manche++;
  S.g = { ...tirerPaire(), j, i: 0, etape: S.noms[0] ? 'passe' : 'nom', visible: false, lu: false, tour: 1, ordre: [], sel: null, file: [], revoir: null, gagnants: null };
  aller('carte');
}

function ouvrirDebat() {
  const v = vivants();
  // L'appli tire le premier joueur à chaque tour. Mister White ne peut pas ouvrir le premier tour :
  // il n'a encore entendu aucun indice. Ensuite, tout le monde peut commencer.
  const possibles = S.g.tour === 1 ? v.filter(i => S.g.j[i].role !== 'white') : v;
  const k = v.indexOf(possibles[hasard(possibles.length)]);
  S.g.ordre = [...v.slice(k), ...v.slice(0, k)];
  S.g.sel = null;
  aller('debat');
}

function sortir(i) { S.g.j[i].vivant = false; S.g.file.unshift(i); aller('revele'); }

// Après l'annonce d'un rôle : Mister White devine, le vengeur choisit, l'inséparable suit.
function suite() {
  const g = S.g, i = g.file[0], p = g.j[i];
  if (p.role === 'white' && !p.devine) { p.devine = true; return aller('deviner'); }
  if (p.bonus === 'vengeur' && !p.venge && vivants().length) { p.venge = true; g.sel = null; return aller('vengeance'); }
  if (p.bonus === 'inseparables' && g.j[p.lie].vivant) return sortir(p.lie);
  g.file.shift();
  if (g.file.length) return suite();
  const reste = r => g.j.filter(x => x.vivant && x.role === r).length;
  if (!reste('undercover') && !reste('white')) return finir('civils');
  if (reste('civil') <= 1) return finir('infiltres');
  g.tour++;
  ouvrirDebat();
}

function finir(camp, qui) {
  const g = S.g;
  g.camp = camp;
  g.gagnants = g.j.map((p, i) => camp === 'white' ? i === qui : camp === 'civils' ? p.role === 'civil' : p.vivant && p.role !== 'civil');
  g.gagnants.forEach((ok, i) => { if (ok) S.scores[i] += POINTS[g.j[i].role]; });
  aller('fin');
}

const simple = s => s.toLowerCase().replace(/œ/g, 'oe').replace(/æ/g, 'ae').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’']/g, ' ').replace(/[^a-z0-9 ]/g, ' ').trim().replace(/^(le|la|les|l|un|une|des|du|de la)\s+/, '').split(/\s+/).map(m => m.length > 3 ? m.replace(/[sx]$/, '') : m).join('');

/* ---------- mes mots ---------- */
// Un ajout est un groupe de 2 à 6 mots proches. Le jeu tire deux mots au hasard dedans,
// donc même celui qui l'a écrit ne peut pas deviner le mot d'en face.
const ASSOCIES = 5;
const cleDe = (theme, mots) => theme + '|' + mots.map(simple).sort().join('|');
const combinaisons = mots => mots.flatMap((x, i) => mots.slice(i + 1).map(y => [x, y]));
const mesMots = () => lire(CLE_MOTS, []);
// En mode famille, rien de ce qui est réservé aux adultes ne doit apparaître.
const mesMotsVisibles = () => mesMots().filter(p => S.mode === 'adulte' || p.public === 'tous').reverse();
function rangerMesMots(liste) { ecrire(CLE_MOTS, liste); reunirMots(); }
function reunirMots() {
  const themes = new Set(MOTS.themes.map(t => t.id));
  const deja = new Set(BANQUE.map(p => cleDe(p.theme, p.mots)));
  MOTS.paires = [...BANQUE];
  for (const m of mesMots()) if (themes.has(m.theme)) for (const mots of combinaisons(m.mots)) {
    const k = cleDe(m.theme, mots) + (m.public === 'tous' ? '' : '|adulte');
    if (deja.has(k) || deja.has(cleDe(m.theme, mots))) continue;
    deja.add(k);
    MOTS.paires.push({ mots, theme: m.theme, public: m.public });
  }
}
const formNeuf = () => ({ public: S.mode === 'adulte' ? 'adulte' : 'tous', theme: S.choix.length === 1 ? S.choix[0] : S.coquin ? 'coquin' : null, a: '', b: Array(ASSOCIES).fill(''), idees: null, info: '', erreur: '' });
const permisForm = p => S.form.public === 'adulte' || p.public === 'tous';

// Quels mots vont ensemble dans une catégorie : chaque mot avec ses voisins de paire.
function voisinage(theme) {
  const g = new Map();
  for (const p of MOTS.paires) if (p.theme === theme && permisForm(p)) {
    for (const [x, y] of [p.mots, [p.mots[1], p.mots[0]]]) {
      if (!g.has(simple(x))) g.set(simple(x), { mot: x, avec: new Set() });
      g.get(simple(x)).avec.add(simple(y));
    }
  }
  return g;
}
// Deux mots déjà associés dans la catégorie choisie ?
const lies = (g, x, y) => !!g.get(simple(x))?.avec.has(simple(y));

const famillesDe = theme => (MOTS.familles || []).filter(f => f.theme === theme && permisForm(f));

// Idées pour aller avec un mot, jamais une association qui existe déjà : d'abord les familles de
// mots proches, puis les voisins de ses voisins dans les paires. À défaut, des mots de la catégorie.
function ideesPour(mot, combien, completer = true) {
  const g = voisinage(S.form.theme), k = simple(mot), directs = g.get(k)?.avec || new Set(), vus = new Set([k, ...directs]), proches = [];
  for (const m of melange(famillesDe(S.form.theme).filter(f => f.mots.some(x => simple(x) === k)).flatMap(f => f.mots)))
    if (!vus.has(simple(m))) { vus.add(simple(m)); proches.push(m); }
  let bord = [...directs];
  while (bord.length && proches.length < combien) {
    const suite = new Set();
    for (const v of bord) for (const w of g.get(v).avec) if (!vus.has(w)) { vus.add(w); suite.add(w); }
    bord = melange([...suite]);
    proches.push(...bord.map(w => g.get(w).mot));
  }
  const autres = completer && proches.length < 5 ? melange([...g.keys()].filter(w => !vus.has(w))).map(w => g.get(w).mot) : [];
  return [...proches, ...autres].slice(0, combien);
}
// Un groupe où aucun duo n'existe déjà.
function groupePropose() {
  const g = voisinage(S.form.theme);
  let mieux = null;
  const essai = mots => {
    const groupe = [];
    for (const m of mots) if (groupe.length <= ASSOCIES && !groupe.some(x => lies(g, x, m))) groupe.push(m);
    if (groupe.length > (mieux?.length || 3)) mieux = groupe;
    return groupe.length > 4;
  };
  for (const f of melange(famillesDe(S.form.theme))) for (let k = 0; k < 4; k++) if (essai(melange(f.mots))) return mieux;
  for (const { mot } of melange([...g.values()])) if (essai([mot, ...ideesPour(mot, 14, false)])) return mieux;
  return mieux;
}
// Les suggestions encore valables, compte tenu des mots déjà choisis.
function ideesAffichees() {
  const f = S.form, g = voisinage(f.theme), pris = f.b.filter(x => x.trim());
  return f.idees.filter(m => pris.some(x => simple(x) === simple(m)) || !pris.some(x => lies(g, x, m))).slice(0, 9);
}
// Ce qui ne va pas dans les champs : associations déjà connues et mots en double.
function verifier() {
  const f = S.form, mots = [f.a, ...f.b], rouges = new Set(), existants = [], doubles = [];
  const g = f.theme ? voisinage(f.theme) : new Map();
  for (let i = 0; i < mots.length; i++) for (let j = i + 1; j < mots.length; j++) {
    const x = mots[i].trim(), y = mots[j].trim();
    if (!simple(x) || !simple(y)) continue;
    if (x.toLowerCase() === y.toLowerCase()) { rouges.add(j); doubles.push(x); }
    else if (lies(g, x, y)) { rouges.add(j); existants.push(x + ' / ' + y); }
  }
  const n = mots.filter(x => x.trim()).length, neufs = n * (n - 1) / 2 - existants.length;
  let texte = '';
  if (doubles.length) texte = `« ${doubles[0]} » est écrit deux fois.`;
  else if (existants.length) texte = (existants.length > 1 ? 'Ces associations existent déjà : ' : 'Cette association existe déjà : ') + existants.join(', ') + '.' + (neufs ? ' Seuls les nouveaux duos seront ajoutés.' : '');
  return { rouges, texte, doubles: doubles.length, neufs };
}
// Mise à jour pendant la frappe, sans redessiner la page (le clavier resterait fermé).
function signaler() {
  const v = verifier();
  app.querySelectorAll('[data-f]').forEach((c, i) => c.setAttribute('aria-invalid', v.rouges.has(i)));
  document.getElementById('alerte').textContent = v.texte ? typo(v.texte) : '';
  ajuster();
}

/* ---------- écrans ---------- */
const ECRANS = {
  accueil() {
    const f = S.mode === 'famille';
    return `<div class="haut" style="justify-content:flex-end;margin:0">${invite ? `<button class="puce installer" data-a="installer">${ic('telecharger', 20)}Installer l’appli</button>` : ''}${aide()}</div><div class="pousse"><h1 class="logo">Undercover</h1><div class="art">${f ? figurine(1, 96) + figurine(2, 132) + figurine(3, 96) : neon('music', 54, '#C79BFF', 1.4, 'transform:rotate(-12deg)') + neon('mask', 134, '#4BE3F5', 1.1) + neon('zap', 56, '#FFC65C', 1.4, 'transform:rotate(10deg)')}</div></div>
<h2 class="c" style="font-size:20px">Qui joue ?</h2>
<div class="modes">
<button class="mode" data-a="mode" data-v="famille" aria-pressed="${f}">${ic('house', 40, 2)}<b>Famille</b>Petits et grands</button>
<button class="mode" data-a="mode" data-v="adulte" aria-pressed="${!f}">${ic('mask', 40, 2)}<b>Adultes</b>Entre grands</button>
</div>${cta('versMots', 'Valider', 'arrow')}`;
  },
  mots() {
    const puces = g => `<div class="puces">${MOTS.themes.filter(t => t.groupe === g).map(t => `<button class="puce" data-a="theme" data-v="${t.id}" aria-pressed="${!S.tout && S.choix.includes(t.id)}">${ic(THEME_ICONE[t.id] || 'star', 18)}${esc(t.nom)}</button>`).join('')}</div>`;
    const ad = S.mode === 'adulte';
    return `<div class="haut"><button class="rond" data-a="retour" aria-label="Retour">${ic('back', 24)}</button><h1>Quels mots ?</h1></div>
<button class="tout" data-a="tout" aria-pressed="${S.tout}" style="margin-bottom:18px">${ic('shuffle', 28)}<span><b>Tout mélangé</b>Toutes les catégories classiques</span></button>
<h2>Les catégories classiques</h2>${puces('general')}
<h2>Pour les fans</h2>${puces('fans')}
${ad ? `<h2>Entre adultes</h2><button class="tout coquin" data-a="coquin" aria-pressed="${S.coquin}">${ic('flame', 28)}<span><b>Coquin</b>Seulement des mots coquins</span></button>` : ''}
<div class="bas"><button class="lien ajout" data-a="versAjout">${ic('plus', 20, 3)}Ajouter mes mots</button>${cta('versJoueurs', 'Continuer', 'arrow')}</div>`;
  },
  ajout() {
    const f = S.form, ad = S.mode === 'adulte', liste = mesMotsVisibles();
    const themes = MOTS.themes.filter(t => t.groupe !== 'coquin' || f.public === 'adulte');
    const pub = (v, i, l) => `<button class="puce" data-a="fPublic" data-v="${v}" aria-pressed="${f.public === v}">${ic(i, 18)}${l}</button>`;
    return `<div class="haut"><button class="rond" data-a="retour" aria-label="Retour">${ic('back', 24)}</button><h1>Mes mots</h1>${liste.length ? `<button class="puce installer" style="margin:0" data-a="fListe">Mes groupes (${liste.length})</button>` : ''}</div>
${ad ? `<h2>Pour qui ?</h2><div class="puces">${pub('tous', 'house', 'Famille')}${pub('adulte', 'mask', 'Adultes')}</div>` : ''}
<h2>Dans quelle catégorie ?</h2><div class="puces defile deuxr">${themes.map(t => `<button class="puce" data-a="fTheme" data-v="${t.id}" aria-pressed="${f.theme === t.id}">${ic(t.id === 'coquin' ? 'flame' : THEME_ICONE[t.id] || 'star', 18)}${esc(t.nom)}</button>`).join('')}</div>
<label class="champ solo">Ton mot<input id="motA" data-f="a" maxlength="32" autocomplete="off" enterkeyhint="next" value="${esc(f.a)}"></label>
<fieldset class="saisie"><legend>Associe-lui 4 ou 5 mots proches</legend>${f.b.map((m, i) => `<input aria-describedby="alerte" data-f="${i}" maxlength="32" autocomplete="off" enterkeyhint="${i < ASSOCIES - 1 ? 'next' : 'done'}" aria-label="Mot associé ${i + 1}" placeholder="Mot ${i + 1}" value="${esc(m)}">`).join('')}</fieldset>
<p class="alerte" id="alerte" role="status"></p>
<div class="aides"><button class="puce" data-a="fIdees">${ic('bulb', 18)}M’aider à trouver</button><button class="puce" data-a="fGroupe">${ic('shuffle', 18)}Tout proposer</button></div>
${f.idees ? `<div class="puces defile" aria-label="Idées pour aller avec ${esc(f.a.trim())}">${ideesAffichees().map(m => `<button class="puce" data-a="fIdee" data-v="${esc(m)}" aria-pressed="${f.b.some(x => simple(x) === simple(m))}">${esc(m)}</button>`).join('')}</div>` : ''}
<p class="erreur" id="erreur" role="status">${f.erreur || f.info}</p>
<div class="bas">${liste.length ? '' : '<p class="c mut astuce">Le jeu tirera deux mots au hasard dans le groupe : même toi, tu ne sauras pas lesquels.</p>'}${cta('fAjouter', 'Ajouter ces mots', 'plus')}</div>`;
  },
  joueurs() {
    const t = S.n > 10 ? 46 : 50;
    const role = (k, l, i) => `<div class="role"><p>${ic(i, 19)}${l}</p><div class="ligne"><button class="pm" data-a="role" data-k="${k}" data-d="-1" aria-label="Moins de ${l}">${ic('minus', 22, 3)}</button><span class="t">${S[k]}</span><button class="pm" data-a="role" data-k="${k}" data-d="1" aria-label="Plus de ${l}">${ic('plus', 22, 3)}</button></div></div>`;
    return `<div class="haut"><button class="rond" data-a="retour" aria-label="Retour">${ic('back', 24)}</button><h1>Combien ?</h1></div>
<div class="foule">${Array.from({ length: S.n }, (_, i) => perso(i, t)).join('')}</div>
<div class="carton">
<div class="ligne"><button class="gros" data-a="nb" data-d="-1" aria-label="Un joueur de moins">${ic('minus', 28, 3)}</button><div class="c"><div class="nb">${S.n}</div><div style="color:var(--pmut)">joueurs, dont ${S.n - S.u - S.w} civils</div></div><button class="gros" data-a="nb" data-d="1" aria-label="Un joueur de plus">${ic('plus', 28, 3)}</button></div>
<div class="roles">${role('u', 'Undercover', 'mask')}${role('w', 'Mister White', 'ghost')}</div>
<button class="bascule" data-a="bonus" aria-pressed="${S.bonus}">Rôles bonus<i class="inter"></i></button>
${S.bonus ? Object.entries(BONUS).map(([k, b]) => `<button class="bonus" data-a="unBonus" data-v="${k}" aria-pressed="${S.bonusOk.includes(k) && S.n >= b.min}" ${S.n < b.min ? 'disabled' : ''}><span><b>${b.nom}</b>${S.n < b.min ? 'À partir de ' + b.min + ' joueurs.' : b.desc}</span><i class="inter"></i></button>`).join('') : ''}
</div>
<div class="bas">${S.noms.length ? `<p class="c uneligne">Avec ${esc(S.noms.join(', '))}</p><button class="lien" data-a="autresJoueurs">Changer de joueurs</button>` : ''}${cta('jouer', 'C’est parti !', 'arrow')}</div>`;
  },
  carte() {
    const g = S.g, i = g.revoir ?? g.i, p = g.j[i], fam = S.mode === 'famille';
    const haut = `<div class="haut">${croix()}${g.revoir === null ? `<div class="points" aria-hidden="true">${g.j.map((_, k) => `<i class="${k <= g.i ? 'ok' : ''}"></i>`).join('')}</div><span>${i + 1} sur ${S.n}</span>` : '<span style="flex:1"></span>'}${aide()}</div>`;
    if (g.etape === 'nom') {
      const connus = lire(CLE_NOMS, []).filter(x => !S.noms.some(y => simple(y) === simple(x))).slice(0, 8);
      return `${haut}<div class="pousse">${perso(i, 130)}<h1 style="font-size:38px">Qui es-tu ?</h1>
<label class="champ">Ton prénom<input id="prenom" maxlength="14" autocomplete="off" autocapitalize="words" enterkeyhint="done" value="${esc(g.brouillon || '')}"></label>
${connus.length ? `<div class="puces" style="justify-content:center;margin:0">${connus.map(n => `<button class="puce" data-a="connu" data-v="${esc(n)}">${esc(n)}</button>`).join('')}</div>` : ''}
<p class="erreur" id="erreur" role="alert"></p></div>${cta('valideNom', 'Voir mon mot', 'eye')}`;
    }
    if (g.etape === 'passe') return `${haut}<div class="pousse">${perso(i, 150)}<p style="font-size:20px">Passe le téléphone à</p><h1 style="font-size:42px">${esc(nom(i))}</h1></div>${cta('cestMoi', 'C’est moi !', 'arrow')}`;
    const blanc = p.role === 'white', mot = blanc ? 'Mister White' : g[p.role];
    const long = Math.max(...mot.split(/[\s-]/).map(m => m.length)), taille = Math.min(mot.length > 18 ? 34 : 48, Math.floor((fam ? 350 : 400) / long));
    const bonus = !p.bonus ? '' : p.bonus === 'inseparables' ? `Toi et ${esc(p.lie < S.noms.length ? nom(p.lie) : 'joueur ' + (p.lie + 1))} êtes inséparables : si l’un sort, l’autre aussi.` : BONUS[p.bonus].carte;
    return `${haut}<div class="pousse"><div><h1 style="font-size:36px">${esc(nom(i))}</h1><p style="margin-top:6px">Personne ne regarde ?</p></div>
<button class="carte ${g.visible ? 'vu' : ''}" data-a="retourne">${g.visible
      ? `<span>${blanc ? 'Pas de mot pour toi, tu es' : 'Ton mot secret'}</span><span class="mot" lang="fr" style="font-size:${taille}px">${esc(mot)}</span>${blanc ? '<span>Écoute bien et fais semblant.</span>' : ''}${bonus ? `<span class="plus">${bonus}</span>` : ''}<span style="font-size:15px">Touche pour cacher</span>`
      : `${fam ? ic('mask', 96, 1.7, 'color:#FFC928') : neon('mask', 104, '#4BE3F5', 1.2)}<span style="font-size:19px">Touche pour découvrir</span>`}</button></div>
${cta('suivant', g.revoir !== null ? 'Retour au débat' : g.i < S.n - 1 ? 'Au suivant' : 'Lancer le débat', 'arrow', g.lu ? '' : 'disabled')}`;
  },
  debat() {
    const g = S.g;
    return `<div class="haut">${croix()}<h1>Chacun son indice</h1>${aide()}</div>
<p style="margin-bottom:14px"><b>${esc(nom(g.ordre[0]))}</b> commence. Dites chacun un mot qui évoque le vôtre, puis débattez.</p>
<div class="ordre ${g.ordre.length > 7 ? 'deux' : ''}">${g.ordre.map((i, k) => `<button class="pers" data-a="revoir" data-v="${i}" aria-label="${esc(nom(i))}, revoir son mot"><span class="rg">${k + 1}</span>${perso(i, 38)}<span class="nom">${esc(nom(i))}</span>${g.ordre.length > 7 ? '' : ic('eye', 22, 2, 'opacity:.6')}</button>`).join('')}</div>
<div class="bas"><p class="c mut" style="font-size:15px">Mot oublié ? Touche ton prénom.</p>${cta('versVote', 'Passer au vote', 'arrow')}</div>`;
  },
  vote() {
    const g = S.g;
    return `<div class="haut">${croix()}<h1>Qui est l’intrus ?</h1>${aide()}</div><p class="mut" style="margin:-4px 0 14px">Manche ${S.manche}, tour ${g.tour}. Votez à main levée. En cas d’égalité, ${g.j.some(p => p.bonus === 'justice') ? 'la justice tranche' : 'revotez entre les ex æquo'}.</p>${grille()}
<div class="bas">${cta('elimine', g.sel === null ? 'Choisissez quelqu’un' : `<span>Éliminer ${esc(nom(g.sel))}</span>`, '', g.sel === null ? 'disabled' : '')}<button class="lien" data-a="versDebat">Revenir au débat</button></div>`;
  },
  vengeance() {
    const g = S.g;
    return `<div class="haut"><h1>${esc(nom(g.file[0]))} se venge !</h1></div><p style="margin-bottom:14px">Choisis qui sort avec toi.</p>${grille()}
<div class="bas">${cta('venge', g.sel === null ? 'Choisis quelqu’un' : `<span>Emporter ${esc(nom(g.sel))}</span>`, '', g.sel === null ? 'disabled' : '')}</div>`;
  },
  revele() {
    const g = S.g, i = g.file[0], p = g.j[i];
    const suit = p.bonus === 'inseparables' && g.file.length > 1 && g.file[1] === p.lie;
    const txt = { civil: 'civil…', undercover: 'l’Undercover !', white: 'Mister White !' }[p.role];
    const plusieurs = p.role === 'undercover' && S.u > 1;
    return `<div class="pousse">${perso(i, 170)}<p style="font-size:22px">${suit ? 'Inséparables ! ' + esc(nom(i)) + ' sort aussi. C’était' : esc(nom(i)) + ' était'}</p><h1 class="grand">${plusieurs ? 'un Undercover !' : txt}</h1><p style="font-size:18px;max-width:300px">${p.role === 'civil' ? 'Raté, ce n’était pas un intrus.' : p.role === 'white' ? 'Il lui reste une chance : deviner le mot des civils.' : 'Bien joué, vous l’avez démasqué.'}</p>${p.bonus && !suit ? `<p class="mut">Rôle bonus : ${BONUS[p.bonus].nom.toLowerCase()}</p>` : ''}</div>${cta('suite', 'Continuer', 'arrow')}`;
  },
  deviner() {
    const i = S.g.file[0];
    return `<div class="pousse">${perso(i, 120)}<h1>Le mot des civils ?</h1><p>${esc(nom(i))}, si tu le trouves, tu gagnes la manche tout seul.</p><label class="champ">Ta réponse<input id="reponse" maxlength="40" autocomplete="off" enterkeyhint="done"></label><p class="erreur" id="erreur" role="alert"></p></div>${cta('repond', 'Valider', 'check')}`;
  },
  rate() {
    return `<div class="pousse">${perso(S.g.file[0], 130)}<h1 class="grand">Raté !</h1><p style="font-size:18px">« ${esc(S.g.reponse)} » n’est pas le mot des civils.</p></div>${cta('suite', 'Continuer', 'arrow')}<button class="lien" data-a="accepte">Les civils acceptent la réponse</button>`;
  },
  fin() {
    const g = S.g, titre = { civils: 'Les civils gagnent !', infiltres: 'Les infiltrés gagnent !', white: 'Mister White gagne !' }[g.camp];
    const r = { civil: 'Civil', undercover: 'Undercover', white: 'Mister White' };
    return `<div class="c" style="padding-top:12px"><h1 style="font-size:32px">${titre}</h1></div>
<div class="duo" lang="fr"><div>Mot des civils<b>${esc(g.civil)}</b></div><div>Mot de l’Undercover<b>${esc(g.undercover)}</b></div></div>
<div class="liste ${S.n > 6 ? 'deux' : ''}">${g.j.map((p, i) => `<div class="rang">${perso(i, 36)}<span class="nom">${esc(nom(i))}<small>${r[p.role]}${p.bonus && S.n < 7 ? ', ' + BONUS[p.bonus].nom.toLowerCase() : ''}</small></span><span class="t" style="font-size:22px">${g.gagnants[i] ? '+' + POINTS[p.role] : '0'}</span></div>`).join('')}</div>
<div class="bas">${cta('versScores', 'Voir les scores', 'trophy')}</div>`;
  },
  scores() {
    const cl = S.scores.slice(0, S.n).map((s, i) => ({ i, s })).sort((a, b) => b.s - a.s || a.i - b.i);
    const rang = x => cl.findIndex(y => y.s === x.s) + 1;
    const ega = cl.filter(x => x.s === cl[0].s).length > 1, fam = S.mode === 'famille';
    const col = fam ? ['#FF6B5E', '#19C2B0', '#B79BFF'] : ['#FF6FB1', '#4BE3F5', '#C79BFF'], h = [150, 108, 78];
    const marche = k => { const x = cl[k], r = rang(x) - 1; return `<div>${r === 0 ? ic('crown', 32, 2.2, fam ? '' : 'color:#FFC65C') : ''}${perso(x.i, 74)}<span class="nom">${esc(nom(x.i))}</span><div class="marche" style="--col:${col[r]};--haut:${h[r]}">${x.s}</div></div>`; };
    return `<div class="c" style="padding-top:12px"><h1>${ega ? 'Égalité en tête !' : esc(nom(cl[0].i)) + ' mène la partie'}</h1><p class="mut" style="margin-top:6px">Après ${S.manche} manche${S.manche > 1 ? 's' : ''}</p></div>
<div class="podium">${marche(1)}${marche(0)}${marche(2)}</div>
${cl.length > 3 ? `<div class="liste ${cl.length > 6 ? 'deux' : ''}">${cl.slice(3).map(x => `<div class="rang"><span class="rg">${rang(x)}</span>${perso(x.i, 36)}<span class="nom">${esc(nom(x.i))}</span><span class="t" style="font-size:22px">${x.s}</span></div>`).join('')}</div>` : ''}
<div class="bas">${cta('jouer', 'Manche suivante', 'arrow')}<button class="lien" data-a="versMots">Changer les réglages</button><button class="lien" data-a="terminer">Terminer la partie</button></div>`;
  }
};

function grille() {
  const g = S.g, r = { civil: 'Civil', undercover: 'Undercover', white: 'M. White' };
  return `<div class="grille ${S.n > 6 ? 'trois' : ''}">${g.j.map((p, i) => `<button class="vote" data-a="choisit" data-v="${i}" aria-pressed="${g.sel === i}" ${p.vivant ? '' : 'disabled'}>${perso(i, S.n > 6 ? 58 : 76)}<span class="nom">${esc(nom(i))}</span>${p.vivant ? '' : `<small>${r[p.role]}</small>`}${g.sel === i ? `<span class="coche">${ic('check', 19, 3)}</span>` : ''}</button>`).join('')}</div>`;
}

/* ---------- affichage ---------- */
const typo = h => h.replace(/ ([?!»])/g, '\u00a0$1').replace(/ : /g, '\u00a0: ').replace(/« /g, '«\u00a0');
// Tout doit tenir dans la hauteur du téléphone. Si l'écran déborde, on le resserre par étapes
// (moins d'air, dessins plus petits), et en dernier recours on réduit l'ensemble.
const ZOOM_MIN = .62;
function ajuster() {
  const clavier = document.activeElement?.matches('input') && innerWidth === largeur && innerHeight < hauteur * .8;
  const H = clavier ? hauteur : innerHeight, tient = () => document.body.offsetHeight <= H;
  const zoomer = z => { app.style.zoom = z === 1 ? '' : z; app.style.setProperty('--z', z); };
  document.documentElement.style.setProperty('--h', H + 'px');
  app.style.minHeight = '0';
  app.classList.remove('serre', 'mini');
  zoomer(1);
  let z = 1;
  if (!tient()) app.classList.add('serre');
  if (!tient()) app.classList.add('mini');
  if (!tient()) {
    let bas = ZOOM_MIN, haut = 1;
    for (let k = 0; k < 7; k++) { z = (bas + haut) / 2; zoomer(z); if (tient()) bas = z; else haut = z; }
    z = bas;
    zoomer(z);
  }
  app.style.minHeight = H / z - .5 + 'px';
}
let hauteur = innerHeight, largeur = innerWidth;
addEventListener('resize', () => {
  // Le clavier qui s'ouvre n'est pas un changement d'écran : on ne rétrécit rien.
  if (document.activeElement?.matches('input') && innerWidth === largeur && innerHeight < hauteur * .8) return;
  hauteur = innerHeight; largeur = innerWidth;
  if (app.innerHTML) ajuster();
});
document.fonts?.addEventListener?.('loadingdone', () => { if (app.innerHTML) ajuster(); });

function dessine(nouveau) {
  const glisse = nouveau ? [] : [...app.querySelectorAll('.defile')].map(d => d.scrollLeft);
  document.documentElement.dataset.mode = S.mode;
  document.querySelector('meta[name=theme-color]').content = S.mode === 'famille' ? '#FFC928' : '#10123A';
  app.innerHTML = typo(ECRANS[S.ecran]());
  app.classList.toggle('neuf', !!nouveau);
  if (nouveau) {
    scrollTo(0, 0);
    const h = app.querySelector('h1');
    if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); }
  }
  if (S.ecran === 'ajout') signaler(); else ajuster();
  app.querySelectorAll('.defile').forEach((d, i) => {
    d.scrollLeft = glisse[i] || 0;
    const choisi = nouveau && d.querySelector('[aria-pressed=true]');
    if (choisi) d.scrollLeft = choisi.offsetLeft - 40;
  });
  ecrire(CLE, S);
}
function aller(e) { S.ecran = e; dessine(true); }

function ouvrirFeuille(html) {
  dlg.className = 'plein';
  dlg.innerHTML = typo(html);
  app.inert = true;
  document.body.style.overflow = 'hidden';
  dlg.scrollTop = 0;
  dlg.querySelector('h1').focus({ preventScroll: true });
}

function demander(titre, texte, oui, faire) {
  dlg.className = '';
  dlg.innerHTML = `<div class="boite" role="dialog" aria-modal="true" aria-labelledby="dt"><h2 id="dt">${titre}</h2><p>${texte}</p>${cta('oui', oui, '')}<button class="lien" data-a="non">Annuler</button></div>`;
  dlg.faire = faire;
  app.inert = true;
  dlg.querySelector('[data-a=non]').focus();
}
function fermer() {
  const regles = dlg.className === 'plein';
  dlg.innerHTML = ''; dlg.className = ''; app.inert = false;
  document.body.style.overflow = '';
  if (regles) app.querySelector('[data-a=regles]')?.focus();
}

function pageRegles() {
  const role = (i, n, t) => `<div class="regle">${ic(i, 28, 2)}<p><b>${n}</b>${t}</p></div>`;
  return `<div class="feuille" role="dialog" aria-modal="true" aria-labelledby="rt">
<div class="haut"><h1 id="rt" tabindex="-1">Les règles</h1><button class="rond" data-a="non" aria-label="Fermer les règles">${ic('x', 24)}</button></div>
<h2>Le but</h2><p>Tout le monde reçoit un mot secret, mais des intrus se cachent parmi vous. Trouvez-les avant qu’il ne reste qu’un civil.</p>
<h2>Qui est qui ?</h2>
<div class="carton">${role('users', 'Les civils', 'Ils ont tous le même mot.')}${role('mask', 'L’Undercover', 'Son mot est proche de celui des civils. Il ne sait pas qu’il est l’intrus.')}${role('ghost', 'Mister White', 'Il n’a pas de mot. Il écoute et fait semblant.')}</div>
<h2>Un tour</h2>
<ol><li>L’appli tire au sort qui commence. Au premier tour, ce n’est jamais Mister White.</li><li>Chacun son tour, dites un mot qui évoque le vôtre. Ni trop clair, ni trop vague !</li><li>Débattez, puis votez à main levée pour éliminer quelqu’un.</li><li>Son rôle est révélé. Si c’est Mister White, il peut tenter de deviner le mot des civils.</li><li>S’il reste des intrus et au moins deux civils, on repart pour un tour.</li></ol>
<h2>Qui gagne ?</h2>
<div class="carton"><div class="ligne"><p><b>Les civils</b>quand tous les intrus sont sortis</p><span class="t">+${POINTS.civil}</span></div><div class="ligne"><p><b>L’Undercover</b>s’il est encore là quand il ne reste qu’un civil</p><span class="t">+${POINTS.undercover}</span></div><div class="ligne"><p><b>Mister White</b>pareil, ou s’il devine le mot des civils : il gagne alors tout seul</p><span class="t">+${POINTS.white}</span></div></div>
<h2>Les rôles bonus</h2><p>En option, à activer avec le nombre de joueurs.</p>
<div class="carton">${Object.values(BONUS).map(b => `<p><b>${b.nom}</b>${b.desc}</p>`).join('')}</div>
<div class="bas">${cta('non', 'Compris !', 'check')}</div></div>`;
}

// Chrome signale quand l'appli peut s'installer : on montre alors un bouton sur l'accueil.
let invite = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); invite = e; if (MOTS && S.ecran === 'accueil' && !dlg.innerHTML) dessine(); });
addEventListener('appinstalled', () => { invite = null; if (S.ecran === 'accueil') dessine(); });

let veille = null;
async function resterAllume() { try { veille = await navigator.wakeLock?.request('screen'); } catch { /* non disponible */ } }

/* ---------- actions ---------- */
const enPartie = () => ['carte', 'debat', 'vote', 'vengeance', 'revele', 'deviner', 'rate'].includes(S.ecran);
const A = {
  mode(b) { if (S.mode !== b.dataset.v) { S.mode = b.dataset.v; S.tout = true; S.choix = []; S.coquin = false; dessine(); } },
  versMots() { S.g = null; aller('mots'); },
  retour() { aller(S.ecran === 'accueil' || S.ecran === 'mots' ? 'accueil' : 'mots'); },
  tout() { S.tout = true; S.choix = []; S.coquin = false; dessine(); },
  theme(b) {
    const t = b.dataset.v;
    S.choix = S.tout ? [t] : S.choix.includes(t) ? S.choix.filter(x => x !== t) : [...S.choix, t];
    S.tout = !S.choix.length;
    S.coquin = false;
    dessine();
  },
  coquin() { S.coquin = !S.coquin; S.choix = []; S.tout = !S.coquin; dessine(); },
  versJoueurs() { aller('joueurs'); },
  versAjout() { S.form = formNeuf(); aller('ajout'); },
  fPublic(b) { const f = S.form; f.public = b.dataset.v; if (f.theme === 'coquin' && f.public === 'tous') f.theme = null; f.idees = null; f.erreur = f.info = ''; dessine(); },
  fTheme(b) { Object.assign(S.form, { theme: b.dataset.v, idees: null, erreur: '', info: '' }); dessine(); },
  fDire(texte, info) { Object.assign(S.form, { erreur: info ? '' : texte, info: info ? texte : '' }); dessine(); },
  fIdees() {
    const f = S.form;
    if (!f.theme) return A.fDire('Choisis d’abord une catégorie.');
    if (!f.a.trim()) return A.fDire('Écris d’abord ton mot.');
    f.idees = ideesPour(f.a, 30); A.fDire('');
  },
  fIdee(b) {
    const f = S.form, v = b.dataset.v, i = f.b.findIndex(x => simple(x) === simple(v)), libre = f.b.findIndex(x => !x.trim());
    if (i >= 0) f.b[i] = '';
    else if (libre >= 0) f.b[libre] = v;
    else return A.fDire('Les cinq places sont prises. Touche un mot choisi pour le retirer.');
    A.fDire('');
  },
  fGroupe() {
    const f = S.form;
    if (!f.theme) return A.fDire('Choisis d’abord une catégorie.');
    const g = groupePropose();
    if (!g) return A.fDire('Je n’ai plus de groupe nouveau à proposer dans cette catégorie.');
    f.a = g[0]; f.b = Array.from({ length: ASSOCIES }, (_, i) => g[i + 1] || ''); f.idees = null;
    A.fDire('Change ce qui ne va pas, ou demande un autre groupe.', true);
  },
  fAjouter() {
    const f = S.form, mots = [f.a, ...f.b].map(x => x.trim().replace(/\s+/g, ' ')).filter(Boolean);
    if (!f.theme) return A.fDire('Choisis d’abord une catégorie.');
    if (!f.a.trim()) return A.fDire('Il manque ton mot de départ.');
    if (mots.length < 2) return A.fDire('Associe au moins un autre mot. L’idéal, c’est 4 ou 5.');
    const v = verifier();
    if (v.doubles || !v.neufs) { A.fDire(''); document.getElementById('alerte').scrollIntoView({ block: 'center' }); return; }
    const id = Date.now().toString(36) + hasard(1e6).toString(36);
    rangerMesMots([...mesMots(), { id, mots, theme: f.theme, public: f.theme === 'coquin' ? 'adulte' : f.public }]);
    if (!mesMots().some(p => p.id === id)) return A.fDire('Le téléphone refuse d’enregistrer. Vérifie que tu n’es pas en navigation privée.');
    f.a = ''; f.b = Array(ASSOCIES).fill(''); f.idees = null;
    A.fDire(mots.length < 4 ? 'Ajouté ! Avec 4 ou 5 mots associés, ce serait plus dur à deviner.' : `C’est ajouté : ${mots.length} mots, ${v.neufs} nouveaux duos !`, true);
  },
  fListe() {
    const liste = mesMotsVisibles(), nomTheme = id => esc(MOTS.themes.find(t => t.id === id)?.nom || id);
    ouvrirFeuille(`<div class="feuille" role="dialog" aria-modal="true" aria-labelledby="rt">
<div class="haut"><h1 id="rt" tabindex="-1">Mes groupes</h1><button class="rond" data-a="non" aria-label="Fermer">${ic('x', 24)}</button></div>
<div class="liste">${liste.map(p => `<div class="rang"><span class="nom">${esc(p.mots.join(', '))}<small>${nomTheme(p.theme)}, ${p.public === 'tous' ? 'famille' : 'adultes'}</small></span><button class="pm" data-a="fRetirer" data-v="${esc(p.id)}" aria-label="Retirer ${esc(p.mots.join(', '))}">${ic('x', 22)}</button></div>`).join('')}</div>
<button class="lien" data-a="fCopier" style="margin-top:8px">Copier mes mots</button></div>`);
  },
  fRetirer(b) {
    const p = mesMots().find(x => x.id === b.dataset.v);
    if (p) demander('Retirer ce groupe ?', esc(p.mots.join(', ')), 'Retirer', () => { rangerMesMots(mesMots().filter(x => x.id !== p.id)); A.fDire(''); if (mesMotsVisibles().length) A.fListe(); });
  },
  async fCopier() {
    const nomT = id => MOTS.themes.find(t => t.id === id)?.nom || id;
    const texte = mesMotsVisibles().map(p => `${nomT(p.theme)} (${p.public === 'tous' ? 'famille' : 'adultes'}) : ${p.mots.join(', ')}`).join('\n');
    try { await navigator.clipboard.writeText(texte); A.fDire('Copié ! Tu peux coller la liste où tu veux.', true); }
    catch { A.fDire('La copie n’a pas marché sur ce téléphone.'); }
    fermer();
  },
  nb(b) {
    const n = S.n + +b.dataset.d;
    if (n < MIN || n > MAX) return;
    const appliquer = () => { S.n = n; Object.assign(S, conseil(n)); oublierJoueurs(); dessine(); };
    if (S.noms.length) demander('Changer le nombre ?', 'Les prénoms et les scores repartent de zéro.', 'Changer', appliquer); else appliquer();
  },
  role(b) {
    const k = b.dataset.k, x = { u: S.u, w: S.w, [k]: S[k] + +b.dataset.d };
    if (x.u < 1 || x.w < 0 || S.n - x.u - x.w <= x.u + x.w) return;
    Object.assign(S, x); dessine();
  },
  bonus() { S.bonus = !S.bonus; dessine(); },
  unBonus(b) { const k = b.dataset.v; S.bonusOk = Object.keys(BONUS).filter(x => x === k ? !S.bonusOk.includes(k) : S.bonusOk.includes(x)); dessine(); },
  autresJoueurs() { demander('Changer de joueurs ?', 'Les prénoms et les scores repartent de zéro.', 'Changer', () => { oublierJoueurs(); dessine(); }); },
  jouer() { resterAllume(); nouvelleManche(); },
  connu(b) { S.g.brouillon = b.dataset.v; A.valideNom(); },
  valideNom() {
    const v = (S.g.brouillon || '').trim(), err = document.getElementById('erreur');
    if (!v) { err.textContent = 'Écris ton prénom d’abord.'; return; }
    if (S.noms.some(x => simple(x) === simple(v) && x.toLowerCase() === v.toLowerCase())) { err.textContent = 'Ce prénom est déjà pris. Ajoute une lettre ?'; return; }
    S.noms[S.g.i] = v;
    ecrire(CLE_NOMS, [v, ...lire(CLE_NOMS, []).filter(x => x.toLowerCase() !== v.toLowerCase())].slice(0, 20));
    S.g.brouillon = ''; S.g.etape = 'carte'; dessine(true);
  },
  cestMoi() { S.g.etape = 'carte'; dessine(true); },
  retourne() { S.g.visible = !S.g.visible; S.g.lu = true; dessine(); },
  suivant() {
    const g = S.g;
    g.visible = g.lu = false;
    if (g.revoir !== null) { g.revoir = null; return aller('debat'); }
    if (g.i === S.n - 1) return ouvrirDebat();
    g.i++; g.etape = S.noms[g.i] ? 'passe' : 'nom'; dessine(true);
  },
  revoir(b) { Object.assign(S.g, { revoir: +b.dataset.v, etape: 'passe', visible: false, lu: false }); aller('carte'); },
  versVote() { S.g.sel = null; aller('vote'); },
  versDebat() { aller('debat'); },
  choisit(b) { S.g.sel = +b.dataset.v; dessine(); },
  elimine() { sortir(S.g.sel); },
  venge() { sortir(S.g.sel); },
  suite() { suite(); },
  repond() {
    const v = document.getElementById('reponse').value.trim();
    if (!v) { document.getElementById('erreur').textContent = 'Écris un mot, même au hasard.'; return; }
    if (simple(v) === simple(S.g.civil)) return finir('white', S.g.file[0]);
    S.g.reponse = v; aller('rate');
  },
  accepte() { finir('white', S.g.file[0]); },
  versScores() { aller('scores'); },
  terminer() { demander('Terminer la partie ?', 'Les scores repartiront de zéro.', 'Terminer', () => { S = neuf(); veille?.release?.(); dessine(true); }); },
  quitter() { demander('Quitter la manche ?', 'Cette manche ne comptera pas. Les scores sont gardés.', 'Quitter', () => { S.manche--; S.g = null; if (S.noms.filter(Boolean).length < S.n) oublierJoueurs(); aller('mots'); }); },
  async installer() { const e = invite; invite = null; if (e) { e.prompt(); await e.userChoice; } dessine(); },
  regles() { ouvrirFeuille(pageRegles()); },
  oui() { const f = dlg.faire; fermer(); f(); },
  non() { fermer(); }
};
function oublierJoueurs() { S.noms = []; S.scores = []; S.manche = 0; }

document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && !b.disabled) A[b.dataset.a](b); });
app.addEventListener('input', e => {
  if (e.target.dataset.f) { const c = e.target.dataset.f; if (c === 'a') S.form.a = e.target.value; else S.form.b[c] = e.target.value; signaler(); return; }
  if (e.target.id === 'prenom') { S.g.brouillon = e.target.value; ecrire(CLE, S); } });
document.addEventListener('keydown', e => {
  if (e.key === 'Enter' && e.target.id === 'prenom') { e.preventDefault(); A.valideNom(); }
  if (e.key === 'Enter' && e.target.dataset?.f) {
    e.preventDefault();
    const champs = [...app.querySelectorAll('[data-f]')], apres = champs[champs.indexOf(e.target) + 1];
    if (apres) apres.focus(); else { e.target.blur(); A.fAjouter(); }
  }
  if (e.key === 'Enter' && e.target.id === 'reponse') { e.preventDefault(); A.repond(); }
  if (e.key === 'Escape' && dlg.innerHTML) fermer();
});
// Le mot se cache tout seul si on quitte l'appli.
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { if (S.g?.visible) { S.g.visible = false; dessine(); } }
  else if (enPartie()) resterAllume();
});
// Bouton retour d'Android.
try { history.pushState({ jeu: 1 }, ''); } catch { /* aperçu */ }
addEventListener('popstate', () => {
  if (S.ecran === 'accueil' && !dlg.innerHTML) return history.back();
  history.pushState({ jeu: 1 }, '');
  if (dlg.innerHTML) fermer();
  else if (['mots', 'joueurs', 'ajout'].includes(S.ecran)) A.retour();
  else if (['carte', 'debat', 'vote'].includes(S.ecran)) A.quitter();
});

// Sur iPhone, évite que la page zoome toute seule quand on touche un champ.
if (/iP(hone|ad|od)/.test(navigator.userAgent)) document.querySelector('meta[name=viewport]').content += ', maximum-scale=1';

/* ---------- démarrage ---------- */
(async () => {
  try { MOTS = await (await fetch('mots.json')).json(); }
  catch { app.innerHTML = '<div class="pousse"><h1>Oups</h1><p>Les mots ne se chargent pas. Vérifie la connexion, puis rouvre l’appli.</p></div>'; return; }
  BANQUE = MOTS.paires;
  reunirMots();
  const avant = lire(CLE, null);
  if (avant && ECRANS[avant.ecran] && (avant.g || avant.ecran === 'scores')) {
    S = { ...neuf(), ...avant };
    if (S.g) S.g.visible = false;
    if (S.tout || S.choix.length) S.coquin = false;
  }
  dessine(true);
  navigator.storage?.persist?.().catch(() => {});
  if ('serviceWorker' in navigator && location.protocol === 'https:' || location.hostname === 'localhost') navigator.serviceWorker?.register('sw.js').catch(() => {});
})();

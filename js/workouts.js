const CATEGORIES = [
  { id: "todos", name: "todos", icon: "grid" },
  { id: "pre", name: "aquecimento", icon: "sun" },
  { id: "corpo", name: "corpo todo", icon: "user" },
  { id: "superiores", name: "superiores", icon: "dumbbell" },
  { id: "inferiores", name: "inferiores", icon: "zap" },
  { id: "cardio", name: "cardio", icon: "heart" },
  { id: "abs", name: "abdominais", icon: "target" },
  { id: "gluabs", name: "glúteo e abs", icon: "star" },
  { id: "improviso", name: "improvisado", icon: "home" },
  { id: "pos", name: "pós-treino", icon: "moon" },
];

// Nomes só descrevem o foco; tempo, nº de exercícios e nível aparecem na linha de informações.
// work = segundos por exercício | rest = pausa | rounds = voltas | roundRest = pausa entre voltas
// post = alongamento sugerido ao final | equip = o que usar em casa
const WORKOUTS = [
  // aquecimento (pré-treino ~5 min)
  { id: "w1", cat: "pre", title: "aquecimento full body", level: "aquecimento", work: 35, rest: 5, rounds: 1, roundRest: 0, hue: 34, pre: true,
    ex: ["march","armcircles","squatreach","inchworm","catcow","jumpingjacks","buttkick"] },
  { id: "w2", cat: "pre", title: "aquecimento superiores", level: "aquecimento", work: 35, rest: 5, rounds: 1, roundRest: 0, hue: 24, pre: true,
    ex: ["armcircles","chest","reach","catcow","inchworm","birddog","jumpingjacks"] },
  { id: "w3", cat: "pre", title: "aquecimento inferiores", level: "aquecimento", work: 35, rest: 5, rounds: 1, roundRest: 0, hue: 44, pre: true,
    ex: ["march","squatreach","legswing_r","legswing_l","hipflexor_r","hipflexor_l","jumpingjacks"] },
  // corpo todo
  { id: "c1", cat: "corpo", title: "full body", level: "intermediário", work: 40, rest: 10, rounds: 3, roundRest: 10, hue: 348, post: "p1",
    ex: ["squat","pushup","climbers","lunge_r","lunge_l","kneetuck","burpee"] },
  { id: "c2", cat: "corpo", title: "full body básico", level: "iniciante", work: 35, rest: 10, rounds: 3, roundRest: 10, hue: 179, post: "p1",
    ex: ["squat","kneepush","bridge","birddog","buttkick","superman"] },
  // superiores
  { id: "s1", cat: "superiores", title: "braços e costas", level: "intermediário", work: 40, rest: 10, rounds: 3, roundRest: 10, hue: 316, post: "p3",
    ex: ["pushup","closepush","superman","birddog","kneepush","climbers"] },
  { id: "s2", cat: "superiores", title: "ombros e core", level: "intermediário", work: 40, rest: 10, rounds: 4, roundRest: 10, hue: 200, post: "p3",
    ex: ["climbers","pushup","birddog","toereach","superman"] },
  { id: "s3", cat: "superiores", title: "tríceps e peito", level: "iniciante", work: 35, rest: 10, rounds: 3, roundRest: 10, hue: 285, post: "p3",
    ex: ["closepush","kneepush","pushup","climbers","birddog","superman"] },
  // inferiores
  { id: "i1", cat: "inferiores", title: "glúteos e pernas", level: "intermediário", work: 40, rest: 10, rounds: 3, roundRest: 10, hue: 348, post: "p2",
    ex: ["squat","sumosquat","goodmorning","bridge","donkey_r","donkey_l","lunge_r","lunge_l","singlebridge_r","singlebridge_l","jumpsquat"] },
  { id: "i2", cat: "inferiores", title: "glúteos", level: "iniciante", work: 35, rest: 10, rounds: 3, roundRest: 10, hue: 330, post: "p2",
    ex: ["bridge","clamshell_r","clamshell_l","donkey_r","donkey_l","squat","lunge_r","lunge_l","singlebridge_r","singlebridge_l","superman"] },
  { id: "i3", cat: "inferiores", title: "agachamentos", level: "intermediário", work: 40, rest: 10, rounds: 4, roundRest: 10, hue: 10, post: "p2", equip: "livro, cadeira e parede",
    ex: ["squat","squatbook","jumpsquat","wallsit","bulgarian_r","bulgarian_l"] },
  { id: "i4", cat: "inferiores", title: "posterior, adutor e abdutor", level: "intermediário", work: 35, rest: 10, rounds: 3, roundRest: 10, hue: 340, post: "p2",
    ex: ["sumosquat","goodmorning","singlerdl_r","singlerdl_l","bridgewalk","sidelyingraise_r","sidelyingraise_l","innerthighraise_r","innerthighraise_l"] },
  // cardio
  { id: "k1", cat: "cardio", title: "cardio intenso", level: "avançado", work: 45, rest: 10, rounds: 3, roundRest: 10, hue: 10, post: "p1",
    ex: ["highknees","buttkick","jumpsquat","starjump","climbers","kneetuck","burpee"] },
  { id: "k2", cat: "cardio", title: "cardio leve", level: "iniciante", work: 30, rest: 10, rounds: 3, roundRest: 10, hue: 160, post: "p1",
    ex: ["jumpingjacks","highknees","buttkick","squat","climbers"] },
  // abdominais
  { id: "a1", cat: "abs", title: "barriga e cintura", level: "iniciante", work: 30, rest: 10, rounds: 3, roundRest: 10, hue: 190, post: "p1",
    ex: ["crunch","russiantwist","revcrunch","sideplank_r","sideplank_l","birddog"] },
  { id: "a2", cat: "abs", title: "core", level: "intermediário", work: 40, rest: 10, rounds: 2, roundRest: 10, hue: 175, post: "p1",
    ex: ["crunch","russiantwist","flutter","toereach","revcrunch","sideplank_r","sideplank_l","climbers"] },
  // glúteo + abs
  { id: "g1", cat: "gluabs", title: "glúteo + abs", level: "intermediário", work: 40, rest: 10, rounds: 3, roundRest: 10, hue: 316, post: "p2",
    ex: ["bridge","donkey_r","donkey_l","crunch","revcrunch","singlebridge_r","singlebridge_l","russiantwist"] },
  // improvisado (sem pesos nem elásticos)
  { id: "m1", cat: "improviso", title: "cadeira e livro", level: "intermediário", work: 40, rest: 10, rounds: 4, roundRest: 10, hue: 28, post: "p2", equip: "cadeira, livros e parede",
    ex: ["squatbook","bulgarian_r","bulgarian_l","wallsit","dips","inclinepush"] },
  { id: "m2", cat: "improviso", title: "pernas na cadeira", level: "iniciante", work: 35, rest: 10, rounds: 3, roundRest: 10, hue: 40, post: "p2", equip: "cadeira, livro e parede",
    ex: ["bulgarian_r","bulgarian_l","lunge_r","lunge_l","singlebridge_r","singlebridge_l","wallsit","squatbook","bridge"] },
  { id: "m3", cat: "improviso", title: "braços na cadeira", level: "iniciante", work: 35, rest: 10, rounds: 3, roundRest: 10, hue: 300, post: "p3", equip: "cadeira ou sofá",
    ex: ["dips","inclinepush","closepush","superman","birddog","russiantwist"] },
  // pós-treino (alongamentos)
  { id: "p1", cat: "pos", title: "alongamento geral", level: "relaxante", work: 30, rest: 5, rounds: 1, roundRest: 0, hue: 179, pos: true,
    ex: ["reach","chest","tricepstretch_r","tricepstretch_l","quad_r","quad_l","hipflexor_r","hipflexor_l","hamstring","kneechest_r","kneechest_l","cobra","childs"] },
  { id: "p2", cat: "pos", title: "alongamento de pernas", level: "relaxante", work: 30, rest: 5, rounds: 1, roundRest: 0, hue: 165, pos: true, equip: "parede",
    ex: ["calf_r","calf_l","quad_r","quad_l","hipflexor_r","hipflexor_l","hamstring","kneechest_r","kneechest_l","childs"] },
  { id: "p3", cat: "pos", title: "alongamento de superiores", level: "relaxante", work: 35, rest: 5, rounds: 1, roundRest: 0, hue: 195, pos: true,
    ex: ["reach","chest","tricepstretch_r","tricepstretch_l","catcow","cobra","childs"] },
];

// Preferências salvas do usuário (0 = usar padrão do treino) — com cache em memória
let _prefsCache = null;
const getPrefs = () => {
  if (_prefsCache) return _prefsCache;
  try {
    const raw = JSON.parse(localStorage.getItem("prefs") || "{}");
    _prefsCache = Object.assign({ work: 0, rest: 10, cues: true, vol: 1, byCat: {}, skip: [] }, raw, {
      byCat: raw.byCat || {},
      skip: Array.isArray(raw.skip) ? raw.skip : [],
    });
  } catch (e) { _prefsCache = { work: 0, rest: 10, cues: true, vol: 1, byCat: {}, skip: [] }; }
  return _prefsCache;
};
const setPrefs = (p) => {
  _prefsCache = Object.assign({}, getPrefs(), p);
  localStorage.setItem("prefs", JSON.stringify(_prefsCache));
};
const setCatPref = (cat, field, val) => {
  const p = getPrefs();
  p.byCat = Object.assign({}, p.byCat);
  p.byCat[cat] = Object.assign({ work: 0, rest: 0 }, p.byCat[cat], { [field]: val });
  setPrefs({ byCat: p.byCat });
};

// Substituições progressivas para exercícios que a pessoa ainda não consegue fazer
const SKIP_GROUPS = [
  { id: "pushups", label: "flexões", hint: "troca por flexão na parede, prancha alta e flexão minhoca",
    map: { pushup: ["wallpush", "highplank"], closepush: ["wallpush", "wormpush"], kneepush: ["wallpush"], inclinepush: ["wallpush"] } },
  { id: "burpee", label: "burpee", hint: "troca por minhoca (inchworm) e agachamento com elevação",
    map: { burpee: ["inchworm", "squatreach"] } },
  { id: "jumps", label: "saltos", hint: "troca por versões sem impacto (agachamento com elevação, joelho alto, polichinelo)",
    map: { jumpsquat: ["squatreach"], kneetuck: ["highknees"], starjump: ["jumpingjacks"] } },
  { id: "bulgarian", label: "búlgaro", hint: "troca por afundo para ganhar força e equilíbrio",
    map: { bulgarian_r: ["lunge_r"], bulgarian_l: ["lunge_l"] } },
  { id: "abs", label: "abdominais", hint: "troca por inseto morto (dead bug), marcha deitada e mini abdominal para construir força no core",
    map: {
      crunch: ["kneecrunch"],
      toereach: ["kneecrunch"],
      legraise: ["heeltap"],
      flutter: ["heeltap"],
      revcrunch: ["deadbug"],
      russiantwist: ["deadbug"],
      sideplank_r: ["birddog"],
      sideplank_l: ["birddog"],
    } },
];

const resolveEx = (w) => {
  const skips = getPrefs().skip || [];
  if (!skips.length) return w.ex;
  const activeMap = {};
  SKIP_GROUPS.forEach((g) => { if (skips.includes(g.id)) Object.assign(activeMap, g.map); });
  const out = [];
  w.ex.forEach((id) => {
    const rep = activeMap[id];
    if (rep) rep.forEach((r) => { if (!out.includes(r)) out.push(r); });
    else if (!out.includes(id)) out.push(id);
  });
  return out.length ? out : w.ex;
};
const isAdapted = (w) => {
  const r = resolveEx(w);
  return r.length !== w.ex.length || r.some((id, i) => id !== w.ex[i]);
};
const effEquip = (w) => {
  const list = resolveEx(w), seen = new Set(), items = [];
  list.forEach((id) => {
    const eq = EXERCISES[id]?.equip;
    if (!eq) return;
    const key = eq.split(" ")[0];
    if (!seen.has(key)) { seen.add(key); items.push(eq); }
  });
  if (!items.length) return "";
  return items.length === 1 ? items[0] : items.slice(0, -1).join(", ") + " e " + items[items.length - 1];
};

const isCircuit = (w) => !w.pos && !w.pre;
const effWork = (w) => {
  const p = getPrefs(), cw = p.byCat?.[w.cat]?.work || 0;
  if (cw > 0) return cw;
  return (isCircuit(w) && p.work > 0) ? p.work : w.work;
};
const effRest = (w) => {
  const p = getPrefs(), cr = p.byCat?.[w.cat]?.rest || 0;
  if (cr > 0) return cr;
  return isCircuit(w) ? (p.rest > 0 ? p.rest : w.rest) : w.rest;
};
const effRoundRest = (w) => isCircuit(w) ? effRest(w) : w.roundRest;

// desafio final de cada treino: prancha
const challengeSec = (w) => ({ "iniciante": 30, "intermediário": 45, "avançado": 60 }[w.level] || 30);

const totalSeconds = (w) => {
  const list = resolveEx(w), wk = effWork(w), rs = effRest(w), rr = effRoundRest(w);
  const perRound = list.length * wk + (list.length - 1) * rs;
  let t = 10 + w.rounds * perRound + (w.rounds - 1) * rr;
  if (isCircuit(w)) t += rs + challengeSec(w);
  return t;
};

// Estimativa média de gasto calórico (kcal) por treino (base ~65 kg, METs por categoria e nível)
const KCAL_RATE = {
  pre: { aquecimento: 4.5 },
  pos: { relaxante: 2.6 },
  cardio: { iniciante: 7.2, intermediário: 9.0, avançado: 10.5 },
  corpo: { iniciante: 6.2, intermediário: 7.8, avançado: 9.0 },
  inferiores: { iniciante: 6.2, intermediário: 7.8, avançado: 9.0 },
  improviso: { iniciante: 6.0, intermediário: 7.5, avançado: 8.8 },
  superiores: { iniciante: 5.2, intermediário: 6.5, avançado: 7.8 },
  gluabs: { iniciante: 5.5, intermediário: 6.8, avançado: 8.0 },
  abs: { iniciante: 5.0, intermediário: 6.2, avançado: 7.4 },
};
const workoutKcal = (w) => {
  const list = resolveEx(w);
  const activeSec = w.rounds * list.length * effWork(w) + (isCircuit(w) ? challengeSec(w) : 0);
  const restSec = Math.max(0, totalSeconds(w) - activeSec);
  let rate = KCAL_RATE[w.cat]?.[w.level] || 6.5;
  if (isAdapted(w)) {
    const skips = getPrefs().skip || [];
    if (skips.includes("jumps") || skips.includes("burpee")) rate *= 0.9;
  }
  return Math.round((activeSec / 60) * rate + (restSec / 60) * 2.0);
};
const estimateKcal = (w, sec) => Math.max(1, Math.round(workoutKcal(w) * (sec / Math.max(1, totalSeconds(w)))));

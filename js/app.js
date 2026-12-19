const $app = document.getElementById("app");
const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
const store = {
  get: () => { try { return JSON.parse(localStorage.getItem("history") || "[]"); } catch (e) { return []; } },
  set(list) { try { localStorage.setItem("history", JSON.stringify(list)); } catch (e) {} },
  add(e) {
    const h = this.get(); h.push(e); this.set(h);
    window.cloud?.saveSession?.(e)?.catch?.(() => {});
  },
  remove(e) {
    const h = this.get().filter((x) => !(x.t === e.t && x.id === e.id));
    this.set(h);
    window.cloud?.deleteSession?.(e)?.catch?.(() => {});
  },
};
const entryKcal = (h) => {
  if (typeof h.kcal === "number" && h.kcal > 0) return h.kcal;
  const w = WORKOUTS.find((x) => x.id === h.id);
  return w ? estimateKcal(w, h.sec || totalSeconds(w)) : Math.round((h.sec || 0) / 60 * 6);
};
let curView = "home";
const navStack = [];
let hasHistory = false;
try { history.replaceState({ gira: true, depth: 0 }, ""); hasHistory = true; } catch (e) {}
const nav = {
  push(onBack) {
    navStack.push({ onBack });
    if (hasHistory) { try { history.pushState({ gira: true, depth: navStack.length }, ""); } catch (e) {} }
  },
  replaceTop(onBack) {
    if (navStack.length) navStack[navStack.length - 1].onBack = onBack;
    else this.push(onBack);
  },
  back() {
    if (!navStack.length) return;
    if (hasHistory) { try { history.back(); return; } catch (e) {} }
    navStack.pop().onBack?.(false);
  },
  goHome() {
    if (!navStack.length) { home(); return; }
    if (hasHistory) { try { history.go(-navStack.length); return; } catch (e) {} }
    while (navStack.length) navStack.pop().onBack?.(navStack.length > 0);
  },
};
if (typeof window !== "undefined") {
  window.addEventListener("popstate", (e) => {
    const target = e.state?.gira ? (e.state.depth || 0) : 0;
    while (navStack.length > target) {
      const top = navStack.pop();
      top.onBack?.(navStack.length > target);
    }
  });
}
let deferredInstall = null;
if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); deferredInstall = e; });
  window.addEventListener("appinstalled", () => { deferredInstall = null; });
}
if (typeof navigator !== "undefined" && "serviceWorker" in navigator && location.protocol.startsWith("http")) {
  const hadController = Boolean(navigator.serviceWorker.controller);
  let swReloading = false;
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (hadController && !swReloading) { swReloading = true; location.reload(); }
  });
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js", { scope: "./" }).then((reg) => {
      document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "visible") reg.update().catch(() => {});
      });
    }).catch(() => {});
  });
}
window.onCloudLogin = async () => {
  if (!window.cloud?.syncHistory) return;
  const merged = await window.cloud.syncHistory(store.get());
  store.set(merged);
  if (curView === "home") home();
  else if (curView === "history") historyView({ skipPush: true });
};
setTimeout(() => { window.cloud?.onChange?.(() => { if (curView === "home") home(); else if (curView === "history") historyView({ skipPush: true }); }); }, 0);

// ---------- temas ----------
const THEMES = [
  { id: "lagoa", name: "lagoa", colors: ["#0e7c7b", "#17bebb", "#d4f4dd", "#d62246", "#4b1d3f"] },
  { id: "lime", name: "lime", colors: ["#05668d", "#427aa1", "#cee0f3", "#679436", "#a5be00"] },
  { id: "pessego", name: "pêssego", colors: ["#eef4d4", "#daefb3", "#ea9e8d", "#d64550", "#1c2826"] },
  { id: "chiclete", name: "chiclete", colors: ["#2274a5", "#f75c03", "#f1c40f", "#d90368", "#00cc66"] },
];
const setTheme = (id) => { document.documentElement.dataset.theme = id; localStorage.setItem("theme", id); };
const WORK_OPTS = [0, 25, 30, 35, 40, 45, 50, 60];
const REST_OPTS = [5, 10, 15, 20, 30];

function settingsSheet() {
  let savedTheme = document.documentElement.dataset.theme || "lagoa";
  let confirmDel = false;
  let showDetails = false;
  const c = window.cloud || { configured: false, user: null };
  const bg = document.createElement("div"); bg.className = "sheet-bg";

  const closeVisual = (skip) => {
    document.documentElement.dataset.theme = savedTheme;
    bg.remove();
    if (!skip && curView === "home") home();
  };
  nav.push(closeVisual);

  const p = getPrefs(), u = c.user;
  bg.innerHTML = `<div class="sheet cfg-sheet">
    <div class="cfg-top"><h2>${ic("settings")} configurações</h2><button class="cfg-x" id="cfgx" aria-label="fechar">${ic("x")}</button></div>
    <div class="cfg-sec">
      <h3>${ic("palette")} tema <small>(toque ou passe o mouse para visualizar)</small></h3>
      <div class="cfg-themes" id="cthemes"></div>
    </div>
    <div class="cfg-sec">
      <h3>${ic("clock")} tempo fixo nos circuitos</h3>
      <label class="cfg-lbl">exercício</label>
      <div class="cfg-pills" id="cwork"></div>
      <label class="cfg-lbl">pausa</label>
      <div class="cfg-pills" id="crest"></div>
      <button class="cfg-more" id="cmore" type="button">mais detalhes (por categoria) ▾</button>
      <div class="cfg-cats" id="ccats" style="display:none"></div>
      <label class="cfg-toggle">
        <span>dicas por voz durante o treino</span>
        <input type="checkbox" id="ccues" ${p.cues !== false ? "checked" : ""}>
        <i></i>
      </label>
      <div class="cfg-vol">
        <div class="cfg-vol-top"><label class="cfg-lbl" for="cvol">volume da voz</label><span id="cvolv">${Math.round((p.vol ?? 1) * 100)}%</span></div>
        <input type="range" id="cvol" min="0" max="100" step="5" value="${Math.round((p.vol ?? 1) * 100)}">
      </div>
    </div>
    <div class="cfg-sec">
      <h3>${ic("dumbbell")} ainda não consigo fazer <small>(troca por progressões)</small></h3>
      <div class="cfg-pills" id="cskip"></div>
      <p class="cfg-hint" id="cskiphint"></p>
    </div>
    <div class="cfg-sec">
      <h3>${ic("user")} conta</h3>
      <div id="cacc"></div>
    </div>
    <div class="cfg-sec" id="cappsec" style="display:none"></div>
  </div>`;

  bg.querySelector("#cfgx").onclick = () => nav.back();

  const thBox = bg.querySelector("#cthemes");
  THEMES.forEach((t) => {
    const b = document.createElement("button");
    b.className = "theme" + (t.id === savedTheme ? " on" : "");
    b.innerHTML = `${t.name}<span class="sw">${t.colors.map((col) => `<i style="background:${col}"></i>`).join("")}</span>`;
    b.onmouseenter = () => { document.documentElement.dataset.theme = t.id; };
    b.onmouseleave = () => { document.documentElement.dataset.theme = savedTheme; };
    b.onclick = () => {
      savedTheme = t.id;
      setTheme(t.id);
      thBox.querySelectorAll(".theme").forEach((x) => x.classList.remove("on"));
      b.classList.add("on");
    };
    thBox.appendChild(b);
  });

  const isCircCat = (id) => id !== "pre" && id !== "pos";
  const clearCircCat = (field) => {
    const cur = getPrefs(), next = Object.assign({}, cur.byCat);
    Object.keys(next).forEach((k) => { if (isCircCat(k) && next[k]) next[k] = Object.assign({}, next[k], { [field]: 0 }); });
    return next;
  };

  const wBox = bg.querySelector("#cwork");
  const rBox = bg.querySelector("#crest");
  const catBox = bg.querySelector("#ccats");
  const mkOpts = (vals, zeroLbl) => vals.map((v) => `<option value="${v}">${v === 0 ? zeroLbl : v + "s"}</option>`).join("");

  catBox.innerHTML = `<div class="cfg-cat-hd"><span>categoria</span><span>exercício</span><span>pausa</span></div>`;
  CATEGORIES.filter((cat) => cat.id !== "todos").forEach((cat) => {
    const circ = isCircCat(cat.id);
    const wOpts = circ ? WORK_OPTS : WORK_OPTS.slice(1);
    const row = document.createElement("div");
    row.className = "cfg-cat-row";
    row.innerHTML = `<span>${ic(cat.icon)} ${cat.name}</span>
      <select data-cat="${cat.id}" data-f="work">${mkOpts(wOpts, "padrão")}</select>
      <select data-cat="${cat.id}" data-f="rest">${mkOpts(REST_OPTS, "padrão")}</select>`;
    row.querySelectorAll("select").forEach((sel) => {
      sel.onchange = () => setCatPref(sel.dataset.cat, sel.dataset.f, Number(sel.value));
    });
    catBox.appendChild(row);
  });
  const rst = document.createElement("button");
  rst.className = "acc-sw";
  rst.textContent = "restaurar padrões por categoria";
  rst.onclick = () => { setPrefs({ byCat: {} }); syncTimings(); };
  catBox.appendChild(rst);

  const syncTimings = () => {
    const cur = getPrefs();
    wBox.querySelectorAll(".cfg-pill").forEach((b) => b.classList.toggle("on", Number(b.dataset.v) === cur.work));
    rBox.querySelectorAll(".cfg-pill").forEach((b) => b.classList.toggle("on", Number(b.dataset.v) === cur.rest));
    catBox.querySelectorAll("select").forEach((sel) => {
      const id = sel.dataset.cat, f = sel.dataset.f, cp = cur.byCat?.[id] || { work: 0, rest: 0 };
      const circ = isCircCat(id);
      const val = f === "work"
        ? (cp.work > 0 ? cp.work : (circ ? (cur.work || 0) : (id === "pre" ? 35 : 30)))
        : (cp.rest > 0 ? cp.rest : (circ ? (cur.rest || 10) : 5));
      sel.value = String(val);
    });
  };

  WORK_OPTS.forEach((v) => {
    const b = document.createElement("button");
    b.className = "cfg-pill"; b.dataset.v = v;
    b.textContent = v === 0 ? "padrão" : v + "s";
    b.onclick = () => { setPrefs({ work: v, byCat: clearCircCat("work") }); syncTimings(); };
    wBox.appendChild(b);
  });

  REST_OPTS.forEach((v) => {
    const b = document.createElement("button");
    b.className = "cfg-pill"; b.dataset.v = v;
    b.textContent = v + "s";
    b.onclick = () => { setPrefs({ rest: v, byCat: clearCircCat("rest") }); syncTimings(); };
    rBox.appendChild(b);
  });

  syncTimings();

  const moreBtn = bg.querySelector("#cmore");
  moreBtn.onclick = () => {
    showDetails = !showDetails;
    catBox.style.display = showDetails ? "" : "none";
    moreBtn.textContent = showDetails ? "ocultar detalhes ▲" : "mais detalhes (por categoria) ▾";
  };

  bg.querySelector("#ccues").onchange = (e) => setPrefs({ cues: e.target.checked });

  const volIn = bg.querySelector("#cvol");
  const volLbl = bg.querySelector("#cvolv");
  volIn.oninput = () => {
    const pct = Number(volIn.value);
    volLbl.textContent = pct === 0 ? "mudo" : pct + "%";
    setPrefs({ vol: pct / 100 });
  };
  volIn.onchange = () => {
    if (Number(volIn.value) > 0) say("volume ajustado");
  };
  if (Number(volIn.value) === 0) volLbl.textContent = "mudo";

  const sBox = bg.querySelector("#cskip");
  const sHint = bg.querySelector("#cskiphint");
  const updateSkipHint = () => {
    const cur = getPrefs().skip || [];
    const active = SKIP_GROUPS.filter((g) => cur.includes(g.id));
    sHint.innerHTML = active.length
      ? active.map((g) => `<span><b>${g.label}:</b> ${g.hint}.</span>`).join("")
      : "marque exercícios difíceis para substituí-los por etapas progressivas que te ajudam a evoluir.";
  };
  SKIP_GROUPS.forEach((g) => {
    const b = document.createElement("button");
    b.className = "cfg-pill" + ((p.skip || []).includes(g.id) ? " on" : "");
    b.textContent = g.label;
    b.onclick = () => {
      const cur = new Set(getPrefs().skip || []);
      if (cur.has(g.id)) cur.delete(g.id); else cur.add(g.id);
      setPrefs({ skip: [...cur] });
      b.classList.toggle("on", cur.has(g.id));
      updateSkipHint();
    };
    sBox.appendChild(b);
  });
  updateSkipHint();

  const accBox = bg.querySelector("#cacc");
  if (u) {
    accBox.innerHTML = `<div class="acc-box">
        <div class="acc-av">${u.photoURL ? `<img src="${u.photoURL}" alt="">` : (u.displayName || u.email || "?")[0]}</div>
        <div><b>${u.displayName || "atleta"}</b><span>${u.email || ""}</span></div>
      </div>
      <p class="acc-err" id="cerr"></p>
      <div class="cfg-btns">
        <button class="btn alt sm" id="cout">sair da conta</button>
        <button class="btn danger sm" id="cdel">excluir conta</button>
      </div>`;
    accBox.querySelector("#cout").onclick = async () => { await c.logout(); nav.back(); };
    accBox.querySelector("#cdel").onclick = async () => {
      const errEl = accBox.querySelector("#cerr");
      if (!confirmDel) {
        confirmDel = true;
        errEl.textContent = "isso apaga sua conta e seu histórico da nuvem. clique de novo para confirmar.";
        accBox.querySelector("#cdel").textContent = "confirmar exclusão";
        return;
      }
      try {
        await c.deleteAccount();
        localStorage.removeItem("history");
        nav.back();
      } catch (e) {
        confirmDel = false;
        accBox.querySelector("#cdel").textContent = "excluir conta";
        errEl.textContent = e?.code === "auth/requires-recent-login"
          ? "por segurança, saia e entre novamente antes de excluir a conta."
          : (e?.message || "não foi possível excluir a conta.");
      }
    };
  } else {
    accBox.innerHTML = `<button class="btn alt sm" id="clogin">${ic("user")} entrar ou criar conta</button>`;
    accBox.querySelector("#clogin").onclick = () => { closeVisual(true); accountSheet({ replace: true }); };
  }

  const appSec = bg.querySelector("#cappsec");
  const standalone = Boolean(window.matchMedia?.("(display-mode: standalone)").matches || navigator.standalone);
  const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent);
  if (appSec && !standalone && (deferredInstall || isIos)) {
    appSec.style.display = "";
    if (deferredInstall) {
      appSec.innerHTML = `<h3>${ic("download")} aplicativo</h3><button class="btn alt sm" id="cinst">${ic("download")} instalar aplicativo</button>`;
      appSec.querySelector("#cinst").onclick = async () => {
        if (!deferredInstall) return;
        deferredInstall.prompt();
        const { outcome } = await deferredInstall.userChoice.catch(() => ({}));
        if (outcome === "accepted") { deferredInstall = null; appSec.remove(); }
      };
    } else {
      appSec.innerHTML = `<h3>${ic("download")} aplicativo</h3><p class="cfg-hint">no iphone, toque em compartilhar e depois em adicionar à tela de início.</p>`;
    }
  }

  bg.onclick = (e) => { if (e.target === bg) nav.back(); };
  document.body.appendChild(bg);
}

// ---------- conta / firebase ----------
function accountSheet(opts = {}) {
  const c = window.cloud || { configured: false, user: null };
  const bg = document.createElement("div"); bg.className = "sheet-bg";
  const closeVisual = () => bg.remove();
  if (opts.replace) nav.replaceTop(closeVisual); else nav.push(closeVisual);
  const errMsg = (e) => ({
    "auth/invalid-credential": "e-mail ou senha incorretos.",
    "auth/email-already-in-use": "este e-mail já está cadastrado.",
    "auth/weak-password": "a senha precisa ter pelo menos 6 caracteres.",
    "auth/invalid-email": "digite um e-mail válido.",
    "auth/popup-closed-by-user": "login com google cancelado.",
    "auth/unauthorized-domain": "domínio não autorizado no console do firebase.",
  }[e?.code] || e?.message || "não foi possível conectar.");

  const render = () => {
    const u = c.user;
    if (u) {
      const hist = store.get();
      const week = hist.filter((h) => Date.now() - h.t < 7 * 864e5);
      const mins = Math.round(week.reduce((a, h) => a + h.sec, 0) / 60);
      const kcals = week.reduce((a, h) => a + entryKcal(h), 0);
      bg.innerHTML = `<div class="sheet"><h2>${ic("user")} sua conta</h2>
        <div class="acc-box">
          <div class="acc-av">${u.photoURL ? `<img src="${u.photoURL}" alt="">` : (u.displayName || u.email || "?")[0]}</div>
          <div><b>${u.displayName || "atleta"}</b><span>${u.email || ""}</span><em class="sync-ok">${c.syncing ? "sincronizando..." : "treinos salvos na nuvem"}</em></div>
        </div>
        <p class="acc-sum">${week.length} treinos · ${mins} min · ${kcals} kcal na semana · ${hist.length} no total</p>
        <button class="btn alt" id="out">sair da conta</button></div>`;
      bg.querySelector("#out").onclick = async () => { await c.logout(); if (curView === "home") home(); nav.back(); };
    } else if (!c.configured) {
      bg.innerHTML = `<div class="sheet"><h2>${ic("user")} salvar na nuvem</h2>
        <p class="acc-note">para ativar o login e sincronizar seus treinos, minutos e calorias entre aparelhos, cole as credenciais do seu projeto firebase no arquivo <b>config/firebase-config.js</b>.</p>
        <p class="acc-note">enquanto isso, seu histórico continua salvo normalmente neste aparelho.</p>
        <button class="btn" id="ok">entendi</button></div>`;
      bg.querySelector("#ok").onclick = () => nav.back();
    } else {
      let mode = "login";
      const drawForm = () => {
        bg.innerHTML = `<div class="sheet"><h2>${ic("user")} ${mode === "login" ? "entrar" : "criar conta"}</h2>
          <p class="acc-note">entre para guardar seus treinos da semana, minutos, calorias e total na nuvem.</p>
          <button class="btn alt" id="gg">entrar com google</button>
          <div class="acc-or">ou com e-mail</div>
          <form class="acc-form" id="af">
            ${mode === "signup" ? `<input type="text" id="aname" placeholder="seu nome" autocomplete="name">` : ""}
            <input type="email" id="aemail" placeholder="e-mail" required autocomplete="email">
            <input type="password" id="apass" placeholder="senha (mín. 6 caracteres)" required minlength="6" autocomplete="${mode === "login" ? "current-password" : "new-password"}">
            <p class="acc-err" id="aerr"></p>
            <button class="btn" type="submit">${mode === "login" ? "entrar" : "criar conta"}</button>
          </form>
          <button class="acc-sw" id="sw">${mode === "login" ? "não tem conta? criar agora" : "já tem conta? entrar"}</button></div>`;
        const showErr = (e) => { bg.querySelector("#aerr").textContent = errMsg(e); };
        bg.querySelector("#gg").onclick = async () => { try { await c.loginGoogle(); nav.back(); } catch (e) { showErr(e); } };
        bg.querySelector("#sw").onclick = () => { mode = mode === "login" ? "signup" : "login"; drawForm(); };
        bg.querySelector("#af").onsubmit = async (ev) => {
          ev.preventDefault();
          const email = bg.querySelector("#aemail").value.trim(), pass = bg.querySelector("#apass").value;
          try {
            if (mode === "login") await c.loginEmail(email, pass);
            else await c.signupEmail(email, pass, bg.querySelector("#aname")?.value.trim());
            nav.back();
          } catch (e) { showErr(e); }
        };
      };
      drawForm();
    }
  };
  render();
  bg.onclick = (e) => { if (e.target === bg) nav.back(); };
  document.body.appendChild(bg);
}

// ---------- ícones (SVG estilo glossy 2000s/2010s) ----------
const ICONS = {
  grid: '<rect x="2.5" y="2.5" width="8.5" height="8.5" rx="2.5" fill="currentColor"/><rect x="13" y="2.5" width="8.5" height="8.5" rx="2.5" fill="currentColor"/><rect x="2.5" y="13" width="8.5" height="8.5" rx="2.5" fill="currentColor"/><rect x="13" y="13" width="8.5" height="8.5" rx="2.5" fill="currentColor"/><path d="M4 4.5h5.5M14.5 4.5H20M4 15h5.5M14.5 15H20" stroke="#fff9" stroke-width="1.4"/>',
  user: '<circle cx="12" cy="7.5" r="4.5" fill="currentColor"/><path d="M3.5 21c.6-4.5 4-7 8.5-7s7.9 2.5 8.5 7z" fill="currentColor"/><path d="M9.8 5.8a2.5 2.5 0 0 1 3.6 0" stroke="#fff9" stroke-width="1.4"/>',
  dumbbell: '<rect x="2" y="8" width="3.5" height="8" rx="1.5" fill="currentColor"/><rect x="5.5" y="5.5" width="3.5" height="13" rx="1.6" fill="currentColor"/><rect x="15" y="5.5" width="3.5" height="13" rx="1.6" fill="currentColor"/><rect x="18.5" y="8" width="3.5" height="8" rx="1.5" fill="currentColor"/><rect x="8.5" y="10.2" width="7" height="3.6" fill="currentColor"/><path d="M6.8 7.5v4M16.3 7.5v4" stroke="#fff9" stroke-width="1.3"/>',
  zap: '<polygon points="13.5 1.5 3.5 13.5 11.5 13.5 10 22.5 20.5 10.5 12.5 10.5" fill="currentColor"/><path d="M12.2 4.5 7 11.5" stroke="#fff9" stroke-width="1.4"/>',
  heart: '<path d="M12 21.3 4.2 13.8a5.4 5.4 0 0 1 7.6-7.6L12 6.5l.2-.3a5.4 5.4 0 0 1 7.6 7.6z" fill="currentColor"/><path d="M7.2 7.5a2.4 2.4 0 0 1 2.8-.6" stroke="#fffb" stroke-width="1.6"/>',
  target: '<path fill="currentColor" fill-rule="evenodd" d="M12 2a10 10 0 1 0 0 20 10 10 0 1 0 0-20zm0 3.6a6.4 6.4 0 1 1 0 12.8 6.4 6.4 0 1 1 0-12.8z"/><circle cx="12" cy="12" r="3.4" fill="currentColor"/>',
  star: '<polygon points="12 2 15.2 8.3 22 9.3 17 14.2 18.2 21 12 17.7 5.8 21 7 14.2 2 9.3 8.8 8.3" fill="currentColor"/><path d="M10.5 6.5 12 4l1.2 2.5" stroke="#fff9" stroke-width="1.4"/>',
  flame: '<path fill="currentColor" fill-rule="evenodd" d="M12.2 2c.6 3.3 3.4 4.8 5.2 7.4 1.3 1.9 1.8 4 1.2 6.1A7 7 0 1 1 5.6 11c.5-1.5 1.5-2.8 2.8-3.8-.2 1.7.4 3 1.4 3.7C9.6 7.8 10.4 4.5 12.2 2zm-.2 17.2c1.4 0 2.2-1.4 1.8-3.1-.5-1.3-1.7-2.2-2.4-3.5-1.4 1.2-2.4 2.3-2.4 3.7 0 1.7 1.2 2.9 3 2.9z"/>',
  play: '<path d="M6.5 3.8c0-1 1.1-1.6 2-1.1l12 7.2c.8.5.8 1.7 0 2.2l-12 7.2c-.9.5-2-.1-2-1.1z" fill="currentColor"/><path d="M8.5 6.2 15 10" stroke="#fff9" stroke-width="1.5"/>',
  pause: '<rect x="5" y="3.5" width="5.5" height="17" rx="2" fill="currentColor"/><rect x="13.5" y="3.5" width="5.5" height="17" rx="2" fill="currentColor"/><path d="M6.8 6v4.5M15.3 6v4.5" stroke="#fff9" stroke-width="1.4"/>',
  next: '<path d="M4 5.2c0-1 1.1-1.6 1.9-1l9.2 6.8c.7.5.7 1.5 0 2L5.9 19.8c-.8.6-1.9 0-1.9-1z" fill="currentColor"/><rect x="16.5" y="4" width="3.8" height="16" rx="1.6" fill="currentColor"/><path d="M6 7.5 10.5 10.5" stroke="#fff8" stroke-width="1.3"/>',
  prev: '<path d="M20 5.2c0-1-1.1-1.6-1.9-1L8.9 11c-.7.5-.7 1.5 0 2l9.2 6.8c.8.6 1.9 0 1.9-1z" fill="currentColor"/><rect x="3.7" y="4" width="3.8" height="16" rx="1.6" fill="currentColor"/><path d="M18 7.5 13.5 10.5" stroke="#fff8" stroke-width="1.3"/>',
  x: '<path d="M6 6 18 18M18 6 6 18" stroke="currentColor" stroke-width="3.4"/>',
  back: '<path d="M19.5 12H6.5M12.5 5.5 5.5 12l7 6.5" stroke="currentColor" stroke-width="3"/>',
  chevron: '<path d="M9 5.5 16 12l-7 6.5" stroke="currentColor" stroke-width="3.2"/>',
  clock: '<path fill="currentColor" fill-rule="evenodd" d="M12 2.2a9.8 9.8 0 1 0 0 19.6 9.8 9.8 0 1 0 0-19.6zm0 2.8a7 7 0 1 1 0 14 7 7 0 1 1 0-14z"/><path d="M12 7.2V12l3.5 2.2" stroke="currentColor" stroke-width="2.4"/><circle cx="12" cy="12" r="1.4" fill="currentColor"/>',
  repeat: '<path d="M17.5 2.5 22 6.5l-4.5 4v-2.4H7.5A3.2 3.2 0 0 0 4.3 11v.8H1.8V11a5.7 5.7 0 0 1 5.7-5.7h10z" fill="currentColor"/><path d="M6.5 21.5 2 17.5l4.5-4v2.4h10a3.2 3.2 0 0 0 3.2-2.9v-.8h2.5v.8a5.7 5.7 0 0 1-5.7 5.7h-10z" fill="currentColor"/>',
  list: '<circle cx="4.2" cy="6" r="2" fill="currentColor"/><circle cx="4.2" cy="12" r="2" fill="currentColor"/><circle cx="4.2" cy="18" r="2" fill="currentColor"/><rect x="8.5" y="4.4" width="13" height="3.2" rx="1.6" fill="currentColor"/><rect x="8.5" y="10.4" width="13" height="3.2" rx="1.6" fill="currentColor"/><rect x="8.5" y="16.4" width="13" height="3.2" rx="1.6" fill="currentColor"/>',
  trophy: '<path d="M6 3h12v6.5a6 6 0 0 1-12 0z" fill="currentColor"/><path d="M6 5H3.5a2.2 2.2 0 0 0 0 4.4H6M18 5h2.5a2.2 2.2 0 0 1 0 4.4H18" stroke="currentColor" stroke-width="2.2"/><rect x="10.2" y="14.5" width="3.6" height="4.2" fill="currentColor"/><rect x="6.5" y="18.5" width="11" height="3" rx="1.5" fill="currentColor"/><path d="M8.5 5.5v3.5" stroke="#fff9" stroke-width="1.5"/>',
  home: '<path d="M2.5 11.2 12 3l9.5 8.2v1.2h-2.2V21h-5.3v-6.2h-4V21H4.7v-8.6H2.5z" fill="currentColor"/><path d="M8.5 8.2 12 5.3l3.5 2.9" stroke="#fff8" stroke-width="1.4"/>',
  moon: '<path d="M13.2 2.5a9.5 9.5 0 1 0 8.3 13.8A7.6 7.6 0 0 1 13.2 2.5z" fill="currentColor"/><path d="M7.5 10.5a5 5 0 0 1 2.2-4.2" stroke="#fff8" stroke-width="1.4"/>',
  sun: '<circle cx="12" cy="12" r="4.8" fill="currentColor"/><path d="M12 2.2v2.4M12 19.4v2.4M2.2 12h2.4M19.4 12h2.4M5 5l1.7 1.7M17.3 17.3 19 19M19 5l-1.7 1.7M6.7 17.3 5 19" stroke="currentColor" stroke-width="2.4"/><path d="M10.2 9.8a2.4 2.4 0 0 1 2.8-.5" stroke="#fff9" stroke-width="1.3"/>',
  rotate: '<path d="M20.5 12a8.5 8.5 0 1 1-2.5-6l2.5-2.5V10h-6.5l2.3-2.3A6 6 0 1 0 18 12z" fill="currentColor"/>',
  chair: '<rect x="5" y="3" width="3.2" height="18" rx="1.4" fill="currentColor"/><rect x="5" y="11.5" width="14" height="3.2" rx="1.4" fill="currentColor"/><rect x="15.8" y="12.5" width="3.2" height="8.5" rx="1.4" fill="currentColor"/><rect x="5" y="6" width="9" height="3" rx="1.4" fill="currentColor"/>',
  palette: '<path fill="currentColor" fill-rule="evenodd" d="M12 2.2C6.5 2.2 2.2 6.5 2.2 12s4.3 9.8 9.8 9.8c1.1 0 1.9-.8 1.9-1.8 0-.5-.2-.9-.5-1.2-.3-.3-.4-.7-.4-1.1 0-.9.8-1.7 1.7-1.7h2c3 0 5.3-2.3 5.3-5.2 0-4.9-4.5-8.6-10-8.6zM7.5 10a1.5 1.5 0 1 0 0 3 1.5 1.5 0 1 0 0-3zm2.3-4a1.5 1.5 0 1 0 0 3 1.5 1.5 0 1 0 0-3zm4.7 0a1.5 1.5 0 1 0 0 3 1.5 1.5 0 1 0 0-3zm2.7 3.7a1.5 1.5 0 1 0 0 3 1.5 1.5 0 1 0 0-3z"/>',
  settings: '<path fill="currentColor" fill-rule="evenodd" d="M10.4 2.2h3.2l.6 2.3a7.8 7.8 0 0 1 1.9.8l2-1.2 2.3 2.3-1.2 2a7.8 7.8 0 0 1 .8 1.9l2.3.6v3.2l-2.3.6a7.8 7.8 0 0 1-.8 1.9l1.2 2-2.3 2.3-2-1.2a7.8 7.8 0 0 1-1.9.8l-.6 2.3h-3.2l-.6-2.3a7.8 7.8 0 0 1-1.9-.8l-2 1.2-2.3-2.3 1.2-2a7.8 7.8 0 0 1-.8-1.9l-2.3-.6v-3.2l2.3-.6a7.8 7.8 0 0 1 .8-1.9l-1.2-2 2.3-2.3 2 1.2a7.8 7.8 0 0 1 1.9-.8zM12 8.4a3.6 3.6 0 1 0 0 7.2 3.6 3.6 0 1 0 0-7.2z"/>',
  expand: '<path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>',
  compress: '<path d="M4 14h6v6M20 10h-6V4M14 10l7-7M10 14l-7 7" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>',
  history: '<path d="M3.5 12a8.5 8.5 0 1 0 2.3-5.8L3.5 4v5.5H9L6.8 7.3A6 6 0 1 1 6 12z" fill="currentColor"/><path d="M12 7.5V12l3.2 2" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>',
  trash: '<path d="M5 7h14l-1.2 13.2a1.8 1.8 0 0 1-1.8 1.6H8a1.8 1.8 0 0 1-1.8-1.6zM9 4h6l1 2H8z" fill="currentColor"/><rect x="3.5" y="5.5" width="17" height="2.2" rx="1" fill="currentColor"/>',
  download: '<path d="M12 3v12M7 10.5 12 15.5l5-5M4 19.5h16" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>',
};
const ic = (n) => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n]}</svg>`;

// ---------- animação em código: IK de 2 ossos (mãos e pés presos nos alvos) ----------
const RAD = Math.PI / 180, NS = "http://www.w3.org/2000/svg";
const LEN = { torso: 26, head: 12, ua: 14, fa: 13, th: 18, sh: 18 };
const DEF_EP = [-1, 0.3], DEF_KP = [1, 0];
const ease = (t) => (1 - Math.cos(Math.PI * t)) / 2;
const hermite = (p0, p1, p2, p3, u) => {
  const d0 = p1 - p0, d1 = p2 - p1, d2 = p3 - p2;
  const tan = (a, b) => (a * b <= 0) ? 0 : Math.sign(a) * Math.min(Math.abs(a + b) / 2, 3 * Math.min(Math.abs(a), Math.abs(b)));
  const m1 = tan(d0, d1), m2 = tan(d1, d2), u2 = u * u, u3 = u2 * u;
  return (2 * u3 - 3 * u2 + 1) * p1 + (u3 - 2 * u2 + u) * m1 + (-2 * u3 + 3 * u2) * p2 + (u3 - u2) * m2;
};
const add = (p, q) => [p[0] + q[0], p[1] + q[1]];
const dirDown = (a, l) => [Math.sin(a * RAD) * l, Math.cos(a * RAD) * l];

// resolve ossos a->b ligando a raiz R ao alvo T; "pref" escolhe o lado da dobra (cotovelo/joelho). Nunca desconecta.
function ik(R, T, a, b, pref) {
  const dx = T[0] - R[0], dy = T[1] - R[1];
  const d = Math.min(Math.max(Math.hypot(dx, dy), Math.abs(a - b) + 0.01), a + b - 0.01);
  const base = Math.atan2(dy, dx);
  const A = Math.acos(Math.max(-1, Math.min(1, (a * a + d * d - b * b) / (2 * a * d))));
  const E = [R[0] + Math.cos(base) * d, R[1] + Math.sin(base) * d], mp = [(R[0] + E[0]) / 2, (R[1] + E[1]) / 2];
  const c1 = [R[0] + Math.cos(base + A) * a, R[1] + Math.sin(base + A) * a];
  const c2 = [R[0] + Math.cos(base - A) * a, R[1] + Math.sin(base - A) * a];
  const s1 = (c1[0] - mp[0]) * pref[0] + (c1[1] - mp[1]) * pref[1], s2 = (c2[0] - mp[0]) * pref[0] + (c2[1] - mp[1]) * pref[1];
  return [R, s1 >= s2 ? c1 : c2, E];
}
const fk = (R, ang, a, b) => { const M = add(R, dirDown(ang[0], a)); return [R, M, add(M, dirDown(ang[1], b))]; };
const unit = (v, def) => { const l = Math.hypot(v[0], v[1]); return l < 0.5 ? def : [v[0] / l, v[1] / l]; };

// transforma um frame escrito à mão em alvos numéricos interpoláveis
function prep(f, isFront = false) {
  const hip = f.hip;
  const t = f.sh ? Math.atan2(f.sh[0] - hip[0], -(f.sh[1] - hip[1])) / RAD : (f.t || 0);
  const S = [hip[0] + Math.sin(t * RAD) * LEN.torso, hip[1] - Math.cos(t * RAD) * LEN.torso];
  const R = [Math.cos(t * RAD), Math.sin(t * RAD)];
  const SR = isFront ? [S[0] + R[0] * 6.2, S[1] + R[1] * 6.2] : S;
  const SL = isFront ? [S[0] - R[0] * 6.2, S[1] - R[1] * 6.2] : S;
  const HR = isFront ? [hip[0] + R[0] * 4.0, hip[1] + R[1] * 4.0] : hip;
  const HL = isFront ? [hip[0] - R[0] * 4.0, hip[1] - R[1] * 4.0] : hip;
  const defNa = isFront ? [1, 0.3] : DEF_EP, defFa = isFront ? [-1, 0.3] : DEF_EP;
  const defNl = isFront ? [1, 0] : DEF_KP, defFl = isFront ? [-1, 0] : DEF_KP;
  const arm = (root, hand, ang, ep) => hand
    ? { J: ik(root, hand, LEN.ua, LEN.fa, ep) }
    : { J: fk(root, ang || [0, 0], LEN.ua, LEN.fa), ang: ang || [0, 0] };
  const leg = (root, foot, ang, kp) => foot
    ? { J: ik(root, foot, LEN.th, LEN.sh, kp) }
    : { J: fk(root, ang || [0, 0], LEN.th, LEN.sh), ang: ang || [0, 0] };
  const na = arm(SR, f.hand, f.a, f.ep || defNa);
  const fa = f.fhand ? arm(SL, f.fhand, null, f.fep || f.ep || defFa)
    : f.fa ? arm(SL, null, f.fa)
    : isFront ? (f.hand ? arm(SL, [2 * hip[0] - f.hand[0], f.hand[1]], null, [-(f.ep || defNa)[0], (f.ep || defNa)[1]])
      : arm(SL, null, f.a ? [-f.a[0], -f.a[1]] : [0, 0]))
    : na;
  const nl = leg(HR, f.foot, f.l, f.kp || defNl);
  const fl = f.ffoot ? leg(HL, f.ffoot, null, f.fkp || f.kp || defFl)
    : f.fl ? leg(HL, null, f.fl)
    : isFront ? (f.foot ? leg(HL, [2 * hip[0] - f.foot[0], f.foot[1]], null, [-(f.kp || defNl)[0], (f.kp || defNl)[1]])
      : leg(HL, null, f.l ? [-f.l[0], -f.l[1]] : [0, 0]))
    : nl;
  const pack = (res, def) => {
    const J = res.J;
    return { T: J[2], ang: res.ang || null, pref: unit([J[1][0] - (J[0][0] + J[2][0]) / 2, J[1][1] - (J[0][1] + J[2][1]) / 2], def) };
  };
  return { hip, t, hd: f.hd || 0, na: pack(na, defNa), fa: pack(fa, defFa), nl: pack(nl, defNl), fl: pack(fl, defFl) };
}

const live = new Set();
const visMap = new WeakMap();
const visObs = typeof IntersectionObserver !== "undefined"
  ? new IntersectionObserver((entries) => {
      entries.forEach((e) => { const o = visMap.get(e.target); if (o) o.vis = e.isIntersecting; });
    }, { rootMargin: "80px" })
  : null;
function figure(id, fixedK) {
  const ex = EXERCISES[id], an = ex.anim, isFront = (ex.view || an.view) === "front";
  const frames = an.frames.map((fr) => prep(fr, isFront));
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("viewBox", "0 -24 100 124"); svg.setAttribute("class", "anim");
  const rootEl = (isFront && an.flipX)
    ? (() => { const g = document.createElementNS(NS, "g"); g.setAttribute("transform", "translate(100,0) scale(-1,1)"); svg.appendChild(g); return g; })()
    : svg;
  const mk = (tag, cls) => { const e = document.createElementNS(NS, tag); if (cls) e.setAttribute("class", cls); rootEl.appendChild(e); return e; };
  const ground = mk("line", "ground"); ground.setAttribute("x1", 4); ground.setAttribute("x2", 96); ground.setAttribute("y1", 88); ground.setAttribute("y2", 88);
  const propBox = mk("rect", "prop"), wall = mk("line", "prop wall");
  let farArm, farHand, farLeg, farFoot, torso, torsoPoly, pelvisBar, hip, nearLeg, nearFoot, neck, bun, head, nearArm, nearHand;
  if (isFront) {
    bun = mk("circle", "hair");
    farLeg = mk("polyline", "legN"); nearLeg = mk("polyline", "legN");
    farFoot = mk("line", "footN"); nearFoot = mk("line", "footN");
    pelvisBar = mk("line", "pelvisF"); torsoPoly = mk("polygon", "torF");
    if (an.armsBehindHead) {
      farArm = mk("polyline", "armN"); nearArm = mk("polyline", "armN");
      farHand = mk("circle", "handN"); nearHand = mk("circle", "handN");
      neck = mk("line", "neck"); head = mk("circle", "head");
    } else {
      neck = mk("line", "neck"); head = mk("circle", "head");
      farArm = mk("polyline", "armN"); nearArm = mk("polyline", "armN");
      farHand = mk("circle", "handN"); nearHand = mk("circle", "handN");
    }
  } else {
    farArm = mk("polyline", "armF"); farHand = mk("circle", "handF");
    farLeg = mk("polyline", "legF"); farFoot = mk("line", "footF");
    torso = mk("line", "tor"); hip = mk("circle", "pelvis");
    nearLeg = mk("polyline", "legN"); nearFoot = mk("line", "footN");
    neck = mk("line", "neck"); bun = mk("circle", "hair"); head = mk("circle", "head");
    nearArm = mk("polyline", "armN"); nearHand = mk("circle", "handN");
    hip.setAttribute("r", 6.5);
  }
  head.setAttribute("r", 6.5); bun.setAttribute("r", 4.2);
  [farHand, nearHand].forEach((h) => h.setAttribute("r", 2.8));
  const fs = an.mirror ? -1 : 1;
  const pts = (poly, J) => poly.setAttribute("points", J.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" "));
  const setC = (c, p) => { c.setAttribute("cx", p[0]); c.setAttribute("cy", p[1]); };
  const setFrontFoot = (line, J, dir) => {
    const E = J[2], air = Math.max(0, 84 - E[1]) * 0.2;
    line.setAttribute("x1", E[0]); line.setAttribute("y1", E[1]);
    line.setAttribute("x2", E[0] + dir * Math.max(2.4, 3.4 - air * 0.15));
    line.setAttribute("y2", E[1] + Math.min(2.4, air));
  };
  const setFoot = (line, J, isFar) => {
    const E = J[2], u = unit([E[0] - J[1][0], E[1] - J[1][1]], [0, 1]);
    let v;
    if (an.heelLift) v = [fs * 6.5, 85.5 - E[1]];
    else if (isFar && an.backToePlant) v = [fs * Math.sqrt(Math.max(4, 42.25 - Math.pow(85.5 - E[1], 2))), 85.5 - E[1]];
    else if (isFar && an.farFootDir) v = an.farFootDir;
    else {
      const flat = [fs * 6.5, 0], perp = [u[1] * fs * 6.5, -u[0] * fs * 6.5];
      const w = Math.max(0, Math.min(1, (E[1] - 80) / 5));
      v = [perp[0] + (flat[0] - perp[0]) * w, perp[1] + (flat[1] - perp[1]) * w];
    }
    line.setAttribute("x1", E[0]); line.setAttribute("y1", E[1]); line.setAttribute("x2", E[0] + v[0]); line.setAttribute("y2", E[1] + v[1]);
  };
  const pr = an.prop;
  if (!pr || pr.type !== "box") propBox.style.display = "none";
  if (!pr || pr.type !== "wall") wall.style.display = "none";
  if (pr?.type === "box") { propBox.setAttribute("x", pr.x - pr.w / 2); propBox.setAttribute("y", 88 - pr.h); propBox.setAttribute("width", pr.w); propBox.setAttribute("height", pr.h); }
  if (pr?.type === "wall") { wall.setAttribute("x1", pr.x); wall.setAttribute("x2", pr.x); wall.setAttribute("y1", 88); wall.setAttribute("y2", 88 - pr.h); }
  const start = performance.now();
  const obj = { svg, vis: true, tick(now) {
    try {
      const n = frames.length, k = fixedK ?? Math.max(0, now - start) / 1000 / an.speed;
      const i = an.linear ? 0 : Math.floor(k) % n, u = k - Math.floor(k), f = an.linear ? u : ease(u);
      const P0 = frames[(i - 1 + n) % n], A = frames[i], B = frames[(i + 1) % n], P3 = frames[(i + 2) % n];
      const L = (a, b) => a + (b - a) * f;
      const S1 = (fn) => (n === 2 || an.linear) ? L(fn(A), fn(B)) : hermite(fn(P0), fn(A), fn(B), fn(P3), u);
      const S2 = (fn) => [S1((x) => fn(x)[0]), S1((x) => fn(x)[1])];
      const H = S2((x) => x.hip), t = S1((x) => x.t), hd = S1((x) => x.hd);
      const S = [H[0] + Math.sin(t * RAD) * LEN.torso, H[1] - Math.cos(t * RAD) * LEN.torso];
      const HD = [S[0] + Math.sin((t + hd) * RAD) * LEN.head, S[1] - Math.cos((t + hd) * RAD) * LEN.head];
      const lim = (key, root, a, b) => (A[key].ang && B[key].ang)
        ? fk(root, (n > 2 && P0[key].ang && P3[key].ang) ? S2((x) => x[key].ang) : [L(A[key].ang[0], B[key].ang[0]), L(A[key].ang[1], B[key].ang[1])], a, b)
        : ik(root, S2((x) => x[key].T), a, b, [L(A[key].pref[0], B[key].pref[0]), L(A[key].pref[1], B[key].pref[1])]);
      if (isFront) {
        const R = [Math.cos(t * RAD), Math.sin(t * RAD)];
        const SR = [S[0] + R[0] * 6.2, S[1] + R[1] * 6.2], SL = [S[0] - R[0] * 6.2, S[1] - R[1] * 6.2];
        const W = [H[0] + Math.sin(t * RAD) * 3.5, H[1] - Math.cos(t * RAD) * 3.5];
        const WR = [W[0] + R[0] * 3.6, W[1] + R[1] * 3.6], WL = [W[0] - R[0] * 3.6, W[1] - R[1] * 3.6];
        const HR = [H[0] + R[0] * 4.0, H[1] + R[1] * 4.0], HL = [H[0] - R[0] * 4.0, H[1] - R[1] * 4.0];
        const na = lim("na", SR, LEN.ua, LEN.fa), fa = lim("fa", SL, LEN.ua, LEN.fa);
        const nl = lim("nl", HR, LEN.th, LEN.sh), fl = lim("fl", HL, LEN.th, LEN.sh);
        pts(torsoPoly, [SL, SR, WR, WL]);
        pelvisBar.setAttribute("x1", HL[0]); pelvisBar.setAttribute("y1", HL[1]);
        pelvisBar.setAttribute("x2", HR[0]); pelvisBar.setAttribute("y2", HR[1]);
        pts(farLeg, fl); pts(nearLeg, nl); pts(farArm, fa); pts(nearArm, na);
        setC(farHand, fa[2]); setC(nearHand, na[2]); setC(head, HD);
        setFrontFoot(farFoot, fl, -1); setFrontFoot(nearFoot, nl, 1);
        neck.setAttribute("x1", S[0]); neck.setAttribute("y1", S[1]); neck.setAttribute("x2", HD[0]); neck.setAttribute("y2", HD[1]);
        const tr = (t + hd) * RAD;
        setC(bun, [HD[0] - Math.sin(tr) * 5.6, HD[1] - Math.cos(tr) * 5.6]);
      } else {
        const na = lim("na", S, LEN.ua, LEN.fa), fa = lim("fa", S, LEN.ua, LEN.fa), nl = lim("nl", H, LEN.th, LEN.sh), fl = lim("fl", H, LEN.th, LEN.sh);
        pts(farArm, fa); pts(farLeg, fl); pts(nearLeg, nl); pts(nearArm, na);
        setC(farHand, fa[2]); setC(nearHand, na[2]); setC(hip, H); setC(head, HD);
        setFoot(farFoot, fl, true); setFoot(nearFoot, nl, false);
        torso.setAttribute("x1", H[0]); torso.setAttribute("y1", H[1]); torso.setAttribute("x2", S[0]); torso.setAttribute("y2", S[1]);
        neck.setAttribute("x1", S[0]); neck.setAttribute("y1", S[1]); neck.setAttribute("x2", HD[0]); neck.setAttribute("y2", HD[1]);
        const tr = (t + hd) * RAD, bx = -fs * 5.5, by = -3.5;
        setC(bun, [HD[0] + bx * Math.cos(tr) - by * Math.sin(tr), HD[1] + bx * Math.sin(tr) + by * Math.cos(tr)]);
      }
    } catch (e) { /* uma animação com erro não derruba o app */ }
  } };
  live.add(obj);
  if (visObs) { visMap.set(svg, obj); visObs.observe(svg); }
  obj.tick(performance.now());
  return obj;
}
(function loop(now) {
  if (!document.hidden) {
    const modal = document.querySelector(".sheet-bg");
    const player = document.getElementById("player");
    live.forEach((o) => {
      if (!o.svg.isConnected) { visObs?.unobserve(o.svg); live.delete(o); }
      else if (o.vis && (!modal || modal.contains(o.svg)) && (!player || player.contains(o.svg))) o.tick(now);
    });
  }
  requestAnimationFrame(loop);
})(0);

// ---------- card virável: frente = animação, verso = foto + dica ----------
function flipCard(id, cls = "", caption = true) {
  const ex = EXERCISES[id], d = document.createElement("div");
  d.className = "flip " + cls;
  const photo = ex.img ? `<div class="photo"><img class="a" src="assets/img/${ex.img}_0.jpg" alt="" loading="lazy" decoding="async"><img class="b" src="assets/img/${ex.img}_1.jpg" alt="" loading="lazy" decoding="async"></div>` : "";
  d.innerHTML = `<div class="flip-in">
    <div class="face front"><div class="cap-wrap"></div>${caption ? `<div class="cap">${ex.name}</div>` : ""}<span class="hint">${ic("rotate")}</span></div>
    <div class="face rev ${ex.img ? "" : "nophoto"}">${photo}<div class="tip"><b>${ex.name}</b>${ex.equip ? `<em>${ic("chair")} ${ex.equip}</em>` : ""}<p>${ex.tip}</p></div><span class="hint">${ic("rotate")}</span></div></div>`;
  d.querySelector(".cap-wrap").appendChild(figure(id).svg);
  d.onclick = (e) => { e.stopPropagation(); d.classList.toggle("flipped"); };
  return d;
}
// miniatura animada simples (lista da home)
function thumb(id) { const d = document.createElement("div"); d.className = "thumb"; d.appendChild(figure(id).svg); return d; }

// ---------- telas ----------
let selCat = "todos", catMuscle = "todos", catQuery = "";
const MUSCLE_FILTERS = [
  { id: "todos", label: "todos" },
  { id: "quadriceps", label: "quadríceps", re: /quadríceps|pernas|coxas/i },
  { id: "posterior", label: "posterior", re: /posterior/i },
  { id: "gluteos", label: "glúteos", re: /glúteo/i },
  { id: "adutores", label: "adutores", re: /adutor|interior da coxa/i },
  { id: "abdutores", label: "abdutores", re: /abdutor|lateral da coxa|glúteo médio/i },
  { id: "superiores", label: "peito e braços", re: /peito|tríceps|ombros|braços/i },
  { id: "costas", label: "costas", re: /costas|coluna|lombar/i },
  { id: "core", label: "abdômen e core", re: /abdômen|core|oblíquos/i },
  { id: "cardio", label: "cardio", re: /cardio|corpo todo/i },
  { id: "alongamentos", label: "alongamentos", fn: (ex) => Boolean(ex.stretch) },
];
const normTxt = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
const matchMuscle = (ex, filter) => {
  if (filter.id === "todos") return true;
  if (filter.fn) return filter.fn(ex);
  const txt = [ex.muscles, ...(ex.primary || []), ...(ex.secondary || [])].join(" ");
  return filter.re.test(txt);
};

function home() {
  curView = "home";
  const hist = store.get();
  const week = hist.filter((h) => Date.now() - h.t < 7 * 864e5);
  const mins = Math.round(week.reduce((a, h) => a + h.sec, 0) / 60);
  const kcals = week.reduce((a, h) => a + entryKcal(h), 0);
  const u = window.cloud?.user;
  const accBtn = u
    ? `<button class="iconbtn acc-on" id="acc" aria-label="conta">${u.photoURL ? `<img src="${u.photoURL}" alt="">` : (u.displayName || u.email || "u")[0]}</button>`
    : `<button class="iconbtn" id="acc" aria-label="entrar">${ic("user")}</button>`;
  $app.innerHTML = `<div class="top"><div class="brand"><div class="logo">${ic("repeat")}</div><div><h1>gira</h1><p class="sub">treinos em circuito, só com o peso do corpo</p></div></div>
  <div class="top-acts"><button class="iconbtn" id="histbtn" aria-label="histórico">${ic("history")}</button>${accBtn}<button class="iconbtn" id="cfg" aria-label="configurações">${ic("settings")}</button></div></div>
  <div class="stats" id="statsbar" role="button" tabindex="0" aria-label="ver histórico de treinos"><div class="stat glass"><b>${week.length}</b><span>na semana</span></div>
  <div class="stat glass"><b>${mins}</b><span>minutos</span></div><div class="stat glass"><b>${kcals}</b><span>kcal</span></div><div class="stat glass"><b>${hist.length}</b><span>total</span></div></div>
  <div class="chips" id="chips"></div>
  <div class="sec-hd"><h2>treinos</h2><button class="cat-link" id="catbtn">${ic("list")} catálogo de exercícios</button></div>
  <div id="list"></div>`;
  document.getElementById("histbtn").onclick = () => historyView();
  const sb = document.getElementById("statsbar");
  sb.onclick = () => historyView();
  sb.onkeydown = (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); historyView(); } };
  document.getElementById("acc").onclick = accountSheet;
  document.getElementById("cfg").onclick = settingsSheet;
  document.getElementById("catbtn").onclick = () => catalog();
  const chips = document.getElementById("chips");
  CATEGORIES.forEach((c) => {
    const b = document.createElement("button");
    b.className = "chip" + (c.id === selCat ? " on" : ""); b.innerHTML = `${ic(c.icon)} ${c.name}`;
    b.onclick = () => { selCat = c.id; home(); }; chips.appendChild(b);
  });
  chips.querySelector(".on")?.scrollIntoView({ behavior: "instant", inline: "center", block: "nearest" });
  const list = document.getElementById("list");
  WORKOUTS.filter((w) => hasCat(w, selCat)).forEach((w) => {
    const exList = resolveEx(w), eq = effEquip(w);
    const c = document.createElement("div"); c.className = "card glass";
    c.appendChild(thumb(exList[0]));
    const t = document.createElement("div");
    t.innerHTML = `<h3>${w.title}</h3><p><span>${ic("clock")} ${Math.round(totalSeconds(w) / 60)} min</span><span>${ic("flame")} ~${workoutKcal(w)} kcal</span><span>${ic("list")} ${exList.length} ex.</span><span>${ic("dumbbell")} ${w.level}</span></p>${eq ? `<p class="eq">${ic("chair")} usa: ${eq}</p>` : ""}`;
    c.appendChild(t);
    const g = document.createElement("div"); g.className = "go"; g.innerHTML = ic("chevron"); c.appendChild(g);
    c.onclick = () => detail(w); list.appendChild(c);
  });
}

let histFilter = "all";
function historyView(opts = {}) {
  curView = "history";
  if (!opts.skipPush) { nav.push((skip) => { if (!skip) home(); }); window.scrollTo(0, 0); }
  const hist = store.get().filter((h) => h && h.id && h.t).slice().sort((a, b) => b.t - a.t);
  const allMins = Math.round(hist.reduce((a, h) => a + (h.sec || 0), 0) / 60);
  const allKcal = hist.reduce((a, h) => a + entryKcal(h), 0);

  const dayKey = (ms) => {
    const d = new Date(ms);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  };
  const now = new Date();
  const todayKey = dayKey(now.getTime());
  const yest = new Date(now); yest.setDate(yest.getDate() - 1);
  const yestKey = dayKey(yest.getTime());
  const curYear = now.getFullYear();

  const dayLabel = (ms) => {
    const k = dayKey(ms);
    if (k === todayKey) return "hoje";
    if (k === yestKey) return "ontem";
    const d = new Date(ms);
    return d.toLocaleDateString("pt-BR", {
      weekday: "short", day: "numeric", month: "short",
      ...(d.getFullYear() === curYear ? {} : { year: "numeric" }),
    }).replace(/\./g, "").toLowerCase();
  };
  const timeLabel = (ms) => new Date(ms).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });

  const byDayCount = {};
  hist.forEach((h) => { const k = dayKey(h.t); byDayCount[k] = (byDayCount[k] || 0) + 1; });
  const weekDays = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now); d.setDate(d.getDate() - i);
    const k = dayKey(d.getTime());
    const wd = d.toLocaleDateString("pt-BR", { weekday: "narrow" }).toLowerCase();
    weekDays.push({ k, wd, num: d.getDate(), cnt: byDayCount[k] || 0, isToday: i === 0 });
  }

  const cutoff = histFilter === "7d" ? Date.now() - 7 * 864e5 : histFilter === "30d" ? Date.now() - 30 * 864e5 : 0;
  const shown = cutoff ? hist.filter((h) => h.t >= cutoff) : hist;
  const shownMins = Math.round(shown.reduce((a, h) => a + (h.sec || 0), 0) / 60);
  const shownKcal = shown.reduce((a, h) => a + entryKcal(h), 0);

  $app.innerHTML = `<button class="back">${ic("back")} voltar</button>
  <div class="hero" style="--h:179"><h1>histórico de treinos</h1>
  <p><span>${ic("trophy")} ${hist.length} ${hist.length === 1 ? "treino" : "treinos"}</span><span>${ic("clock")} ${allMins} min</span><span>${ic("flame")} ~${allKcal} kcal</span></p></div>
  <div class="hist-week glass">
    <div class="hist-week-top"><span>últimos 7 dias</span><b>${weekDays.filter((d) => d.cnt > 0).length}/7 ativos</b></div>
    <div class="hist-days">${weekDays.map((d) => `<div class="hist-d${d.cnt ? " on" : ""}${d.isToday ? " today" : ""}"><small>${d.wd}</small><i>${d.cnt > 1 ? d.cnt : d.num}</i></div>`).join("")}</div>
  </div>
  <div class="chips" id="hchips"></div>
  <div class="hist-sum" id="hsum"></div>
  <div id="hlist"></div>`;

  $app.querySelector(".back").onclick = () => nav.back();

  const hchips = document.getElementById("hchips");
  [["all", "todos"], ["7d", "7 dias"], ["30d", "30 dias"]].forEach(([id, lbl]) => {
    const b = document.createElement("button");
    b.className = "chip" + (histFilter === id ? " on" : "");
    b.textContent = lbl;
    b.onclick = () => { histFilter = id; historyView({ skipPush: true }); };
    hchips.appendChild(b);
  });

  document.getElementById("hsum").textContent = `${shown.length} ${shown.length === 1 ? "treino" : "treinos"} · ${shownMins} min · ~${shownKcal} kcal`;

  const hlist = document.getElementById("hlist");
  if (!shown.length) {
    hlist.innerHTML = `<div class="hist-empty glass"><p>${hist.length ? "nenhum treino registrado nesse período." : "você ainda não concluiu nenhum treino. escolha um circuito no início para começar!"}</p></div>`;
    return;
  }

  const groups = new Map();
  shown.forEach((h) => {
    const k = dayKey(h.t);
    if (!groups.has(k)) groups.set(k, { label: dayLabel(h.t), items: [] });
    groups.get(k).items.push(h);
  });

  groups.forEach((g) => {
    const title = document.createElement("h2");
    title.className = "hist-day";
    title.textContent = g.label;
    hlist.appendChild(title);

    const listEl = document.createElement("div");
    listEl.className = "hist-list";
    g.items.forEach((h) => {
      const w = WORKOUTS.find((x) => x.id === h.id);
      const cat = CATEGORIES.find((c) => c.id === w?.cat);
      const item = document.createElement("div");
      item.className = "hist-item glass" + (w ? " clickable" : "");
      item.innerHTML = `<div class="hist-ic" style="--h:${w?.hue ?? 179}">${ic(cat?.icon || "dumbbell")}</div>
        <div class="hist-meta"><b>${w ? w.title : h.id}</b><span>${timeLabel(h.t)} · ${fmt(h.sec || 0)} · ~${entryKcal(h)} kcal</span></div>
        <button type="button" class="hist-del" aria-label="remover do histórico">${ic("trash")}</button>`;
      if (w) {
        item.onclick = () => detail(w, { backTo: (skip) => { if (!skip) historyView({ skipPush: true }); } });
      }
      const del = item.querySelector(".hist-del");
      let armed = false, timer;
      del.onclick = (e) => {
        e.stopPropagation();
        if (!armed) {
          armed = true;
          del.classList.add("armed");
          del.textContent = "apagar?";
          timer = setTimeout(() => {
            armed = false;
            del.classList.remove("armed");
            del.innerHTML = ic("trash");
          }, 3000);
          return;
        }
        clearTimeout(timer);
        store.remove(h);
        historyView({ skipPush: true });
      };
      listEl.appendChild(item);
    });
    hlist.appendChild(listEl);
  });
}

function catalog(opts = {}) {
  curView = "catalog";
  if (!opts.skipPush) { nav.push((skip) => { if (!skip) home(); }); window.scrollTo(0, 0); }
  const baseEx = Object.entries(EXERCISES).filter(([, ex]) => !ex.side);
  $app.innerHTML = `<button class="back">${ic("back")} voltar</button>
  <div class="hero" style="--h:179"><h1>catálogo de exercícios</h1>
  <p><span id="catcount"></span><span>${ic("dumbbell")} peso corporal e improviso em casa</span></p></div>
  <input type="search" class="cat-search" id="catq" placeholder="buscar exercício ou músculo..." value="${catQuery.replace(/"/g, "&quot;")}">
  <div class="chips" id="mchips"></div>
  <div class="cat-grid" id="catlist"></div>`;
  $app.querySelector(".back").onclick = () => nav.back();

  const chips = document.getElementById("mchips");
  const qEl = document.getElementById("catq");
  const listEl = document.getElementById("catlist");
  const countEl = document.getElementById("catcount");

  const renderList = () => {
    const flt = MUSCLE_FILTERS.find((m) => m.id === catMuscle) || MUSCLE_FILTERS[0];
    const q = normTxt(catQuery.trim());
    const items = baseEx.filter(([, ex]) => {
      if (!matchMuscle(ex, flt)) return false;
      if (!q) return true;
      return normTxt([ex.name, ex.muscles, ex.equip, ...(ex.primary || []), ...(ex.secondary || [])].join(" ")).includes(q);
    });
    countEl.innerHTML = `${ic("list")} ${items.length} de ${baseEx.length} exercícios`;
    listEl.innerHTML = "";
    if (!items.length) {
      listEl.innerHTML = `<p class="cat-empty">nenhum exercício encontrado com esse filtro.</p>`;
      return;
    }
    items.forEach(([id, ex]) => {
      const card = document.createElement("button");
      card.type = "button";
      card.className = "ex-card glass";
      card.appendChild(thumb(id));
      const meta = document.createElement("div");
      meta.className = "ex-card-txt";
      meta.innerHTML = `<b>${ex.name}</b><span>${ex.muscles}</span>`;
      card.appendChild(meta);
      card.onclick = () => exerciseModal(id);
      listEl.appendChild(card);
    });
  };

  MUSCLE_FILTERS.forEach((m) => {
    const b = document.createElement("button");
    b.className = "chip" + (m.id === catMuscle ? " on" : "");
    b.textContent = m.label;
    b.onclick = () => {
      catMuscle = m.id;
      chips.querySelectorAll(".chip").forEach((x) => x.classList.remove("on"));
      b.classList.add("on");
      renderList();
    };
    chips.appendChild(b);
  });
  chips.querySelector(".on")?.scrollIntoView({ behavior: "instant", inline: "center", block: "nearest" });
  qEl.oninput = () => { catQuery = qEl.value; renderList(); };
  renderList();
}

function getMuscleRegions(ex) {
  const pri = new Set(), sec = new Set();
  const mapToken = (tok, target) => {
    const s = normTxt(tok);
    if (!s) return;
    if (s.includes("gluteo medio")) { target.add("abdutores"); target.add("gluteos"); return; }
    if (s.includes("gluteo")) target.add("gluteos");
    if (s.includes("posterior")) target.add("posterior");
    if (s.includes("quadriceps") || s.includes("frente da coxa")) target.add("quadriceps");
    if (s.includes("adutor") || s.includes("interior da coxa")) target.add("adutores");
    if (s.includes("abdutor") || s.includes("lateral da coxa")) target.add("abdutores");
    if (s.includes("panturrilha")) target.add("panturrilha");
    if ((s.includes("perna") || s.includes("coxa")) && !s.includes("posterior") && !s.includes("frente da coxa") && !s.includes("interior da coxa") && !s.includes("lateral da coxa")) {
      target.add("quadriceps"); target.add("posterior");
    }
    if (s.includes("quadril")) { target.add("gluteos"); target.add("abdutores"); }
    if (s.includes("peito")) target.add("peito");
    if (s.includes("triceps")) target.add("triceps");
    if (s.includes("ombro")) target.add("ombros");
    if (s.includes("braco")) { target.add("ombros"); target.add("triceps"); }
    if (s.includes("costa")) target.add("costas");
    if (s.includes("lombar") || s.includes("coluna")) target.add("lombar");
    if (s.includes("obliquo")) target.add("obliquos");
    if (s.includes("abdomen")) target.add("abdomen");
    if (s.includes("core") || s.includes("tronco")) { target.add("abdomen"); target.add("obliquos"); }
    if (s.includes("corpo todo")) {
      ["quadriceps", "gluteos", "abdomen", "ombros", "costas"].forEach((r) => target.add(r));
    }
  };

  if (ex.primary?.length) ex.primary.forEach((m) => mapToken(m, pri));
  if (ex.secondary?.length) ex.secondary.forEach((m) => mapToken(m, sec));
  if (!pri.size && ex.muscles) {
    const raw = normTxt(ex.muscles);
    const parts = raw.split(/\s*(?:,| e )\s*/);
    parts.forEach((p, idx) => {
      if (p.includes("cardio") || p.includes("mobilidade")) return;
      mapToken(p, idx === 0 || parts.length <= 2 ? pri : sec);
    });
    if (raw.includes("cardio")) {
      if (!pri.size) { pri.add("quadriceps"); pri.add("panturrilha"); }
      else { sec.add("quadriceps"); sec.add("panturrilha"); }
    }
  }
  if (!pri.size) pri.add("abdomen");
  for (const r of pri) sec.delete(r);
  return { pri, sec };
}

const BM_REGIONS = {
  ombros: ["shoulder-front-left", "shoulder-front-right", "shoulder-side-left", "shoulder-side-right", "deltoid-rear-left", "deltoid-rear-right"],
  peito: ["chest-upper-left", "chest-upper-right", "chest-lower-left", "chest-lower-right"],
  triceps: ["triceps-long-left", "triceps-long-right", "triceps-lateral-left", "triceps-lateral-right"],
  costas: ["lats-upper-left", "lats-upper-right", "lats-mid-left", "lats-mid-right", "lats-lower-left", "lats-lower-right", "traps-mid-left", "traps-mid-right", "traps-lower-left", "traps-lower-right"],
  lombar: ["lower-back-erectors-left", "lower-back-erectors-right", "lower-back-ql-left", "lower-back-ql-right"],
  abdomen: ["abs-upper-left", "abs-upper-right", "abs-lower-left", "abs-lower-right"],
  obliquos: ["obliques-left", "obliques-right", "serratus-anterior-left", "serratus-anterior-right"],
  gluteos: ["gluteus-maximus-left", "gluteus-maximus-right"],
  abdutores: ["gluteus-medius-left", "gluteus-medius-right"],
  quadriceps: ["quads-left", "quads-right"],
  posterior: ["hamstrings-medial-left", "hamstrings-medial-right", "hamstrings-lateral-left", "hamstrings-lateral-right"],
  adutores: ["adductors-left", "adductors-right"],
  panturrilha: ["calves-gastroc-medial-left", "calves-gastroc-medial-right", "calves-gastroc-lateral-left", "calves-gastroc-lateral-right", "calves-soleus-left", "calves-soleus-right"],
};

const BM_PT = {
  "shoulder-front": "ombro anterior", "shoulder-side": "ombro lateral", "deltoid-rear": "ombro posterior",
  traps: "trapézio", chest: "peitoral", biceps: "bíceps", triceps: "tríceps", forearm: "antebraço",
  lats: "dorsal", "lower-back": "lombar", abs: "abdômen", obliques: "oblíquos",
  "serratus-anterior": "serrátil", gluteus: "glúteo", "gluteus-maximus": "glúteo máximo",
  "gluteus-medius": "glúteo médio", "hip-flexor": "flexor do quadril", quads: "quadríceps",
  hamstrings: "posterior de coxa", adductors: "adutores", calves: "panturrilha", "tibialis-anterior": "tibial",
  neck: "pescoço", nape: "nuca", spine: "coluna",
};

function bmNamePt(id) {
  if (!id || typeof BodyMuscles === "undefined") return "";
  const m = BodyMuscles.MUSCLE_MAP?.[id];
  const side = BodyMuscles.extractMuscleSide(id);
  const sidePt = side === "left" ? "esquerdo" : side === "right" ? "direito" : "";
  const grp = BodyMuscles.extractMuscleGroup(id);
  const hit = Object.keys(BM_PT).sort((a, b) => b.length - a.length).find((k) => id.startsWith(k) || grp === k);
  const base = hit ? BM_PT[hit] : (m?.name || grp).toLowerCase();
  return sidePt ? `${base} (${sidePt})` : base;
}

function buildBodyState(ex) {
  const { pri, sec } = getMuscleRegions(ex);
  const state = {};
  for (const r of sec) (BM_REGIONS[r] || []).forEach((id) => { state[id] = { intensity: 4, selected: false }; });
  for (const r of pri) (BM_REGIONS[r] || []).forEach((id) => { state[id] = { intensity: 8, selected: false }; });
  return { state, hasSec: sec.size > 0 };
}

function openMuscleZoom(ex) {
  if (typeof BodyMuscles === "undefined") return;
  const { BodyChart, ViewSide } = BodyMuscles;
  const { state, hasSec } = buildBodyState(ex);
  const zbg = document.createElement("div"); zbg.className = "sheet-bg mmap-zoom-bg";
  let viewMode = window.innerWidth >= 560 ? "both" : "front";
  let charts = [];

  zbg.innerHTML = `<div class="sheet mmap-zoom">
    <div class="cfg-top"><h2>${ex.name}</h2><button class="cfg-x" id="mzclose" aria-label="fechar">${ic("x")}</button></div>
    <div class="ex-tabs mmap-zoom-bar">
      <button type="button" class="cfg-pill" data-m="both">ambos</button>
      <button type="button" class="cfg-pill" data-m="front">frente</button>
      <button type="button" class="cfg-pill" data-m="back">costas</button>
    </div>
    <div class="mmap-zoom-grid" id="mzgrid"></div>
    <div class="mmap-tip" id="mztip">toque ou passe o mouse sobre um músculo</div>
    <div class="mmap-leg"><span><i class="dot pri"></i>principal</span>${hasSec ? `<span><i class="dot sec"></i>secundário</span>` : ""}</div>
    <div class="mmap-credit">mapa anatômico: <a href="https://github.com/vulovix/body-muscles" target="_blank" rel="noopener">body-muscles</a> (vulovix)</div>
  </div>`;

  const grid = zbg.querySelector("#mzgrid");
  const tip = zbg.querySelector("#mztip");
  const tabs = zbg.querySelectorAll(".mmap-zoom-bar .cfg-pill");
  const destroyCharts = () => { charts.forEach((c) => c.destroy()); charts = []; };

  const render = () => {
    destroyCharts();
    tabs.forEach((b) => b.classList.toggle("on", b.dataset.m === viewMode));
    grid.classList.toggle("single", viewMode !== "both");
    const views = viewMode === "both"
      ? [[ViewSide.FRONT, "frente"], [ViewSide.BACK, "costas"]]
      : [viewMode === "front" ? [ViewSide.FRONT, "frente"] : [ViewSide.BACK, "costas"]];
    grid.innerHTML = views.map(([, lbl]) => `<div class="mmap-col"><div class="mmap-slot"></div><span class="mmap-lbl">${lbl}</span></div>`).join("");
    const slots = grid.querySelectorAll(".mmap-slot");
    views.forEach(([v, lbl], i) => {
      charts.push(new BodyChart(slots[i], {
        view: v, bodyState: state, enableTransitions: false, showViewLabel: false,
        ariaLabel: `mapa muscular ${lbl}`,
        onMuscleHover: (id) => { tip.textContent = id ? bmNamePt(id) : "toque ou passe o mouse sobre um músculo"; },
        onMuscleClick: (id) => { if (id) tip.textContent = bmNamePt(id); },
      }));
    });
  };

  tabs.forEach((b) => { b.onclick = () => { viewMode = b.dataset.m; render(); }; });
  const closeVisual = () => { destroyCharts(); zbg.remove(); };
  nav.push(closeVisual);
  zbg.querySelector("#mzclose").onclick = () => nav.back();
  zbg.onclick = (e) => { if (e.target === zbg) nav.back(); };
  document.body.appendChild(zbg);
  render();
}

function mountMuscleMap(host, ex) {
  if (!host || typeof BodyMuscles === "undefined") return () => {};
  const { state, hasSec } = buildBodyState(ex);
  host.innerHTML = `<div class="mmap-top">
      <span class="mmap-ttl">músculos</span>
      <button type="button" class="mmap-exp" id="exmexp">${ic("expand")} ampliar</button>
    </div>
    <div class="mmap-grid">
      <div class="mmap-col"><div class="mmap-slot"></div><span class="mmap-lbl">frente</span></div>
      <div class="mmap-col"><div class="mmap-slot"></div><span class="mmap-lbl">costas</span></div>
    </div>
    <div class="mmap-leg"><span><i class="dot pri"></i>principal</span>${hasSec ? `<span><i class="dot sec"></i>secundário</span>` : ""}</div>
    <div class="mmap-credit">mapa anatômico: <a href="https://github.com/vulovix/body-muscles" target="_blank" rel="noopener">body-muscles</a> (vulovix)</div>`;
  const slots = host.querySelectorAll(".mmap-slot");
  const { BodyChart, ViewSide } = BodyMuscles;
  const front = new BodyChart(slots[0], { view: ViewSide.FRONT, bodyState: state, enableTransitions: false, showViewLabel: false, ariaLabel: "mapa muscular frente" });
  const back = new BodyChart(slots[1], { view: ViewSide.BACK, bodyState: state, enableTransitions: false, showViewLabel: false, ariaLabel: "mapa muscular costas" });
  host.querySelector("#exmexp").onclick = () => openMuscleZoom(ex);
  return () => { front.destroy(); back.destroy(); };
}

function exerciseModal(id) {
  const ex = EXERCISES[id];
  if (!ex) return;
  const bg = document.createElement("div"); bg.className = "sheet-bg";
  const usedIn = WORKOUTS.filter((w) => w.ex.some((x) => x === id || x === id + "_r" || x === id + "_l"));
  const prim = ex.primary?.length ? ex.primary.join(", ") : ex.muscles;
  const sec = ex.secondary?.length ? ex.secondary.join(", ") : "";
  const cuesHtml = (ex.cues || []).map((c) => `<li>${c}</li>`).join("");
  const photoHtml = ex.img
    ? `<div class="ex-photo" style="display:none"><img class="a" src="assets/img/${ex.img}_0.jpg" alt="" loading="lazy"><img class="b" src="assets/img/${ex.img}_1.jpg" alt="" loading="lazy"></div>`
    : "";

  bg.innerHTML = `<div class="sheet ex-modal">
    <div class="cfg-top"><h2>${ex.name}</h2><button class="cfg-x" id="exx" aria-label="fechar">${ic("x")}</button></div>
    <div class="ex-body">
      <div class="ex-vis">
        <div class="ex-stage" id="exstage">${photoHtml}</div>
        ${ex.img ? `<div class="ex-tabs"><button type="button" class="cfg-pill on" data-v="anim">animação</button><button type="button" class="cfg-pill" data-v="photo">foto</button></div>` : ""}
      </div>
      <div class="ex-info">
        <div class="ex-tags">
          <span class="ex-tag main">${ic("target")} ${prim}</span>
          ${sec ? `<span class="ex-tag">${sec}</span>` : ""}
          <span class="ex-tag">${ic(ex.equip ? "chair" : "dumbbell")} ${ex.equip ? "usa: " + ex.equip : "só peso do corpo"}</span>
        </div>
        <div class="ex-sec"><h3>como fazer</h3><p>${ex.tip}</p></div>
        ${cuesHtml ? `<div class="ex-sec"><h3>execução passo a passo</h3><ol class="ex-steps">${cuesHtml}</ol></div>` : ""}
        ${usedIn.length ? `<div class="ex-sec"><h3>presente nos treinos</h3><div class="ex-workouts" id="exws"></div></div>` : ""}
      </div>
      <div class="mmap" id="exmmap"></div>
    </div>
  </div>`;

  const stage = bg.querySelector("#exstage");
  const svgEl = figure(id).svg;
  stage.insertBefore(svgEl, stage.firstChild);
  const cleanupMap = mountMuscleMap(bg.querySelector("#exmmap"), ex);
  const closeVisual = () => { cleanupMap(); bg.remove(); };
  nav.push(closeVisual);

  if (ex.img) {
    const photoEl = stage.querySelector(".ex-photo");
    const tabs = bg.querySelectorAll(".ex-tabs .cfg-pill");
    tabs.forEach((btn) => {
      btn.onclick = () => {
        const showPhoto = btn.dataset.v === "photo";
        svgEl.style.display = showPhoto ? "none" : "";
        photoEl.style.display = showPhoto ? "" : "none";
        tabs.forEach((x) => x.classList.toggle("on", x === btn));
      };
    });
  }

  const wsEl = bg.querySelector("#exws");
  if (wsEl) {
    usedIn.forEach((w) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "cfg-pill";
      b.textContent = w.title;
      b.onclick = () => { closeVisual(); detail(w, { replace: true, backTo: (skip) => { if (!skip) catalog({ skipPush: true }); } }); };
      wsEl.appendChild(b);
    });
  }

  bg.querySelector("#exx").onclick = () => nav.back();
  bg.onclick = (e) => { if (e.target === bg) nav.back(); };
  document.body.appendChild(bg);
}

function detail(w, opts = {}) {
  curView = "detail";
  const backFn = opts.backTo || ((skip) => { if (!skip) home(); });
  if (opts.replace) { nav.replaceTop(backFn); window.scrollTo(0, 0); }
  else if (!opts.skipPush) { nav.push(backFn); window.scrollTo(0, 0); }
  const ch = isCircuit(w), exList = resolveEx(w), adapted = isAdapted(w), eq = effEquip(w);
  $app.innerHTML = `<button class="back">${ic("back")} voltar</button>
  <div class="hero" style="--h:${w.hue}"><h1>${w.title}</h1>
  <p><span>${ic("clock")} ${Math.round(totalSeconds(w) / 60)} min</span><span>${ic("flame")} ~${workoutKcal(w)} kcal</span><span>${ic("repeat")} ${w.rounds} ${w.rounds > 1 ? "voltas" : "volta"}</span><span>${effWork(w)}s / pausa ${effRest(w)}s</span><span>${ic("dumbbell")} ${w.level}</span></p>
  ${eq ? `<p>${ic("chair")} improvise com: ${eq}</p>` : ""}
  ${adapted ? `<p>${ic("settings")} adaptado com progressões (configurações)</p>` : ""}</div>
  <p class="hintline">${ic("rotate")} toque num card para virar e ver a foto e a dica</p>
  <div class="grid" id="exs"></div>
  ${ch ? `<div class="challenge glass"><div class="ch-ic">${ic("flame")}</div><div><small>desafio final</small><h3>prancha · ${challengeSec(w)}s</h3><p>segure até o fim, sem baixar o quadril.</p></div></div>` : ""}
  <button class="btn">${ic("play")} começar treino</button>`;
  $app.querySelector(".back").onclick = () => nav.back();
  const exs = document.getElementById("exs");
  exList.forEach((id) => exs.appendChild(flipCard(id)));
  $app.querySelector(".btn").onclick = () => play(w);
}

// ---------- som / voz ----------
let actx, suspendTimer;
try { if (navigator.audioSession) navigator.audioSession.type = "transient-duck"; } catch (e) {}
function beep(f = 880, d = 0.12) {
  try {
    actx = actx || new AudioContext();
    if (actx.state === "suspended") actx.resume();
    const o = actx.createOscillator(), g = actx.createGain();
    o.frequency.value = f; o.connect(g); g.connect(actx.destination); g.gain.value = 0.15; o.start(); o.stop(actx.currentTime + d);
    clearTimeout(suspendTimer);
    suspendTimer = setTimeout(() => { try { if (actx?.state === "running") actx.suspend(); } catch (e) {} }, (d + 0.25) * 1000);
  } catch (e) {}
}
function say(t) {
  try {
    const vol = getPrefs().vol ?? 1;
    speechSynthesis.cancel();
    if (vol <= 0) return;
    const u = new SpeechSynthesisUtterance(t);
    u.lang = "pt-BR";
    u.volume = Math.max(0, Math.min(1, vol));
    speechSynthesis.speak(u);
  } catch (e) {}
}

// ---------- player ----------
function buildSteps(w) {
  const nm = (id) => EXERCISES[id].name;
  const list = resolveEx(w), wk = effWork(w), rs = effRest(w), rr = effRoundRest(w);
  const s = [{ type: "prep", dur: 10, id: list[0], title: "prepare-se!", next: nm(list[0]) }];
  for (let r = 1; r <= w.rounds; r++) list.forEach((id, i) => {
    s.push({ type: "work", dur: wk, id, title: nm(id), info: `${w.rounds > 1 ? `volta ${r}/${w.rounds} · ` : ""}exercício ${i + 1}/${list.length}` });
    const last = i === list.length - 1;
    if (!last) s.push({ type: "rest", dur: rs, id: list[i + 1], title: "pausa", next: nm(list[i + 1]) });
    else if (r < w.rounds) s.push({ type: "roundrest", dur: rr, id: list[0], title: "volta " + r + " concluída — descanse", next: nm(list[0]) });
  });
  if (isCircuit(w)) {
    s.push({ type: "rest", dur: rs, id: "plank", title: "respire! agora vem o desafio", next: "prancha" });
    s.push({ type: "challenge", dur: challengeSec(w), id: "plank", title: "prancha", info: "desafio final" });
  }
  return s;
}

function createKeepAwake() {
  let active = false, sentinel = null, vid = null, stream = null;
  const stopVideo = () => {
    try { vid?.pause?.(); } catch (e) {}
    vid?.remove?.(); vid = null;
    try { stream?.getTracks?.().forEach((t) => t.stop()); } catch (e) {}
    stream = null;
  };
  const startVideo = () => {
    if (vid || typeof document === "undefined") return;
    try {
      const cv = document.createElement("canvas");
      cv.width = 2; cv.height = 2;
      cv.getContext("2d")?.fillRect(0, 0, 2, 2);
      stream = cv.captureStream?.(1);
      if (!stream) return;
      vid = document.createElement("video");
      vid.muted = true; vid.playsInline = true; vid.loop = true;
      vid.setAttribute("muted", ""); vid.setAttribute("playsinline", "");
      vid.style.cssText = "position:fixed;width:1px;height:1px;opacity:0;pointer-events:none;bottom:0;right:0";
      vid.srcObject = stream;
      document.body.appendChild(vid);
      vid.play().catch(() => {});
    } catch (e) {}
  };
  const acquire = () => {
    if (!active || document.visibilityState !== "visible") return;
    if (sentinel && !sentinel.released) return;
    if (navigator.wakeLock?.request) {
      navigator.wakeLock.request("screen").then((l) => {
        if (!active) { l.release?.().catch?.(() => {}); return; }
        sentinel = l;
        stopVideo();
        l.addEventListener?.("release", () => {
          sentinel = null;
          if (active && document.visibilityState === "visible") acquire();
        }, { once: true });
      }).catch(() => { if (active) startVideo(); });
    } else {
      startVideo();
    }
  };
  const onVis = () => { if (active && document.visibilityState === "visible") acquire(); };
  return {
    start() { if (active) return; active = true; document.addEventListener("visibilitychange", onVis); acquire(); },
    acquire,
    stop() {
      active = false;
      document.removeEventListener("visibilitychange", onVis);
      try { sentinel?.release?.(); } catch (e) {}
      sentinel = null;
      stopVideo();
    },
  };
}

function play(w, opts = {}) {
  const steps = buildSteps(w);
  let idx = 0, left = 0, paused = false, last = performance.now(), lastShown = -1, elapsed = 0;
  let finished = false, forceClose = false, quitBg = null, resumeQuit = null;
  let cueQueue = [];
  const cueCount = {};
  const nextCue = (id) => {
    const list = EXERCISES[id]?.cues;
    if (!list || !list.length) return null;
    const n = cueCount[id] || 0;
    cueCount[id] = n + 1;
    return list[n % list.length];
  };
  const keepAwake = createKeepAwake();
  keepAwake.start();
  const prevScroll = window.scrollY;
  const docEl = document.documentElement;
  docEl.style.overflow = "hidden";
  document.body.style.overflow = "hidden";
  window.scrollTo(0, 0);
  const fsEl = () => document.fullscreenElement || document.webkitFullscreenElement;
  const canFs = Boolean(docEl.requestFullscreen || docEl.webkitRequestFullscreen);
  const isStandalone = Boolean(window.matchMedia?.("(display-mode: standalone)").matches || navigator.standalone);
  const el = document.createElement("div"); el.id = "player";
  const enterFs = () => {
    try {
      if (fsEl()) return;
      const p = docEl.requestFullscreen ? docEl.requestFullscreen({ navigationUI: "hide" }) : docEl.webkitRequestFullscreen?.();
      p?.catch?.(() => {});
    } catch (e) {}
  };
  const exitFs = () => {
    try {
      if (!fsEl()) return;
      (document.exitFullscreen || document.webkitExitFullscreen)?.call(document)?.catch?.(() => {});
    } catch (e) {}
  };
  const syncFsBtn = () => {
    el.scrollTop = 0;
    window.scrollTo(0, 0);
    const btn = document.getElementById("fsbtn");
    if (!btn) return;
    const on = Boolean(fsEl());
    btn.innerHTML = ic(on ? "compress" : "expand");
    btn.setAttribute("aria-label", on ? "sair da tela cheia" : "tela cheia");
  };
  document.addEventListener("fullscreenchange", syncFsBtn);
  document.addEventListener("webkitfullscreenchange", syncFsBtn);
  if (!isStandalone) enterFs();
  document.body.appendChild(el);
  const total = steps.reduce((a, s) => a + s.dur, 0);
  const CIRC = 2 * Math.PI * 54;
  const closeVisual = (leaveFs = true) => {
    quitBg?.remove(); quitBg = null; resumeQuit = null;
    docEl.style.overflow = "";
    document.body.style.overflow = "";
    clearInterval(iv);
    keepAwake.stop();
    document.removeEventListener("fullscreenchange", syncFsBtn);
    document.removeEventListener("webkitfullscreenchange", syncFsBtn);
    if (leaveFs) exitFs();
    speechSynthesis?.cancel();
    el.remove();
    window.scrollTo(0, prevScroll);
  };
  const onBack = (skip) => {
    if (skip || forceClose || finished || elapsed < 60) { closeVisual(true); return; }
    nav.push(onBack);
    if (quitBg) resumeQuit?.();
    else quit();
  };
  if (opts.replace) nav.replaceTop(onBack); else nav.push(onBack);

  const quit = () => {
    if (elapsed < 60) { forceClose = true; nav.back(); return; }
    if (quitBg) return;
    const wasPaused = paused;
    paused = true;
    speechSynthesis?.cancel();
    const bg = document.createElement("div"); bg.className = "sheet-bg";
    quitBg = bg;
    const sec = Math.round(elapsed), kcal = estimateKcal(w, sec);
    bg.innerHTML = `<div class="sheet"><h2>encerrar treino?</h2>
      <p class="acc-note">você já fez <b>${fmt(sec)}</b> (~${kcal} kcal). quer salvar esse tempo no seu histórico?</p>
      <button class="btn" id="qcont">continuar treino</button>
      <button class="btn alt sm" id="qfin">finalizar e salvar agora</button>
      <button class="acc-sw" id="qdrop">sair sem salvar</button></div>`;
    const resume = () => { bg.remove(); quitBg = null; resumeQuit = null; paused = wasPaused; last = performance.now(); keepAwake.acquire(); const pp = document.getElementById("pp"); if (pp) pp.innerHTML = ic(paused ? "play" : "pause"); };
    resumeQuit = resume;
    bg.querySelector("#qcont").onclick = resume;
    bg.querySelector("#qfin").onclick = () => { bg.remove(); quitBg = null; resumeQuit = null; finish(true); };
    bg.querySelector("#qdrop").onclick = () => { bg.remove(); quitBg = null; resumeQuit = null; forceClose = true; nav.back(); };
    bg.onclick = (e) => { if (e.target === bg) resume(); };
    document.body.appendChild(bg);
  };
  const finish = (early = false) => {
    finished = true;
    clearInterval(iv); keepAwake.stop();
    const sec = Math.round(elapsed), kcal = estimateKcal(w, sec);
    store.add({ id: w.id, t: Date.now(), sec, kcal });
    beep(1200, .4); say(early ? "treino salvo! bom trabalho!" : w.pre ? "aquecimento concluído! bom treino!" : "treino concluído! parabéns!");
    el.className = "done-bg"; el.style.background = "";
    const doneTitle = early ? "treino encerrado e salvo!" : w.pos ? "alongamento concluído!" : w.pre ? "aquecimento concluído!" : "treino concluído!";
    el.innerHTML = `<div class="done"><div class="trophy">${ic("trophy")}</div><h1>${doneTitle}</h1><p style="margin-top:6px">${w.title}</p>
      <div class="big">${fmt(sec)}</div><p>de treino · ~${kcal} kcal</p>
      ${w.post ? `<button class="btn alt" id="post">${ic("moon")} alongar agora</button>` : ""}
      <button class="btn" id="home">voltar ao início</button></div>`;
    el.querySelector("#home").onclick = () => nav.goHome();
    if (w.post) el.querySelector("#post").onclick = () => { closeVisual(false); play(WORKOUTS.find((x) => x.id === w.post), { replace: true }); };
  };
  function show() {
    const s = steps[idx], big = s.type === "work" || s.type === "challenge";
    el.className = s.type; el.style.background = "";
    el.innerHTML = `<div class="ptop"><button class="ibtn" id="x">${ic("x")}</button><span>${fmt(elapsed)} / ${fmt(total)}</span>${canFs ? `<button class="ibtn" id="fsbtn" aria-label="${fsEl() ? "sair da tela cheia" : "tela cheia"}">${ic(fsEl() ? "compress" : "expand")}</button>` : `<span style="width:44px"></span>`}</div>
      <div class="bar"><i style="width:${(idx / steps.length) * 100}%"></i></div>
      <div class="pbody">
        <div id="stage"></div>
        <div class="pright">
          <div class="phead">
            ${s.type === "challenge" ? `<div class="badge">${ic("flame")} desafio final</div>` : `<div class="label">${big ? s.info : s.title}</div>`}
            <div class="pname">${big ? s.title : "próximo: " + s.next}</div>
          </div>
          <div class="pside">
            <div class="timer"><svg viewBox="-10 -10 140 140"><circle class="rbg" cx="60" cy="60" r="54"/><circle class="rfg" id="ring" cx="60" cy="60" r="54" stroke-dasharray="${CIRC}" stroke-dashoffset="0"/></svg><div class="big" id="t"></div></div>
            <div class="pctl"><button class="ibtn" id="prev">${ic("prev")}</button><button class="ibtn main" id="pp">${ic(paused ? "play" : "pause")}</button><button class="ibtn" id="nxt">${ic("next")}</button></div>
          </div>
        </div>
      </div>`;
    document.getElementById("stage").replaceWith(Object.assign(flipCard(s.id, "stage", false), { id: "stage" }));
    document.getElementById("x").onclick = quit;
    document.getElementById("fsbtn")?.addEventListener("click", () => { fsEl() ? exitFs() : enterFs(); keepAwake.acquire(); });
    document.getElementById("prev").onclick = () => { keepAwake.acquire(); go(Math.max(0, idx - (left < s.dur - 2 ? 0 : 1))); };
    document.getElementById("nxt").onclick = () => { keepAwake.acquire(); go(idx + 1); };
    document.getElementById("pp").onclick = () => { keepAwake.acquire(); paused = !paused; document.getElementById("pp").innerHTML = ic(paused ? "play" : "pause"); };
    cueQueue = [];
    if (big && s.dur >= 20 && getPrefs().cues !== false) {
      const cues = EXERCISES[s.id]?.cues || [];
      if (s.dur >= 45 && cues.length >= 2) {
        const c1 = nextCue(s.id), c2 = nextCue(s.id);
        if (c1) cueQueue.push({ at: Math.round(s.dur * 0.65), text: c1 });
        if (c2) cueQueue.push({ at: Math.round(s.dur * 0.30), text: c2 });
      } else {
        const c1 = nextCue(s.id);
        if (c1) cueQueue.push({ at: Math.round(s.dur * 0.55), text: c1 });
      }
    }
    lastShown = -1; update();
    say(s.type === "challenge" ? "desafio final: prancha! segura firme!" : s.type === "work" ? s.title : s.type === "prep" ? "prepare-se. primeiro: " + s.next : "pausa. próximo: " + s.next);
  }
  function go(i) { if (i >= steps.length) return finish(); idx = i; left = steps[i].dur; show(); beep(660, .2); }
  function update() {
    const c = Math.ceil(left), s = steps[idx];
    const ring = document.getElementById("ring"); if (ring) ring.setAttribute("stroke-dashoffset", (CIRC * (1 - left / s.dur)).toFixed(1));
    if (c !== lastShown) { lastShown = c; const t = document.getElementById("t"); if (t) t.textContent = c;
      if (c <= 3 && c > 0 && !paused) beep(880);
      if (!paused && c > 5 && cueQueue.length && c <= cueQueue[0].at) say(cueQueue.shift().text);
    }
  }
  const iv = setInterval(() => {
    const now = performance.now(), dt = Math.min(0.5, Math.max(0, (now - last) / 1000)); last = now;
    if (paused) return;
    left -= dt; elapsed += dt;
    if (left <= 0) go(idx + 1); else update();
  }, 100);
  go(0);
}

home();

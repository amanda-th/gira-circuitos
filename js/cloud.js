// Integração opcional com Firebase Auth + Cloud Firestore (Web SDK v11 via CDN)
const cfg = window.FIREBASE_CONFIG || {};
const configured = Boolean(cfg.apiKey && cfg.projectId && cfg.appId);
const listeners = new Set();

const api = {
  configured,
  user: null,
  syncing: false,
  onChange(fn) { listeners.add(fn); return () => listeners.delete(fn); },
  emit() { listeners.forEach((fn) => { try { fn(api); } catch (e) {} }); },
  async loginGoogle() { throw new Error("firebase não configurado"); },
  async loginEmail() { throw new Error("firebase não configurado"); },
  async signupEmail() { throw new Error("firebase não configurado"); },
  async logout() {},
  async deleteAccount() {},
  async saveSession() {},
  async deleteSession() {},
  async syncHistory(local) { return local; },
};

window.cloud = api;

if (configured) {
  (async () => {
    try {
      const [{ initializeApp }, authMod, fsMod] = await Promise.all([
        import("https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js"),
        import("https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js"),
        import("https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js"),
      ]);
      const app = initializeApp(cfg);
      const auth = authMod.getAuth(app);
      const db = fsMod.getFirestore(app);
      const google = new authMod.GoogleAuthProvider();

      const colRef = (uid) => fsMod.collection(db, "users", uid, "history");
      const docKey = (e) => `${e.t}_${e.id}`;

      api.loginGoogle = () => authMod.signInWithPopup(auth, google);
      api.loginEmail = (email, pass) => authMod.signInWithEmailAndPassword(auth, email, pass);
      api.signupEmail = async (email, pass, name) => {
        const cred = await authMod.createUserWithEmailAndPassword(auth, email, pass);
        if (name) await authMod.updateProfile(cred.user, { displayName: name });
        api.user = { uid: cred.user.uid, email: cred.user.email, displayName: name || cred.user.displayName, photoURL: cred.user.photoURL };
        api.emit();
        return cred;
      };
      api.logout = () => authMod.signOut(auth);
      api.deleteAccount = async () => {
        const u = auth.currentUser;
        if (!u) return;
        const snap = await fsMod.getDocs(colRef(u.uid));
        await Promise.all(snap.docs.map((d) => fsMod.deleteDoc(d.ref)));
        await authMod.deleteUser(u);
        api.user = null;
        api.emit();
      };

      api.saveSession = async (entry) => {
        if (!auth.currentUser) return;
        const clean = {
          id: String(entry.id).slice(0, 32),
          t: Math.round(Number(entry.t)),
          sec: Math.max(0, Math.min(14400, Math.round(Number(entry.sec) || 0))),
          kcal: Math.max(0, Math.min(5000, Math.round(Number(entry.kcal) || 0))),
        };
        await fsMod.setDoc(fsMod.doc(colRef(auth.currentUser.uid), docKey(clean)), clean);
      };

      api.deleteSession = async (entry) => {
        if (!auth.currentUser || !entry?.id || !entry?.t) return;
        const clean = { id: String(entry.id).slice(0, 32), t: Math.round(Number(entry.t)) };
        await fsMod.deleteDoc(fsMod.doc(colRef(auth.currentUser.uid), docKey(clean)));
      };

      api.syncHistory = async (localList) => {
        if (!auth.currentUser) return localList;
        api.syncing = true; api.emit();
        try {
          const snap = await fsMod.getDocs(colRef(auth.currentUser.uid));
          const map = new Map();
          const remoteKeys = new Set();
          snap.forEach((d) => {
            const v = d.data();
            if (v && v.id && v.t) {
              const k = docKey(v);
              remoteKeys.add(k);
              map.set(k, { id: v.id, t: v.t, sec: v.sec || 0, kcal: v.kcal || 0 });
            }
          });
          const uploads = [];
          (localList || []).forEach((e) => {
            if (!e || !e.id || !e.t) return;
            const k = docKey(e);
            if (!map.has(k)) map.set(k, e);
            if (!remoteKeys.has(k)) uploads.push(api.saveSession(e));
          });
          if (uploads.length) await Promise.allSettled(uploads);
          return Array.from(map.values()).sort((a, b) => a.t - b.t);
        } finally {
          api.syncing = false; api.emit();
        }
      };

      authMod.onAuthStateChanged(auth, async (u) => {
        api.user = u ? { uid: u.uid, email: u.email, displayName: u.displayName, photoURL: u.photoURL } : null;
        api.emit();
        if (u && typeof window.onCloudLogin === "function") {
          await window.onCloudLogin();
        }
      });
    } catch (err) {
      console.error("Erro ao iniciar Firebase:", err);
    }
  })();
}

// In-app updates. The app checks version.json on the server, and the Update
// button downloads the new build through the service worker, then reloads.
(function () {
  const PREF = 'ramen.update.prefs';
  const prefs = Object.assign({ checkOnLaunch: true, autoInstall: false }, JSON.parse(localStorage.getItem(PREF) || '{}'));
  const listeners = [];
  const state = {
    status: 'idle', // idle | checking | current | available | downloading | ready | error | unsupported
    message: '',
    remote: null,
    progress: 0,
    lastChecked: null,
  };
  let reg = null;
  let reloading = false;

  function set(patch) { Object.assign(state, patch); listeners.forEach((fn) => fn(state)); }
  const isLocal = () => window.APP_BUILD === '__BUILD__';
  // Inside the Android app, when it fell back to the copy bundled in the APK.
  const android = window.RamenAndroid || null;
  const bundled = () => !!(android && android.isBundled());
  const remoteBase = () => (bundled() ? android.gameUrl() : '');

  async function register() {
    if (bundled()) { set({ message: 'Playing the copy inside the app. Update now loads the live game.' }); return; }
    if (!('serviceWorker' in navigator)) { set({ status: 'unsupported', message: 'This browser has no service worker support. Update will just reload the page.' }); return; }
    try {
      reg = await navigator.serviceWorker.register('sw.js');
    } catch (e) {
      set({ status: 'error', message: 'Could not start the offline worker: ' + e.message });
      return;
    }
    const hadController = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      // The very first install takes control without a reload.
      if (!hadController && state.status !== 'ready') return;
      if (reloading) return;
      reloading = true;
      location.reload();
    });
    navigator.serviceWorker.addEventListener('message', (e) => {
      if (e.data && e.data.type === 'update-progress' && state.status === 'downloading') {
        set({ progress: e.data.done / e.data.total, message: 'Downloading ' + e.data.done + ' of ' + e.data.total + ' files…' });
      }
    });
  }

  async function fetchRemote() {
    const res = await fetch(remoteBase() + 'version.json?t=' + Date.now(), { cache: 'no-store' });
    if (!res.ok) throw new Error('Server answered ' + res.status);
    return res.json();
  }

  async function check() {
    set({ status: 'checking', message: 'Checking for updates…' });
    try {
      const remote = await fetchRemote();
      const lastChecked = new Date();
      if (remote.build && remote.build !== window.APP_BUILD) {
        set({ status: 'available', remote, lastChecked, message: 'Version ' + remote.version + ' (build ' + remote.build + ') is ready to install.' });
        return true;
      }
      set({ status: 'current', remote, lastChecked, message: isLocal() ? 'Running a local copy. Updates work once the game is deployed.' : 'You have the latest version.' });
      return false;
    } catch (e) {
      set({ status: 'error', message: 'Could not check: ' + (navigator.onLine ? e.message : 'you are offline') });
      return false;
    }
  }

  function waitForInstalled(worker) {
    return new Promise((resolve, reject) => {
      if (worker.state === 'installed' || worker.state === 'activated') return resolve(worker);
      worker.addEventListener('statechange', () => {
        if (worker.state === 'installed' || worker.state === 'activated') resolve(worker);
        if (worker.state === 'redundant') reject(new Error('The download failed. Your current version keeps running.'));
      });
    });
  }

  async function hardReload() {
    if (bundled()) { android.openOnline(); return; }
    set({ status: 'downloading', message: 'Clearing cached files and reloading…', progress: 1 });
    try {
      if (window.caches) { const keys = await caches.keys(); await Promise.all(keys.map((k) => caches.delete(k))); }
      if (reg) await reg.unregister();
    } catch (e) { /* reload anyway */ }
    reloading = true;
    location.replace(location.pathname + '?v=' + Date.now());
  }

  async function apply() {
    if (bundled()) { set({ status: 'downloading', progress: 1, message: 'Loading the live game…' }); android.openOnline(); return; }
    if (!reg) return hardReload();
    set({ status: 'downloading', progress: 0, message: 'Downloading the new version…' });
    try {
      await reg.update();
      const worker = reg.installing || reg.waiting;
      if (!worker) {
        // The server's worker matches ours, so files are already current.
        set({ status: 'current', message: 'Already up to date. Reloading to be sure…' });
        setTimeout(() => location.reload(), 600);
        return;
      }
      await waitForInstalled(worker);
      set({ status: 'ready', progress: 1, message: 'Installed. Restarting the game…' });
      (reg.waiting || worker).postMessage('skipWaiting');
      // controllerchange reloads the page. Fallback in case it does not fire.
      setTimeout(() => { if (!reloading) { reloading = true; location.reload(); } }, 4000);
    } catch (e) {
      set({ status: 'error', message: e.message || String(e) });
    }
  }

  function setPref(k, v) { prefs[k] = v; localStorage.setItem(PREF, JSON.stringify(prefs)); }

  window.Updater = {
    state, prefs, check, apply, hardReload, setPref, isLocal, android, bundled,
    onChange(fn) { listeners.push(fn); },
  };

  window.addEventListener('load', async () => {
    await register();
    if (prefs.checkOnLaunch && (!isLocal() || bundled())) {
      const has = await check();
      if (has) {
        const midShift = window.Game && Game.isRunning();
        if (prefs.autoInstall && !midShift) apply();
        else if (window.Game) Game.toast('⬆️ Update ready. Open 🐞 › Update to install.', '', 4000);
      }
    }
  });
})();

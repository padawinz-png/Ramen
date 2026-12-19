// Debug menu: live values, cheats, test actions and the Update button.
(function () {
  const $ = (id) => document.getElementById(id);
  const PRESETS = 'ramen.presets.v1';
  const panel = $('debug');
  let keepRunning = false;

  function open() {
    panel.classList.remove('hidden');
    if (!keepRunning && window.Game) Game.setPaused(true);
    renderValues(); renderCheats(); renderTest(); renderUpdate();
  }
  function close() {
    panel.classList.add('hidden');
    const bulletinOpen = !$('screen-bulletin').classList.contains('hidden');
    if (window.Game && !bulletinOpen) Game.setPaused(false);
  }

  $('btn-debug').addEventListener('click', () => (panel.classList.contains('hidden') ? open() : close()));
  $('btn-debug-close').addEventListener('click', close);
  panel.querySelectorAll('.debug-tabs button').forEach((b) => b.addEventListener('click', () => {
    panel.querySelectorAll('.debug-tabs button').forEach((x) => x.classList.toggle('active', x === b));
    panel.querySelectorAll('.pane').forEach((p) => p.classList.toggle('active', p.dataset.pane === b.dataset.tab));
  }));

  const pane = (name) => panel.querySelector('[data-pane="' + name + '"]');
  const fmt = (v, step) => (step < 1 ? Number(v).toFixed(2).replace(/0$/, '') : String(v));

  // ---------- Values ----------
  function renderValues() {
    const el = pane('values');
    let html = '<label class="chk keep"><input type="checkbox" id="dbg-keep" ' + (keepRunning ? 'checked' : '') + '> Keep the game running while this menu is open</label>';
    let group = '';
    Config.SCHEMA.forEach((s) => {
      if (s.group !== group) { group = s.group; html += '<h4>' + group + '</h4>'; }
      const v = Config.get(s.key);
      html += '<div class="dv ' + (Config.isChanged(s.key) ? 'changed' : '') + '" data-key="' + s.key + '">' +
        '<div class="dv-top"><span>' + s.label + '</span><input type="number" class="dv-num" min="' + s.min + '" max="' + s.max + '" step="' + s.step + '" value="' + v + '"><button class="dv-reset" title="Reset">↺</button></div>' +
        '<input type="range" class="dv-range" min="' + s.min + '" max="' + s.max + '" step="' + s.step + '" value="' + v + '"></div>';
    });
    html += '<h4>Presets</h4><div class="row wrap">' +
      '<input id="dbg-preset-name" placeholder="Preset name" class="txt">' +
      '<button class="btn small" id="dbg-preset-save">Save</button></div><div id="dbg-presets" class="row wrap"></div>' +
      '<h4>Share values</h4><div class="row wrap">' +
      '<button class="btn small" id="dbg-export">Export</button><button class="btn small" id="dbg-import">Import</button>' +
      '<button class="btn small warn" id="dbg-reset-all">Reset all to defaults</button></div>' +
      '<textarea id="dbg-json" class="txt" rows="4" placeholder="Exported values appear here. Paste values here and press Import."></textarea>';
    el.innerHTML = html;

    $('dbg-keep').addEventListener('change', (e) => { keepRunning = e.target.checked; Game.setPaused(!keepRunning); });
    el.querySelectorAll('.dv').forEach((row) => {
      const key = row.dataset.key;
      const s = Config.SCHEMA.find((x) => x.key === key);
      const num = row.querySelector('.dv-num'), range = row.querySelector('.dv-range');
      const apply = (v) => {
        v = Math.min(s.max, Math.max(s.min, Number(v)));
        if (Number.isNaN(v)) return;
        Config.set(key, v); num.value = fmt(v, s.step); range.value = v;
        row.classList.toggle('changed', Config.isChanged(key));
      };
      range.addEventListener('input', () => apply(range.value));
      num.addEventListener('change', () => apply(num.value));
      row.querySelector('.dv-reset').addEventListener('click', () => apply(s.def));
    });
    $('dbg-reset-all').addEventListener('click', confirmTap($('dbg-reset-all'), () => { Config.reset(); renderValues(); renderCheats(); Game.toast('All values reset.'); }));
    $('dbg-export').addEventListener('click', () => {
      const out = {}; Config.SCHEMA.forEach((s) => (out[s.key] = Config.get(s.key)));
      Config.CHEATS.forEach((c) => (out[c.key] = Config.get(c.key)));
      $('dbg-json').value = JSON.stringify(out);
      if (navigator.clipboard) navigator.clipboard.writeText($('dbg-json').value).then(() => Game.toast('Copied to clipboard.'), () => {});
    });
    $('dbg-import').addEventListener('click', () => {
      try { applyValues(JSON.parse($('dbg-json').value)); Game.toast('Values imported.'); } catch (e) { Game.toast('That is not valid JSON.', 'bad'); }
    });
    $('dbg-preset-save').addEventListener('click', () => {
      const name = $('dbg-preset-name').value.trim(); if (!name) return Game.toast('Give the preset a name.');
      const all = presets(); all[name] = Object.assign({}, Config.values); localStorage.setItem(PRESETS, JSON.stringify(all));
      renderPresets(); Game.toast('Saved preset "' + name + '".');
    });
    renderPresets();
  }

  function applyValues(obj) {
    Object.keys(obj).forEach((k) => { if (k in Config.defaults) Config.set(k, obj[k]); });
    renderValues(); renderCheats();
  }
  function presets() { try { return JSON.parse(localStorage.getItem(PRESETS) || '{}'); } catch (e) { return {}; } }
  function renderPresets() {
    const all = presets(); const box = $('dbg-presets');
    const names = Object.keys(all);
    box.innerHTML = names.length ? names.map((n) => '<span class="chip"><button data-load="' + encodeURIComponent(n) + '">' + escapeHtml(n) + '</button><button data-del="' + encodeURIComponent(n) + '">✕</button></span>').join('') : '<small class="muted">No presets yet.</small>';
    box.querySelectorAll('[data-load]').forEach((b) => b.addEventListener('click', () => { applyValues(all[decodeURIComponent(b.dataset.load)]); Game.toast('Loaded preset.'); }));
    box.querySelectorAll('[data-del]').forEach((b) => b.addEventListener('click', () => { delete all[decodeURIComponent(b.dataset.del)]; localStorage.setItem(PRESETS, JSON.stringify(all)); renderPresets(); }));
  }
  function escapeHtml(s) { return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }

  // ---------- Cheats ----------
  function renderCheats() {
    const el = pane('cheats');
    el.innerHTML = '<h4>Mechanics and display</h4>' + Config.CHEATS.map((c) =>
      '<label class="chk"><input type="checkbox" data-cheat="' + c.key + '" ' + (Config.get(c.key) ? 'checked' : '') + '> ' + c.label + '</label>').join('');
    el.querySelectorAll('[data-cheat]').forEach((b) => b.addEventListener('change', () => Config.set(b.dataset.cheat, b.checked)));
  }

  // ---------- Test ----------
  function renderTest() {
    const el = pane('test');
    const S = Game.S;
    el.innerHTML =
      '<h4>Customers</h4><div class="row wrap">' +
      btn('spawn', 'Spawn customer') + btn('bad', 'Spawn sold-out slip') + btn('auto', 'Auto-cook current order') + btn('clear', 'Clear the line') + '</div>' +
      '<h4>Day</h4><div class="row wrap">' + btn('end', 'End shift now') +
      '<input id="dbg-day" type="number" min="1" max="99" value="' + S.day + '" class="txt num"> ' + btn('day', 'Jump to day') + '</div>' +
      '<h4>Sold out</h4><div class="row wrap">' + btn('reroll', 'Pick a new sold-out item') + btn('nosold', 'Nothing sold out') + '</div>' +
      '<h4>Money and upgrades</h4><div class="row wrap">' + btn('plus', '+ ¥10,000') + btn('minus', '− ¥10,000') + btn('upg', 'Grant all upgrades') + btn('noupg', 'Remove upgrades') + '</div>' +
      '<h4>Save data</h4><div class="row wrap">' + btn('reset', 'Delete save and restart', 'warn') + '</div>' +
      '<h4>State</h4><pre id="dbg-state"></pre>';
    const on = (id, fn) => el.querySelector('[data-act="' + id + '"]').addEventListener('click', fn);
    on('spawn', () => Game.spawnCustomer());
    on('bad', () => Game.spawnBad());
    on('auto', () => Game.autoCook());
    on('clear', () => Game.clearQueue());
    on('end', () => { close(); Game.endDay(); });
    on('day', () => { close(); Game.setDay(Number($('dbg-day').value) || 1); });
    on('reroll', () => Game.rerollSoldOut());
    on('nosold', () => Game.clearSoldOut());
    on('plus', () => Game.addMoney(10000));
    on('minus', () => Game.addMoney(-10000));
    on('upg', () => Game.grantUpgrades());
    on('noupg', () => Game.removeUpgrades());
    const r = el.querySelector('[data-act="reset"]');
    r.addEventListener('click', confirmTap(r, () => Game.resetSave()));
    const st = { day: S.day, money: Math.round(S.money), running: S.running, paused: S.paused, clock: Math.round(S.clock), soldOut: S.soldOut, upgrades: S.upgrades, queue: S.queue.length, current: S.current && { order: S.current.order, bad: S.current.bad, patience: Math.round(S.current.patience) } };
    $('dbg-state').textContent = JSON.stringify(st, null, 1);
  }
  const btn = (id, label, cls) => '<button class="btn small ' + (cls || '') + '" data-act="' + id + '">' + label + '</button>';

  // "Tap again to confirm" instead of a blocking dialog.
  function confirmTap(button, fn) {
    let armed = false, t;
    return () => {
      if (armed) { clearTimeout(t); armed = false; button.classList.remove('armed'); fn(); return; }
      armed = true; const old = button.textContent; button.classList.add('armed'); button.textContent = 'Tap again to confirm';
      t = setTimeout(() => { armed = false; button.classList.remove('armed'); button.textContent = old; }, 2500);
    };
  }

  // ---------- Update ----------
  function renderUpdate() {
    const el = pane('update');
    const u = Updater.state;
    const remote = u.remote;
    el.innerHTML =
      '<div class="upd-card">' +
      '<div class="srow"><span>Installed</span><b>' + window.APP_VERSION + ' · build ' + window.APP_BUILD + '</b></div>' +
      (Updater.android ? '<div class="srow"><span>Android app</span><b>' + Updater.android.appVersion() + (Updater.bundled() ? ' · offline copy' : '') + '</b></div>' : '') +
      '<div class="srow"><span>On the server</span><b>' + (remote ? remote.version + ' · build ' + remote.build : '—') + '</b></div>' +
      (remote && remote.date ? '<div class="srow"><span>Published</span><b>' + new Date(remote.date).toLocaleString() + '</b></div>' : '') +
      (u.lastChecked ? '<div class="srow"><span>Last checked</span><b>' + u.lastChecked.toLocaleTimeString() + '</b></div>' : '') +
      '<p class="upd-msg ' + u.status + '">' + (u.message || 'Press Check for updates.') + '</p>' +
      (u.status === 'downloading' || u.status === 'ready' ? '<div class="progress"><div style="width:' + Math.round(u.progress * 100) + '%"></div></div>' : '') +
      (remote && remote.notes && u.status === 'available' ? '<div class="notes-box"><b>What is new</b><pre>' + escapeHtml(remote.notes) + '</pre></div>' : '') +
      '</div>' +
      '<div class="row wrap">' +
      '<button class="btn" id="upd-check" ' + (u.status === 'checking' || u.status === 'downloading' ? 'disabled' : '') + '>Check for updates</button>' +
      '<button class="btn primary" id="upd-apply" ' + (u.status === 'available' ? '' : 'disabled') + '>⬆️ Update now</button>' +
      '</div>' +
      '<label class="chk"><input type="checkbox" id="upd-launch" ' + (Updater.prefs.checkOnLaunch ? 'checked' : '') + '> Check for updates when the game starts</label>' +
      '<label class="chk"><input type="checkbox" id="upd-auto" ' + (Updater.prefs.autoInstall ? 'checked' : '') + '> Install updates automatically on start</label>' +
      '<h4>Trouble?</h4><div class="row wrap"><button class="btn small warn" id="upd-hard">Clear cache and reload</button></div>' +
      '<p class="tiny muted">Your save and debug values are kept through updates.</p>';
    $('upd-check').addEventListener('click', () => Updater.check());
    $('upd-apply').addEventListener('click', () => Updater.apply());
    $('upd-launch').addEventListener('change', (e) => Updater.setPref('checkOnLaunch', e.target.checked));
    $('upd-auto').addEventListener('change', (e) => Updater.setPref('autoInstall', e.target.checked));
    const hard = $('upd-hard');
    hard.addEventListener('click', confirmTap(hard, () => Updater.hardReload()));
  }

  Updater.onChange((s) => {
    $('btn-debug').classList.toggle('badge', s.status === 'available');
    if (!panel.classList.contains('hidden')) renderUpdate();
  });

  // Keep the state readout fresh while the Test tab is open.
  setInterval(() => {
    if (!panel.classList.contains('hidden') && pane('test').classList.contains('active') && $('dbg-state')) {
      const S = Game.S;
      $('dbg-state').textContent = JSON.stringify({ day: S.day, money: Math.round(S.money), running: S.running, paused: S.paused, clock: Math.round(S.clock), soldOut: S.soldOut, upgrades: S.upgrades, queue: S.queue.length, current: S.current && { order: S.current.order, bad: S.current.bad, patience: Math.round(S.current.patience) } }, null, 1);
    }
  }, 500);

  window.Debug = { open, close };
  // Android back button: close the menu first.
  window.RamenBack = () => { if (!panel.classList.contains('hidden')) { close(); return true; } return false; };
})();

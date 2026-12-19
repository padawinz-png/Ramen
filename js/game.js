// Ramen Counter: core game.
(function () {
  const C = Config, D = window.DATA;
  const $ = (id) => document.getElementById(id);
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const shuffle = (arr) => arr.map((v) => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map((p) => p[1]);
  const yen = (n) => (n < 0 ? '−¥' : '¥') + Math.abs(Math.round(n)).toLocaleString('en-US');
  const SAVE = 'ramen.save.v1';

  // ---------- State ----------
  const S = {
    day: 1, money: 0, debtDays: 0, upgrades: {}, orderNo: 0,
    clock: 0, running: false, paused: false, closing: false, over: false,
    queue: [], current: null, spawnTimer: 2,
    stats: null, soldOut: null,
    bowl: null, boil: { active: false, t: 0, rang: false },
  };

  function freshBowl() { return { broth: null, noodles: null, toppings: new Set(), spice: 0 }; }
  function freshStats() { return { served: 0, perfect: 0, income: 0, tips: 0, rewards: 0, ingredients: 0, fines: 0, complaints: 0, refusedOk: 0, lost: 0 }; }

  function save() {
    localStorage.setItem(SAVE, JSON.stringify({ day: S.day, money: S.money, debtDays: S.debtDays, upgrades: S.upgrades, orderNo: S.orderNo }));
  }
  function load() {
    try {
      const d = JSON.parse(localStorage.getItem(SAVE));
      if (!d) return false;
      Object.assign(S, d);
      return true;
    } catch (e) { return false; }
  }
  function hasSave() { return !!localStorage.getItem(SAVE); }

  // ---------- Rules ----------
  const unlocked = (item) => C.get('unlockAll') || item.day <= S.day;
  const broths = () => D.BROTHS.filter(unlocked);
  const toppings = () => D.TOPPINGS.filter(unlocked);
  const firmnessOn = () => C.get('unlockAll') || S.day >= 2;
  const chiliOn = () => C.get('unlockAll') || S.day >= 4;
  const soldOutOn = () => C.get('unlockAll') || S.day >= 3;
  const isSoldOut = (type, id) => S.soldOut && S.soldOut.type === type && S.soldOut.id === id;
  const rentToday = () => C.get('rent') + C.get('rentGrowth') * (S.day - 1);
  const noodleTime = () => C.get('noodleTime') * (S.upgrades.boiler ? 0.75 : 1);
  const maxPatience = () => {
    const extraDays = Math.max(0, S.day - 4);
    const base = Math.max(10, C.get('patience') - C.get('patienceDropPerDay') * extraDays);
    return base * (S.upgrades.stools ? 1.25 : 1);
  };

  function pickSoldOut() {
    if (!soldOutOn()) return null;
    const pool = toppings().map((t) => ({ type: 'topping', id: t.id }));
    if (broths().length > 2) broths().forEach((b) => pool.push({ type: 'broth', id: b.id }));
    return pool.length > 1 ? pick(pool) : null;
  }

  function makeOrder(forceBad) {
    const bAll = broths().filter((b) => !isSoldOut('broth', b.id));
    const tAll = toppings().filter((t) => !isSoldOut('topping', t.id));
    const order = {
      broth: pick(bAll.length ? bAll : broths()).id,
      firmness: 'regular',
      toppings: [],
      spice: 0,
    };
    if (firmnessOn()) order.firmness = pick(['firm', 'regular', 'regular', 'soft']);
    const maxT = Math.min(tAll.length, S.day <= 1 ? 2 : 2 + Math.floor(S.day / 2));
    const n = Math.max(1, Math.floor(rand(1, maxT + 1)));
    order.toppings = shuffle(tAll).slice(0, n).map((t) => t.id);
    if (chiliOn() && Math.random() < 0.5) order.spice = 1 + Math.floor(Math.random() * C.get('maxSpice'));
    let bad = false;
    if (S.soldOut && (forceBad || Math.random() < C.get('badSlipChance'))) {
      bad = true;
      if (S.soldOut.type === 'broth') order.broth = S.soldOut.id;
      else if (!order.toppings.includes(S.soldOut.id)) order.toppings.push(S.soldOut.id);
    }
    // Keep toppings in menu order so slips read consistently.
    order.toppings.sort((a, b) => D.TOPPINGS.findIndex((t) => t.id === a) - D.TOPPINGS.findIndex((t) => t.id === b));
    return { order, bad };
  }

  function makeCustomer(opts) {
    opts = opts || {};
    const { order, bad } = makeOrder(opts.bad);
    const p = maxPatience();
    return {
      id: ++S.orderNo, face: pick(D.FACES), look: window.ART ? ART.look() : null, name: pick(D.NAMES) + '-san',
      order, bad, patience: p, maxPatience: p, greeting: pick(D.GREETINGS),
    };
  }

  // ---------- Flow ----------
  function newGame() {
    localStorage.removeItem(SAVE);
    Object.assign(S, { day: 1, money: C.get('startMoney'), debtDays: 0, upgrades: {}, orderNo: 0, over: false });
    save();
    showBulletin();
  }

  function startDay() {
    Object.assign(S, { clock: 0, running: true, paused: false, closing: false, queue: [], current: null, spawnTimer: 1.5, stats: freshStats() });
    S.soldOut = S.soldOut || pickSoldOut();
    S.bowl = freshBowl();
    S.boil = { active: false, t: 0, rang: false };
    hide('screen-bulletin'); hide('screen-title');
    renderAll();
  }

  function showBulletin() {
    S.running = false;
    S.soldOut = pickSoldOut();
    S.bowl = freshBowl();
    S.stats = S.stats || freshStats();
    renderBulletin(false);
    hide('screen-title'); hide('screen-summary');
    show('screen-bulletin');
    renderAll();
  }

  function renderBulletin(midDay) {
    $('bulletin-title').textContent = 'Day ' + S.day + ' · Morning notice';
    const lines = [];
    const notes = D.DAYS[S.day];
    if (notes) notes.notes.forEach((n) => lines.push('<li>' + n + '</li>'));
    else lines.push('<li>Rush hour all day. Customers are less patient and order more.</li>');
    let html = '<ul class="notes">' + lines.join('') + '</ul>';
    if (S.soldOut) {
      const item = S.soldOut.type === 'broth' ? D.BROTHS.find((b) => b.id === S.soldOut.id) : D.TOPPINGS.find((t) => t.id === S.soldOut.id);
      html += '<div class="soldout-note">SOLD OUT TODAY<br><b>' + (window.ART ? (ART.icon(item.id) || ART.icon('bowl')) : (item.icon || '🍲')) + ' ' + item.name + (S.soldOut.type === 'broth' ? ' broth' : '') + '</b><br><small>Refuse any slip that asks for it.</small></div>';
    }
    html += '<p class="muted">Rent tonight: ' + yen(rentToday()) + ' · Savings: ' + yen(S.money) + '</p>';
    $('bulletin-body').innerHTML = html;
    $('btn-open-shop').textContent = midDay ? 'Back to work' : 'Open the shop';
  }

  function endDay() {
    S.running = false;
    S.current = null; S.queue = [];
    const st = S.stats;
    const rent = C.get('noRent') ? 0 : rentToday();
    S.money -= rent;
    if (S.money < 0) S.debtDays++; else S.debtDays = 0;
    const closed = S.debtDays >= C.get('debtDays');
    const row = (k, v, cls) => '<div class="srow ' + (cls || '') + '"><span>' + k + '</span><b>' + v + '</b></div>';
    let html = '';
    html += row('Bowls served', st.served);
    html += row('Perfect bowls', st.perfect);
    html += row('Sold-out slips refused', st.refusedOk);
    html += row('Customers lost', st.lost);
    html += row('Complaints', st.complaints);
    html += '<hr>';
    html += row('Bowl sales', yen(st.income), 'pos');
    html += row('Tips', yen(st.tips), 'pos');
    if (st.rewards) html += row('Good calls', yen(st.rewards), 'pos');
    html += row('Ingredients', yen(-st.ingredients), 'neg');
    if (st.fines) html += row('Complaint fines', yen(-st.fines), 'neg');
    html += row('Rent', yen(-rent), 'neg');
    const net = st.income + st.tips + st.rewards - st.ingredients - st.fines - rent;
    html += '<hr>' + row('Net today', yen(net), net >= 0 ? 'pos' : 'neg') + row('Savings', yen(S.money), S.money >= 0 ? '' : 'neg');
    if (S.money < 0 && !closed) html += '<p class="warn-text">You are in debt. ' + (C.get('debtDays') - S.debtDays) + ' more day(s) in debt and the shop closes.</p>';
    $('summary-body').innerHTML = html;

    if (closed) {
      S.over = true;
      $('summary-title').textContent = 'The shop has closed';
      $('summary-shop').innerHTML = '<p class="warn-text">The landlord changed the locks. You lasted ' + S.day + ' day(s).</p>';
      $('btn-next-day').textContent = 'Start over';
      localStorage.removeItem(SAVE);
    } else {
      $('summary-title').textContent = 'Day ' + S.day + ' · Closing time';
      $('btn-next-day').textContent = 'Next day';
      S.day++;
      S.soldOut = null;
      save();
      renderShop();
    }
    SFX.bell();
    show('screen-summary');
  }

  function renderShop() {
    const items = D.UPGRADES.map((u) => {
      const owned = !!S.upgrades[u.id];
      const can = !owned && S.money >= u.cost;
      return '<div class="upg ' + (owned ? 'owned' : '') + '"><div><b>' + u.name + '</b><small>' + u.desc + '</small></div>' +
        '<button class="btn small ' + (can ? 'primary' : '') + '" data-upg="' + u.id + '" ' + (can ? '' : 'disabled') + '>' + (owned ? 'Owned' : yen(u.cost)) + '</button></div>';
    }).join('');
    $('summary-shop').innerHTML = '<h3>Shop upgrades</h3>' + items;
    $('summary-shop').querySelectorAll('[data-upg]').forEach((b) => b.addEventListener('click', () => buyUpgrade(b.dataset.upg)));
  }

  function buyUpgrade(id) {
    const u = D.UPGRADES.find((x) => x.id === id);
    if (!u || S.upgrades[id] || S.money < u.cost) return;
    S.money -= u.cost; S.upgrades[id] = true; save();
    SFX.good(); toast('Bought ' + u.name + '!', 'good');
    renderShop(); renderHUD();
  }

  // ---------- Customers ----------
  function spawnCustomer(opts) {
    const c = makeCustomer(opts);
    if (opts && opts.front) S.queue.unshift(c); else S.queue.push(c);
    renderQueue();
    return c;
  }

  function callNext() {
    if (S.current || !S.queue.length) return;
    S.current = S.queue.shift();
    SFX.door();
    say(S.current.greeting);
    renderCustomer(); renderSlip(); renderQueue(); renderStations();
  }

  function dismissCurrent() {
    S.current = null;
    S.bowl = freshBowl();
    S.boil = { active: false, t: 0, rang: false };
    setTimeout(() => { renderCustomer(); renderSlip(); renderStations(); renderBowl(); }, 0);
  }

  function complaint(reason) {
    const st = S.stats;
    st.complaints++;
    let tail = 'warning ' + Math.min(st.complaints, C.get('freeComplaints')) + '/' + C.get('freeComplaints');
    if (st.complaints > C.get('freeComplaints') && !C.get('noRent')) {
      const f = C.get('complaintFine');
      st.fines += f; S.money -= f; tail = 'fine ' + yen(f);
    }
    toast('📠 Complaint: ' + reason + ' (' + tail + ')', 'bad', 3500);
  }

  // ---------- Kitchen actions ----------
  function addBroth(id) {
    if (!S.running || S.paused) return;
    if (isSoldOut('broth', id)) { toast('Sold out today!', 'bad'); return; }
    if (S.bowl.broth) { toast('The bowl already has broth. Toss it to start over.'); return; }
    S.bowl.broth = id; SFX.pour(); renderBowl(); renderStations();
  }

  function toggleTopping(id) {
    if (!S.running || S.paused) return;
    if (isSoldOut('topping', id)) { toast('Sold out today!', 'bad'); return; }
    if (S.bowl.toppings.has(id)) S.bowl.toppings.delete(id); else S.bowl.toppings.add(id);
    SFX.tap(); renderBowl(); renderStations();
  }

  function spice(delta) {
    if (!S.running || S.paused || !chiliOn()) return;
    S.bowl.spice = Math.max(0, Math.min(C.get('maxSpice'), S.bowl.spice + delta));
    SFX.tap(); renderBowl(); renderStations();
  }

  function zoneOf(p) {
    const z = (k) => C.get(k) / 100;
    if (p < z('zoneFirm')) return 'raw';
    if (p < z('zoneRegular')) return 'firm';
    if (p < z('zoneSoft')) return 'regular';
    if (p < z('zoneMush')) return 'soft';
    return 'mush';
  }

  function noodleButton() {
    if (!S.running || S.paused) return;
    if (S.bowl.noodles) { toast('Noodles are already in the bowl.'); return; }
    if (!S.boil.active) {
      S.boil = { active: true, t: 0, rang: false }; SFX.splash();
    } else {
      let result = zoneOf(S.boil.t);
      if (C.get('perfectNoodles') && S.current) result = S.current.order.firmness;
      S.bowl.noodles = result;
      S.boil = { active: false, t: 0, rang: false };
      SFX.splash();
      const label = { raw: 'Raw! 😬', firm: 'Firm', regular: 'Regular', soft: 'Soft', mush: 'Mushy! 😬' }[result];
      toast('Noodles: ' + label, result === 'raw' || result === 'mush' ? 'bad' : '');
    }
    renderBowl(); renderStations();
  }

  function trash() {
    if (!S.running || S.paused) return;
    if (S.bowl.broth || S.bowl.noodles || S.bowl.toppings.size) {
      S.stats.ingredients += Math.round(C.get('ingredientCost') / 2);
      S.money -= Math.round(C.get('ingredientCost') / 2);
    }
    S.bowl = freshBowl(); S.boil = { active: false, t: 0, rang: false };
    SFX.tap(); renderBowl(); renderStations(); renderHUD();
  }

  function priceOf(order) { return C.get('bowlPrice') + C.get('toppingPrice') * order.toppings.length; }

  function evaluate(order, bowl) {
    const errs = [];
    if (!bowl.broth || !bowl.noodles) return { fatal: 'That is not even ramen!', errs };
    if (bowl.broth !== order.broth) return { fatal: 'Wrong broth', errs };
    if (bowl.noodles === 'raw' || bowl.noodles === 'mush') errs.push(bowl.noodles === 'raw' ? 'raw noodles' : 'mushy noodles', 'bad noodles');
    else if (bowl.noodles !== order.firmness) errs.push('noodles ' + bowl.noodles);
    order.toppings.forEach((t) => { if (!bowl.toppings.has(t)) errs.push('no ' + t); });
    bowl.toppings.forEach((t) => { if (!order.toppings.includes(t)) errs.push('extra ' + t); });
    if (bowl.spice !== order.spice) errs.push('chili ' + bowl.spice + '/' + order.spice);
    return { fatal: null, errs };
  }

  function serve() {
    if (!S.running || S.paused) return;
    const c = S.current;
    if (!c) { toast('Nobody is at the counter.'); return; }
    if (!S.bowl.broth && !S.bowl.noodles && !S.bowl.toppings.size) { toast('The bowl is empty.'); return; }
    const st = S.stats;
    const cost = C.get('ingredientCost');
    st.ingredients += cost; S.money -= cost;
    const price = priceOf(c.order);
    const r = evaluate(c.order, S.bowl);
    st.served++;
    if (r.fatal) {
      say(pick(D.ANGRY)); SFX.bad(); complaint(r.fatal);
    } else if (r.errs.length === 0) {
      const tipMul = (S.upgrades.cat ? 1.5 : 1);
      const tip = Math.round(price * (C.get('tipMax') / 100) * (c.patience / c.maxPatience) * tipMul / 10) * 10;
      st.income += price; st.tips += tip; st.perfect++; S.money += price + tip;
      say(pick(D.HAPPY)); SFX.good(); floatMoney('+' + yen(price + tip));
    } else if (r.errs.length === 1) {
      st.income += price; S.money += price;
      say(pick(D.OKAY)); SFX.meh(); floatMoney('+' + yen(price));
      toast('Small mistake: ' + r.errs[0]);
    } else {
      const half = Math.round(price / 2);
      st.income += half; S.money += half;
      say(pick(D.ANGRY)); SFX.bad(); floatMoney('+' + yen(half));
      complaint(r.errs.filter((e) => e !== 'bad noodles').slice(0, 3).join(', '));
    }
    leave();
  }

  function refuse() {
    if (!S.running || S.paused) return;
    const c = S.current;
    if (!c) { toast('Nobody is at the counter.'); return; }
    if (c.bad) {
      S.stats.refusedOk++; S.stats.rewards += C.get('refuseReward'); S.money += C.get('refuseReward');
      say(pick(D.REFUSED_OK)); SFX.good(); floatMoney('+' + yen(C.get('refuseReward')));
    } else {
      say(pick(D.REFUSED_BAD)); SFX.bad(); complaint('Refused a valid order');
    }
    leave();
  }

  function leave() {
    const el = $('customer');
    el.classList.add('leaving');
    const keepBubble = $('cust-bubble').textContent;
    S.current = null;
    S.bowl = freshBowl(); S.boil = { active: false, t: 0, rang: false };
    renderBowl(); renderStations(); renderSlip(); renderHUD();
    setTimeout(() => {
      el.classList.remove('leaving');
      if ($('cust-bubble').textContent === keepBubble) $('cust-bubble').classList.add('hidden');
      renderCustomer();
    }, 900);
    S.nextCallDelay = 1.0;
  }

  // ---------- Loop ----------
  let last = performance.now(), fpsAcc = 0, fpsN = 0, fps = 0;
  function frame(now) {
    const realDt = Math.min(0.1, (now - last) / 1000);
    last = now;
    fpsAcc += realDt; fpsN++;
    if (fpsAcc > 0.5) { fps = Math.round(fpsN / fpsAcc); fpsAcc = 0; fpsN = 0; }
    if (S.running && !S.paused) tick(realDt * C.get('timeScale'));
    if (C.get('showFps')) {
      $('fps').classList.remove('hidden');
      $('fps').textContent = fps + ' fps · day ' + S.day + ' · t ' + S.clock.toFixed(0) + 's · q ' + S.queue.length + (S.current ? ' · bad ' + S.current.bad : '') + (S.paused ? ' · PAUSED' : '');
    } else $('fps').classList.add('hidden');
    requestAnimationFrame(frame);
  }

  function tick(dt) {
    if (!C.get('freezeClock')) S.clock += dt;
    if (!S.closing && S.clock >= C.get('dayLength')) {
      S.closing = true;
      toast('🏮 Closing time. Finish the customers in line.', '', 3000);
    }
    // Arrivals
    if (!S.closing) {
      S.spawnTimer -= dt;
      if (S.spawnTimer <= 0) {
        if (S.queue.length < C.get('queueMax')) spawnCustomer();
        const lo = Math.min(C.get('spawnMin'), C.get('spawnMax')), hi = Math.max(C.get('spawnMin'), C.get('spawnMax'));
        S.spawnTimer = rand(lo, hi) * Math.max(0.6, 1 - (S.day - 1) * 0.04);
      }
    }
    // Next customer steps up
    if (!S.current && S.queue.length) {
      S.nextCallDelay = (S.nextCallDelay || 0) - dt;
      if (S.nextCallDelay <= 0) callNext();
    }
    // Patience
    if (!C.get('infinitePatience')) {
      if (S.current) {
        S.current.patience -= dt;
        if (S.current.patience <= 0) {
          S.stats.lost++;
          say(pick(D.LEAVE)); SFX.bad();
          complaint('Customer waited too long');
          leave();
        }
      }
      for (let i = S.queue.length - 1; i >= 0; i--) {
        S.queue[i].patience -= dt * 0.5;
        if (S.queue[i].patience <= 0) { S.queue.splice(i, 1); S.stats.lost++; toast('Someone in line gave up and left.'); renderQueue(); }
      }
    }
    // Boiling
    if (S.boil.active) {
      S.boil.t += dt / noodleTime();
      if (S.upgrades.bell && S.current && !S.boil.rang && zoneOf(S.boil.t) === S.current.order.firmness) { S.boil.rang = true; SFX.bell(); }
    }
    // Day over
    if (S.closing && !S.current && !S.queue.length) { endDay(); return; }
    renderLive();
  }

  // ---------- Rendering ----------
  function show(id) { $(id).classList.remove('hidden'); }
  function hide(id) { $(id).classList.add('hidden'); }

  function toast(msg, kind, ms) {
    const t = document.createElement('div');
    t.className = 'toast ' + (kind || '');
    t.textContent = msg;
    $('toasts').appendChild(t);
    while ($('toasts').children.length > 3) $('toasts').firstChild.remove();
    setTimeout(() => t.classList.add('out'), (ms || 2200));
    setTimeout(() => t.remove(), (ms || 2200) + 400);
  }

  function floatMoney(text) {
    const f = document.createElement('div');
    f.className = 'float-money'; f.textContent = text;
    $('counter').appendChild(f);
    setTimeout(() => f.remove(), 1400);
  }

  function say(text) {
    const b = $('cust-bubble');
    b.textContent = text; b.classList.remove('hidden');
    clearTimeout(say._t);
    say._t = setTimeout(() => b.classList.add('hidden'), 2600);
  }

  function renderHUD() {
    $('hud-day').textContent = S.day;
    $('hud-money').textContent = Math.round(S.money).toLocaleString('en-US');
    $('hud-money').parentElement.classList.toggle('neg', S.money < 0);
  }

  function renderLive() {
    const frac = Math.min(1, S.clock / C.get('dayLength'));
    $('hud-clock-fill').style.width = (frac * 100) + '%';
    const mins = 11 * 60 + Math.floor(frac * 10 * 60); // 11:00 → 21:00
    $('hud-clock-text').textContent = S.closing ? 'Closing' : (Math.floor(mins / 60) + ':' + String(mins % 60).padStart(2, '0'));
    if (S.current) {
      const p = Math.max(0, S.current.patience / S.current.maxPatience);
      const bar = $('cust-patience');
      bar.style.width = (p * 100) + '%';
      bar.style.background = p > 0.5 ? '#6fbf73' : p > 0.25 ? '#e9b949' : '#e05a47';
      $('cust-face').classList.toggle('angry', p < 0.25);
    }
    document.querySelectorAll('#queue .qp').forEach((el, i) => {
      const c = S.queue[i]; if (!c) return;
      el.style.setProperty('--p', Math.max(0, c.patience / c.maxPatience));
    });
    renderBoiler();
    renderHUD();
  }

  function renderBoiler() {
    const p = S.boil.active ? S.boil.t : 0;
    $('boil-fill').style.width = Math.min(100, p * 100) + '%';
    $('boil-needle').style.left = Math.min(100, p * 100) + '%';
    $('boil-bar').classList.toggle('active', S.boil.active);
    const btn = $('btn-noodle');
    if (S.bowl && S.bowl.noodles) { btn.textContent = 'In bowl ✓'; btn.disabled = true; }
    else if (S.boil.active) { btn.textContent = 'Lift! (' + labelZone(zoneOf(p)) + ')'; btn.disabled = false; btn.classList.add('hot'); }
    else { btn.textContent = 'Drop noodles'; btn.disabled = false; btn.classList.remove('hot'); }
  }
  const labelZone = (z) => ({ raw: 'raw', firm: 'firm', regular: 'regular', soft: 'soft', mush: 'mushy' }[z]);

  function renderZones() {
    const z = ['zoneFirm', 'zoneRegular', 'zoneSoft', 'zoneMush'].map((k) => C.get(k));
    const labels = S.upgrades.bell || C.get('showZones');
    const seg = (from, to, cls, txt) => '<div class="zone ' + cls + '" style="left:' + from + '%;width:' + Math.max(0, to - from) + '%">' + (labels ? txt : '') + '</div>';
    $('boil-zones').innerHTML = seg(0, z[0], 'raw', 'raw') + seg(z[0], z[1], 'firm', 'firm') + seg(z[1], z[2], 'regular', 'reg') + seg(z[2], z[3], 'soft', 'soft') + seg(z[3], 100, 'mush', 'mush');
  }

  function icon(t) { return (window.ART && ART.icon(t.id)) || t.icon; }
  function chiliIcon() { return window.ART ? ART.icon('chili') : '🌶️'; }

  function renderStations() {
    const order = S.current && C.get('showAnswer') ? S.current.order : null;
    $('broths').innerHTML = broths().map((b) => {
      const so = isSoldOut('broth', b.id);
      const cls = ['pot', S.bowl && S.bowl.broth === b.id ? 'on' : '', so ? 'soldout' : '', order && order.broth === b.id ? 'hint' : ''].join(' ');
      return '<button class="' + cls + '" data-broth="' + b.id + '"><i style="background:' + b.color + '"></i><span>' + b.name + '</span><small>' + b.jp + '</small></button>';
    }).join('');
    $('toppings').innerHTML = toppings().map((t) => {
      const so = isSoldOut('topping', t.id);
      const cls = ['top', S.bowl && S.bowl.toppings.has(t.id) ? 'on' : '', so ? 'soldout' : '', order && order.toppings.includes(t.id) ? 'hint' : ''].join(' ');
      return '<button class="' + cls + '" data-top="' + t.id + '"><span class="ti">' + icon(t) + '</span><span>' + t.name + '</span></button>';
    }).join('');
    $('chili-station').classList.toggle('hidden', !chiliOn());
    const lvl = S.bowl ? S.bowl.spice : 0;
    $('chili-dots').innerHTML = Array.from({ length: C.get('maxSpice') }, (_, i) => '<span class="' + (i < lvl ? 'on' : '') + (order && i < order.spice ? ' hint' : '') + '">' + chiliIcon() + '</span>').join('');
    renderZones();
    renderBoiler();
    $('btn-refuse').classList.toggle('hidden', !soldOutOn());
    $('btn-bulletin').classList.toggle('hidden', !S.running);
  }

  function renderBowl() {
    const b = S.bowl || freshBowl();
    const broth = D.BROTHS.find((x) => x.id === b.broth);
    $('bowl-broth').style.background = broth ? 'radial-gradient(circle at 40% 35%, ' + lighten(broth.color) + ', ' + broth.color + ')' : 'transparent';
    $('bowl-broth').classList.toggle('filled', !!broth);
    const n = $('bowl-noodles');
    n.className = b.noodles ? 'n-' + b.noodles : '';
    $('bowl-chili').style.opacity = b.spice ? Math.min(1, 0.25 + b.spice * 0.22) : 0;
    const tops = [...b.toppings];
    $('bowl-toppings').innerHTML = tops.map((id, i) => {
      const t = D.TOPPINGS.find((x) => x.id === id);
      const ang = (i / Math.max(1, tops.length)) * Math.PI * 2 - Math.PI / 2;
      const r = tops.length === 1 ? 0 : 28;
      return '<span style="left:calc(50% + ' + (Math.cos(ang) * r) + '%);top:calc(50% + ' + (Math.sin(ang) * r) + '%)">' + icon(t) + '</span>';
    }).join('');
    const parts = [];
    if (broth) parts.push(broth.name);
    if (b.noodles) parts.push(labelZone(b.noodles) + ' noodles');
    if (tops.length) parts.push(tops.length + ' topping' + (tops.length > 1 ? 's' : ''));
    if (b.spice) parts.push('chili ×' + b.spice);
    $('bowl-label').textContent = parts.length ? parts.join(' · ') : 'Empty bowl';
  }
  function lighten(hex) {
    const n = parseInt(hex.slice(1), 16);
    const f = (v) => Math.min(255, Math.round(v + (255 - v) * 0.35));
    return 'rgb(' + f(n >> 16) + ',' + f((n >> 8) & 255) + ',' + f(n & 255) + ')';
  }

  function renderSlip() {
    const c = S.current;
    $('slip').classList.toggle('hidden', !c);
    $('slip-empty').classList.toggle('hidden', !!c);
    $('slip-empty').textContent = S.running ? (S.closing ? 'Closing time…' : 'Waiting for a customer…') : '';
    if (!c) return;
    $('slip').classList.remove('handed'); void $('slip').offsetWidth; $('slip').classList.add('handed');
    $('slip-no').textContent = '#' + String(c.id).padStart(3, '0');
    const o = c.order;
    const broth = D.BROTHS.find((x) => x.id === o.broth);
    const firm = D.FIRMNESS.find((x) => x.id === o.firmness);
    const tops = o.toppings.map((id) => D.TOPPINGS.find((x) => x.id === id));
    let h = '';
    h += '<div class="sl"><span>Broth</span><b>' + broth.name + ' <i>' + broth.jp + '</i></b></div>';
    h += '<div class="sl"><span>Noodles</span><b>' + firm.name + ' <i>' + firm.jp + '</i></b></div>';
    h += '<div class="sl wide"><span>Toppings</span><b>' + tops.map((t) => '<em>' + icon(t) + ' ' + t.name + '</em>').join('') + '</b></div>';
    if (chiliOn()) h += '<div class="sl"><span>Chili</span><b>' + (o.spice ? chiliIcon().repeat(o.spice) : 'none') + '</b></div>';
    h += '<div class="sl total ' + (chiliOn() ? '' : 'wide') + '"><span>Price</span><b>' + yen(priceOf(o)) + '</b></div>';
    $('slip-body').innerHTML = h;
  }

  function renderCustomer() {
    const c = S.current;
    $('customer').classList.toggle('empty', !c);
    if (window.ART) $('cust-face').innerHTML = c ? ART.customer(c.look) : ART.icon('bowl', 'seat');
    else $('cust-face').textContent = c ? c.face : '🪑';
    $('cust-name').textContent = c ? c.name : '';
    if (!c) $('cust-patience').style.width = '0%';
  }

  function renderQueue() {
    $('queue').innerHTML = S.queue.map((c) => '<div class="qp" style="--p:1"><span>' + (window.ART ? ART.customer(c.look) : c.face) + '</span></div>').join('');
  }

  function renderAll() {
    renderHUD(); renderStations(); renderBowl(); renderSlip(); renderCustomer(); renderQueue(); renderLive();
  }

  // ---------- Input ----------
  function bind() {
    $('broths').addEventListener('click', (e) => { const b = e.target.closest('[data-broth]'); if (b) addBroth(b.dataset.broth); });
    $('toppings').addEventListener('click', (e) => { const b = e.target.closest('[data-top]'); if (b) toggleTopping(b.dataset.top); });
    $('btn-noodle').addEventListener('click', noodleButton);
    $('btn-chili').addEventListener('click', () => spice(1));
    $('btn-chili-minus').addEventListener('click', () => spice(-1));
    $('btn-trash').addEventListener('click', trash);
    $('btn-serve').addEventListener('click', serve);
    $('btn-refuse').addEventListener('click', refuse);
    $('btn-new').addEventListener('click', () => { SFX.tap(); newGame(); });
    $('btn-continue').addEventListener('click', () => { SFX.tap(); load(); showBulletin(); });
    $('btn-open-shop').addEventListener('click', () => {
      SFX.tap();
      if (S.running) { S.paused = false; hide('screen-bulletin'); } else startDay();
    });
    $('btn-bulletin').addEventListener('click', () => { S.paused = true; renderBulletin(true); show('screen-bulletin'); });
    $('btn-next-day').addEventListener('click', () => {
      SFX.tap();
      hide('screen-summary');
      if (S.over) newGame(); else showBulletin();
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && S.running && !S.paused) { S.paused = true; renderBulletin(true); show('screen-bulletin'); }
    });
    C.onChange(() => { if (S.bowl) { renderStations(); renderBowl(); if (S.current) renderSlip(); } });
  }

  function init() {
    bind();
    S.bowl = freshBowl();
    S.stats = freshStats();
    $('btn-continue').classList.toggle('hidden', !hasSave());
    $('title-version').textContent = 'Version ' + window.APP_VERSION + ' · build ' + window.APP_BUILD;
    renderAll();
    requestAnimationFrame(frame);
  }

  // ---------- Public API (used by the debug menu) ----------
  window.Game = {
    S, C,
    spawnCustomer(opts) { if (!S.running) return toast('Open the shop first.'); spawnCustomer(opts); },
    spawnBad() {
      if (!S.running) return toast('Open the shop first.');
      if (!S.soldOut) { S.soldOut = pickSoldOut() || { type: 'topping', id: 'egg' }; renderStations(); }
      spawnCustomer({ bad: true, front: true }); toast('Sold-out slip customer is next.');
    },
    autoCook() {
      const c = S.current; if (!c) return toast('Nobody is at the counter.');
      S.bowl = { broth: c.order.broth, noodles: c.order.firmness, toppings: new Set(c.order.toppings), spice: c.order.spice };
      renderBowl(); renderStations();
    },
    clearQueue() { S.queue = []; renderQueue(); },
    endDay() { if (!S.running) return toast('Open the shop first.'); S.clock = C.get('dayLength'); S.closing = true; S.queue = []; S.current = null; endDay(); },
    setDay(n) {
      S.day = Math.max(1, Math.round(n)); S.soldOut = null; save();
      ['screen-title', 'screen-summary'].forEach(hide);
      showBulletin();
    },
    addMoney(n) { S.money += n; save(); renderHUD(); },
    rerollSoldOut() { S.soldOut = pickSoldOut(); renderStations(); if (!$('screen-bulletin').classList.contains('hidden')) renderBulletin(S.running); toast('Sold out: ' + (S.soldOut ? S.soldOut.id : 'nothing')); },
    clearSoldOut() { S.soldOut = null; renderStations(); },
    grantUpgrades() { D.UPGRADES.forEach((u) => (S.upgrades[u.id] = true)); save(); renderStations(); toast('All upgrades granted.'); },
    removeUpgrades() { S.upgrades = {}; save(); renderStations(); },
    resetSave() { localStorage.removeItem(SAVE); location.reload(); },
    setPaused(p) { S.paused = p; },
    isRunning() { return S.running; },
    toast,
    renderAll,
  };

  document.addEventListener('DOMContentLoaded', init);
})();

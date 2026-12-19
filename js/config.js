// Tunable game values. Every entry here shows up in the debug menu.
// Overrides are saved to localStorage, so a tweak survives a reload.
(function () {
  const SCHEMA = [
    { group: 'Time', key: 'timeScale', label: 'Game speed', min: 0.25, max: 4, step: 0.25, def: 1 },
    { group: 'Time', key: 'dayLength', label: 'Shift length (s)', min: 30, max: 600, step: 10, def: 150 },
    { group: 'Customers', key: 'spawnMin', label: 'Arrival gap min (s)', min: 1, max: 60, step: 1, def: 9 },
    { group: 'Customers', key: 'spawnMax', label: 'Arrival gap max (s)', min: 1, max: 90, step: 1, def: 16 },
    { group: 'Customers', key: 'patience', label: 'Patience (s)', min: 10, max: 300, step: 5, def: 75 },
    { group: 'Customers', key: 'patienceDropPerDay', label: 'Patience drop per day (s)', min: 0, max: 20, step: 1, def: 4 },
    { group: 'Customers', key: 'queueMax', label: 'Max waiting in line', min: 1, max: 8, step: 1, def: 4 },
    { group: 'Customers', key: 'badSlipChance', label: 'Sold-out slip chance', min: 0, max: 1, step: 0.05, def: 0.2 },
    { group: 'Cooking', key: 'noodleTime', label: 'Noodle boil time (s)', min: 2, max: 30, step: 0.5, def: 9 },
    { group: 'Cooking', key: 'zoneFirm', label: 'Firm zone starts (%)', min: 10, max: 60, step: 1, def: 35 },
    { group: 'Cooking', key: 'zoneRegular', label: 'Regular zone starts (%)', min: 30, max: 80, step: 1, def: 55 },
    { group: 'Cooking', key: 'zoneSoft', label: 'Soft zone starts (%)', min: 50, max: 95, step: 1, def: 72 },
    { group: 'Cooking', key: 'zoneMush', label: 'Overcooked at (%)', min: 60, max: 100, step: 1, def: 90 },
    { group: 'Cooking', key: 'maxSpice', label: 'Max chili level', min: 1, max: 5, step: 1, def: 3 },
    { group: 'Money', key: 'bowlPrice', label: 'Base bowl price (¥)', min: 100, max: 2000, step: 50, def: 800 },
    { group: 'Money', key: 'toppingPrice', label: 'Price per topping (¥)', min: 0, max: 500, step: 10, def: 120 },
    { group: 'Money', key: 'ingredientCost', label: 'Ingredient cost per bowl (¥)', min: 0, max: 1500, step: 10, def: 300 },
    { group: 'Money', key: 'tipMax', label: 'Max tip (% of price)', min: 0, max: 100, step: 5, def: 30 },
    { group: 'Money', key: 'refuseReward', label: 'Reward for correct refusal (¥)', min: 0, max: 1000, step: 50, def: 200 },
    { group: 'Money', key: 'rent', label: 'Daily rent (¥)', min: 0, max: 20000, step: 250, def: 2500 },
    { group: 'Money', key: 'rentGrowth', label: 'Rent increase per day (¥)', min: 0, max: 2000, step: 50, def: 250 },
    { group: 'Money', key: 'startMoney', label: 'Starting savings (¥)', min: 0, max: 50000, step: 500, def: 3000 },
    { group: 'Complaints', key: 'freeComplaints', label: 'Warnings per day', min: 0, max: 10, step: 1, def: 2 },
    { group: 'Complaints', key: 'complaintFine', label: 'Fine per complaint (¥)', min: 0, max: 3000, step: 50, def: 300 },
    { group: 'Complaints', key: 'debtDays', label: 'Days in debt before closing', min: 1, max: 10, step: 1, def: 2 },
  ];

  const CHEATS = [
    { key: 'showAnswer', label: 'Highlight correct ingredients' },
    { key: 'infinitePatience', label: 'Customers never leave' },
    { key: 'freezeClock', label: 'Freeze the shift clock' },
    { key: 'perfectNoodles', label: 'Noodles always perfect' },
    { key: 'unlockAll', label: 'Unlock every ingredient now' },
    { key: 'noRent', label: 'No rent or fines' },
    { key: 'showZones', label: 'Always label noodle zones' },
    { key: 'sound', label: 'Sound effects', def: true },
    { key: 'showFps', label: 'Show FPS and state overlay' },
  ];

  const STORE = 'ramen.config.v1';
  const defaults = {};
  SCHEMA.forEach((s) => (defaults[s.key] = s.def));
  CHEATS.forEach((c) => (defaults[c.key] = !!c.def));

  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(STORE) || '{}'); } catch (e) { saved = {}; }
  const values = Object.assign({}, defaults, saved);

  const listeners = [];
  const Config = {
    SCHEMA, CHEATS, defaults, values,
    get(k) { return values[k]; },
    set(k, v) {
      values[k] = v;
      const diff = {};
      Object.keys(values).forEach((key) => { if (values[key] !== defaults[key]) diff[key] = values[key]; });
      localStorage.setItem(STORE, JSON.stringify(diff));
      listeners.forEach((fn) => fn(k, v));
    },
    reset() {
      Object.keys(defaults).forEach((k) => (values[k] = defaults[k]));
      localStorage.removeItem(STORE);
      listeners.forEach((fn) => fn(null));
    },
    isChanged(k) { return values[k] !== defaults[k]; },
    onChange(fn) { listeners.push(fn); },
  };
  window.Config = Config;
})();

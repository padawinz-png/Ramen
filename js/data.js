// Menu, customers and the day-by-day rule schedule.
(function () {
  const BROTHS = [
    { id: 'shoyu', name: 'Shoyu', jp: '醤油', color: '#7a4a24', day: 1 },
    { id: 'miso', name: 'Miso', jp: '味噌', color: '#c27f35', day: 1 },
    { id: 'shio', name: 'Shio', jp: '塩', color: '#e6cf8a', day: 3 },
    { id: 'tonkotsu', name: 'Tonkotsu', jp: '豚骨', color: '#efe2c6', day: 5 },
  ];

  const TOPPINGS = [
    { id: 'chashu', name: 'Chashu', icon: '🥩', day: 1 },
    { id: 'egg', name: 'Egg', icon: '🥚', day: 1 },
    { id: 'negi', name: 'Negi', icon: '🌱', day: 1 },
    { id: 'nori', name: 'Nori', icon: '⬛', day: 2 },
    { id: 'naruto', name: 'Naruto', icon: '🍥', day: 2 },
    { id: 'menma', name: 'Menma', icon: '🎋', day: 3 },
    { id: 'corn', name: 'Corn', icon: '🌽', day: 4 },
    { id: 'butter', name: 'Butter', icon: '🧈', day: 4 },
    { id: 'sprouts', name: 'Sprouts', icon: '🌾', day: 5 },
  ];

  const FIRMNESS = [
    { id: 'firm', name: 'Firm', jp: 'かため' },
    { id: 'regular', name: 'Regular', jp: 'ふつう' },
    { id: 'soft', name: 'Soft', jp: 'やわらかめ' },
  ];

  // What each new day adds. Old rules never go away.
  const DAYS = {
    1: { notes: ['Shoyu and miso broth only.', 'Toppings: chashu, egg, negi.', 'All noodles are cooked Regular.'] },
    2: { notes: ['Customers now choose noodle firmness: Firm, Regular or Soft.', 'New toppings: nori and naruto.'] },
    3: { notes: ['New broth: shio. New topping: menma.', 'Some items will sell out. Refuse slips that ask for a sold-out item.'] },
    4: { notes: ['Chili oil: match the 🌶️ level on the slip.', 'New toppings: corn and butter.'] },
    5: { notes: ['New broth: tonkotsu. New topping: sprouts.', 'Word is out. Customers are less patient.'] },
  };

  const FACES = ['🧑', '👩', '👨', '👵', '👴', '🧔', '👱‍♀️', '👨‍🦱', '👩‍🦰', '🧑‍🦳', '👲', '🧕', '👨‍💼', '👩‍🔧', '🧑‍🎓', '👮', '🧑‍🍳', '🥷'];
  const NAMES = ['Sato', 'Suzuki', 'Takahashi', 'Tanaka', 'Ito', 'Watanabe', 'Yamamoto', 'Nakamura', 'Kobayashi', 'Kato', 'Yoshida', 'Yamada', 'Sasaki', 'Matsumoto', 'Inoue', 'Kimura', 'Hayashi', 'Shimizu', 'Mori', 'Abe', 'Ikeda', 'Hashimoto', 'Ishikawa', 'Ogawa'];
  const GREETINGS = ['One bowl, please!', 'Here is my slip.', 'I am starving…', 'The usual, please.', 'Smells great in here!', 'Quick please, lunch break!', 'Irasshai to me!', 'First time here!'];
  const HAPPY = ['Oishii! 😋', 'Perfect bowl!', 'Gochisousama!', 'I will be back!', 'Best in town!'];
  const OKAY = ['Hmm, close enough.', 'Not bad.', 'It is… fine.'];
  const ANGRY = ['This is not what I ordered!', 'Are you kidding me?', 'I want to speak to the owner!', 'Terrible!'];
  const LEAVE = ['Too slow! I am leaving.', 'Forget it…', 'I have a meeting!'];
  const REFUSED_OK = ['Oh, sold out? Next time then.', 'Ah, my bad.', 'Okay, sorry!'];
  const REFUSED_BAD = ['But that is on the menu!', 'Why not?!', 'Rude!'];

  const UPGRADES = [
    { id: 'bell', name: 'Kitchen timer bell', desc: 'Labels the noodle zones on the boiler.', cost: 4000 },
    { id: 'stools', name: 'Cushioned stools', desc: 'Customers are 25% more patient.', cost: 3000 },
    { id: 'boiler', name: 'Fast boiler', desc: 'Noodles boil 25% faster.', cost: 3500 },
    { id: 'cat', name: 'Lucky cat', desc: 'Tips are 50% bigger.', cost: 5000 },
  ];

  window.DATA = { BROTHS, TOPPINGS, FIRMNESS, DAYS, FACES, NAMES, GREETINGS, HAPPY, OKAY, ANGRY, LEAVE, REFUSED_OK, REFUSED_BAD, UPGRADES };
})();

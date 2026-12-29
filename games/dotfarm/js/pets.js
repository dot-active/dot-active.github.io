/* =========================================================
   PETS — buy a Pet Egg, put it in a Pet House, add Wool:
   after 10 minutes it may hatch into a random species
   with random stats.
   ========================================================= */

// 10 points in every stat, then 50 points handed out one at a time
// to a random stat — so the total is always 100.
function randomPetStats() {
  const { stats, baseEach, randomPoints } = CONFIG.pets;
  const out = {};
  stats.forEach(s => { out[s.id] = baseEach; });
  for (let n = 0; n < randomPoints; n++) {
    const s = stats[Math.floor(Math.random() * stats.length)];
    out[s.id] += 1;
  }
  return out;
}

// "Clanker", then "Clanker 2", "Clanker 3", ... for more of the same species.
function newPetName(speciesId) {
  const base = CONFIG.pets.species[speciesId].name;
  const taken = new Set(state.pets.map(p => p.name));
  if (!taken.has(base)) return base;
  let n = 2;
  while (taken.has(`${base} ${n}`)) n++;
  return `${base} ${n}`;
}

// A new pet of a random species joins your pets.
function createPet() {
  const ids = Object.keys(CONFIG.pets.species);
  const species = ids[Math.floor(Math.random() * ids.length)];
  const pet = {
    id: 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    species,
    name: newPetName(species),
    stats: randomPetStats(),
    hatchedAt: gameNow(),
  };
  state.pets.push(pet);
  renderPets();
  showHatchCard(pet);
  saveGame();
  return pet;
}

/* ---------- Pet House: egg + Wool → maybe a pet ---------- */
const isPetHouse = i => {
  const t = state.tiles[i];
  return !!t && !!t.building && t.building.type === 'petHouse';
};
// An egg can go into an empty Pet House (no egg, no pet living there).
const canPlaceEgg = i => isPetHouse(i) && !state.tiles[i].egg && !state.tiles[i].pet;
const petById = id => state.pets.find(p => p.id === id);
// Wool can go into a Pet House that holds an egg that is not warm yet.
const canAddWool = i => isPetHouse(i) && state.tiles[i].egg && !state.tiles[i].incubate;

// Buy an egg straight into a Pet House. Returns true if it worked.
function placeEgg(i) {
  if (!canPlaceEgg(i)) return false;
  const price = CONFIG.petEgg.price;
  if (state.coins < price) {
    showToast(`Not enough coins! ${ICONS.coin}`);
    return false;
  }
  state.coins -= price;
  state.tiles[i].egg = true;
  renderCoins();
  renderTile(i);
  renderPets();
  const fuel = goodsInfo(CONFIG.petHouse.fuel);
  showToast(`${CONFIG.petEgg.icon} In the Pet House! Add ${fuel.icon} ${fuel.name} to warm it`);
  saveGame();
  return true;
}

function startIncubating(i) {
  state.tiles[i].incubate = { doneAt: gameNow() + CONFIG.petHouse.incubateMs };
  renderTile(i);
  showToast(`${goodsInfo(CONFIG.petHouse.fuel).icon} The egg is warm…`);
  saveGame();
}

// One Wool from Storage.
function addWoolFromStorage(i) {
  const id = CONFIG.petHouse.fuel;
  if (!(state.storage[id] > 0) || !canAddWool(i)) return false;
  state.storage[id] -= 1;
  if (state.storage[id] === 0) delete state.storage[id];
  renderStorage();
  startIncubating(i);
  return true;
}

// Wool dragged straight from an animal pen.
function addWoolFromPen(penIndex, i) {
  if (state.tiles[penIndex].product !== CONFIG.petHouse.fuel || !canAddWool(i)) return false;
  takeProduct(penIndex);
  startIncubating(i);
  return true;
}

// Throw the egg away (only while it is not being warmed).
function discardEgg(i) {
  if (!isPetHouse(i) || !state.tiles[i].egg || state.tiles[i].incubate) return false;
  state.tiles[i].egg = false;
  renderTile(i);
  renderPets();
  saveGame();
  return true;
}

// Runs every tick: when the Wool is used up, the egg hatches (hatchChance)
// or stays, waiting for more Wool. Returns true if something changed.
function updatePetHouses(now) {
  let changed = false;
  state.tiles.forEach((t, i) => {
    if (!t.incubate || now < t.incubate.doneAt) return;
    t.incubate = null;
    if (Math.random() < CONFIG.petHouse.hatchChance) {
      t.egg = false;
      // The new pet moves into the house; its first meal is in mealEveryMs.
      t.pet = createPet().id;
      t.food = null;
      t.hungry = false;
      t.nextMealAt = now + CONFIG.petHouse.mealEveryMs;
      renderTile(i);
    } else {
      renderTile(i);
      const fuel = goodsInfo(CONFIG.petHouse.fuel);
      showToast(`${CONFIG.petEgg.icon} Not yet… the ${fuel.name} is used up. Add more ${fuel.icon}!`);
    }
    changed = true;
  });
  return changed;
}

/* ---------- Feeding the pet in a Pet House ---------- */
// Why this food can't go in, or '' if it can.
function addFoodBlocker(i, foodId) {
  const t = state.tiles[i], ph = CONFIG.petHouse;
  if (!isPetHouse(i) || !t.pet || !ph.foods.includes(foodId)) return 'No pet here';
  if (t.food && t.food.id !== foodId) return `Only one kind of food: it has ${goodsInfo(t.food.id).name}`;
  if (t.food && t.food.count >= ph.maxFood) return `Full! (${ph.maxFood}/${ph.maxFood})`;
  return '';
}
const canAddFood = (i, foodId) => !addFoodBlocker(i, foodId);

// Put one food in. A hungry pet eats straight away.
function addFood(i, foodId) {
  const t = state.tiles[i];
  if (!t.food) t.food = { id: foodId, count: 0 };
  t.food.count += 1;
  if (t.hungry) {
    eatMeal(t);
    stopHunger(t);
    t.nextMealAt = gameNow() + CONFIG.petHouse.mealEveryMs;
    showToast(`${CONFIG.pets.species[petById(t.pet).species].icon} Yum!`);
  }
  renderTile(i);
  renderPets();
  refreshTileMenu();
  saveGame();
  return true;
}

function addFoodFromStorage(i, foodId) {
  if (!(state.storage[foodId] > 0) || !canAddFood(i, foodId)) return false;
  state.storage[foodId] -= 1;
  if (state.storage[foodId] === 0) delete state.storage[foodId];
  renderStorage();
  return addFood(i, foodId);
}

// A ripe crop dragged straight from the field.
function addFoodFromField(cropIndex, i) {
  const crop = state.tiles[cropIndex];
  if (!isRipe(crop) || !canAddFood(i, crop.crop.type)) return false;
  const foodId = crop.crop.type;
  crop.crop = null;
  renderTile(cropIndex);
  return addFood(i, foodId);
}

// The pet eats as much as its Vitality allows (or whatever is left),
// and gains XP for every piece.
function eatMeal(t) {
  const pet = petById(t.pet);
  const want = pet ? petLifeStats(pet).mealSize : 1;
  const eaten = Math.min(want, t.food.count);
  t.food.count -= eaten;
  if (t.food.count <= 0) t.food = null;   // empty: any kind of food can go in again
  if (pet) pet.xp = (pet.xp || 0) + eaten * CONFIG.pets.life.xpPerFood;
}

function stopHunger(t) {
  t.hungry = false;
  t.hungrySince = null;
  t.runCheckAt = null;
}

// Hungry for runAwayWarnMs (10 hours) or more: it says it will run away.
function isRunningAway(t, now = gameNow()) {
  return !!t.hungry && t.hungrySince != null && now - t.hungrySince >= CONFIG.petHouse.runAwayWarnMs;
}

// The pet leaves its house and your pets for good.
function petRunsAway(i) {
  const t = state.tiles[i];
  const pet = petById(t.pet);
  state.pets = state.pets.filter(p => p.id !== t.pet);
  t.pet = null;
  t.food = null;
  t.nextMealAt = null;
  stopHunger(t);
  renderTile(i);
  if (pet) showToast(`${CONFIG.pets.species[pet.species].icon} ${pet.name} ran away… ${ICONS.sad}`);
}

// Runs every tick. Catches up on meals missed while the page was closed;
// with no food at meal time, the pet is hungry until food is added.
// Hungry for 10 hours: it threatens to run away, then every 5 hours it
// leaves with a 20% chance.
function updatePetMeals(now) {
  const ph = CONFIG.petHouse;
  let changed = false;
  state.tiles.forEach((t, i) => {
    if (!t.pet || t.nextMealAt == null) return;
    let redraw = false;
    while (now >= t.nextMealAt) {
      if (!t.food) {
        if (!t.hungry) {
          t.hungry = true;
          t.hungrySince = t.nextMealAt;   // when it really got hungry (even if the page was closed)
          redraw = true;
        }
        break;
      }
      eatMeal(t);
      t.nextMealAt += ph.mealEveryMs;
      stopHunger(t);
      redraw = true;
    }
    if (t.hungry) {
      if (t.hungrySince == null) { t.hungrySince = now; redraw = true; }   // older saves
      // Run-away rolls at 10 + 5 h, 10 + 10 h, ... after getting hungry.
      if (t.runCheckAt == null) { t.runCheckAt = t.hungrySince + ph.runAwayWarnMs + ph.runAwayCheckMs; redraw = true; }
      while (t.pet && now >= t.runCheckAt) {
        if (Math.random() < ph.runAwayChance) petRunsAway(i);
        else t.runCheckAt += ph.runAwayCheckMs;
        redraw = true;
      }
    }
    // The bubble text changes at the 10-hour mark.
    const el = $('field').children[i];
    if (redraw || el.classList.contains('runaway') !== (!!t.pet && isRunningAway(t, now))) {
      renderTile(i);
      changed = true;
    }
  });
  if (changed) renderPets();
  return changed;
}

// Tile menu for a Pet House (see tileMenuSpec in ui.js).
function petHouseMenuSpec(i) {
  const t = state.tiles[i], house = CONFIG.buildings.petHouse;
  const egg = CONFIG.petEgg, fuel = goodsInfo(CONFIG.petHouse.fuel);
  const remove = { icon: ICONS.trash, label: 'Remove', why: removeBuildingBlocker(i), remove: true, run: () => removeBuilding(i) };
  const pet = t.pet && petById(t.pet);
  if (pet) {
    const ph = CONFIG.petHouse;
    const count = t.food ? t.food.count : 0;
    const status = isRunningAway(t) ? `Feed me now or I will run away! ${ICONS.backpack}`
      : t.hungry ? `Hungry! Add food ${ICONS.bowl}`
      : `${count}/${ph.maxFood} food · next meal in ${formatTime(t.nextMealAt - gameNow())}`;
    return {
      kind: 'petHouse-pet', icon: CONFIG.pets.species[pet.species].icon, name: pet.name,
      actions: [
        { icon: isRunningAway(t) ? ICONS.backpack : t.hungry ? ICONS.sad : ICONS.bowl,
          label: isRunningAway(t) ? "I'm running away!" : t.hungry ? 'I need food!' : `${count}/${ph.maxFood} food`,
          why: status, run: () => false },
        ...ph.foods.map(foodId => {
          const g = goodsInfo(foodId), have = state.storage[foodId] || 0;
          const why = addFoodBlocker(i, foodId) || (have ? '' : `No ${g.name} in Storage`);
          return { icon: g.icon, label: `Add ${g.name} (${have})`, why, keepOpen: true, run: () => addFoodFromStorage(i, foodId) };
        }),
        remove,
      ],
    };
  }
  const chance = Math.round(CONFIG.petHouse.hatchChance * 100);
  if (t.incubate) {
    const wait = `${chance}% chance to hatch in ${formatTime(t.incubate.doneAt - gameNow())}`;
    return {
      kind: 'petHouse-warm', icon: egg.icon, name: `${egg.name} · warming`,
      actions: [{ icon: ICONS.timer, label: formatTime(t.incubate.doneAt - gameNow()), why: wait, run: () => false }, remove],
    };
  }
  if (t.egg) {
    const have = state.storage[CONFIG.petHouse.fuel] || 0;
    return {
      kind: 'petHouse-egg', icon: egg.icon, name: egg.name,
      actions: [
        { icon: fuel.icon, label: `Add ${fuel.name} (${have})`,
          why: have ? '' : `No ${fuel.name} in Storage — drag one here from a pen`,
          run: () => addWoolFromStorage(i) },
        { icon: ICONS.trash, label: 'Throw egg away', why: '', remove: true, run: () => discardEgg(i) },
        remove,
      ],
    };
  }
  return {
    kind: 'petHouse', icon: house.icon, name: house.name,
    actions: [
      { icon: egg.icon, label: 'Add an egg', why: `Buy a ${egg.icon} ${egg.name} in the Shop and drag it here`, run: () => false },
      remove,
    ],
  };
}

function renamePet(petId) {
  const pet = state.pets.find(p => p.id === petId);
  if (!pet) return;
  const name = (window.prompt('New name for your pet:', pet.name) || '').trim().slice(0, 16);
  if (!name) return;
  pet.name = name;
  renderPets();
  saveGame();
}

/* ---------- Drawing ---------- */
const escapeHtml = s => String(s).replace(/[&<>"']/g, c =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// The pet picture: species emoji + its accessory on top.
function petArtHtml(speciesId) {
  const sp = CONFIG.pets.species[speciesId];
  const acc = sp.accessory ? `<span class="pet-acc acc-${sp.accessorySpot}">${iconHtml(sp.accessory)}</span>` : '';
  return `<span class="pet-art pet-${speciesId}"><span class="pet-base">${iconHtml(sp.icon)}</span>${acc}</span>`;
}

// Name, species and the five stat bars.
// Where the pet lives and how it is doing (for the Pets window).
function petStatusHtml(pet) {
  const t = state.tiles.find(tile => tile.pet === pet.id);
  if (!t) return '';
  return `<div class="pet-status${t.hungry ? ' hungry' : ''}" data-pet="${pet.id}">${iconsIn(petStatusText(t))}</div>`;
}
function petStatusText(t) {
  if (isRunningAway(t)) return `${ICONS.backpack} Wants to run away! Feed it now`;
  if (t.hungry) return `${ICONS.sad} Hungry! Add food to its Pet House`;
  const food = t.food ? `${goodsInfo(t.food.id).icon} ${t.food.count}/${CONFIG.petHouse.maxFood}` : 'no food';
  return `${CONFIG.buildings.petHouse.icon} Home · ${food} · next meal ${formatTime(t.nextMealAt - gameNow())}`;
}
// Every tick, while the Pets window is open: keep the "next meal" countdowns current.
function refreshPetStatus() {
  if (!$('pets-window').classList.contains('open')) return;
  document.querySelectorAll('#pets-list .pet-status[data-pet]').forEach(el => {
    const t = state.tiles.find(tile => tile.pet === el.dataset.pet);
    if (!t) return;
    const text = iconsIn(petStatusText(t));
    if (el.innerHTML !== text) el.innerHTML = text;
    el.classList.toggle('hungry', !!t.hungry);
  });
}

// Battle numbers from a pet's stats (formulas in CONFIG.pets.combat).
// Battle numbers from a pet's stats (formulas in CONFIG.pets.combat).
function petCombatStats(pet) {
  const c = CONFIG.pets.combat, s = pet.stats;
  const str = s.str || 0, agi = s.agi || 0, vit = s.vit || 0, end = s.end || 0, luk = s.luk || 0;
  const defPoints = c.defensePerStr * str + c.defensePerTough * end;
  return {
    attack:  c.attackBase + c.attackPerStr * str,
    defense: defPoints / (defPoints + c.defenseSoft),   // share of each hit blocked
    hp:      c.hpBase + c.hpPerVit * vit,
    speed:   c.speedBase + c.speedPerAgi * agi,
    crit:    Math.min(c.critMax, c.critPerLuk * luk),
  };
}

// Thief vs guard: the chance the thief gets caught (from both pets' Agility).
function caughtChance(thiefAgi, guardAgi) {
  const l = CONFIG.pets.life;
  return Math.max(l.caughtMin, Math.min(l.caughtMax, l.caughtBase + l.caughtPerAgi * (guardAgi - thiefAgi)));
}

// What the stats do outside battle (formulas in CONFIG.pets.life).
function petLifeStats(pet) {
  const l = CONFIG.pets.life, s = pet.stats;
  return {
    mealSize:     l.mealBase + Math.floor((s.vit || 0) / l.vitPerExtraFood),     // Vitality
    stealsPerDay: l.stealsBase + Math.floor((s.end || 0) / l.toughPerExtraSteal), // Toughness
    stealSuccess: Math.min(l.stealMax, l.stealBase + l.stealPerLuk * (s.luk || 0)), // Luck
    caught: caughtChance(s.agi || 0, l.averageAgi),   // Agility: as a thief, vs an average guard
    catch:  caughtChance(l.averageAgi, s.agi || 0),   // Agility: as a guard, vs an average thief
  };
}

// The battle and farm numbers as small chips.
function petCombatHtml(pet) {
  const b = petCombatStats(pet), f = petLifeStats(pet), pct = v => `${Math.round(v * 100)}%`;
  const group = (title, chips) => `<div class="chip-title">${title}</div><div class="pet-combat">${chips.map(([icon, v, label]) =>
    `<div class="combat-chip" title="${label}"><b>${iconHtml(icon)} ${v}</b><span>${label}</span></div>`).join('')}</div>`;
  return group('Battle', [
    [ICONS.swords, Math.round(b.attack), 'Attack'],
    [ICONS.toughness, pct(b.defense), 'Defense'],
    [ICONS.vitality, Math.round(b.hp), 'HP'],
    [ICONS.agility, Math.round(b.speed), 'Speed'],
    [ICONS.crit, pct(b.crit), 'Crit'],
  ]) + group('Farm & stealing', [
    [ICONS.bowl, f.mealSize, 'Food / meal'],
    [ICONS.backpack, f.stealsPerDay, 'Steals / day'],
    [ICONS.luck, pct(f.stealSuccess), 'Steal works'],
    [ICONS.ninja, pct(f.caught), 'Gets caught'],
    [ICONS.eyes, pct(f.catch), 'Catches thief'],
  ]);
}

function petCardHtml(pet, { rename = false, home = false } = {}) {
  const sp = CONFIG.pets.species[pet.species];
  const { stats, baseEach, randomPoints } = CONFIG.pets;
  const max = baseEach + randomPoints;          // the highest a stat can start at
  const total = stats.reduce((s, st) => s + (pet.stats[st.id] || 0), 0);
  const rows = stats.map(st => {
    const v = pet.stats[st.id] || 0;
    return `<div class="stat-row">
        <span class="stat-name">${iconHtml(st.icon, st.name)} ${st.name}</span>
        <span class="stat-bar"><span style="width:${Math.min(100, v / max * 100)}%"></span></span>
        <span class="stat-val">${v}</span>
      </div>`;
  }).join('');
  return `<div class="pet-card">
      <div class="pet-head">
        ${petArtHtml(pet.species)}
        <div class="pet-names">
          <div class="pet-name">${escapeHtml(pet.name)}${rename
            ? ` <button class="pet-rename" data-pet="${pet.id}" aria-label="Rename" title="Rename">${iconHtml(ICONS.pencil, 'Rename')}</button>` : ''}</div>
          <div class="pet-kind">${sp.kind}</div>
          <div class="pet-total">Total ${total} · ${iconHtml(ICONS.star, 'XP')} ${pet.xp || 0} XP</div>
        </div>
      </div>
      <div class="pet-stats">${rows}</div>
      ${petCombatHtml(pet)}
      ${home ? petStatusHtml(pet) : ''}
    </div>`;
}

function renderPets() {
  const list = $('pets-list');
  list.innerHTML = state.pets.slice().reverse().map(p => petCardHtml(p, { rename: true, home: true })).join('');
  const egg = CONFIG.petEgg, house = CONFIG.buildings.petHouse, fuel = goodsInfo(CONFIG.petHouse.fuel);
  const how = `Build a ${house.icon} ${house.name}, put a ${egg.icon} ${egg.name} in it,<br>then add ${fuel.icon} ${fuel.name}: ${Math.round(CONFIG.petHouse.hatchChance * 100)}% chance to hatch after ${Math.round(CONFIG.petHouse.incubateMs / 60000)} min.`;
  $('pets-hint').innerHTML = iconsIn(state.pets.length === 0
    ? `No pets yet!<br>${how}`
    : `${state.pets.length} pet${state.pets.length > 1 ? 's' : ''} · ${how}`);
}

// Several eggs can hatch at once (e.g. after the page was closed): show them one by one.
const hatchQueue = [];
function showHatchCard(pet) {
  hatchQueue.push(pet);
  if (!$('hatch-overlay').classList.contains('open')) showNextHatch();
}
function showNextHatch() {
  const pet = hatchQueue.shift();
  if (!pet) { $('hatch-overlay').classList.remove('open'); return; }
  $('hatch-pet').innerHTML = petCardHtml(pet);
  $('hatch-overlay').classList.add('open');
}
function closeHatchCard() {
  showNextHatch();
}

/* ---------- Dragging an egg out of the Shop ---------- */
// It can only go into an empty Pet House.
function startEggDrag(item, e) {
  startIconDrag(e, item, CONFIG.petEgg.icon, {
    over(x, y) {
      clearDropHighlight();
      const i = tileIndexAt(x, y);
      if (i >= 0) $('field').children[i].classList.add(canPlaceEgg(i) ? 'drop-ok' : 'drop-bad');
    },
    end: clearDropHighlight,
    drop(x, y) {
      const i = tileIndexAt(x, y);
      if (i < 0) return false;
      if (!canPlaceEgg(i)) {
        const house = CONFIG.buildings.petHouse;
        showToast(isPetHouse(i) ? `This ${house.name} already has an egg` : `Put the egg in a ${house.icon} ${house.name}!`);
        return false;
      }
      return placeEgg(i);
    },
  });
}

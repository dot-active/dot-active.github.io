/* =========================================================
   RENDERING
   ========================================================= */
const $ = id => document.getElementById(id);

/* =========================================================
   ICONS — every icon is a PNG path (see CONFIG / ICONS).
   iconHtml(path) -> <img>; iconsIn(text) converts any asset
   path or old-save emoji inside a string into <img> tags,
   so toasts and message lines keep working.
   ========================================================= */
const EMOJI_ICON = {
  '\u{1f33d}':'assets/corn.png','\u{1f331}':'assets/seedling.png','\u{1f9ea}':'assets/fertilizer.png',
  '\u{1f437}':'assets/pig-baby.png','\u{1f416}':'assets/pig.png','\u{1f411}':'assets/sheep-baby.png','\u{1f40f}':'assets/sheep.png',
  '\u{1f9f6}':'assets/wool.png','\u{1f969}':'assets/meat.png','\u{1f95a}':'assets/egg.png','\u{1f4aa}':'assets/strength.png',
  '\u{1f4a8}':'assets/agility.png','\u{2764}\u{fe0f}':'assets/vitality.png','\u{2764}':'assets/vitality.png','\u{1f6e1}\u{fe0f}':'assets/toughness.png',
  '\u{1f340}':'assets/luck.png','\u{1f99e}':'assets/lobster.png','\u{1f9a6}':'assets/weasel.png','\u{1f3a9}':'assets/tophat.png',
  '\u{1f40a}':'assets/lizard.png','\u{1f69c}':'assets/tractor.png','\u{1f43e}':'assets/pen.png','\u{1f3e0}':'assets/warehouse.png',
  '\u{1f52a}':'assets/butcher.png','\u{1f6d6}':'assets/pet-house.png','\u{1f400}':'assets/rat.png','\u{1f6d2}':'assets/shop.png',
  '\u{1f528}':'assets/build.png','\u{1f4b0}':'assets/market.png','\u{1f4e6}':'assets/storage.png','\u{1f423}':'assets/pets.png',
  '\u{1fa99}':'assets/coin.png','\u{1f9fa}':'assets/basket.png','\u{1f512}':'assets/lock.png','\u{1f5d1}\u{fe0f}':'assets/trash.png',
  '\u{2709}\u{fe0f}':'assets/mail.png','\u{2709}':'assets/mail.png','\u{23f1}\u{fe0f}':'assets/timer.png','\u{2694}\u{fe0f}':'assets/swords.png',
  '\u{1f4a5}':'assets/crit.png','\u{1f3c6}':'assets/trophy.png','\u{1f392}':'assets/backpack.png','\u{1f622}':'assets/sad.png',
  '\u{1f37d}\u{fe0f}':'assets/bowl.png','\u{1f440}':'assets/eyes.png','\u{1f977}':'assets/ninja.png','\u{2b50}':'assets/star.png',
  '\u{270f}\u{fe0f}':'assets/pencil.png','\u{1f389}':'assets/party.png','\u{26a1}':'assets/bolt.png','\u{1f4e6}':'assets/storage.png',
};
function iconHtml(src, alt = '') {
  if (!src) return '';
  const path = EMOJI_ICON[src] || src;
  if (typeof path === 'string' && path.startsWith('assets/'))
    return `<img class="ic" src="${path}" alt="${alt}" draggable="false">`;
  return `<span class="ic-text">${path}</span>`;
}
function coinHtml() { return iconHtml(ICONS.coin, 'coins'); }
function iconsIn(text) {
  if (text == null) return '';
  let out = String(text);
  for (const [e, path] of Object.entries(EMOJI_ICON)) out = out.split(e).join(`<img class="ic ic-inline" src="${path}" alt="" draggable="false">`);
  // Bare icon paths become pictures — but not a path that is already the
  // src="..." of a picture (rat messages store finished <img> tags).
  out = out.replace(/(?<!src=")(assets\/[a-z0-9\/-]+\.png)/g, '<img class="ic ic-inline" src="$1" alt="" draggable="false">');
  return out;
}
function setIcon(el, src) { if (el) el.innerHTML = iconHtml(src); }


function renderCoins() {
  $('coin-count').textContent = state.coins;
}

function renderField() {
  const field = $('field');
  // minmax(0, 1fr): every row and column keeps its share, however tall the
  // sprite standing on a tile is (plain 1fr lets a row grow to fit it).
  field.style.gridTemplateColumns = `repeat(${CONFIG.fieldColumns}, minmax(0, 1fr))`;
  field.style.gridTemplateRows = `repeat(${CONFIG.fieldRows}, minmax(0, 1fr))`;
  field.style.setProperty('--field-ratio', `${CONFIG.fieldColumns} / ${CONFIG.fieldRows}`);
  field.style.setProperty('--cols', CONFIG.fieldColumns);
  $('world').style.setProperty('--cols', CONFIG.fieldColumns);
  field.innerHTML = '';
  state.tiles.forEach((tile, i) => {
    const el = document.createElement('div');
    el.dataset.index = i;
    // icon, countdown, and a soft shadow on the ground under whatever stands here
    el.innerHTML = '<span class="tile-icon"></span><span class="tile-timer"></span><span class="tile-shadow"></span>';
    field.appendChild(el);
    renderTile(i);
  });
}

function renderTile(i) {
  const tile = state.tiles[i];
  const el = $('field').children[i];
  // classList.toggle keeps other classes (like drag highlights) intact.
  el.classList.add('tile');
  el.classList.toggle('open', tile.unlocked);
  el.classList.toggle('locked', !tile.unlocked);
  Object.keys(CONFIG.buildings).forEach(type => {
    el.classList.toggle('bld-' + type, !!tile.building && tile.building.type === type);
  });
  let icon = '', timer = '', baby = false, penEmpty = false;
  if (tile.animal) {
    const a = CONFIG.animals[tile.animal.type];
    const now = gameNow();
    if (isGrown(tile, now)) {
      icon = a.grownIcon;
    } else {
      icon = a.icon;
      baby = true;
      timer = formatTime(a.growTimeMs - (now - tile.animal.bornAt));
    }
  } else if (tile.product) {
    // Something the pigpen made, waiting to be collected.
    icon = itemInfo(tile.product).icon;
    baby = !!CONFIG.animals[tile.product];
  } else if (tile.building && tile.building.type === 'petHouse') {
    const pet = tile.pet && petById(tile.pet);
    if (pet) {
      // The pet lives here: show it, and how much food is left.
      icon = CONFIG.pets.species[pet.species].icon;
      if (tile.food) timer = `x${tile.food.count}`;
    } else {
      // Empty: the house. With an egg: the egg, and a countdown while Wool keeps it warm.
      icon = tile.egg ? CONFIG.petEgg.icon : CONFIG.buildings.petHouse.icon;
      if (tile.incubate) timer = formatTime(tile.incubate.doneAt - gameNow());
    }
  } else if (tile.building && tile.building.type === 'butcher') {
    if (tile.output) {
      // Finished: the meat waits here, "×5" in the label.
      icon = itemInfo(tile.output.id).icon;
      timer = `×${tile.output.count}`;
    } else {
      icon = CONFIG.buildings.butcher.icon;
      if (tile.job) timer = formatTime(tile.job.doneAt - gameNow());
    }
    el.classList.toggle('working', !!tile.job);
  } else if (tile.building) {
    if (isPen(tile.building.type) && tile.building.anchor === i) {
      // Empty animal tile: a faded animal shows "one can go here".
      icon = CONFIG.buildings[tile.building.type].icon;
      penEmpty = true;
    } else if (isPen(tile.building.type)) {
      // Production tile: stays empty until something appears (at a random time).
    } else if (tile.building.anchor === i) {
      icon = CONFIG.buildings[tile.building.type].icon;
    }
  } else if (tile.crop) {
    const crop = CONFIG.crops[tile.crop.type];
    const now = gameNow();
    if (isRipe(tile, now)) {
      icon = crop.ripeIcon;
    } else {
      // Three growth stages: sprout, then growing, then ripe.
      const progress = (now - tile.crop.plantedAt) / crop.growTimeMs;
      icon = progress < 0.5 ? crop.seedlingIcon : (crop.growingIcon || crop.seedlingIcon);
      timer = formatTime(crop.growTimeMs - (now - tile.crop.plantedAt));
    }
  }
  if (!tile.building || tile.building.type !== 'butcher') el.classList.remove('working');
  el.classList.toggle('incubating', !!tile.incubate);
  el.classList.toggle('hungry', !!tile.pet && !!tile.hungry);   // "I need food" bubble
  el.classList.toggle('runaway', !!tile.pet && isRunningAway(tile));   // "I'm running away!" bubble
  el.classList.toggle('baby', baby);
  el.classList.toggle('pen-empty', penEmpty);
  // Something here can be picked up and dragged. On phones the other tiles
  // let a sideways swipe scroll the field instead (see style.css).
  el.classList.toggle('grab', !!(tile.product || tile.output ||
    (tile.animal && isGrown(tile)) || (tile.crop && !tile.building && isRipe(tile))));
  // Scene sprites (assets/scene/) are drawn taller than the tile,
  // rooted at the tile's bottom edge. Depth comes from the field's
  // perspective tilt in CSS, so no per-row scaling is needed here.
  // Flat icons stay centred as before.
  el.classList.toggle('scene', icon.includes('scene/'));
  el.classList.toggle('has-icon', !!icon);
  el.classList.toggle('crop', !!tile.crop && !tile.building);
  el.classList.toggle('alt', (tile.col + tile.row) % 2 === 1);   // lawn checker
  // Only touch the DOM when something changed.
  const iconEl = el.children[0], timerEl = el.children[1];
  if (iconEl.dataset.icon !== icon) { iconEl.dataset.icon = icon; setIcon(iconEl, icon); }
  if (timerEl.textContent !== timer) timerEl.textContent = timer;
}

// Milliseconds → "9:05" or "1:02:03" (rounded up, so it never shows 0:00 early).
function formatTime(ms) {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = String(total % 60).padStart(2, '0');
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`;
}

function renderMarket() {
  const list = $('market-items');
  list.innerHTML = '';
  goodsList().forEach(([id, g]) => {
    const dir = state.market.change[id];
    const arrow = dir > 0 ? '<span class="arrow up">↑</span>'
                : dir < 0 ? '<span class="arrow down">↓</span>'
                : '<span class="arrow">–</span>';
    const price = state.market.prices[id];
    // Compare with the usual price, so players can tell a good moment to sell.
    const tag = price >= g.basePrice * 1.1 ? '<span class="tag high">HIGH</span>'
              : price <= g.basePrice * 0.9 ? '<span class="tag low">LOW</span>' : '';
    const row = document.createElement('div');
    row.className = 'market-row';
    row.dataset.goods = id;
    row.innerHTML = `
      <span class="icon">${iconHtml(g.icon, g.name)}</span>
      <div class="info">
        <div class="name">${g.name}${tag}</div>
        <div class="avg">Usually ${coinHtml()} ${g.basePrice}</div>
      </div>
      <span class="price">${coinHtml()} ${price}</span>
      ${arrow}`;
    list.appendChild(row);
  });
  renderMarketTimer();
}

// "New prices in 0:21"
function renderMarketTimer() {
  const left = state.market.lastUpdate + CONFIG.market.priceUpdateMs - gameNow();
  const text = formatTime(left);
  if ($('market-timer').textContent !== text) $('market-timer').textContent = text;
}

/* ---------- Market drop zone feedback ---------- */
// While a sellable thing (goodsId) is dragged: the Market invites the drop;
// over the Market it says what you'll get. goodsId = null ends it.
function setMarketHover(goodsId, over) {
  const win = $('market-window');
  win.classList.toggle('armed', !!goodsId);
  win.classList.toggle('drop-target', !!goodsId && over);
  document.querySelectorAll('#market-items .market-row').forEach(r =>
    r.classList.toggle('active', !!goodsId && r.dataset.goods === goodsId));
  if (win.classList.contains('sold')) return;   // let the "Sold!" message show
  const g = goodsId && goodsInfo(goodsId);
  setIcon($('sell-zone-icon'), g ? g.icon : ICONS.basket);
  $('sell-zone-main').innerHTML = !g ? 'Drag goods here to sell'
    : over ? `Let go to sell for ${coinHtml()} ${state.market.prices[goodsId]}` : `Drop ${g.name} here to sell`;
  $('sell-zone-sub').innerHTML = g ? `Today's price: ${coinHtml()} ${state.market.prices[goodsId]}` : 'From your field or Storage';
}

// Brief "Sold!" message in the drop zone.
let soldTimer = null;
function flashMarketSale(goodsId, price, count = 1) {
  const win = $('market-window');
  win.classList.add('sold');
  setIcon($('sell-zone-icon'), ICONS.coin);
  $('sell-zone-main').innerHTML = `Sold ${count > 1 ? count + ' ' : ''}${goodsInfo(goodsId).name} for ${coinHtml()} ${price}!`;
  $('sell-zone-sub').textContent = 'Drag more goods here to sell';
  clearTimeout(soldTimer);
  soldTimer = setTimeout(() => { win.classList.remove('sold'); setMarketHover(null, false); }, 1200);
}

function renderShop() {
  const list = $('shop-items');
  list.innerHTML = '';
  Object.entries(CONFIG.crops).forEach(([id, crop]) => {
    list.appendChild(makeSlot(crop.icon, crop.seedName, `${coinHtml()} ${crop.seedPrice}`, { crop: id }));
  });

  Object.entries(CONFIG.animals).forEach(([id, a]) => {
    list.appendChild(makeSlot(a.icon, a.name, `${coinHtml()} ${a.price}`, { animal: id }));
  });

  // Non-seed items: data-item is the CONFIG key.
  ['fertilizer', 'newLand', 'petEgg'].forEach(key => {
    const f = CONFIG[key];
    list.appendChild(makeSlot(f.icon, f.name, `${coinHtml()} ${f.price}`, { item: key }));
  });

  // Goods (Wool, Meat): data-buy is the goods id.
  Object.entries(CONFIG.shopGoods).forEach(([id, price]) => {
    const g = goodsInfo(id);
    if (g) list.appendChild(makeSlot(g.icon, g.name, `${coinHtml()} ${price}`, { buy: id }));
  });
  fillEmptySlots(list);
}

function renderBuild() {
  const list = $('build-items');
  list.innerHTML = '';
  Object.entries(CONFIG.buildings).forEach(([id, b]) => {
    const item = makeSlot(b.icon, b.name, `${coinHtml()} ${b.cost}`, { building: id });
    item.title = `${b.name} · ${b.size} tile${b.size > 1 ? 's' : ''}`;
    if (b.size > 1) item.insertAdjacentHTML('afterbegin', `<span class="count">${b.size}▦</span>`);
    list.appendChild(item);
  });
  fillEmptySlots(list);
}

function renderStorage() {
  const list = $('storage-items');
  list.innerHTML = '';
  // One slot per stack: 23 corn with stackSize 10 → slots of 10, 10, 3.
  storageStacks().forEach(([id, count]) => {
    const g = itemInfo(id);
    const row = document.createElement('div');
    row.className = 'shop-item storage-row';
    row.dataset.goods = id;
    row.title = g.name;
    row.innerHTML = `
      <span class="count">${count}</span>
      <span class="icon">${iconHtml(g.icon, g.name)}</span>
      <span class="name">${g.name}</span>`;
    list.appendChild(row);
  });
  // Usable empty slots, then locked (grey) ones up to a full row of 4.
  const cap = storageCapacity();
  for (let n = list.children.length; n < cap; n++) {
    const slot = document.createElement('div');
    slot.className = 'slot-empty';
    list.appendChild(slot);
  }
  const shown = Math.max(CONFIG.storage.minShownSlots, Math.ceil(list.children.length / 4) * 4);
  for (let n = list.children.length; n < shown; n++) {
    const slot = document.createElement('div');
    slot.className = 'slot-locked';
    slot.innerHTML = iconHtml(ICONS.lock, 'Locked');
    slot.title = `Build a Warehouse to unlock ${CONFIG.storage.slotsPerWarehouse} more slots`;
    list.appendChild(slot);
  }
  const used = storageSlotsUsed();
  $('storage-hint').innerHTML = cap === 0
    ? `Build a ${iconHtml(CONFIG.buildings.warehouse.icon, 'Warehouse')} Warehouse to use Storage!`
    : `${used} / ${cap} slots used · each Warehouse adds ${CONFIG.storage.slotsPerWarehouse}<br>Drag things out to use them, or onto Market to sell!`;
}

// Pad a slot grid with empty slots so it always shows at least 4 x 5 = 20.
const MIN_SLOTS = 20;
function fillEmptySlots(list) {
  for (let n = list.children.length; n < MIN_SLOTS; n++) {
    const slot = document.createElement('div');
    slot.className = 'slot-empty';
    list.appendChild(slot);
  }
}

// One slot in the Shop / Build grid.
function makeSlot(icon, name, price, data) {
  const item = document.createElement('div');
  item.className = 'shop-item';
  Object.assign(item.dataset, data);
  item.title = name;
  item.innerHTML = `
    <span class="icon">${iconHtml(icon, name)}</span>
    <span class="name">${name}</span>
    <span class="price">${price}</span>`;
  return item;
}

function renderToolbar() {
  const bar = $('toolbar');
  bar.innerHTML = '';
  // Shop and Build have no window any more: their items are cards in the top bar.
  CONFIG.tools.filter(t => t.id !== 'shop' && t.id !== 'build').forEach(t => {
    const btn = document.createElement('button');
    btn.className = 'tool-btn';
    btn.dataset.tool = t.id;
    btn.title = t.label;
    btn.disabled = !state.tools[t.id];
    btn.innerHTML = `<span class="icon">${iconHtml(t.icon, t.label)}</span><span class="label">${t.label}</span>`;
    bar.appendChild(btn);
  });
  if (typeof syncToolbar === 'function') syncToolbar();
}

function renderAll() {
  renderCoins();
  renderField();
  renderToolbar();
  renderShop();
  renderMarket();
  renderBuild();
  renderStorage();
  renderPets();
  renderMessages();
}

/* ---------- Toast ---------- */
let toastTimer = null;
function showToast(text) {
  const t = $('toast');
  t.innerHTML = iconsIn(text);
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 1500);
}


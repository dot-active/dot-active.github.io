/* =========================================================
   INPUT
   ========================================================= */
function onToolClick(toolId) {
  if (!state.tools[toolId]) return;
  if (toolId === 'shop') toggleWindow($('shop-window'), 'right');
  if (toolId === 'market') toggleWindow($('market-window'), 'left');
  if (toolId === 'build') toggleWindow($('build-window'), 'right', 330);
  if (toolId === 'storage') toggleWindow($('storage-window'), 'left', 280);
  if (toolId === 'pets') toggleWindow($('pets-window'), 'right', 120);
}

function setupInput() {
  // Shop window: drag by title, close button, drag seeds out of it.
  const shop = $('shop-window');
  makeWindowDraggable(shop);
  $('shop-close').addEventListener('click', () => closeWindow(shop));
  $('shop-items').addEventListener('pointerdown', e => {
    const item = e.target.closest('.shop-item');
    if (item) onSlotPointerDown($('shop-items'), item, e, startShopDrag);
  });
  function startShopDrag(item, e) {
    if (item.dataset.crop) startSeedDrag(item, e);
    else if (item.dataset.animal) {
      const type = item.dataset.animal;
      startTileItemDrag(item, e, CONFIG.animals[type].icon,
        i => canPlaceAnimal(type, i), i => placeAnimal(type, i));
    }
    else if (item.dataset.item === 'fertilizer')
      startTileItemDrag(item, e, CONFIG.fertilizer.icon, canFertilize, useFertilizer);
    else if (item.dataset.item === 'newLand')
      startTileItemDrag(item, e, CONFIG.newLand.icon, canUnlockLand, unlockLand);
    else if (item.dataset.item === 'petEgg')
      startEggDrag(item, e);
    else if (item.dataset.buy)
      startBuyGoodsDrag(item, e);
  }

  // Market window: drag by title, close button.
  const market = $('market-window');
  makeWindowDraggable(market);
  $('market-close').addEventListener('click', () => closeWindow(market));

  // Build window: drag by title, close button, drag buildings out of it.
  const build = $('build-window');
  makeWindowDraggable(build);
  $('build-close').addEventListener('click', () => closeWindow(build));
  $('build-items').addEventListener('pointerdown', e => {
    const item = e.target.closest('.shop-item');
    if (item) onSlotPointerDown($('build-items'), item, e, startBuildDrag);
  });

  // Storage window: drag by title, close button, drag goods out to the Market.
  const storage = $('storage-window');
  makeWindowDraggable(storage);
  $('storage-close').addEventListener('click', () => closeWindow(storage));
  $('storage-items').addEventListener('pointerdown', e => {
    const row = e.target.closest('.storage-row');
    if (row) onSlotPointerDown($('storage-items'), row, e, startStorageDrag);
  });

  // Field: tap a tile for its menu; drag ripe crops (to the Market or Storage)
  // and big animals / pen products (to Storage).
  $('field').addEventListener('pointerdown', onFieldPointerDown);
  // The field scrolls sideways on phones: the tile menu would be left behind.
  document.querySelector('main').addEventListener('scroll', closeTileMenu, { passive: true });

  // Tile menu: buttons; a press anywhere else closes it.
  $('tile-menu').addEventListener('click', onTileMenuClick);
  document.addEventListener('pointerdown', e => {
    if (!e.target.closest('#tile-menu') && !e.target.closest('#field .tile')) closeTileMenu();
  }, true);
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeTileMenu(); });

  // Pets window: drag by title, close button, rename a pet; hatch card button.
  const pets = $('pets-window');
  makeWindowDraggable(pets);
  $('pets-close').addEventListener('click', () => closeWindow(pets));
  $('pets-list').addEventListener('click', e => {
    const btn = e.target.closest('.pet-rename');
    if (btn) renamePet(btn.dataset.pet);
  });
  $('hatch-ok').addEventListener('click', closeHatchCard);

  // Messages: header button opens the window (and marks everything read);
  // "Watch fight" replays a recorded fight.
  const msgs = $('msg-window');
  makeWindowDraggable(msgs);
  $('msg-btn').addEventListener('click', () => { if (toggleWindow(msgs, 'right', 70)) markMessagesRead(); });
  $('msg-close').addEventListener('click', () => closeWindow(msgs));
  $('msg-list').addEventListener('click', e => {
    const btn = e.target.closest('.watch-fight');
    if (btn) playFight(btn.dataset.msg);
  });
  $('fight-replay').addEventListener('click', () => replayFight());
  $('fight-close').addEventListener('click', closeFight);   // shows the next one, if several hatched

  window.addEventListener('resize', () => {
    closeTileMenu();
    [shop, market, build, storage, pets, msgs].forEach(win => {
      if (win.classList.contains('open')) placeWindow(win, win.offsetLeft, win.offsetTop);
    });
  });

  // Footer buttons (pointer events work for mouse and touch).
  $('toolbar').addEventListener('pointerup', e => {
    const btn = e.target.closest('.tool-btn');
    if (btn && !btn.disabled) onToolClick(btn.dataset.tool);
  });

  // Debug fast mode.
  document.addEventListener('keydown', e => {
    if (e.key.toLowerCase() === CONFIG.debugKey) toggleDebug();
  });

  // Save when the page is hidden or closed.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { gameNow(); saveGame(); }
  });
  window.addEventListener('pagehide', () => { gameNow(); saveGame(); });
}

/* =========================================================
   START
   ========================================================= */
function init() {
  state = loadGame() || newGameState();
  migratePens();
  renderAll();
  setupInput();
  tick();
  saveGame();
  setInterval(tick, CONFIG.tickMs);
  setInterval(() => { gameNow(); saveGame(); }, CONFIG.saveEveryMs);
  showFieldStart();
  window.addEventListener('resize', showFieldStart);
}

// When the scene is wider than the window (phones), start with the
// land you own centred on screen (or as much of it as fits).
function showFieldStart() {
  const main = document.querySelector('main');
  if (main.scrollWidth <= main.clientWidth) return;
  const tiles = [...$('field').children].filter((el, i) => state.tiles[i].unlocked);
  if (!tiles.length) return;
  const rects = tiles.map(el => el.getBoundingClientRect());
  const left = Math.min(...rects.map(r => r.left)), right = Math.max(...rects.map(r => r.right));
  const mainLeft = main.getBoundingClientRect().left;
  main.scrollLeft += (left + right) / 2 - mainLeft - main.clientWidth / 2;
}

init();

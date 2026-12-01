/* =========================================================
   RATS — every day 1-3 rats sneak in to steal. Pets at home
   may spot one and fight it. Every visit leaves a message,
   with a fight you can replay.
   ========================================================= */
const DAY_MS = 24 * 60 * 60 * 1000;

// Local calendar day of a (game) time, and when that day starts.
const tzOffsetMs = () => new Date().getTimezoneOffset() * 60 * 1000;
const dayOf = t => Math.floor((t - tzOffsetMs()) / DAY_MS);
const dayStart = d => d * DAY_MS + tzOffsetMs();

/* ---------- Planning the visits ---------- */
// Runs every tick: plan the rats for each new day, then run any that are due.
function updateRats(now) {
  const r = state.rats, cfg = CONFIG.rats;
  const today = dayOf(now);
  if (r.day == null) {
    // New game (or a save from before rats): the first rats come tomorrow.
    r.day = today;
    r.times = [];
    saveGame();
    return;
  }
  if (r.day < today) {
    // Plan each new day — but after a long break only the last few days count.
    for (let d = Math.max(r.day + 1, today - cfg.catchUpDays); d <= today; d++) {
      const n = cfg.perDayMin + Math.floor(Math.random() * (cfg.perDayMax - cfg.perDayMin + 1));
      for (let k = 0; k < n; k++) r.times.push(dayStart(d) + Math.random() * DAY_MS);
    }
    r.times.sort((a, b) => a - b);
    r.day = today;
    saveGame();
  }
  let came = 0;
  while (r.times.length && r.times[0] <= now) {
    ratVisit(r.times.shift());
    came++;
  }
  if (came) {
    state.tiles.forEach((t, i) => renderTile(i));
    renderStorage();
    renderPets();
    renderMessages();
    showToast(`${cfg.icon} ${came > 1 ? came + ' rats' : 'A rat'} came! See ${ICONS.mail} Messages`);
    saveGame();
  }
}

/* ---------- A rat ---------- */
// More opened land → more stat points (half spread evenly, half at random).
function makeRat() {
  const cfg = CONFIG.rats, a = CONFIG.startArea;
  const opened = state.tiles.filter(t => t.unlocked).length;
  const extra = Math.max(0, opened - a.width * a.height);
  const total = Math.round(cfg.statsBase + cfg.statsPerTile * extra);
  const ids = CONFIG.pets.stats.map(s => s.id);
  const each = Math.floor(total / 2 / ids.length);
  const stats = {};
  ids.forEach(id => { stats[id] = each; });
  for (let n = each * ids.length; n < total; n++) stats[ids[Math.floor(Math.random() * ids.length)]] += 1;
  return { name: cfg.name, icon: cfg.icon, stats, total };
}

/* ---------- One visit ---------- */
function ratVisit(at) {
  const rat = makeRat();
  const lines = [];
  lines.push(`Stats ${statLine(rat.stats)} (total ${rat.total})`);

  // Pets at home take turns trying to spot it (guard Agility vs rat Agility).
  const guards = [];
  state.tiles.forEach(t => { const p = t.pet && petById(t.pet); if (p) guards.push(p); });
  guards.sort(() => Math.random() - 0.5);
  const spotter = guards.find(p => Math.random() < caughtChance(rat.stats.agi, p.stats.agi));

  let fight = null, stopped = false;
  if (!guards.length) {
    lines.push('No pet was home to guard the farm.');
  } else if (!spotter) {
    lines.push(`${ICONS.eyes} Nobody spotted it${guards.length > 1 ? ` (${guards.length} pets on guard)` : ''}.`);
  } else {
    fight = simulateBattle(petFighter(spotter), ratFighter(rat));
    stopped = fight.winner === 0;
    lines.push(`${ICONS.eyes} ${escapeHtml(spotter.name)} spotted it! ${ICONS.swords} ${stopped
      ? `${escapeHtml(spotter.name)} won — the rat ran away.`
      : `${escapeHtml(spotter.name)} lost the fight…`}`);
  }

  let title;
  if (stopped) {
    title = 'A rat was chased away';
  } else {
    // Toughness = how many grabs, Luck = chance each grab works.
    const life = petLifeStats(rat);
    const taken = {};
    let tries = 0, found = true;
    for (let k = 0; k < life.stealsPerDay; k++) {
      tries++;
      if (Math.random() >= life.stealSuccess) continue;
      const got = stealOne();
      if (!got) { found = false; break; }
      const key = `${got.icon} ${got.name}`;
      taken[key] = (taken[key] || 0) + 1;
    }
    const list = Object.entries(taken).map(([k, n]) => n > 1 ? `${k} ×${n}` : k);
    if (list.length) {
      title = 'A rat stole from you!';
      lines.push(`Stole: <b>${iconsIn(list.join(', '))}</b>`);
    } else {
      title = 'A rat came, but took nothing';
      lines.push(found ? `It tried ${tries} time${tries > 1 ? 's' : ''} but got nothing.` : 'There was nothing it could take.');
    }
  }
  addMessage({ at, icon: CONFIG.rats.icon, title, lines, fight });
}

const statLine = s => CONFIG.pets.stats.map(st => `${iconHtml(st.icon, st.name)}${s[st.id]}`).join(' ');

/* ---------- What a rat can take ---------- */
// Everything except grown livestock: Storage, crops, baby animals, pen
// products, Butcher meat, pet food, eggs. Takes one; returns { icon, name } or null.
function stealOne() {
  const options = [];   // [weight, take()]
  Object.entries(state.storage).forEach(([id, n]) => {
    const info = itemInfo(id);
    if (n > 0 && info) options.push([n, () => {
      state.storage[id] -= 1;
      if (state.storage[id] <= 0) delete state.storage[id];
      return info;
    }]);
  });
  state.tiles.forEach((t, i) => {
    if (t.crop && !t.building) options.push([1, () => {
      const c = CONFIG.crops[t.crop.type], ripe = isRipe(t);
      t.crop = null;
      return { icon: ripe ? c.ripeIcon : c.seedlingIcon, name: ripe ? c.name : `${c.name} (growing)` };
    }]);
    if (t.animal && !isGrown(t)) options.push([1, () => {
      const a = CONFIG.animals[t.animal.type];
      t.animal = null;
      return { icon: a.icon, name: a.name };
    }]);
    if (t.product) options.push([1, () => {
      const info = itemInfo(t.product);
      takeProduct(i);
      return info;
    }]);
    if (t.output) options.push([1, () => {
      const info = goodsInfo(t.output.id);
      if (--t.output.count <= 0) t.output = null;
      return info;
    }]);
    if (t.food && t.pet) options.push([1, () => {
      const info = goodsInfo(t.food.id);
      if (--t.food.count <= 0) t.food = null;
      return info;
    }]);
    if (t.egg) options.push([1, () => {
      t.egg = false;
      t.incubate = null;
      return { icon: CONFIG.petEgg.icon, name: CONFIG.petEgg.name };
    }]);
  });
  const total = options.reduce((s, [w]) => s + w, 0);
  if (!total) return null;
  let r = Math.random() * total;
  for (const [w, take] of options) { if ((r -= w) < 0) return take(); }
  return options[options.length - 1][1]();
}

/* ---------- Fights (action gauge + turns) ---------- */
const petFighter = p => ({ name: p.name, icon: CONFIG.pets.species[p.species].icon, species: p.species, stats: p.stats });
const ratFighter = r => ({ name: r.name, icon: r.icon, stats: r.stats });

// Each beat both gauges fill by Speed; a full gauge = one attack.
// Returns everything needed to replay it: fighters, starting gauges, events, winner.
function simulateBattle(a, b) {
  const c = CONFIG.pets.combat, full = c.gaugeFull;
  const fs = [a, b].map(f => ({ ...f, ...petCombatStats(f) }));
  const hp = fs.map(f => f.hp);
  const g0 = fs.map(() => Math.random() * full * 0.2);
  const g = g0.slice();
  const events = [];
  for (let beat = 1; beat < 5000; beat++) {
    g[0] += fs[0].speed;
    g[1] += fs[1].speed;
    for (const by of (g[0] >= g[1] ? [0, 1] : [1, 0])) {
      if (g[by] < full) continue;
      g[by] -= full;
      const to = 1 - by;
      const crit = Math.random() < fs[by].crit;
      let dmg = fs[by].attack * (1 - fs[to].defense) * (1 - c.damageSpread + Math.random() * 2 * c.damageSpread);
      if (crit) dmg *= c.critDamage;
      dmg = Math.max(1, Math.round(dmg));
      hp[to] = Math.max(0, hp[to] - dmg);
      events.push({ beat, by, dmg, crit, hp: hp.slice() });
      if (hp[to] === 0) {
        return {
          fighters: fs.map(f => ({ name: f.name, icon: f.icon, species: f.species || null,
                                   maxHp: Math.round(f.hp), speed: f.speed })),
          g0, events, winner: by,
        };
      }
    }
  }
  return null;   // never happens: someone always wins
}

/* ---------- Messages ---------- */
function addMessage({ at, icon, title, lines, fight }) {
  state.messages.unshift({
    id: 'm' + Math.round(at).toString(36) + Math.random().toString(36).slice(2, 6),
    at, icon, title, lines, fight: fight || null, read: false,
  });
  state.messages.length = Math.min(state.messages.length, CONFIG.rats.maxMessages);
}

function markMessagesRead() {
  state.messages.forEach(m => { m.read = true; });
  renderMessages();
  saveGame();
}

function formatWhen(t) {
  return new Date(t).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
}

function renderMessages() {
  const unread = state.messages.filter(m => !m.read).length;
  $('msg-badge').textContent = unread > 9 ? '9+' : unread || '';
  $('msg-list').innerHTML = state.messages.length === 0
    ? `<div class="msg-empty">No messages yet.<br>If a rat ${iconHtml(CONFIG.rats.icon, 'rat')} visits, you'll hear about it here.</div>`
    : state.messages.map(m => `
      <div class="msg${m.read ? '' : ' unread'}">
        <div class="msg-head"><span class="msg-icon">${iconHtml(m.icon)}</span>
          <div><div class="msg-title">${m.title}</div><div class="msg-time">${formatWhen(m.at)}</div></div></div>
        ${m.lines.map(l => `<div class="msg-line">${iconsIn(l)}</div>`).join('')}
        ${m.fight ? `<button class="watch-fight" data-msg="${m.id}">▶ Watch fight</button>` : ''}
      </div>`).join('');
}

/* ---------- Fight replay ---------- */
let fightTimer = null, fightShown = null;
const FIGHT_BEAT_MS = 45;   // one gauge "beat" on screen

function playFight(msgId) {
  const m = state.messages.find(x => x.id === msgId);
  if (!m || !m.fight) return;
  fightShown = m.fight;
  $('fight-overlay').classList.add('open');
  replayFight();
}

function closeFight() {
  clearInterval(fightTimer);
  $('fight-overlay').classList.remove('open');
}

function replayFight() {
  const f = fightShown;
  if (!f) return;
  clearInterval(fightTimer);
  const full = CONFIG.pets.combat.gaugeFull;
  const el = [0, 1].map(i => $('fighter-' + i));
  f.fighters.forEach((ft, i) => {
    el[i].querySelector('.fighter-art').innerHTML = ft.species ? petArtHtml(ft.species) : `<span class="pet-art"><span class="pet-base">${iconHtml(ft.icon)}</span></span>`;
    el[i].querySelector('.fighter-name').textContent = ft.name;
    el[i].classList.remove('won', 'lost');
  });
  $('fight-title').innerHTML = `${iconHtml(ICONS.swords)} ${escapeHtml(f.fighters[0].name)} vs ${escapeHtml(f.fighters[1].name)}`;
  $('fight-log').innerHTML = '';
  const hp = f.fighters.map(ft => ft.maxHp), g = f.g0.slice();
  const show = () => el.forEach((e, i) => {
    e.querySelector('.hp span').style.width = `${hp[i] / f.fighters[i].maxHp * 100}%`;
    e.querySelector('.hp-label').innerHTML = `${iconHtml(ICONS.vitality)} ${Math.round(hp[i])} / ${f.fighters[i].maxHp}`;
    e.querySelector('.gauge span').style.width = `${Math.min(1, g[i] / full) * 100}%`;
  });
  show();
  let beat = 0, next = 0;
  fightTimer = setInterval(() => {
    beat++;
    g[0] += f.fighters[0].speed;
    g[1] += f.fighters[1].speed;
    while (next < f.events.length && f.events[next].beat === beat) {
      const ev = f.events[next++];
      g[ev.by] -= full;
      hp[0] = ev.hp[0]; hp[1] = ev.hp[1];
      animateHit(el[ev.by], el[1 - ev.by], ev);
      logFight(`${escapeHtml(f.fighters[ev.by].name)} hits for <b>${ev.dmg}</b>${ev.crit ? ` <span class="crit">${ICONS.crit} CRIT!</span>` : ''}`);
    }
    show();
    if (next >= f.events.length) {
      clearInterval(fightTimer);
      el[f.winner].classList.add('won');
      el[1 - f.winner].classList.add('lost');
      logFight(`${ICONS.trophy} <b>${escapeHtml(f.fighters[f.winner].name)} wins!</b>`);
    }
  }, FIGHT_BEAT_MS);
}

function animateHit(attacker, target, ev) {
  attacker.classList.remove('attack'); target.classList.remove('hit');
  void attacker.offsetWidth;                      // restart the CSS animations
  attacker.classList.add('attack'); target.classList.add('hit');
  const pop = document.createElement('div');
  pop.className = 'dmg-pop' + (ev.crit ? ' crit' : '');
  pop.textContent = `-${ev.dmg}${ev.crit ? '!' : ''}`;
  target.querySelector('.fighter-art').appendChild(pop);
  setTimeout(() => pop.remove(), 800);
}

function logFight(html) {
  const log = $('fight-log');
  log.insertAdjacentHTML('beforeend', `<div>${iconsIn(html)}</div>`);
  log.scrollTop = log.scrollHeight;
}

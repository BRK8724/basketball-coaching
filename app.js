const { allOpponents, freshFrame, markerRadius, nearMark, nearPlayer, opponentBit, opponentMask,
  paintCourt, snapMark, toCourtPoint } = CourtlineCourt;
const { league, makeLeagueRotation, openingLineupsValid, positions, totalMinutes } = CourtlineRotation;
const { categories, categoryLabel, makeLink } = CourtlinePlayShare;

const main = document.querySelector('#main');
const dialog = document.querySelector('#dialog');
const storageKey = 'courtline-v1';
const uid = () => crypto.randomUUID();
const escape = (value) => String(value ?? '').replace(/[&<>"']/g, char =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
const shell = document.querySelector('.app');
const menuToggle = document.querySelector('.site-menu-toggle');
const siteNav = document.querySelector('#site-nav');
const currentPage = () => ['home', 'board', 'roster', 'rotation', 'stats', 'practice', 'progress', 'ratings']
  .find(name => location.hash === '#' + name) || 'home';
const point = (x, y) => ({ x, y });

function defaultOpening(roster) {
  const defaults = new Map(CourtlineStatsData.roster.map(player => [player.number, player.id]));
  const available = new Set(roster.map(player => player.id));
  return CourtlineStatsData.openingNumbers.map(numbers =>
    numbers.map(number => available.has(defaults.get(number)) ? defaults.get(number) : ''));
}

function initialState() {
  const roster = structuredClone(CourtlineStatsData.roster);
  const frame = freshFrame();
  frame.marks = [
    { kind: 'run', points: [point(.48,.80), point(.41,.73), point(.37,.62), point(.38,.51), point(.43,.43)] },
    { kind: 'pass', points: [point(.55,.81), point(.62,.75), point(.69,.68), point(.75,.62)] },
    { kind: 'screen', points: [point(.29,.35), point(.32,.42), point(.35,.49)] },
  ];
  const second = structuredClone(frame);
  Object.assign(second.players[0], point(.43,.43));
  Object.assign(second.players[3], point(.35,.49));
  second.marks = [{ kind: 'run', points: [point(.77,.57), point(.70,.47), point(.65,.37)] }];
  const plays = [
    { id: uid(), name: 'Хоёр талын заслон', category: 'offense', mode: 'half', frames: [frame, second] },
    { id: uid(), name: 'Бүсийн хамгаалалт 2–3', category: 'defense', mode: 'half', frames: [{ ...freshFrame(), defense: true }] },
  ];
  plays[1].frames[0].players.filter(player => player.team).forEach((player, index) => {
    Object.assign(player, [point(.43,.54), point(.57,.54), point(.34,.35), point(.50,.33), point(.66,.35)][index]);
  });
  const settings = { ...league, shiftLength: 2 };
  const openingLineups = defaultOpening(roster);
  const segments = makeLeagueRotation(roster, settings.shiftLength, openingLineups);
  return { roster, plays, activePlay: plays[0].id, settings, openingLineups, segments, rosterVersion: 3 };
}

function migrateRoster(saved) {
  const roster = structuredClone(CourtlineStatsData.roster);
  const shiftLength = Math.min(league.periodLength, Math.max(1, saved.settings?.shiftLength || 2));
  const settings = { ...league, shiftLength };
  const openingLineups = defaultOpening(roster);
  const segments = makeLeagueRotation(roster, shiftLength, openingLineups);
  return { ...saved, roster, settings, openingLineups, segments, rosterVersion: 3 };
}

function removeFormerPlayers(saved) {
  const removed = new Set(['expanse-bilegt', 'expanse-togoo']);
  const roster = saved.roster.filter(player => !removed.has(player.id));
  const openingLineups = saved.openingLineups.map(lineup => lineup.map(id => removed.has(id) ? '' : id));
  let segments = saved.segments;
  if (segments.some(segment => segment.lineup.some(id => removed.has(id)))) {
    segments = openingLineupsValid(roster, openingLineups)
      ? makeLeagueRotation(roster, saved.settings.shiftLength, openingLineups) : [];
  }
  return { ...saved, roster, openingLineups, segments, rosterVersion: 3 };
}

function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (saved?.rosterVersion === 3) return saved;
    if (saved?.rosterVersion === 2) return removeFormerPlayers(saved);
    if (saved) return migrateRoster(saved);
  } catch { /* Start with the Expanse roster if storage is unavailable. */ }
  return initialState();
}

let state = loadState();
let frameIndex = 0;
let tool = 'move';
let history = [];
let future = [];
let pending;
let draft;
let pointerId;
let resizeObserver;
let playback;
let statusMessage = '';
let libraryCategory = '';
let librarySearch = '';

function save() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(state));
    statusMessage = 'Төхөөрөмжид хадгалсан';
  } catch {
    statusMessage = 'Хадгалах сан боломжгүй байна';
  }
  const status = document.querySelector('#save-state');
  if (status) status.textContent = statusMessage;
}
save();

const play = () => state.plays.find(item => item.id === state.activePlay) || state.plays[0];
const frame = () => play().frames[frameIndex];
const repaint = () => {
  const canvas = document.querySelector('#court');
  if (canvas) paintCourt(canvas, play().mode, frame(), draft?.moved ? draft : null, pending);
};

const toolHints = {
  move: 'Тоглогчийг чирэх эсвэл дараад очих газрыг товш.',
  run: 'Cut-ийн эхлэл, төгсгөлийг товш эсвэл замыг чирж зур.',
  pass: 'Чирэх эсвэл хоёр тоглогчийг товш.',
  screen: 'Чирэх эсвэл эхлэл, Screen тавих газрыг товш.',
  erase: 'Арилгах шугамаа товш.',
};

function clearHistory() {
  history = [];
  future = [];
}

function updateBoard() {
  const active = play();
  const name = document.querySelector('#play-name');
  if (name !== document.activeElement) name.value = active.name;
  document.querySelector('#save-state').textContent = statusMessage;
  const category = document.querySelector('#play-category');
  category.value = Object.hasOwn(categories, active.category) ? active.category : 'uncategorized';
  updatePlayLibrary();
  const steps = document.querySelector('#steps');
  const scroll = steps.scrollLeft;
  steps.innerHTML = active.frames.map((_, index) => `
    <div class="step-wrap"><button class="step" data-step="${index}" aria-pressed="${index === frameIndex}" aria-label="${index + 1}-р үе шат">${index + 1}</button>
    ${active.frames.length > 1 && index === frameIndex ? `<button class="step-remove" aria-label="${index + 1}-р үе шат устгах" data-remove-step="${index}">×</button>` : ''}</div>`).join('');
  steps.scrollLeft = scroll;
  const activeStep = steps.querySelector('[aria-pressed="true"]').getBoundingClientRect();
  const strip = steps.getBoundingClientRect();
  if (activeStep.right > strip.right) steps.scrollLeft += activeStep.right - strip.right;
  if (activeStep.left < strip.left) steps.scrollLeft -= strip.left - activeStep.left;
  document.querySelectorAll('[data-mode]').forEach(button => button.setAttribute('aria-pressed', button.dataset.mode === active.mode));
  document.querySelectorAll('[data-tool]').forEach(button => button.setAttribute('aria-pressed', button.dataset.tool === tool));
  const mask = opponentMask(frame());
  document.querySelectorAll('[data-opponent]').forEach(button =>
    button.setAttribute('aria-pressed', Boolean(mask & opponentBit(Number(button.dataset.opponent)))));
  document.querySelector('[data-action="opponents-all"]').setAttribute('aria-pressed', mask === allOpponents);
  document.querySelector('[data-action="undo"]').disabled = !history.length;
  document.querySelector('[data-action="redo"]').disabled = !future.length;
  document.querySelector('[data-action="cancel-drawing"]').hidden = !pending;
  document.querySelector('[data-action="clear"]').hidden = Boolean(pending) || !frame().marks.length;
  const sequence = document.querySelector('[data-action="play-sequence"]');
  sequence.disabled = active.frames.length < 2;
  sequence.textContent = playback ? 'Ⅱ Зогсоох' : '▷ Үзэх';
  const canvas = document.querySelector('#court');
  canvas.dataset.tool = tool;
  canvas.dataset.mode = active.mode;
  document.querySelector('#court-hint').textContent = pending
    ? pending.playerId ? 'Очих газрыг товш.' : 'Төгсгөлийг товш.'
    : toolHints[tool];
  repaint();
}

function updatePlayLibrary() {
  const active = play();
  const query = librarySearch.trim().toLocaleLowerCase('mn');
  const visible = state.plays.filter(item => {
    const category = Object.hasOwn(categories, item.category) ? item.category : 'uncategorized';
    return (!libraryCategory || category === libraryCategory)
      && (item.name || 'Нэргүй хувилбар').toLocaleLowerCase('mn').includes(query);
  });
  document.querySelector('#play-count').textContent = visible.length;
  document.querySelector('#plays').innerHTML = visible.map(item => `
    <button class="play-item" data-play="${item.id}" aria-pressed="${item.id === active.id}">
      <span class="play-icon" aria-hidden="true">⌗</span><span class="play-item-text">
      <strong>${escape(item.name || 'Нэргүй хувилбар')}</strong>
      <small>${categoryLabel(item.category)} · ${item.frames.length} үе шат</small></span>
    </button>`).join('') || '<p class="library-empty">Тохирох тактик олдсонгүй.</p>';
}

function categoryOptions() {
  return Object.entries(categories).map(([value, label]) => `<option value="${value}">${label}</option>`).join('');
}

function renderBoard() {
  main.append(document.querySelector('#board-template').content.cloneNode(true));
  document.querySelector('#opponent-numbers').innerHTML = [1, 2, 3, 4, 5].map(number =>
    `<button type="button" class="opponent-number" data-opponent="${number}" aria-label="Эсрэг багийн ${number}-р тоглогч" aria-pressed="false">${number}</button>`).join('');
  const category = document.querySelector('#play-category');
  const filter = document.querySelector('#library-category');
  const search = document.querySelector('#play-search');
  category.innerHTML = categoryOptions();
  filter.innerHTML = '<option value="">Бүх ангилал</option>' + categoryOptions();
  filter.value = libraryCategory;
  search.value = librarySearch;
  category.addEventListener('change', () => {
    play().category = category.value;
    save();
    updatePlayLibrary();
  });
  filter.addEventListener('change', () => {
    libraryCategory = filter.value;
    updatePlayLibrary();
  });
  search.addEventListener('input', () => {
    librarySearch = search.value;
    updatePlayLibrary();
  });
  const library = document.querySelector('#board-library');
  library.addEventListener('toggle', () => {
    document.querySelector('[data-action="library"]')?.setAttribute('aria-expanded', library.open);
  });
  updateBoard();
  const canvas = document.querySelector('#court');
  resizeObserver = new ResizeObserver(repaint);
  resizeObserver.observe(canvas);
  canvas.addEventListener('pointerdown', startDrawing);
  canvas.addEventListener('pointermove', moveDrawing);
  canvas.addEventListener('pointerup', finishDrawing);
  canvas.addEventListener('lostpointercapture', cancelDrawing);
  canvas.addEventListener('pointercancel', cancelDrawing);
  document.querySelector('#play-name').addEventListener('input', event => {
    play().name = event.target.value;
    save();
    updatePlayLibrary();
  });
}

function stopPlayback() {
  clearInterval(playback);
  playback = undefined;
}

function beginPlayback() {
  if (playback) return stopPlayback();
  frameIndex = 0;
  clearHistory();
  playback = setInterval(() => {
    if (frameIndex === play().frames.length - 1) stopPlayback();
    else frameIndex++;
    updateBoard();
  }, 1050);
}

function rememberFrame() {
  history.push(structuredClone(frame()));
  if (history.length > 50) history.shift();
  future = [];
}

function resetDrawing() {
  draft = undefined;
  pointerId = undefined;
  pending = undefined;
}

function nearest(canvas, position) {
  return nearPlayer(frame(), position, markerRadius(canvas.getBoundingClientRect().width) + 12);
}

function startDrawing(event) {
  if (pointerId !== undefined || event.button !== 0) return;
  if (playback) {
    stopPlayback();
    updateBoard();
  }
  const canvas = event.currentTarget;
  const start = toCourtPoint(canvas, event);
  if (tool === 'erase') {
    const radius = Math.max(16, markerRadius(canvas.getBoundingClientRect().width));
    const index = nearMark(frame(), start, radius);
    if (index < 0) return;
    rememberFrame();
    frame().marks.splice(index, 1);
    save();
    updateBoard();
    return;
  }
  const player = tool === 'move' ? nearest(canvas, start) : null;
  if (tool === 'move' && !player && !pending?.playerId) return;
  draft = { start, clientX: event.clientX, clientY: event.clientY, moved: false };
  if (player) Object.assign(draft, { playerId: player.id, origin: point(player.x, player.y), point: point(player.x, player.y) });
  if (tool !== 'move') Object.assign(draft, { kind: tool, points: [start] });
  pointerId = event.pointerId;
  canvas.setPointerCapture(pointerId);
}

function moveDrawing(event, preview = true) {
  if (!draft || event.pointerId !== pointerId) return;
  if (!draft.moved && Math.hypot(event.clientX - draft.clientX, event.clientY - draft.clientY) < 5) return;
  draft.moved = true;
  const next = toCourtPoint(event.currentTarget, event);
  if (draft.playerId) {
    draft.point = point(
      Math.max(.025, Math.min(.975, draft.origin.x + next.x - draft.start.x)),
      Math.max(.045, Math.min(.955, draft.origin.y + next.y - draft.start.y)),
    );
  } else if (draft.points) {
    const last = draft.points.at(-1);
    if (Math.hypot(last.x - next.x, last.y - next.y) > .004) draft.points.push(next);
  }
  if (preview) repaint();
}

function placePlayer(id, destination) {
  const player = frame().players.find(player => player.id === id);
  if (!player || Math.hypot(player.x - destination.x, player.y - destination.y) < .002) return;
  rememberFrame();
  Object.assign(player, destination);
  save();
}

function addMark(canvas, kind, points) {
  const length = points.slice(1).reduce((total, next, index) =>
    total + Math.hypot(next.x - points[index].x, next.y - points[index].y), 0);
  if (length < .018) return false;
  const mark = snapMark(frame(), { kind, points }, canvas.getBoundingClientRect().width);
  rememberFrame();
  frame().marks.push(mark);
  save();
  return true;
}

function finishDrawing(event) {
  if (!draft || event.pointerId !== pointerId) return;
  const canvas = event.currentTarget;
  const end = toCourtPoint(canvas, event);
  moveDrawing(event, false);
  if (draft.moved) {
    if (draft.playerId) placePlayer(draft.playerId, draft.point);
    else if (draft.kind) addMark(canvas, draft.kind, draft.points);
    pending = undefined;
  } else if (tool === 'move') {
    if (draft.playerId) pending = pending?.playerId === draft.playerId ? undefined : { playerId: draft.playerId };
    else if (pending?.playerId) {
      placePlayer(pending.playerId, end);
      pending = undefined;
    }
  } else if (pending?.point) {
    if (addMark(canvas, tool, [pending.point, end])) pending = undefined;
  } else {
    const player = nearest(canvas, end);
    pending = { point: player ? point(player.x, player.y) : end };
  }
  draft = undefined;
  pointerId = undefined;
  updateBoard();
}

function cancelDrawing(event) {
  if (event.pointerId !== pointerId) return;
  resetDrawing();
  updateBoard();
}

function changeOpponentMask(mask) {
  const before = opponentMask(frame());
  const added = mask & ~before;
  const defaults = freshFrame(play().mode);
  rememberFrame();
  for (const player of frame().players) {
    if (!player.team || !(added & opponentBit(player.number))) continue;
    if (player.x < .02 || player.x > .98 || player.y < .03 || player.y > .97) {
      const origin = defaults.players.find(item => item.id === player.id);
      Object.assign(player, point(origin.x, origin.y));
    }
  }
  frame().opponentMask = mask;
}

function choosePlay(id) {
  stopPlayback();
  state.activePlay = id;
  frameIndex = 0;
  clearHistory();
  resetDrawing();
}

function editBoard(target) {
  const { action, mode, play: playId, step, removeStep, opponent, tool: newTool } = target.dataset;
  if (action !== 'play-sequence') stopPlayback();
  resetDrawing();
  if (opponent !== undefined) {
    const number = Number(opponent);
    const mask = opponentMask(frame()) ^ opponentBit(number);
    changeOpponentMask(mask);
    if (mask & opponentBit(number)) {
      tool = 'move';
      pending = { playerId: `1-${number}` };
    }
  }
  if (playId) {
    choosePlay(playId);
    document.querySelector('#board-library').open = false;
    window.scrollTo(0, 0);
  }
  if (step !== undefined) {
    frameIndex = Number(step);
    clearHistory();
  }
  if (newTool) tool = newTool;
  if (mode && mode !== play().mode) {
    const transform = mode === 'full'
      ? ({ x, y }) => point(.02 + y * .48, .97 - x * .94)
      : ({ x, y }) => point((.97 - y) / .94, (x - .02) / .48);
    for (const stage of play().frames) {
      stage.players.forEach(player => Object.assign(player, transform(player)));
      stage.marks.forEach(mark => { mark.points = mark.points.map(transform); });
    }
    play().mode = mode;
    clearHistory();
  }
  if (removeStep !== undefined) {
    const index = Number(removeStep);
    confirmAction(`${index + 1}-р үе шатыг устгах уу?`, () => {
      play().frames.splice(index, 1);
      frameIndex = Math.max(0, Math.min(frameIndex - Number(index < frameIndex), play().frames.length - 1));
      clearHistory();
      save();
      updateBoard();
    });
    return;
  }
  switch (action) {
    case 'focus-board': {
      const focused = shell.classList.toggle('board-focus');
      target.setAttribute('aria-pressed', focused);
      target.textContent = focused ? 'Хэвийн харагдац' : 'Томруулах';
      const library = document.querySelector('#board-library');
      if (focused) {
        library.open = false;
        if (document.fullscreenEnabled && !document.fullscreenElement) {
          document.documentElement.requestFullscreen().catch(() => {});
        }
      } else if (document.fullscreenElement === document.documentElement) {
        document.exitFullscreen().catch(() => {});
      }
      window.scrollTo(0, 0);
      break;
    }
    case 'library': {
      const library = document.querySelector('#board-library');
      library.open = !library.open;
      target.setAttribute('aria-expanded', library.open);
      if (library.open) library.scrollIntoView({ block: 'nearest' });
      return;
    }
    case 'new-play': {
      const id = uid();
      state.plays.push({ id, name: '', category: libraryCategory || 'uncategorized', mode: 'half', frames: [freshFrame()] });
      librarySearch = '';
      document.querySelector('#play-search').value = '';
      choosePlay(id);
      tool = 'move';
      break;
    }
    case 'share-play':
      updateBoard();
      showShareDialog();
      return;
    case 'copy-play': {
      const copy = structuredClone(play());
      copy.id = uid();
      copy.name = (copy.name || 'Нэргүй хувилбар').slice(0, 58) + ' (хуулбар)';
      state.plays.push(copy);
      choosePlay(copy.id);
      break;
    }
    case 'delete-play':
      confirmAction('Энэ хувилбарыг устгах уу?', () => {
        state.plays = state.plays.filter(item => item.id !== play().id);
        if (!state.plays.length) state.plays.push({ id: uid(), name: '', mode: 'half', frames: [freshFrame()] });
        choosePlay(state.plays[0].id);
        save();
        updateBoard();
      });
      return;
    case 'add-step':
      play().frames.splice(frameIndex + 1, 0, { ...structuredClone(frame()), marks: [] });
      frameIndex++;
      clearHistory();
      break;
    case 'undo':
      if (history.length) {
        future.push(structuredClone(frame()));
        play().frames[frameIndex] = history.pop();
      }
      break;
    case 'redo':
      if (future.length) {
        history.push(structuredClone(frame()));
        play().frames[frameIndex] = future.pop();
      }
      break;
    case 'clear':
      rememberFrame();
      frame().marks = [];
      break;
    case 'opponents-all':
      changeOpponentMask(opponentMask(frame()) === allOpponents ? 0 : allOpponents);
      break;
    case 'play-sequence':
      beginPlayback();
      break;
  }
  if ((action && !['play-sequence', 'cancel-drawing', 'focus-board'].includes(action)) || mode || playId || opponent !== undefined) save();
  updateBoard();
  if (action === 'new-play') document.querySelector('#play-name').focus();
  if (step !== undefined || action === 'add-step') document.querySelector(`[data-step="${frameIndex}"]`).focus({ preventScroll: true });
}

function openDialog(title, fields, submitLabel, onSubmit) {
  dialog.innerHTML = `<form><div class="dialog-header"><h2 id="dialog-title">${escape(title)}</h2>
    <button type="button" class="icon-button" data-close aria-label="Хаах">×</button></div>
    ${fields}<p class="form-error" role="alert"></p>
    <div class="dialog-actions"><button type="button" class="secondary" data-close>Болих</button>
    <button class="primary" type="submit">${escape(submitLabel)}</button></div></form>`;
  dialog.querySelectorAll('[data-close]').forEach(button => button.onclick = () => dialog.close());
  dialog.querySelector('form').onsubmit = event => {
    event.preventDefault();
    const error = onSubmit(new FormData(event.currentTarget));
    dialog.querySelector('.form-error').textContent = error || '';
    if (!error) dialog.close();
  };
  dialog.showModal();
  return dialog.querySelector('form');
}

async function showShareDialog() {
  const selected = play();
  dialog.innerHTML = `<div class="dialog-header"><h2 id="dialog-title">Тактик хуваалцах</h2>
    <button type="button" class="icon-button" data-share-close aria-label="Хаах">×</button></div>
    <p class="share-description">Линктэй хүн «${escape(selected.name || 'Нэргүй хувилбар')}» тактикийн энэ хувийг үзнэ.</p>
    <label>Хуваалцах линк<input id="share-link" type="text" readonly aria-describedby="share-status"></label>
    <p id="share-status" class="share-description" role="status">Линк бэлдэж байна…</p>
    <div class="dialog-actions">
      <a class="secondary" id="share-preview" target="_blank" rel="noopener noreferrer" hidden>Үзэх</a>
      <button type="button" id="share-copy" class="primary" disabled>Линк хуулах</button>
    </div>`;
  dialog.querySelector('[data-share-close]').onclick = () => dialog.close();
  const input = dialog.querySelector('#share-link');
  const status = dialog.querySelector('#share-status');
  const copy = dialog.querySelector('#share-copy');
  const preview = dialog.querySelector('#share-preview');
  dialog.showModal();
  try {
    const url = await makeLink(selected);
    if (!dialog.open || !input.isConnected) return;
    input.value = url;
    preview.href = url;
    preview.hidden = false;
    copy.disabled = false;
    status.textContent = '';
    copy.onclick = async () => {
      try {
        await navigator.clipboard.writeText(url);
        status.textContent = 'Линкийг хууллаа.';
      } catch {
        input.focus();
        input.select();
        status.textContent = document.execCommand('copy') ? 'Линкийг хууллаа.' : 'Сонгосон линкийг хуулна уу.';
      }
    };
  } catch (error) {
    status.textContent = error.message;
  }
}

function confirmAction(title, onConfirm) {
  openDialog(title, '', 'Устгах', onConfirm);
  dialog.querySelector('[type="submit"]').classList.add('delete-button');
}

const positionNames = {
  PG: 'Холбон тоглогч', SG: 'Шидэгч хамгаалагч', SF: 'Хөнгөн довтлогч',
  PF: 'Хүчний довтлогч', C: 'Төвийн тоглогч', '': 'Байрлал оноогоогүй',
};

function pickOptions(value) {
  return '<option value="">Оноогоогүй</option>' + positions.map(position =>
    `<option value="${position}"${position === value ? ' selected' : ''}>${position}</option>`).join('');
}

function groupRoster() {
  return [...positions, ''].map(position => {
    const players = state.roster.filter(player => (player.position || '') === position);
    return `<section class="roster-group card"><div class="section-heading"><h2>
      ${position ? `<span class="position">${position}</span> ` : ''}${positionNames[position]}</h2><span class="count">${players.length}</span></div>
      ${players.length ? `<ul>${players.map(player => `<li>
        <span class="jersey">${player.number}</span><strong class="player-name">${escape(player.name)}</strong>
        <select class="position-picker" aria-label="#${player.number} ${escape(player.name)}-ийн байрлал" data-player-position="${player.id}">${pickOptions(player.position)}</select>
        <button class="quiet" data-edit-player="${player.id}" aria-label="#${player.number} ${escape(player.name)} засах">Засах</button>
      </li>`).join('')}</ul>` : '<p class="roster-group-empty">Тоглогч оноогоогүй.</p>'}
    </section>`;
  }).join('');
}

function playerSelect(id, label, dataset, allowEmpty = false) {
  const missing = !state.roster.some(player => player.id === id);
  return `<select aria-label="${escape(label)}" ${dataset}>
    ${allowEmpty ? `<option value=""${missing ? ' selected' : ''}>Сонгох</option>` : ''}
    ${state.roster.map(player => `<option value="${player.id}"${player.id === id ? ' selected' : ''}>#${escape(player.number)} ${escape(player.name)}</option>`).join('')}
  </select>`;
}

function renderRoster() {
  const opening = new Set(state.openingLineups.flat());
  const bench = state.roster.filter(player => !opening.has(player.id));
  main.innerHTML = `
    <header class="page-header"><div><h1>Бүрэлдэхүүн</h1><p>${state.roster.length} тоглогч</p></div>
    <div class="header-actions"><button class="secondary" data-action="import-players">Олноор нэмэх</button>
    <button class="primary" data-action="add-player">＋ Тоглогч нэмэх</button></div></header>
    <div class="roster-layout">
      <div class="roster-groups" aria-label="Тоглогчид байрлалаар">${groupRoster()}</div>
      <section class="card table-card lineup-card"><div class="section-heading"><h2>Эхний хоёр үе</h2></div>
      <p class="empty"><a class="secondary" href="#rotation">Хоёр тавтыг засах</a></p>
      <div class="bench"><h3>Эхний хоёр үед тоглохгүй · ${bench.length}</h3>
      <p>${bench.length ? bench.map(player => `#${player.number} ${escape(player.name)}`).join(', ') : '—'}</p></div>
      </section>
    </div>`;
}

function openPlayer(player) {
  const { reportIdFor, reportPlayers } = CourtlineStatsData;
  const selected = reportIdFor(player);
  const taken = new Set(state.roster.filter(other => other.id !== player?.id).map(reportIdFor));
  const reportOptions = reportPlayers.filter(report => !taken.has(report.id)).map(report =>
    `<option value="${report.id}"${report.id === selected ? ' selected' : ''}>${escape(report.name)} · ${report.numbers.map(number => '#' + number).join(', ')}</option>`).join('');
  openDialog(player ? 'Тоглогч засах' : 'Тоглогч нэмэх',
    `<label>Нэр<input name="name" maxlength="70" required value="${escape(player?.name)}" autofocus></label>
    <div class="form-grid"><label>Дугаар<input name="number" type="number" min="0" max="99" step="1" required value="${escape(player?.number)}"></label>
    <label>Байрлал<select name="position">${pickOptions(player?.position)}</select></label></div>
    <label class="report-player-field">Тоглолтын тайлан дахь нэр<select name="reportId">
      <option value="">Холбоогүй</option>${reportOptions}</select></label>
    ${player ? `<button class="quiet danger" type="button" data-remove-roster-player>Бүрэлдэхүүнээс хасах</button>` : ''}`, 'Хадгалах', (form) => {
      const name = form.get('name').trim();
      const number = Number(form.get('number'));
      if (!name) return 'Тоглогчийн нэрийг оруулна уу.';
      if (state.roster.some(item => item.number === number && item.id !== player?.id)) return 'Энэ дугаартай тоглогч бүртгэлтэй байна.';
      const report = form.get('reportId');
      const reportId = report === '' ? null : Number(report);
      if (reportId !== null && (taken.has(reportId) || !reportPlayers.some(row => row.id === reportId))) {
        return 'Тайлан дахь тоглогчийг дахин сонгоно уу.';
      }
      const values = { name, number, position: form.get('position') };
      if (reportId !== selected) values.reportId = reportId;
      if (player) Object.assign(player, values);
      else state.roster.push({ id: uid(), ...values });
      save();
      renderRoster();
    });
  const remove = dialog.querySelector('[data-remove-roster-player]');
  if (remove) remove.onclick = () => {
    dialog.close();
    deletePlayer(player.id);
  };
}

function importPlayers() {
  openDialog('Тоглогчдыг олноор нэмэх',
    `<label>Мөр бүрт дугаар, нэр, байрлал бичнэ үү.
    <textarea name="players" rows="6" required autofocus placeholder="23, Наран, SF&#10;30, Хүслэн, PG"></textarea></label>`, 'Нэмэх', (form) => {
      const seen = new Set(state.roster.map(player => player.number));
      const players = [];
      const lines = form.get('players').split(/\r?\n/).map(line => line.trim()).filter(Boolean);
      if (!lines.length) return 'Дор хаяж нэг тоглогч оруулна уу.';
      for (const [index, line] of lines.entries()) {
        const parts = line.split(',').map(part => part.trim());
        const [numberText, name, position] = parts;
        const number = Number(numberText);
        if (parts.length !== 3 || !/^\d{1,2}$/.test(numberText) || !name || name.length > 70 || !positions.includes(position.toUpperCase())) {
          return `${index + 1}-р мөрийг дугаар, нэр, байрлал хэлбэрээр оруулна уу.`;
        }
        if (seen.has(number)) return `${number} дугаар давхардсан байна.`;
        seen.add(number);
        players.push({ id: uid(), number, name, position: position.toUpperCase() });
      }
      state.roster.push(...players);
      save();
      renderRoster();
    });
}

function deletePlayer(id) {
  const player = state.roster.find(item => item.id === id);
  const usedInRotation = state.segments.some(segment => segment.lineup.includes(id));
  confirmAction(`${player.name} тоглогчийг устгах уу?`, () => {
    state.roster = state.roster.filter(item => item.id !== id);
    state.openingLineups = state.openingLineups.map(lineup => lineup.map(starter => starter === id ? '' : starter));
    if (usedInRotation) state.segments = [];
    save();
    renderRoster();
  });
  if (usedInRotation) {
    dialog.querySelector('.form-error').insertAdjacentHTML('beforebegin', '<p class="confirmation-message">Энэ тоглогч сэлгээний хуваарьт орсон тул хуваарийг дахин үүсгэнэ.</p>');
  }
}

function formatClock(minutes) {
  return `${String(minutes).padStart(2, '0')}:00`;
}

function periodName(period) {
  return `${period}-р үе`;
}

function rotationTable() {
  if (!state.segments.length) return '<p class="empty">Сэлгээний хуваарь үүсгэсний дараа гарааны тавт болон солилцоо энд харагдана.</p>';
  const playerById = new Map(state.roster.map(player => [player.id, player]));
  const periods = Map.groupBy(state.segments, segment => segment.period);
  let globalIndex = 0;
  return [...periods].map(([period, segments], index) => `
    <details ${index <= 1 ? 'open' : ''} data-period="${period}">
      <summary>${periodName(period)} <small>${period <= 2 ? 'Тогтсон тавт · 8 мин' : segments.length + ' хэсэг'}</small></summary>
      <div class="table-scroll"><table class="rotation-table"><thead><tr><th>Үлдсэн цаг</th>
      ${positions.map(position => `<th>${position}</th>`).join('')}<th>Солилцоо</th></tr></thead>
      <tbody>${segments.map(segment => {
        const segmentIndex = globalIndex++;
        const end = state.settings.periodLength - segment.end;
        const start = state.settings.periodLength - segment.start;
        const previous = state.segments[segmentIndex - 1]?.lineup || [];
        const changes = segment.lineup.filter(id => !previous.includes(id));
        const entering = changes.map(id => '#' + playerById.get(id).number).join(', ');
        const exiting = previous.filter(id => !segment.lineup.includes(id)).map(id => '#' + playerById.get(id).number).join(', ');
        return `<tr><td class="clock">${formatClock(start)}–${formatClock(end)}</td>
          ${segment.lineup.map((id, slot) => {
            const player = playerById.get(id);
            return `<td>${period <= 2 ? `#${player.number} ${escape(player.name)}`
              : playerSelect(id, `${periodName(period)}, ${formatClock(start)}, ${positions[slot]}`,
                `data-segment="${segmentIndex}" data-slot="${slot}"`)}</td>`;
          }).join('')}
          <td class="changes">${previous.length ? `${entering ? '↑ ' + entering + '<br>↓ ' + exiting : '—'}` : 'Гараа'}</td></tr>`;
      }).join('')}</tbody></table></div>
    </details>`).join('');
}

function renderRotation() {
  const { periodCount, periodLength, shiftLength } = state.settings;
  const available = periodCount * periodLength * 5;
  const totals = totalMinutes(state.roster, state.segments);
  const hasRotation = state.segments.length > 0;
  const minutes = [...totals.values()].map(total => total.minutes);
  const actual = minutes.reduce((sum, value) => sum + value, 0);
  const maximum = Math.max(1, ...minutes);
  const spread = minutes.length ? Math.max(...minutes) - Math.min(...minutes) : 0;
  main.innerHTML = `
    <header class="page-header"><div><h1>Сэлгээний хуваарь</h1><p>4 үе × 8 мин</p></div>
    <button class="secondary" data-action="export-rotation"${hasRotation ? '' : ' disabled'}>CSV татах</button></header>

    ${openingEditor()}
    <section class="card rotation-settings league-settings">
      <form id="rotation-form"><label>3–4-р үеийн сэлгээ (мин)<input name="shiftLength" type="number" min="1" max="8" step="1" required value="${shiftLength}"></label>
      <button class="primary" type="submit">Хуваарь үүсгэх</button></form>
      <p class="form-error" id="rotation-error" role="alert"></p>
    </section>

    <div class="stats">
      <div class="card stat"><small>Тоглолтын хугацаа</small><strong>${periodCount * periodLength} <span>мин</span></strong></div>
      <div class="card stat"><small>Тоглогчдын нийт минут</small><strong>${hasRotation ? actual : '—'} <span>/ ${available} мин</span></strong></div>
      <div class="card stat"><small>Хамгийн их, бага минутын зөрүү</small><strong>${hasRotation ? spread : '—'} <span>мин</span></strong></div>
    </div>

    <div class="rotation-layout">
      <section class="card table-card schedule"><div class="section-heading"><h2>Талбайд гарах тавт</h2></div>${rotationTable()}</section>
      <section class="card table-card minutes-card"><div class="section-heading"><h2>Тоглосон минут</h2></div>
      <div class="minutes-list">${state.roster.map(player => {
        const { minutes, outOfPosition } = totals.get(player.id);
        return `<div class="minutes-item"><div><span><span class="position">${player.position || "—"}</span> #${player.number} ${escape(player.name)}</span><strong>${minutes} мин</strong></div>
        <meter min="0" max="${maximum}" value="${minutes}" aria-label="${escape(player.name)}: ${minutes} минут"></meter>
        ${outOfPosition ? `<small>Өөр байрлалд ${outOfPosition} мин</small>` : ''}</div>`;
      }).join('')}</div></section>
    </div>`;
  main.querySelector('#rotation-form').addEventListener('submit', createRotation);
}

function createRotation(event) {
  event.preventDefault();
  const form = new FormData(event.currentTarget);
  const settings = { ...league, shiftLength: Number(form.get('shiftLength')) };
  try {
    const segments = makeLeagueRotation(state.roster, settings.shiftLength, state.openingLineups);
    state.settings = settings;
    state.segments = segments;
    save();
    renderRotation();
    main.querySelector('#rotation-form button').focus();
  } catch (error) {
    main.querySelector('#rotation-error').textContent = error.message;
  }
}

function csvCell(value) {
  const text = String(value);
  const neutral = /^[\s]*[=+\-@\t\r]/.test(text) ? "'" + text : text;
  return '"' + neutral.replaceAll('"', '""') + '"';
}

function exportRotation() {
  const players = new Map(state.roster.map(player => [player.id, player]));
  const rows = [['Үе', 'Үлдсэн цаг (эхлэл)', 'Үлдсэн цаг (төгсгөл)', ...positions]];
  state.segments.forEach(segment => rows.push([
    periodName(segment.period),
    formatClock(state.settings.periodLength - segment.start),
    formatClock(state.settings.periodLength - segment.end),
    ...segment.lineup.map(id => `#${players.get(id).number} ${players.get(id).name}`),
  ]));
  rows.push([], ['Дугаар', 'Тоглогч', 'Үндсэн байрлал', 'Нийт минут', 'Өөр байрлалд тоглох минут']);
  const totals = totalMinutes(state.roster, state.segments);
  state.roster.forEach(player => rows.push([
    player.number, player.name, player.position, totals.get(player.id).minutes, totals.get(player.id).outOfPosition,
  ]));
  const blob = new Blob(['\ufeff', rows.map(row => row.map(csvCell).join(',')).join('\r\n')], { type: 'text/csv; charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'courtline-rotation.csv';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function openingEditor() {
  return CourtlineStats.lineupEditor(state.roster, state.openingLineups, playerSelect);
}

function applyOpening(lineups) {
  state.openingLineups = lineups;
  if (!openingLineupsValid(state.roster, lineups)) state.segments = [];
  else if (state.segments.length) {
    state.segments = state.segments.map(segment => segment.period <= 2
      ? { ...segment, lineup: [...lineups[segment.period - 1]] } : segment);
  } else {
    state.segments = makeLeagueRotation(state.roster, state.settings.shiftLength, lineups);
  }
  save();
}

function rerenderOpening(lineups) {
  const pendingInterval = main.querySelector('#rotation-form [name="shiftLength"]')?.value;
  const openPeriods = [...main.querySelectorAll('.schedule details')].filter(item => item.open).map(item => item.dataset.period);
  applyOpening(lineups);
  renderPage();
  const interval = main.querySelector('#rotation-form [name="shiftLength"]');
  if (interval && pendingInterval !== undefined) interval.value = pendingInterval;
  if (openPeriods.length) {
    main.querySelectorAll('.schedule details').forEach(item => { item.open = openPeriods.includes(item.dataset.period); });
  }
}

function renderPage() {
  stopPlayback();
  resetDrawing();
  resizeObserver?.disconnect();
  CourtlineProgress.leave();
  const page = currentPage();
  if (shell.classList.contains('board-focus') && document.fullscreenElement === document.documentElement) {
    document.exitFullscreen().catch(() => {});
  }
  shell.dataset.page = page;
  shell.classList.remove('board-focus');
  setMenu(false);
  siteNav.querySelectorAll('a').forEach(link => {
    if (link.dataset.page === page) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
  main.replaceChildren();
  if (page === 'home') main.append(document.querySelector('#home-template').content.cloneNode(true));
  if (page === 'board') renderBoard();
  if (page === 'roster') renderRoster();
  if (page === 'rotation') renderRotation();
  if (page === 'stats') CourtlineStats.render(main, state.roster, escape, openingEditor);
  if (page === 'practice') CourtlinePractice.render(main, { roster: state.roster, openDialog, confirmAction, escape, uid });
  if (page === 'progress') CourtlineProgress.render(main, { roster: state.roster, openDialog, confirmAction, escape, uid });
  if (page === 'ratings') CourtlineRatings.render(main, { roster: state.roster, escape });
}

function setMenu(open) {
  shell.classList.toggle('nav-open', open);
  menuToggle.setAttribute('aria-expanded', open);
}

menuToggle.onclick = () => setMenu(!shell.classList.contains('nav-open'));
siteNav.addEventListener('click', event => {
  if (event.target.closest('a')) setMenu(false);
});
document.addEventListener('click', event => {
  if (shell.classList.contains('nav-open') && !event.target.closest('.sidebar')) setMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && shell.classList.contains('nav-open')) {
    setMenu(false);
    menuToggle.focus();
  }
});

document.addEventListener('fullscreenchange', () => {
  if (document.fullscreenElement || !shell.classList.contains('board-focus')) return;
  shell.classList.remove('board-focus');
  const button = main.querySelector('[data-action="focus-board"]');
  if (button) {
    button.setAttribute('aria-pressed', 'false');
    button.textContent = 'Томруулах';
  }
});

main.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button || button.disabled) return;
  if (currentPage() === 'board') {
    editBoard(button);
    return;
  }
  const { action, editPlayer, deletePlayer: playerId } = button.dataset;
  if (action === 'add-player') openPlayer();
  if (editPlayer) openPlayer(state.roster.find(player => player.id === editPlayer));
  if (playerId) deletePlayer(playerId);
  if (action === 'import-players') importPlayers();
  if (action === 'reset-opening') {
    rerenderOpening(defaultOpening(state.roster));
    main.querySelector('[data-action="reset-opening"]').focus({ preventScroll: true });
  }
  if (action === 'export-rotation') exportRotation();
});

main.addEventListener('keydown', event => {
  if (currentPage() !== 'board' || event.target.closest('input, textarea, select, [contenteditable]')) return;
  const key = event.key.toLowerCase();
  const modified = event.metaKey || event.ctrlKey;
  const action = key === 'escape' ? (pending ? 'cancel-drawing' : shell.classList.contains('board-focus') ? 'focus-board' : '')
    : modified && (key === 'y' || (key === 'z' && event.shiftKey)) ? 'redo'
    : modified && key === 'z' ? 'undo' : '';
  const button = action && main.querySelector(`[data-action="${action}"]`);
  if (!button || button.disabled || button.hidden) return;
  event.preventDefault();
  editBoard(button);
});

main.addEventListener('change', event => {
  const { openingPeriod, openingSlot, segment, slot, playerPosition } = event.target.dataset;
  if (playerPosition) {
    const player = state.roster.find(item => item.id === playerPosition);
    if (!player) return;
    player.position = event.target.value;
    save();
    renderRoster();
    main.querySelector(`[data-player-position="${playerPosition}"]`).focus({ preventScroll: true });
  }
  if (openingPeriod !== undefined) {
    const period = Number(openingPeriod);
    const index = Number(openingSlot);
    const next = event.target.value;
    const flat = state.openingLineups.flat();
    const selectedIndex = period * positions.length + index;
    const other = next ? flat.indexOf(next) : -1;
    if (other >= 0 && other !== selectedIndex) flat[other] = flat[selectedIndex];
    flat[selectedIndex] = next;
    rerenderOpening([flat.slice(0, 5), flat.slice(5)]);
    main.querySelector(`[data-opening-period="${openingPeriod}"][data-opening-slot="${openingSlot}"]`).focus({ preventScroll: true });
  }
  if (segment !== undefined) {
    const item = state.segments[Number(segment)];
    if (!item || item.period <= 2) return;
    const lineup = item.lineup;
    const index = Number(slot);
    const next = event.target.value;
    const other = lineup.indexOf(next);
    if (other >= 0 && other !== index) lineup[other] = lineup[index];
    lineup[index] = next;
    save();
    const openPeriods = new Set([...main.querySelectorAll('details[open]')].map(item => item.dataset.period));
    const scrollLeft = event.target.closest('.table-scroll').scrollLeft;
    renderRotation();
    main.querySelectorAll('details').forEach(item => { item.open = openPeriods.has(item.dataset.period); });
    const target = main.querySelector(`[data-segment="${segment}"][data-slot="${slot}"]`);
    target.closest('.table-scroll').scrollLeft = scrollLeft;
    target.focus({ preventScroll: true });
  }
});

window.addEventListener('hashchange', () => {
  renderPage();
  main.focus({ preventScroll: true });
  window.scrollTo(0, 0);
});
document.addEventListener('visibilitychange', () => {
  if (!document.hidden || !playback) return;
  stopPlayback();
  updateBoard();
});
renderPage();

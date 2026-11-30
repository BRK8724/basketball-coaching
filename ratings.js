globalThis.CourtlineRatings = (() => {
  const storageKey = 'courtline-ratings-v1';
  const types = { practice: 'Бэлтгэл', game: 'Тоглолт' };
  const roles = [...CourtlineRotation.positions, ''];
  const notes = {
    PG: 'Бөмбөгийн хяналт · Press Break · Decision',
    SG: 'Shot Selection · Catch-and-Shoot · Off-Ball Movement',
    SF: 'Spacing · Basket Cut · Closeout',
    PF: 'Screen and Roll · Box Out · Help Defense',
    C: 'Rim Protection · Box Out · Outlet Pass',
  };
  let view = 'entry';
  let kind = 'practice';
  let date;
  let selectedEvent;
  let draftKey;
  const roleDrafts = new Map();

  function localDate() {
    const now = new Date();
    return [now.getFullYear(), now.getMonth() + 1, now.getDate()]
      .map(value => String(value).padStart(2, '0')).join('-');
  }

  function load() {
    try {
      const data = JSON.parse(localStorage.getItem(storageKey));
      return data && typeof data === 'object' ? data : {};
    } catch {
      return {};
    }
  }

  function store(data) {
    try {
      localStorage.setItem(storageKey, JSON.stringify(data));
      return true;
    } catch {
      return false;
    }
  }

  function eventsFor(data) {
    const events = new Map();
    if (kind === 'practice') {
      for (const practice of CourtlinePractice.list()) {
        if (practice.date === date) events.set(practice.id, `${practice.time} · Бэлтгэл`);
      }
    } else {
      for (const game of CourtlineStatsData.games) {
        if (game.date === date) events.set(game.id, game.opponent);
      }
    }
    for (const session of Object.values(data)) {
      if (session.kind === kind && session.date === date && session.event && !events.has(session.event)) {
        events.set(session.event, session.label);
      }
    }
    return events;
  }

  function sessionKey(type, day, event) {
    return event ? `${type}:event:${event}` : `${type}:date:${day}`;
  }

  function playerList(roster, scores) {
    const members = new Map(roster.map(player => [player.id, player]));
    for (const score of scores) {
      if (!members.has(score.id)) members.set(score.id, score);
    }
    return [...members.values()].sort((a, b) => a.number - b.number);
  }

  function mean(entries) {
    return entries.length ? (entries.reduce((total, score) => total + score.value, 0) / entries.length).toFixed(1) : '—';
  }

  function summaryRows(roster, data, escape) {
    const sessions = Object.values(data).sort((a, b) => b.date.localeCompare(a.date));
    const scores = sessions.flatMap(session => Object.values(session.scores).map(score => ({ ...score, kind: session.kind })));
    const divided = Map.groupBy(scores, score => score.kind);
    const table = (label, rows) => `<section class="card rating-results"><div class="section-heading"><h2>${label}</h2></div>
      <div class="table-scroll"><table><thead><tr><th scope="col">${label}</th><th scope="col">Бэлтгэл</th><th scope="col">Тоглолт</th></tr></thead>
      <tbody>${rows.map(([name, predicate]) => `<tr><th scope="row">${name}</th>${Object.keys(types).map(type => {
        const entries = (divided.get(type) ?? []).filter(predicate);
        return `<td><strong>${mean(entries)}</strong>${entries.length ? `<small>${entries.length} үнэлгээ</small>` : ''}</td>`;
      }).join('')}</tr>`).join('')}</tbody></table></div></section>`;
    return `<div class="rating-results-grid">
      ${table('Байрлал', roles.filter(role => role || scores.some(score => !score.position)).map(role => [role || 'Оноогоогүй', score => score.position === role]))}
      ${table('Тоглогч', playerList(roster, scores).map(player => [
        `#${escape(player.number)} ${escape(player.name)}`, score => score.id === player.id,
      ]))}
    </div>
    ${sessions.length ? `<details class="card stats-details rating-history"><summary>Үнэлгээний түүх · ${sessions.length}</summary>
      <ul>${sessions.map(session => `<li><button type="button" class="quiet" data-rating-session="${escape(sessionKey(session.kind, session.date, session.event))}">
        ${escape(session.date)} · ${escape(session.label)} <small>${Object.keys(session.scores).length} тоглогч</small></button></li>`).join('')}</ul></details>` : ''}`;
  }

  function render(root, { roster, escape }) {
    date ??= localDate();
    const data = load();
    const events = eventsFor(data);
    if (selectedEvent === undefined || (selectedEvent && !events.has(selectedEvent))) {
      selectedEvent = data[sessionKey(kind, date, '')] ? '' : events.keys().next().value ?? '';
    }
    const key = sessionKey(kind, date, selectedEvent);
    if (draftKey !== key) {
      roleDrafts.clear();
      draftKey = key;
    }
    const current = data[key]?.scores ?? {};
    const participants = playerList(roster, Object.values(current));
    const selectedRole = player => roleDrafts.get(player.id) ?? current[player.id]?.position ?? player.position ?? '';
    const groups = Map.groupBy(participants, selectedRole);
    const scored = Object.keys(current).length;

    root.innerHTML = `<header class="page-header"><h1>Оноо</h1></header>
      <div class="stats-tabs rating-tabs" role="group" aria-label="Онооны хэсэг">
        <button type="button" data-rating-view="entry" aria-pressed="${view === 'entry'}">Үнэлэх</button>
        <button type="button" data-rating-view="results" aria-pressed="${view === 'results'}">Дүн</button>
      </div>
      ${view === 'results' ? summaryRows(roster, data, escape) : `
        <section class="card rating-session" aria-label="Үнэлгээний өдөр">
          <div class="rating-fields">
            <label>Төрөл<select data-rating-kind>${Object.entries(types).map(([type, label]) =>
              `<option value="${type}"${type === kind ? ' selected' : ''}>${label}</option>`).join('')}</select></label>
            <label>Огноо<input type="date" data-rating-date value="${escape(date)}" required></label>
            ${events.size ? `<label class="rating-event">${types[kind]}<select data-rating-event>
              <option value="">Өдрийн үнэлгээ</option>${[...events].map(([id, label]) =>
                `<option value="${escape(id)}"${id === selectedEvent ? ' selected' : ''}>${escape(label)}</option>`).join('')}
            </select></label>` : ''}
          </div>
          <p class="rating-summary" role="status">${scored}/${participants.length} үнэлсэн · ${scored ? 'Дундаж ' + mean(Object.values(current)) + '/10' : '1–10 оноо'}</p>
          <p class="form-error rating-error" role="alert"></p>
        </section>
        <div class="rating-grid">${roles.filter(role => groups.has(role)).map(role => `
          <section class="card rating-group"><div class="section-heading"><h2>${role || 'Байрлал оноогоогүй'}</h2>
            <small>${groups.get(role).filter(player => current[player.id]).length}/${groups.get(role).length}</small></div>
            ${notes[role] ? `<p class="rating-role-note">${notes[role]}</p>` : ''}
            <ul>${groups.get(role).map(player => `
              <li>
                <span class="rating-player"><span class="jersey">${escape(player.number)}</span> ${escape(player.name)}</span>
                <select aria-label="#${escape(player.number)} ${escape(player.name)} · үнэлсэн байрлал" data-rating-role="${escape(player.id)}">
                  ${roles.map(position => `<option value="${position}"${role === position ? ' selected' : ''}>${position || '—'}</option>`).join('')}
                </select>
                <select class="rating-score" aria-label="#${escape(player.number)} ${escape(player.name)} · 1–10 оноо" data-rating-score="${escape(player.id)}">
                  <option value="">—</option>${Array.from({ length: 10 }, (_, index) => index + 1).map(score =>
                    `<option${score === current[player.id]?.value ? ' selected' : ''}>${score}</option>`).join('')}
                </select>
              </li>`).join('')}</ul></section>`).join('') || '<p class="empty">Үнэлэх тоглогч алга.</p>'}</div>`}`;

    function refresh(selector, moveFocus = false) {
      render(root, { roster, escape });
      root.querySelector(selector)?.focus({ preventScroll: !moveFocus });
    }

    root.querySelectorAll('[data-rating-view]').forEach(button => {
      button.onclick = () => {
        view = button.dataset.ratingView;
        refresh(`[data-rating-view="${view}"]`);
      };
    });

    if (view === 'results') {
      root.querySelectorAll('[data-rating-session]').forEach(button => {
        button.onclick = () => {
          const session = data[button.dataset.ratingSession];
          ({ kind, date } = session);
          selectedEvent = session.event;
          view = 'entry';
          refresh('[data-rating-date]');
        };
      });
      return;
    }

    root.querySelector('[data-rating-kind]').onchange = event => {
      kind = event.target.value;
      selectedEvent = undefined;
      refresh('[data-rating-kind]');
    };
    root.querySelector('[data-rating-date]').onchange = event => {
      if (!event.target.validity.valid || !event.target.value) return;
      date = event.target.value;
      selectedEvent = undefined;
      refresh('[data-rating-date]');
    };
    const eventField = root.querySelector('[data-rating-event]');
    if (eventField) eventField.onchange = event => {
      selectedEvent = event.target.value;
      refresh('[data-rating-event]');
    };

    function saveScore(player, value, position, selector, moveFocus) {
      if (value !== null && (!Number.isInteger(value) || value < 1 || value > 10)) return;
      const latest = load();
      const scores = { ...latest[key]?.scores };
      if (value === null) delete scores[player.id];
      else scores[player.id] = { id: player.id, name: player.name, number: player.number, position, value };
      if (Object.keys(scores).length) {
        latest[key] = { kind, date, event: selectedEvent, label: events.get(selectedEvent) || types[kind], scores };
      } else delete latest[key];
      if (!store(latest)) {
        root.querySelector('.rating-error').textContent = 'Оноог хадгалж чадсангүй.';
        return;
      }
      roleDrafts.delete(player.id);
      refresh(selector, moveFocus);
    }

    root.querySelectorAll('[data-rating-role], [data-rating-score]').forEach(field => {
      field.onchange = () => {
        const isRole = field.dataset.ratingRole !== undefined;
        const id = isRole ? field.dataset.ratingRole : field.dataset.ratingScore;
        const player = participants.find(member => member.id === id);
        const selector = `[data-rating-${isRole ? 'role' : 'score'}="${CSS.escape(id)}"]`;
        if (isRole && !current[id]) {
          roleDrafts.set(id, field.value);
          refresh(selector, true);
          return;
        }
        const value = isRole ? current[id].value : field.value === '' ? null : Number(field.value);
        saveScore(player, value, isRole ? field.value : selectedRole(player), selector, isRole);
      };
    });
  }

  return { render };
})();

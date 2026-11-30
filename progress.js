globalThis.CourtlineProgress = (() => {
  const storageKey = 'courtline-progress-v1';
  const stages = { technique: 'Technique', decision: 'Decision', game: 'Game Speed' };
  const library = {
    PG: [
      ['Press Break', 'decision', 10, 80, 'Хамгаалагчийн дохиогоор ойрын эсвэл голын гарцыг сонго. Алдалтгүй гарсан эзэмшилтийг тоол.'],
      ['Pick-and-Roll Read', 'game', 10, 80, '2-on-2 Pick and Roll тогло. Хамгаалалтаас хамаарч Roll Pass, Drive эсвэл Pull-Up сонгосноо үнэл.'],
      ['2-on-1 Decision', 'decision', 10, 80, 'Хамгаалагчийг татаж Drive эсвэл Pass сонго. Зөв шийдвэр гаргасан оролдлогыг тоол.'],
    ],
    SG: [
      ['Catch-and-Shoot', 'technique', 20, 50, 'Ижил хоёр цэгээс тус бүр 10 удаа шид. Байрлал, дамжуулалтыг тогтмол байлга. Оносныг тоол.'],
      ['Closeout Attack', 'decision', 10, 80, 'Хамгаалагч ойртох зайг харж Shoot, Drive эсвэл Pass сонго. Зөв шийдвэрийг тоол.'],
      ['One More Pass', 'game', 10, 80, '3-on-3 тоглохдоо хамгаалалт чам руу шилжихэд илүү сул хүнд дамжуул. Зөв боломжийг тоол.'],
    ],
    SF: [
      ['Basket Cut', 'decision', 10, 80, 'Дамжуулсны дараа хамгаалагчийг ажиглаж цагираг руу Cut хий. Дамжуулалт хүлээж авах боломжтой болсон оролдлогыг тоол.'],
      ['Drive and Kick', 'game', 10, 80, '2-on-2 эсвэл 3-on-3-д Help Defense татагдвал сул шидэгч рүү дамжуул. Зөв сонголтыг тоол.'],
      ['Wing Read', 'decision', 10, 80, 'Жигүүрт бөмбөг авмагц Shoot, Drive эсвэл Pass сонго. Хамгаалагчийн байрлалд тохирсон шийдвэрийг тоол.'],
    ],
    PF: [
      ['Screen and Roll', 'decision', 10, 80, 'Screen тавиад цагираг руу Roll хий. Дамжуулалт хүлээн авах өнцөг, цаг нь таарсан оролдлогыг тоол.'],
      ['Offensive Rebound Read', 'game', 10, 80, 'Довтолгооны самбарын дараа сул бол Putback, шахалттай бол Kick-Out Pass сонго. Зөв шийдвэрийг тоол.'],
      ['Free Throw', 'technique', 20, 75, 'Бэлтгэлийн төгсгөлд ижил бэлтгэл хөдөлгөөнтэй 20 Free Throw шид. Оносныг тоол.'],
    ],
    C: [
      ['Box Out', 'decision', 10, 80, 'Шидэлт гарахад өрсөлдөгчөө олж биеэр зай ав. Самбар руу орох замыг нь амжилттай хаасныг тоол.'],
      ['Outlet Pass', 'decision', 10, 80, 'Хамгаалалтын самбар авсны дараа бөмбөгөө хамгаалж сул хүнд эхний дамжуулалтыг өг. Амжилттай дамжуулалтыг тоол.'],
      ['Post Catch', 'game', 10, 80, 'Будганд бөмбөг хүлээж ав. Тулгуур хөлөө хадгалж Finish эсвэл Pass сонго. Алдалтгүй шийдвэрийг тоол.'],
    ],
  };
  const presets = {
    0: [library.SF[0], 'Зүсэлтийн цаг', '3 гараа, 2 довтолгооны самбар, 2 дамжуулалт. Бөмбөггүй тоглолтыг сорилоор хэмж.'],
    3: [library.C[0], 'Самбарын өмнөх хаалт', '14 самбар, 4 хаалт. Box Out гүйцэтгэлийг дангаар хэмж.'],
    4: [library.PG[0], 'Дарамтаас алдалтгүй гарах', '7 дамжуулалт, 13 алдалт. Press Break дээр ойрын гарцаа эрт хар.'],
    5: [library.SG[0], 'Бөмбөг аваад гурваас шидэх', 'Тоглолтын 3P 3/10. Catch-and-Shoot сорилыг бэлтгэлд тусад нь ав.'],
    6: [library.PF[2], 'Торгуулийн шидэлт', 'Тоглолтын FT 11/17, 2P 13/22. Free Throw-ийн суурийг бэлтгэл дээр хэмж.'],
    7: [library.C[1], 'Бөмбөг авсны дараах эхний дамжуулалт', '3 самбар, 2 таслалт. Бөмбөг авсны дараах Outlet Pass-аа ажигла.'],
    8: [library.SF[2], 'Жигүүрийн шуурхай шийдвэр', '2P 2/10, 5 алдалт. Бөмбөг авахаас өмнө хамгаалагчаа хар.'],
    9: [library.PF[1], 'Довтолгооны самбарын дараах шийдвэр', '15 самбарын 7 нь довтолгоо, 2P 2/9. Самбарын дараах шийдвэрээ хэмж.'],
    10: [library.C[1], 'Самбараас эхний дамжуулалт', '10 самбар, 3 дамжуулалт. Outlet Pass-аар Transition эхлүүл.'],
    13: [library.PG[2], 'Хоёрын эсрэг нэгийн шийдвэр', '3 дамжуулалт, 1 алдалт. Transition дахь шийдвэрээ хэмж.'],
    15: [['Corner Three', 'technique', 20, 40, 'Булан тус бүрээс 10 Catch-and-Shoot шид. Ижил зай, ижил дамжуулалтын нөхцөл ашигла.'], 'Булангийн гурван оноо', '6 дамжуулалт, 4 таслалт, тоглолтын 3P 2/11. Сул шидэлтийг тусад нь хэмж.'],
    17: [library.SG[1], 'Шахалттай үед бөмбөгөө гаргах', '2P 4/6, 3P 0/6. Montebello-ийн эсрэг 4 алдалт. Closeout ирэхээс өмнө шийдвэрээ гарга.'],
    18: [library.C[2], 'Будган дотор бөмбөг хамгаалах', 'Тоглолтын түүвэр 2:59 минут. Эхний сорилоор суурь тогтоо.'],
    19: [['Half-Court Initiation', 'decision', 10, 80, '10 довтолгоог эхлүүл. Spacing-аа дуудаж, эхний дамжуулалтыг сул хүнд өгсөн эзэмшилтийг тоол.'], 'Хагас талбайд довтолгоо эхлүүлэх', '2:22 минутад 4 оноо. Тоглолтын түүвэр бага.'],
  };

  function fromTemplate(template) {
    const [title, stage, repetitions, target, protocol] = template;
    return { title, stage, repetitions, target, protocol, kind: 'ratio', direction: 'higher', unit: '' };
  }

  const statuses = {
    pending: 'Суурь хэмжих', tracking: 'Хэмжиж байгаа',
    reached: 'Зорилтод хүрсэн', steady: '2 дараалан хүрсэн',
  };
  let playerId;
  let selectedGoal;
  let positionFilter = '';
  let observer;

  function load() {
    try {
      const data = JSON.parse(localStorage.getItem(storageKey));
      return data && typeof data === 'object' ? data : {};
    } catch {
      return {};
    }
  }

  function assignedPreset(player) {
    return presets[CourtlineStatsData.reportIdFor(player)];
  }

  function goalsFor(data, player) {
    const preset = assignedPreset(player);
    if (data[player.id]?.length) {
      return data[player.id].map((goal, index) => {
        const initial = goal.id === 'initial' && preset;
        const originalTitle = initial && goal.title === preset[1];
        return { ...goal, title: originalTitle ? preset[0][0] : goal.title,
          protocol: originalTitle ? goal.protocol.replace('дамжуулсны дараа зүс.', 'дамжуулсны дараа Basket Cut хий.')
            .replace('хүнээ эхэлж хаа.', 'эхэлж Box Out хий.') : goal.protocol,
          stage: goal.stage || (initial ? preset[0][1] : 'technique'),
          archived: goal.archived ?? (index > 0) };
      });
    }
    if (!preset) return [];
    return [{ id: 'initial', ...fromTemplate(preset[0]), archived: false, entries: [] }];
  }

  function saveGoals(player, edit) {
    const data = load();
    const result = edit(goalsFor(data, player));
    if (typeof result === 'string') return result;
    try {
      localStorage.setItem(storageKey, JSON.stringify({ ...data, [player.id]: result }));
    } catch {
      return 'Хадгалж чадсангүй.';
    }
  }

  const today = () => {
    const date = new Date();
    return [date.getFullYear(), date.getMonth() + 1, date.getDate()].map(value => String(value).padStart(2, '0')).join('-');
  };
  const dateLabel = date => date.slice(5).replace('-', '/');
  const rounded = value => Number(value.toFixed(1));
  const reached = (goal, value) => goal.direction === 'lower' ? value <= goal.target : value >= goal.target;
  const sortedEntries = goal => [...(goal?.entries ?? [])].sort((a, b) => a.date.localeCompare(b.date) || a.createdAt - b.createdAt);
  const amount = (goal, value) => value == null ? '—' : `${rounded(value)}${goal.kind === 'ratio' ? '%' : goal.unit ? ' ' + goal.unit : ''}`;
  const minutes = seconds => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

  function review(goal) {
    const entries = sortedEntries(goal);
    const first = entries[0];
    const latest = entries.at(-1);
    const repetitions = goal?.repetitions || first?.attempts;
    const differentSample = entry => goal.kind === 'ratio' && entry.attempts !== repetitions;
    const atTarget = entry => !differentSample(entry) && reached(goal, entry.value);
    const reachedNow = latest && atTarget(latest);
    const steady = entries.length >= 2 && reachedNow && atTarget(entries.at(-2));
    return { entries, first, latest, repetitions, mixedSample: entries.some(differentSample),
      status: !latest ? 'pending' : steady ? 'steady' : reachedNow ? 'reached' : 'tracking' };
  }

  function statLabel(goal, entry) {
    return goal.kind === 'ratio' ? `${entry.made}/${entry.attempts} · ${amount(goal, entry.value)}` : amount(goal, entry.value);
  }

  function chart(canvas, goal, entries, repetitions) {
    const rect = canvas.getBoundingClientRect();
    const width = rect.width;
    const height = rect.height;
    if (!width || !height) return;
    const scale = window.devicePixelRatio || 1;
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    const ctx = canvas.getContext('2d');
    ctx.scale(scale, scale);
    const data = entries.slice(-10);
    const values = [...data.map(entry => entry.value), goal.target];
    const min = Math.min(...values);
    const max = Math.max(...values);
    const padding = Math.max(1, (max - min) * .14, max * .025);
    const lower = Math.max(0, min - padding);
    const upper = goal.kind === 'ratio' ? Math.min(100, max + padding) : Math.min(Number.MAX_VALUE, max + padding);
    const x0 = 38, x1 = width - 14, y0 = 12, y1 = height - 29;
    const x = index => data.length === 1 ? (x0 + x1) / 2 : x0 + index * (x1 - x0) / (data.length - 1);
    const y = value => y1 - (value - lower) / (upper - lower) * (y1 - y0);
    ctx.font = '10px system-ui';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    for (let i = 0; i < 4; i++) {
      const value = lower + (upper - lower) * (i / 3);
      ctx.strokeStyle = '#dbe3ef';
      ctx.beginPath();
      ctx.moveTo(x0, y(value));
      ctx.lineTo(x1, y(value));
      ctx.stroke();
      ctx.fillStyle = '#536177';
      ctx.fillText(String(rounded(value)), x0 - 6, y(value));
    }
    ctx.beginPath();
    ctx.setLineDash([5, 4]);
    ctx.strokeStyle = '#718ab0';
    ctx.moveTo(x0, y(goal.target));
    ctx.lineTo(x1, y(goal.target));
    ctx.stroke();
    ctx.setLineDash([]);
    const comparable = entry => goal.kind !== 'ratio' || entry.attempts === repetitions;
    ctx.beginPath();
    ctx.strokeStyle = '#1557ce';
    ctx.lineWidth = 2.5;
    let started = false;
    data.forEach((entry, index) => {
      if (!comparable(entry)) return;
      if (started) ctx.lineTo(x(index), y(entry.value));
      else ctx.moveTo(x(index), y(entry.value));
      started = true;
    });
    ctx.stroke();
    data.forEach((entry, index) => {
      ctx.beginPath();
      ctx.arc(x(index), y(entry.value), 4, 0, Math.PI * 2);
      if (comparable(entry)) {
        ctx.fillStyle = '#1557ce';
        ctx.fill();
      } else {
        ctx.strokeStyle = '#718ab0';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    });
    ctx.fillStyle = '#536177';
    ctx.textAlign = data.length === 1 ? 'center' : 'left';
    ctx.fillText(dateLabel(data[0].date), x(0), height - 12);
    if (data.length > 1) {
      ctx.textAlign = 'right';
      ctx.fillText(dateLabel(data.at(-1).date), x1, height - 12);
    }
  }

  function coachingMethod() {
    return `<details class="card stats-details progress-method"><summary>Хөгжлийн аргачлал</summary>
      <ol class="compact-notes">
        <li><strong>Technique.</strong> Нэг ур чадвар сонгож, ижил нөхцөлд суурь хэмжилт ав.</li>
        <li><strong>Decision.</strong> Хамгаалагчийн дохио нэмээд, зөв шийдвэрийг тоол.</li>
        <li><strong>Game Speed.</strong> 1-on-1, 2-on-2 эсвэл 3-on-3 дээр шийдвэрээ шалга.</li>
      </ol>
      <p class="box-legend">Ахисан шат бүрд шинэ даалгавар үүсгэж, өөр нөхцөлийн дүнг тусад нь хөтөл.
        <a href="https://www.usab.com/news/2025/10/usa-basketball-coaching-guidebook-player-development-curriculum" target="_blank" rel="noopener noreferrer">USA Basketball</a> ·
        <a href="https://about.fiba.basketball/en/wabc-documents" target="_blank" rel="noopener noreferrer">FIBA WABC</a></p></details>`;
  }

  function render(root, options) {
    leave();
    const { roster, escape, openDialog, confirmAction, uid } = options;
    const data = load();
    const player = roster.find(item => item.id === playerId);
    const refresh = selector => {
      render(root, options);
      queueMicrotask(() => root.querySelector(selector)?.focus({ preventScroll: true }));
    };

    if (!player) {
      const members = [...roster].sort((a, b) => a.number - b.number).map(member => {
        const active = goalsFor(data, member).filter(goal => !goal.archived);
        return { member, active, goal: active[0], ...review(active[0]) };
      });
      const tasks = members.flatMap(item => item.active);
      const measured = tasks.filter(task => task.entries.length > 0).length;
      const steady = tasks.filter(task => review(task).status === 'steady').length;
      const visible = positionFilter ? members.filter(item => item.member.position === positionFilter) : members;
      root.innerHTML = `
        <header class="page-header"><h1>Тоглогчдын ахиц</h1></header>
        <div class="progress-kpis" aria-label="Багийн ахиц">
          ${[['Идэвхтэй даалгавар', tasks.length], ['Хэмжилттэй', measured], ['2 дараалан хүрсэн', steady]]
            .map(([label, value]) => `<div class="card"><small>${label}</small><strong>${value}</strong></div>`).join('')}
        </div>
        ${coachingMethod()}
        <div class="progress-list-title"><h2>Тоглогчид</h2>
          <select data-progress-role aria-label="Байрлалаар шүүх">
            <option value="">Бүх байрлал</option>
            ${CourtlineRotation.positions.map(position => `<option${position === positionFilter ? ' selected' : ''}>${position}</option>`).join('')}
          </select></div>
        <div class="progress-grid">${visible.map(({ member, active, goal, latest, status }) => `
          <button type="button" class="card progress-member" data-progress-player="${escape(member.id)}">
            <span class="progress-player-name"><span class="jersey">${member.number}</span> ${escape(member.name)} <small>${escape(member.position || '—')}</small></span>
            <span class="progress-current">${goal ? escape(goal.title) + (active.length > 1 ? ` · +${active.length - 1}` : '') : 'Даалгавар нэмэх'}</span>
            <span class="progress-member-footer"><span class="progress-status" data-status="${status}">${goal ? statuses[status] : 'Идэвхтэй даалгаваргүй'}</span>
              ${latest ? `<strong>${escape(amount(goal, latest.value))}</strong>` : ''}<span class="progress-chevron" aria-hidden="true">›</span></span>
          </button>`).join('') || '<p class="empty">Тоглогч олдсонгүй.</p>'}</div>`;
      root.querySelector('[data-progress-role]').onchange = event => {
        positionFilter = event.target.value;
        refresh('[data-progress-role]');
      };
      root.querySelectorAll('[data-progress-player]').forEach(button => button.onclick = () => {
        playerId = button.dataset.progressPlayer;
        selectedGoal = undefined;
        refresh('[data-progress-back]');
        window.scrollTo(0, 0);
      });
      return;
    }

    const goals = goalsFor(data, player);
    const activeGoals = goals.filter(item => !item.archived);
    const archivedGoals = goals.filter(item => item.archived);
    const goal = goals.find(item => item.id === selectedGoal) || activeGoals[0] || archivedGoals[0];
    const active = goal && !goal.archived;
    const option = item => `<option value="${escape(item.id)}"${item.id === goal.id ? ' selected' : ''}>${escape(item.title)}</option>`;
    const { entries, first, latest, repetitions, mixedSample, status } = review(goal);
    const matches = (CourtlineStatsData.reportsByPlayer.get(CourtlineStatsData.reportIdFor(player)) ?? []).filter(row => row.played);
    const played = matches.reduce((sum, row) => sum + row.seconds, 0);
    const evidence = assignedPreset(player)?.[2];
    const difference = entries.length > 1 ? rounded(latest.value - first.value) : null;
    const detail = difference === null ? null : `${difference > 0 ? '+' : ''}${difference}${goal.kind === 'ratio' ? ' нэгж хувь' : goal.unit ? ' ' + goal.unit : ''}`;
    const nextStep = status === 'steady' ? (goal.stage === 'game' ? 'Тоглолтод энэ шийдвэрээ ажигла.' : 'Дараагийн шатанд шинэ даалгавраар шалга.')
      : status === 'reached' ? 'Дараагийн бэлтгэлд ижил нөхцөлд давтан баталгаажуул.'
      : entries.length > 1 && (goal.direction === 'lower' ? difference > 0 : difference < 0)
        ? 'Сууриас ухарсан үзүүлэлтийг ижил нөхцөлд дахин шалга.'
        : 'Дараагийн бэлтгэлд ижил нөхцөлд давт.';
    root.innerHTML = `
      <button type="button" class="quiet page-back" data-progress-back>← Тоглогчдын ахиц</button>
      <header class="page-header progress-profile-title"><div>
        <h1>#${player.number} ${escape(player.name)}</h1><p>${escape(player.position || 'Байрлал оноогоогүй')}</p></div>
        <div class="header-actions"><button type="button" class="primary" data-progress-new>＋ Даалгавар</button></div>
      </header>
      ${goals.length > 1 ? `<label class="progress-history-select">Даалгавар<select data-progress-history>
        ${activeGoals.length ? `<optgroup label="Идэвхтэй">${activeGoals.map(option).join('')}</optgroup>` : ''}
        ${archivedGoals.length ? `<optgroup label="Дууссан">${archivedGoals.map(option).join('')}</optgroup>` : ''}
      </select></label>` : ''}
      ${goal ? `<section class="card progress-goal-card"><div class="section-heading"><div>
        <h2 id="progress-task-title" tabindex="-1">${escape(goal.title)}</h2><small class="progress-stage">${escape(stages[goal.stage])}</small></div>
        <span class="progress-status" data-status="${active ? status : 'pending'}">${active ? statuses[status] : 'Дууссан'}</span></div>
        <p class="progress-protocol">${escape(goal.protocol)}</p>
        <div class="progress-values">${[
          ['Суурь', amount(goal, first?.value)], ['Сүүлийн', amount(goal, latest?.value)],
          ['Зорилт', `${goal.direction === 'lower' ? '≤' : '≥'} ${amount(goal, goal.target)}`],
        ].map(([label, value]) => `<div><small>${label}</small><strong>${escape(value)}</strong></div>`).join('')}</div>
        <div class="progress-task-actions">
          ${active ? '<button type="button" class="primary" data-progress-record>＋ Хэмжилт</button><button type="button" class="quiet" data-progress-goal>Засах</button>' : ''}
          <button type="button" class="quiet" data-progress-archive>${active ? 'Дуусгах' : 'Сэргээх'}</button>
        </div>
        <p class="form-error progress-action-error" role="alert"></p>
        ${latest ? `<div class="progress-chart-area"><div class="progress-chart-heading"><strong>Бэлтгэлийн хэмжилт</strong>
            <span>${detail ? escape(detail) + ' · сууриас' : first.date.replaceAll('-', '.')}</span></div>
          <canvas id="progress-chart" aria-label="${entries.length} хэмжилт, суурь ${escape(amount(goal, first.value))}, сүүлийн ${escape(amount(goal, latest.value))}"></canvas>
          <p class="progress-chart-key">Тасархай шугам · зорилт${entries.length > 10 ? ' · Сүүлийн 10 хэмжилт' : ''}</p>
          ${mixedSample ? '<p class="progress-chart-key">○ Өөр тооны оролдлого · трендэд ороогүй</p>' : ''}
          ${active ? `<p class="progress-next">${nextStep}</p>` : ''}</div>`
          : '<p class="progress-empty">Ижил нөхцөлд эхний сорилоо хийж, суурь хэмжилтээ оруулна уу.</p>'}
      </section>` : '<p class="card progress-empty">Эхний даалгавраа нэмнэ үү.</p>'}
      ${played ? `<section class="card progress-evidence"><div class="section-heading"><h2>Тоглолтын ажиглалт</h2><small>${matches.length} тоглолт · ${minutes(played)} мин</small></div><p>${escape(evidence || 'Тоглолтын дүнг статистикийн хэсгээс харна.')}</p></section>` : ''}
      ${entries.length ? `<details class="card stats-details progress-log"><summary>Хэмжилтийн түүх · ${entries.length}</summary>
        <ul>${entries.toReversed().map(entry => `<li><div><strong>${escape(statLabel(goal, entry))}</strong><time datetime="${escape(entry.date)}">${escape(entry.date.replaceAll('-', '.'))}</time>
          ${entry.note ? `<p>${escape(entry.note)}</p>` : ''}</div>
          <div><button type="button" class="quiet" data-progress-edit="${escape(entry.id)}">Засах</button>
          <button type="button" class="quiet danger" data-progress-delete="${escape(entry.id)}">Устгах</button></div></li>`).join('')}</ul></details>` : ''}
      `;

    root.querySelector('[data-progress-back]').onclick = () => {
      playerId = undefined;
      refresh('[data-progress-role]');
      window.scrollTo(0, 0);
    };
    const history = root.querySelector('[data-progress-history]');
    if (history) history.onchange = event => {
      selectedGoal = event.target.value;
      refresh('[data-progress-history]');
    };
    const canvas = root.querySelector('#progress-chart');
    if (canvas) {
      const paint = () => chart(canvas, goal, entries, repetitions);
      observer = new ResizeObserver(paint);
      observer.observe(canvas);
      paint();
    }

    function editOneGoal(id, change) {
      return saveGoals(player, current => {
        const index = current.findIndex(item => item.id === id);
        if (index < 0) return 'Энэ даалгавар олдсонгүй.';
        const next = change(current[index]);
        return typeof next === 'string' ? next : current.map((item, position) => position === index ? next : item);
      });
    }

    function editGoal(existing) {
      const kind = existing?.kind || 'ratio';
      const positions = CourtlineRotation.positions;
      const preferred = positions.includes(player.position) ? [player.position] : [];
      const groups = [...preferred, ...positions.filter(position => position !== player.position)];
      const options = groups.map(position => `<optgroup label="${position}">${library[position].map((template, index) =>
        `<option value="${position}:${index}">${escape(template[0])}</option>`).join('')}</optgroup>`).join('');
      const locked = Boolean(existing?.entries.length);
      const form = openDialog(existing ? 'Даалгавар засах' : 'Даалгавар нэмэх', `
        <div class="progress-fields">
        ${existing ? '' : `<label>Загвар<select name="template"><option value="">Өөрийн даалгавар</option>${options}</select></label>`}
        <label>Даалгавар<input name="title" required maxlength="80" value="${escape(existing?.title)}"></label>
        <label>Сорилын нөхцөл<textarea name="protocol" required rows="3">${escape(existing?.protocol)}</textarea></label>
        <div class="form-grid">
          <label>Шат<select name="stage"${locked ? ' disabled' : ''}>${Object.entries(stages).map(([value, label]) =>
            `<option value="${value}"${value === existing?.stage ? ' selected' : ''}>${label}</option>`).join('')}</select></label>
          <label><span data-progress-target>Зорилтот дүн</span><input name="target" type="number" required min="0" step="any" value="${escape(existing?.target)}"></label>
        </div>
        <details class="progress-measure-settings"><summary>Хэмжилтийн тохиргоо</summary><div class="form-grid">
          <label>Хэлбэр<select name="kind"${locked ? ' disabled' : ''}>
            <option value="ratio"${kind === 'ratio' ? ' selected' : ''}>Амжилтын хувь</option>
            <option value="number"${kind === 'number' ? ' selected' : ''}>Тоон үзүүлэлт</option>
          </select></label>
          <label>Чиглэл<select name="direction">
            <option value="higher">Ихсэх</option>
            <option value="lower"${existing?.direction === 'lower' ? ' selected' : ''}>Буурах</option>
          </select></label>
          <label data-progress-unit>Нэгж<input name="unit" maxlength="16" value="${escape(existing?.unit)}" placeholder="мин, сек, удаа"></label>
          <label data-progress-repetitions>Сорилын оролдлого<input name="repetitions" type="number" min="1" step="1" value="${escape(existing?.repetitions)}"></label>
        </div></details></div>`, 'Хадгалах', values => {
          const title = values.get('title').trim();
          const protocol = values.get('protocol').trim();
          const type = values.get('kind') || kind;
          const target = Number(values.get('target'));
          const repetitions = Number(values.get('repetitions') ?? existing?.repetitions ?? 0);
          if (!title || !protocol) return 'Даалгавар, сорилын нөхцөлөө бичнэ үү.';
          if (values.get('target') === '' || !Number.isFinite(target) || target < 0 || (type === 'ratio' && target > 100)) return 'Зорилтот дүнгээ шалгана уу.';
          if (type === 'ratio' && values.get('repetitions') && (!Number.isInteger(repetitions) || repetitions < 1)) return 'Сорилын оролдлогын тоог шалгана уу.';
          const update = { title, protocol, stage: values.get('stage') || existing?.stage || 'technique',
            kind: type, target, direction: values.get('direction'),
            unit: type === 'number' ? (values.get('unit') ?? existing?.unit ?? '').trim() : '', repetitions: type === 'ratio' && repetitions ? repetitions : null };
          const id = existing?.id || uid();
          const error = existing ? editOneGoal(id, item => ({ ...item, ...update }))
            : saveGoals(player, current => [{ id, ...update, archived: false, entries: [] }, ...current]);
          if (error) return error;
          selectedGoal = id;
          refresh('[data-progress-record]');
        });

      function syncUnit() {
        const ratio = form.elements.kind.value === 'ratio';
        form.querySelector('[data-progress-unit]').hidden = ratio;
        form.elements.unit.disabled = ratio || locked;
        form.querySelector('[data-progress-repetitions]').hidden = !ratio;
        form.elements.repetitions.disabled = !ratio || locked;
        form.querySelector('[data-progress-target]').textContent = ratio ? 'Зорилтот хувь (%)' : 'Зорилтот дүн';
        if (ratio) form.elements.target.max = '100';
        else form.elements.target.removeAttribute('max');
      }
      form.addEventListener('invalid', event => {
        const details = event.target.closest('details');
        if (details) details.open = true;
      }, true);
      form.elements.kind.onchange = syncUnit;
      if (form.elements.template) form.elements.template.onchange = () => {
        const [position, index] = form.elements.template.value.split(':');
        const template = library[position]?.[Number(index)];
        if (!template) return;
        const values = fromTemplate(template);
        for (const field of ['title', 'protocol', 'stage', 'target', 'kind', 'direction', 'repetitions', 'unit']) {
          form.elements[field].value = values[field];
        }
        syncUnit();
      };
      syncUnit();
    }

    function editEntry(entry) {
      const isRatio = goal.kind === 'ratio';
      const ratioFields = `<div class="form-grid">
        <label>Амжилттай<input name="made" type="number" required min="0" step="1" value="${escape(entry?.made)}"></label>
        <label>Нийт оролдлого<input name="attempts" type="number" required min="1" step="1" value="${escape(entry?.attempts ?? goal.repetitions)}"></label>
        </div>`;
      openDialog(entry ? 'Хэмжилт засах' : 'Хэмжилт нэмэх', `<div class="progress-fields">
        <label>Огноо<input name="date" type="date" required value="${entry?.date || today()}"></label>
        ${isRatio ? ratioFields : `<label>Үр дүн ${escape(goal.unit)}<input name="result" type="number" required min="0" step="any" value="${escape(entry?.value)}"></label>`}
        <label>Тэмдэглэл<textarea name="note" rows="2">${escape(entry?.note)}</textarea></label>
      </div>`, 'Хадгалах', values => {
        const date = values.get('date');
        const made = Number(values.get('made'));
        const attempts = Number(values.get('attempts'));
        const value = isRatio ? made / attempts * 100 : Number(values.get('result'));
        if (!date || !Number.isFinite(value) || value < 0
          || (isRatio && (!Number.isInteger(made) || !Number.isInteger(attempts) || attempts < 1 || made > attempts || values.get('made') === ''))
          || (!isRatio && values.get('result') === '')) return 'Хэмжилтийн тоогоо шалгана уу.';
        const next = { id: entry?.id || uid(), date, value, note: values.get('note').trim(), createdAt: entry?.createdAt ?? Date.now() };
        if (isRatio) Object.assign(next, { made, attempts });
        const error = editOneGoal(goal.id, item => {
          if (entry && !item.entries.some(record => record.id === entry.id)) return 'Хэмжилт устсан байна.';
          const updated = entry ? item.entries.map(record => record.id === entry.id ? next : record) : [...item.entries, next];
          return { ...item, entries: updated };
        });
        if (error) return error;
        refresh(active ? '[data-progress-record]' : '[data-progress-archive]');
      });
    }

    root.querySelector('[data-progress-new]').onclick = () => editGoal(null);
    const edit = root.querySelector('[data-progress-goal]');
    if (edit) edit.onclick = () => editGoal(goal);
    const archive = root.querySelector('[data-progress-archive]');
    if (archive) archive.onclick = () => {
      const error = editOneGoal(goal.id, item => ({ ...item, archived: active }));
      if (error) {
        root.querySelector('.progress-action-error').textContent = error;
        return;
      }
      selectedGoal = goal.id;
      refresh('[data-progress-archive]');
    };
    const record = root.querySelector('[data-progress-record]');
    if (record) record.onclick = () => editEntry();
    root.querySelectorAll('[data-progress-edit]').forEach(button => {
      button.onclick = () => editEntry(entries.find(entry => entry.id === button.dataset.progressEdit));
    });
    root.querySelectorAll('[data-progress-delete]').forEach(button => {
      button.onclick = () => confirmAction('Хэмжилтийг устгах уу?', () => {
        const error = editOneGoal(goal.id, item => ({
          ...item, entries: item.entries.filter(entry => entry.id !== button.dataset.progressDelete),
        }));
        if (error) return error;
        refresh(active ? '[data-progress-record]' : '[data-progress-archive]');
      });
    });
  }

  function leave() {
    observer?.disconnect();
    observer = undefined;
  }

  return { render, leave };
})();

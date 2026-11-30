globalThis.CourtlineProgress = (() => {
  const storageKey = 'courtline-progress-v1';
  const presets = {
    0: ['Зүсэлтийн цаг', 80, '10 удаа дамжуулсны дараа зүс. Дамжуулагчтайгаа таарч сул гарсан оролдлогыг тоол.', '3 гараа, 2 довтолгооны самбар, 2 дамжуулалт. Бөмбөггүй үеийн нөлөөг дасгалаар хэмж.', 10],
    3: ['Самбарын өмнөх хаалт', 80, '10 шидэлтийн дараа хүнээ эхэлж хаа. Өрсөлдөгчийг самбарын шугамаас холдуулсан бол амжилттай.', '14 самбар, 4 хаалт. Самбарын өмнөх байрлалыг тусад нь хэмж.', 10],
    4: ['Дарамтаас алдалтгүй гарах', 80, '10 шахалттай эзэмшилт тогло. Ойрын эсвэл голын гарцаар бөмбөгийг хяналттай гаргасныг тоол.', '7 дамжуулалт, 13 алдалт. Дарамт ирэхээс өмнө гарцаа хар.', 10],
    5: ['Бөмбөг аваад гурваас шидэх', 50, 'Ижил хоёр цэгээс тус бүр 10 сул шидэлт хий. Бөмбөг авахаас өмнө хөлөө бэлд.', 'Тоглолтын 3P 3/10. Чөлөөтэй шидэлтийн үр дүнг бэлтгэл дээр тусад нь хэмж.', 20],
    6: ['Торгуулийн шидэлт', 75, 'Бэлтгэлийн төгсгөлд 20 торгуулийн шидэлт хий. Шидэлт бүрд ижил бэлтгэл хөдөлгөөн ашигла.', 'Тоглолтын FT 11/17, 2P 13/22. Бэлтгэлийн торгуулийн суурийг шинээр хэмж.', 20],
    7: ['Бөмбөг авсны дараах эхний дамжуулалт', 80, '10 самбар эсвэл сул бөмбөгөөс эхэл. Эргэж харсны дараа ойрын сул хүнд хүргэсэн дамжуулалтыг тоол.', '3 самбар, 2 таслалт. Бөмбөг авсны дараах шийдвэрийг ажигла.', 10],
    8: ['Жигүүрийн шуурхай шийдвэр', 80, '10 удаа жигүүрт бөмбөг ав. Хамгаалагчийн байрлалаас шалтгаалж шид, нэвтэр эсвэл дамжуул. Зөв сонголтыг тоол.', '2P 2/10, 5 алдалт. Бөмбөг хүлээж авахаас өмнө хамгаалагчаа хар.', 10],
    9: ['Довтолгооны самбарын дараах шийдвэр', 80, '10 самбарын нөхцөл үүсгэ. Сул бол дуусга, шахалттай бол бөмбөгийг гадна талд гарга. Зөв сонголтыг тоол.', '15 самбарын 7 нь довтолгоо, 2P 2/9. Самбарын дараах шийдвэрээ хэмж.', 10],
    10: ['Самбараас эхний дамжуулалт', 80, '10 хамгаалалтын самбараас эхэл. Бөмбөгөө хамгаалж сул хамгаалагчид хүргэсэн эхний дамжуулалтыг тоол.', '10 самбар, 3 дамжуулалт. Самбараас довтолгоо эхлүүлэх үүргээ давт.', 10],
    13: ['Хоёрын эсрэг нэгийн шийдвэр', 80, '10 удаа 2-ын эсрэг 1 тогло. Хамгаалагчийг өөртөө татаж зөв мөчид дамжуулах эсвэл өөрөө дуусга.', '3 дамжуулалт, 1 алдалт; 3P 4/9. Хоёр дахь бөмбөг зөөгчийн шийдвэрийг хэмж.', 10],
    15: ['Булангийн гурван оноо', 40, 'Булан тус бүрээс 10 сул шидэлт хий. Ижил зай, ижил дамжуулалтын нөхцөл ашигла.', '6 дамжуулалт, 4 таслалт, тоглолтын 3P 2/11. Бэлтгэлийн шидэлтийг тусад нь хэмж.', 20],
    17: ['Шахалттай үед бөмбөгөө гаргах', 80, '10 удаа хамгаалагч дөхөж ирэхэд бөмбөг ав. Сул зай руу нэвтэр эсвэл ойрын хүнд дамжуул.', '2P 4/6, 3P 0/6; Montebello-той тоглоход 4 алдалт. Нэг үйлдлээр шийдвэр гарга.', 10],
    18: ['Будган дотор бөмбөг хамгаалах', 80, '10 удаа будганд бөмбөг ав. Тулгуур хөлөө хадгалж, бөмбөг алдалгүй ойрын хүнд гаргасныг тоол.', 'Тайланд 2:59 минут тоглосон. Бэлтгэлийн хэмжилтээр суурь тогтооно.', 10],
    19: ['Хагас талбайд довтолгоо эхлүүлэх', 80, '10 эхлэлтэд багийн байрлалыг дуудаж, эхний дамжуулалтаа сул хүнд өг. Амжилттай эхлүүлсэн эзэмшилтийг тоол.', 'Тайланд 2:22 минутад 4 оноо. Цөөн минутад тулгуурласан үнэлгээ.', 10],
  };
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
    if (data[player.id]?.length) return data[player.id];
    const preset = assignedPreset(player);
    if (!preset) return [];
    const [title, target, protocol, , repetitions] = preset;
    return [{ id: 'initial', title, target, protocol, repetitions, kind: 'ratio', direction: 'higher', unit: '', entries: [] }];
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
        const goal = goalsFor(data, member)[0];
        return { member, goal, ...review(goal) };
      });
      const measured = members.filter(item => item.latest).length;
      const steady = members.filter(item => item.status === 'steady').length;
      const visible = positionFilter ? members.filter(item => item.member.position === positionFilter) : members;
      root.innerHTML = `
        <header class="page-header"><h1>Тоглогчдын ахиц</h1></header>
        <div class="progress-kpis" aria-label="Багийн ахиц">
          ${[['Тоглогч', members.length], ['Хэмжилттэй', measured], ['2 дараалан хүрсэн', steady]]
            .map(([label, value]) => `<div class="card"><small>${label}</small><strong>${value}</strong></div>`).join('')}
        </div>
        <div class="progress-list-title"><h2>Хувийн зорилт</h2>
          <select data-progress-role aria-label="Байрлалаар шүүх">
            <option value="">Бүх байрлал</option>
            ${CourtlineRotation.positions.map(position => `<option${position === positionFilter ? ' selected' : ''}>${position}</option>`).join('')}
          </select></div>
        <div class="progress-grid">${visible.map(({ member, goal, latest, status }) => `
          <button type="button" class="card progress-member" data-progress-player="${escape(member.id)}">
            <span class="progress-player-name"><span class="jersey">${member.number}</span> ${escape(member.name)} <small>${escape(member.position || '—')}</small></span>
            <span class="progress-current">${goal ? escape(goal.title) : 'Зорилт нэмэх'}</span>
            <span class="progress-member-footer"><span class="progress-status" data-status="${status}">${goal ? statuses[status] : 'Зорилтгүй'}</span>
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
    const goal = goals.find(item => item.id === selectedGoal) || goals[0];
    const active = goal && goal.id === goals[0].id;
    const { entries, first, latest, repetitions, mixedSample, status } = review(goal);
    const matches = (CourtlineStatsData.reportsByPlayer.get(CourtlineStatsData.reportIdFor(player)) ?? []).filter(row => row.played);
    const played = matches.reduce((sum, row) => sum + row.seconds, 0);
    const evidence = assignedPreset(player)?.[3];
    const difference = entries.length > 1 ? rounded(latest.value - first.value) : null;
    const detail = difference === null ? null : `${difference > 0 ? '+' : ''}${difference}${goal.kind === 'ratio' ? ' нэгж хувь' : goal.unit ? ' ' + goal.unit : ''}`;
    const nextStep = status === 'steady' ? 'Ижил сорилыг ахиулж шинэ зорилт тавь.'
      : status === 'reached' ? 'Дараагийн бэлтгэлд ижил нөхцөлд давтан баталгаажуул.'
      : entries.length > 1 && (goal.direction === 'lower' ? difference > 0 : difference < 0)
        ? 'Сууриас ухарсан үзүүлэлтийг ижил нөхцөлд дахин шалга.'
        : 'Дараагийн бэлтгэлд ижил нөхцөлд давт.';
    root.innerHTML = `
      <button type="button" class="quiet page-back" data-progress-back>← Тоглогчдын ахиц</button>
      <header class="page-header progress-profile-title"><div>
        <h1>#${player.number} ${escape(player.name)}</h1><p>${escape(player.position || 'Байрлал оноогоогүй')}</p></div>
        <div class="header-actions">${active ? '<button type="button" class="primary" data-progress-record>＋ Хэмжилт</button>' : ''}
          <button type="button" class="${goal ? 'secondary' : 'primary'}" data-progress-goal>${active ? 'Зорилт засах' : 'Шинэ зорилт'}</button>
        </div>
      </header>
      ${goals.length > 1 ? `<label class="progress-history-select">Зорилт<select data-progress-history>
        ${goals.map((item, index) => `<option value="${escape(item.id)}"${item.id === goal.id ? ' selected' : ''}>${index ? '' : 'Одоогийн · '}${escape(item.title)}</option>`).join('')}</select></label>` : ''}
      ${goal ? `<section class="card progress-goal-card"><div class="section-heading"><h2>${escape(goal.title)}</h2>
        <span class="progress-status" data-status="${status}">${statuses[status]}</span></div>
        <p class="progress-protocol">${escape(goal.protocol)}</p>
        <div class="progress-values">${[
          ['Суурь', amount(goal, first?.value)], ['Сүүлийн', amount(goal, latest?.value)],
          ['Зорилт', `${goal.direction === 'lower' ? '≤' : '≥'} ${amount(goal, goal.target)}`],
        ].map(([label, value]) => `<div><small>${label}</small><strong>${escape(value)}</strong></div>`).join('')}</div>
        ${latest ? `<div class="progress-chart-area"><div class="progress-chart-heading"><strong>Бэлтгэлийн хэмжилт</strong>
            <span>${detail ? escape(detail) + ' · сууриас' : first.date.replaceAll('-', '.')}</span></div>
          <canvas id="progress-chart" aria-label="${entries.length} хэмжилт, суурь ${escape(amount(goal, first.value))}, сүүлийн ${escape(amount(goal, latest.value))}"></canvas>
          <p class="progress-chart-key">Тасархай шугам · зорилт${entries.length > 10 ? ' · Сүүлийн 10 хэмжилт' : ''}</p>
          ${mixedSample ? '<p class="progress-chart-key">○ Өөр тооны оролдлого · трендэд ороогүй</p>' : ''}
          ${active ? `<div class="progress-next"><p>${nextStep}</p>
            <button type="button" class="quiet" data-progress-new>Шинэ зорилт</button></div>` : ''}</div>`
          : '<p class="progress-empty">Ижил нөхцөлд эхний сорилоо хийж, суурь хэмжилтээ оруулна уу.</p>'}
      </section>` : '<p class="card progress-empty">Эхний зорилтоо үүсгэнэ үү.</p>'}
      ${played ? `<section class="card progress-evidence"><div class="section-heading"><h2>Тоглолтын ажиглалт</h2><small>${matches.length} тоглолт · ${minutes(played)} мин</small></div><p>${escape(evidence || 'Тоглолтын дүнг статистикийн хэсгээс харна.')}</p></section>` : ''}
      ${entries.length ? `<details class="card stats-details progress-log" open><summary>Хэмжилтийн түүх · ${entries.length}</summary>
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
        if (index < 0) return 'Энэ зорилт олдсонгүй.';
        const next = change(current[index]);
        return typeof next === 'string' ? next : current.map((item, position) => position === index ? next : item);
      });
    }

    function editGoal(existing) {
      const kind = existing?.kind || 'ratio';
      const form = openDialog(existing ? 'Зорилт засах' : 'Шинэ зорилт', `
        <div class="progress-fields">
        <label>Зорилт<input name="title" required maxlength="80" value="${escape(existing?.title)}"></label>
        <label>Сорилын нөхцөл<textarea name="protocol" required rows="3">${escape(existing?.protocol)}</textarea></label>
        <div class="form-grid">
          <label>Хэмжих хэлбэр<select name="kind"${existing?.entries.length ? ' disabled' : ''}>
            <option value="ratio"${kind === 'ratio' ? ' selected' : ''}>Амжилтын хувь</option>
            <option value="number"${kind === 'number' ? ' selected' : ''}>Тоон үзүүлэлт</option>
          </select></label>
          <label>Чиглэл<select name="direction">
            <option value="higher">Ихсэх</option>
            <option value="lower"${existing?.direction === 'lower' ? ' selected' : ''}>Буурах</option>
          </select></label>
          <label>Зорилтот дүн<input name="target" type="number" required min="0" step="any" value="${escape(existing?.target)}"></label>
          <label data-progress-unit>Нэгж<input name="unit" maxlength="16" value="${escape(existing?.unit)}" placeholder="мин, сек, удаа"></label>
          <label data-progress-repetitions>Сорилын оролдлого<input name="repetitions" type="number" min="1" step="1" value="${escape(existing?.repetitions)}"></label>
        </div></div>`, 'Хадгалах', values => {
          const title = values.get('title').trim();
          const protocol = values.get('protocol').trim();
          const type = values.get('kind') || kind;
          const target = Number(values.get('target'));
          const repetitions = Number(values.get('repetitions'));
          if (!title || !protocol) return 'Зорилт, сорилын нөхцөлөө бичнэ үү.';
          if (values.get('target') === '' || !Number.isFinite(target) || target < 0 || (type === 'ratio' && target > 100)) return 'Зорилтот дүнгээ шалгана уу.';
          if (type === 'ratio' && values.get('repetitions') && (!Number.isInteger(repetitions) || repetitions < 1)) return 'Сорилын оролдлогын тоог шалгана уу.';
          const update = { title, protocol, kind: type, target, direction: values.get('direction'),
            unit: type === 'number' ? values.get('unit').trim() : '', repetitions: type === 'ratio' && repetitions ? repetitions : null };
          const id = existing?.id || uid();
          const error = existing ? editOneGoal(id, item => ({ ...item, ...update }))
            : saveGoals(player, current => [{ id, ...update, entries: [] }, ...current]);
          if (error) return error;
          selectedGoal = id;
          refresh('[data-progress-record]');
        });
      function syncUnit() {
        const ratio = form.elements.kind.value === 'ratio';
        form.querySelector('[data-progress-unit]').hidden = ratio;
        form.elements.unit.disabled = ratio;
        form.querySelector('[data-progress-repetitions]').hidden = !ratio;
        form.elements.repetitions.disabled = !ratio;
        if (ratio) form.elements.target.max = '100';
        else form.elements.target.removeAttribute('max');
      }
      form.elements.kind.onchange = syncUnit;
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
        refresh(active ? '[data-progress-record]' : '[data-progress-history]');
      });
    }

    root.querySelector('[data-progress-goal]').onclick = () => editGoal(active ? goal : null);
    const nextGoal = root.querySelector('[data-progress-new]');
    if (nextGoal) nextGoal.onclick = () => editGoal(null);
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
        refresh(active ? '[data-progress-record]' : '[data-progress-history]');
      });
    });
  }

  function leave() {
    observer?.disconnect();
    observer = undefined;
  }

  return { render, leave };
})();

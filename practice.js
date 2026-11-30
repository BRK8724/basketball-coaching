globalThis.CourtlinePractice = (() => {
  const reminder = 'Хүн бүр өөрийн усны сав, усаа авчраарай.';
  const weekdays = ['Ням', 'Даваа', 'Мягмар', 'Лхагва', 'Пүрэв', 'Баасан', 'Бямба'];
  const storageKey = 'courtline-practices-v1';
  let activeWeek;

  function getEntries() {
    try {
      const entries = JSON.parse(localStorage.getItem(storageKey));
      return Array.isArray(entries) ? entries : [];
    } catch {
      return [];
    }
  }

  function setEntries(entries) {
    try {
      localStorage.setItem(storageKey, JSON.stringify(entries));
      return true;
    } catch {
      return false;
    }
  }

  function today() {
    const date = new Date();
    return [date.getFullYear(), date.getMonth() + 1, date.getDate()]
      .map(value => String(value).padStart(2, '0')).join('-');
  }

  function day(date) {
    return new Date(date + 'T00:00:00Z');
  }

  function shiftDate(date, days) {
    const result = day(date);
    result.setUTCDate(result.getUTCDate() + days);
    return result.toISOString().slice(0, 10);
  }

  function weekOf(date) {
    return shiftDate(date, -((day(date).getUTCDay() + 6) % 7));
  }

  function validDate(value) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const date = day(value);
    return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
  }

  function weekLabel(week) {
    const end = shiftDate(week, 6);
    const format = date => date.replaceAll('-', '.');
    return `${format(week)} – ${format(end.startsWith(week.slice(0, 4)) ? end.slice(5) : end)}`;
  }

  function dayLabel(date) {
    return `${weekdays[day(date).getUTCDay()]} · ${date.slice(5).replace('-', '.')}`;
  }

  function groupedWeek(entries, week) {
    const end = shiftDate(week, 7);
    const selected = entries.filter(entry => entry.date >= week && entry.date < end)
      .sort((a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time));
    return [...Map.groupBy(selected, entry => entry.date)];
  }

  function wrapText(context, text, width) {
    return text.split('\n').flatMap(paragraph => {
      const lines = [];
      let line = '';
      for (const word of paragraph.trim().split(/\s+/)) {
        const next = line ? `${line} ${word}` : word;
        if (context.measureText(next).width <= width) {
          line = next;
          continue;
        }
        if (line) lines.push(line);
        line = '';
        for (const character of word) {
          if (line && context.measureText(line + character).width > width) {
            lines.push(line);
            line = '';
          }
          line += character;
        }
      }
      return [...lines, line];
    });
  }

  function makeImage(groups, week) {
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    const font = (size, weight = 400) => `${weight} ${size}px system-ui, sans-serif`;
    const width = 720;
    const rows = groups.map(([date, practices]) => ({
      date,
      practices: practices.map(entry => {
        context.font = font(22);
        return { ...entry, lines: wrapText(context, entry.plan, 518) };
      }),
    }));
    const height = 234 + rows.reduce((total, row) => total + 61
      + row.practices.reduce((sum, entry) => sum + 34 + entry.lines.length * 31, 0), 0);
    const scale = Math.min(1.5, 4096 / height);
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    context.scale(canvas.width / width, canvas.height / height);
    context.textBaseline = 'top';
    const text = (value, x, y, size, color, weight) => {
      context.font = font(size, weight);
      context.fillStyle = color;
      context.fillText(value, x, y);
    };

    context.fillStyle = '#f6f4ef';
    context.fillRect(0, 0, width, height);
    context.fillStyle = '#182226';
    context.fillRect(0, 0, width, 137);
    text('Expanse', 34, 23, 19, '#f2a567', 700);
    text('Бэлтгэлийн хуваарь', 34, 48, 37, '#fffefa', 750);
    text(weekLabel(week), 35, 100, 20, '#f9e9d8', 500);
    context.fillStyle = '#fbecde';
    context.fillRect(32, 155, width - 64, 49);
    text(reminder, 48, 166, 20, '#523021', 700);

    let y = 219;
    for (const row of rows) {
      const boxHeight = 48 + row.practices.reduce((total, entry) => total + 34 + entry.lines.length * 31, 0);
      context.fillStyle = '#fffefa';
      context.fillRect(32, y, width - 64, boxHeight);
      text(dayLabel(row.date), 49, y + 12, 22, '#20292c', 750);
      let rowY = y + 48;
      for (const entry of row.practices) {
        context.fillStyle = '#e5e1d9';
        context.fillRect(49, rowY, width - 98, 1);
        text(entry.time, 49, rowY + 13, 22, '#523021', 750);
        entry.lines.forEach((line, index) => text(line, 146, rowY + 13 + index * 31, 22, '#20292c'));
        rowY += 34 + entry.lines.length * 31;
      }
      y += boxHeight + 13;
    }
    return new Promise((resolve, reject) => canvas.toBlob(blob => {
      if (blob) resolve(blob);
      else reject(new Error('PNG үүсгэж чадсангүй.'));
    }, 'image/png'));
  }

  async function downloadWeek(groups, week) {
    const blob = await makeImage(groups, week);
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `expanse-beltgel-${week}.png`;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  }

  function render(root, options) {
    const { openDialog, confirmAction, escape, uid } = options;
    const currentDate = today();
    const currentWeek = weekOf(currentDate);
    activeWeek ??= currentWeek;
    const week = activeWeek;
    const groups = groupedWeek(getEntries(), week);
    root.innerHTML = `
      <header class="page-header"><h1>Бэлтгэлийн хуваарь</h1>
        <div class="header-actions">
          <button type="button" class="secondary" data-practice-png${groups.length ? '' : ' disabled'}>PNG татах</button>
          <button type="button" class="primary" data-practice-add>＋ Бэлтгэл нэмэх</button>
        </div>
      </header>
      <p class="practice-reminder">${reminder}</p>
      <div class="card practice-calendar">
        <div class="practice-week">
          <button type="button" class="icon-button" data-week-step="-7" aria-label="Өмнөх долоо хоног">←</button>
          <div><strong aria-live="polite">${weekLabel(week)}</strong>
            ${week === currentWeek ? '' : '<button type="button" class="quiet" data-current-week>Энэ долоо хоног</button>'}
          </div>
          <button type="button" class="icon-button" data-week-step="7" aria-label="Дараагийн долоо хоног">→</button>
        </div>
        <p class="form-error practice-error" role="alert"></p>
        ${groups.length ? `<div class="practice-days">${groups.map(([date, practices]) => `
          <section class="practice-day">
            <h2>${dayLabel(date)}</h2>
            <ul>${practices.map(entry => `<li>
              <time datetime="${entry.date}T${entry.time}">${entry.time}</time>
              <p class="practice-plan">${escape(entry.plan)}</p>
              <div class="practice-actions">
                <button type="button" class="quiet" data-practice-edit="${escape(entry.id)}" aria-label="${dayLabel(date)} ${entry.time} бэлтгэл засах">Засах</button>
                <button type="button" class="quiet danger" data-practice-delete="${escape(entry.id)}" aria-label="${dayLabel(date)} ${entry.time} бэлтгэл устгах">Устгах</button>
              </div>
            </li>`).join('')}</ul>
          </section>`).join('')}</div>` : '<p class="practice-empty">Энэ долоо хоногт бэлтгэл бүртгээгүй.</p>'}
      </div>`;

    function refresh(selector) {
      render(root, options);
      root.querySelector(selector)?.focus({ preventScroll: true });
    }

    function edit(entry) {
      const date = entry?.date ?? (week === currentWeek ? currentDate : week);
      openDialog(entry ? 'Бэлтгэл засах' : 'Бэлтгэл нэмэх',
        `<div class="practice-form">
          <div class="form-grid">
            <label>Өдөр<input type="date" name="date" value="${date}" required></label>
            <label>Цаг<input type="time" name="time" value="${entry?.time ?? ''}" required></label>
          </div>
          <label>Хийх бэлтгэл<textarea name="plan" rows="5" required>${escape(entry?.plan)}</textarea></label>
        </div>`, 'Хадгалах', form => {
          const date = form.get('date');
          const time = form.get('time');
          const plan = form.get('plan').trim();
          if (!validDate(date) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) return 'Өдөр, цагаа оруулна уу.';
          if (!plan) return 'Хийх бэлтгэлээ бичнэ үү.';
          const next = { id: entry?.id ?? uid(), date, time, plan };
          const entries = getEntries();
          if (entry && !entries.some(item => item.id === entry.id)) return 'Энэ бэлтгэл устсан байна.';
          const updated = entry ? entries.map(item => item.id === entry.id ? next : item) : [...entries, next];
          if (!setEntries(updated)) return 'Хадгалж чадсангүй.';
          activeWeek = weekOf(date);
          refresh('[data-practice-add]');
        });
    }

    root.querySelectorAll('[data-week-step]').forEach(button => {
      button.onclick = () => {
        activeWeek = shiftDate(week, Number(button.dataset.weekStep));
        refresh(`[data-week-step="${button.dataset.weekStep}"]`);
      };
    });
    const reset = root.querySelector('[data-current-week]');
    if (reset) reset.onclick = () => {
      activeWeek = currentWeek;
      refresh('[data-practice-add]');
    };
    root.querySelector('[data-practice-add]').onclick = () => edit();
    root.querySelectorAll('[data-practice-edit]').forEach(button => {
      button.onclick = () => {
        const entry = getEntries().find(item => item.id === button.dataset.practiceEdit);
        if (entry) edit(entry);
        else refresh('[data-practice-add]');
      };
    });
    root.querySelectorAll('[data-practice-delete]').forEach(button => {
      button.onclick = () => confirmAction('Бэлтгэлийг устгах уу?', () => {
        if (!setEntries(getEntries().filter(entry => entry.id !== button.dataset.practiceDelete))) return 'Хадгалж чадсангүй.';
        refresh('[data-practice-add]');
      });
    });
    const download = root.querySelector('[data-practice-png]');
    const error = root.querySelector('.practice-error');
    download.onclick = async () => {
      download.disabled = true;
      error.textContent = '';
      try {
        await downloadWeek(groups, week);
      } catch {
        error.textContent = 'Зураг татаж чадсангүй.';
      } finally {
        download.disabled = false;
      }
    };
  }

  return { render };
})();

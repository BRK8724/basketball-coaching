globalThis.CourtlineStats = (() => {
  const { games, reportIdFor, reportsByPlayer } = CourtlineStatsData;
  const columns = [
    ['points', 'PTS', 'Оноо'], ['fg', 'FG', 'Талбайн шидэлт'],
    ['two', '2P', 'Хоёр онооны шидэлт'], ['three', '3P', 'Гурван онооны шидэлт'],
    ['free', 'FT', 'Торгуулийн шидэлт'], ['offensive', 'OREB', 'Довтолгооны самбар'],
    ['defensive', 'DREB', 'Хамгаалалтын самбар'], ['rebounds', 'REB', 'Нийт самбар'],
    ['assists', 'AST', 'Оновчтой дамжуулалт'], ['turnovers', 'TO', 'Бөмбөг алдалт'],
    ['steals', 'STL', 'Бөмбөг таслалт'], ['blocks', 'BLK', 'Хаалт'],
    ['fouls', 'PF', 'Гаргасан алдаа'], ['drawn', 'FD', 'Авсан алдаа'],
    ['plusMinus', '+/−', 'Талбайд байх үеийн онооны зөрүү'],
  ];
  const gameConclusions = {
    '2026111406': '2-р үе 23–5 · 14 таслалт · 16 довтолгооны самбар.',
    '202611220': '27 алдалт · 2 онооны шидэлтээс 20–46.',
    '2026112902': '50–46-аар тэргүүлээд 4-р үеийг 8–15-аар алдсан.',
  };

  function combine(lines) {
    return Object.fromEntries(columns.map(([key]) => {
      if (Array.isArray(lines[0]?.[key])) {
        return [key, lines.reduce(([made, tried], line) => [made + line[key][0], tried + line[key][1]], [0, 0])];
      }
      const amounts = lines.map(line => line[key]).filter(value => value !== null);
      return [key, amounts.length ? amounts.reduce((sum, value) => sum + value, 0) : null];
    }));
  }

  const team = combine(games.map(game => game.team));

  function summarize(roster) {
    return roster.map(player => {
      const reportId = reportIdFor(player);
      const rows = reportsByPlayer.get(reportId) || [];
      const played = rows.filter(row => row.played);
      return { ...player, reportId, reported: rows.length, reportName: rows[0]?.name,
        reportNumbers: [...new Set(rows.map(row => row.number))].sort((a,b) => a-b),
        played: played.length,
        started: played.filter(row => row.started).length,
        seconds: played.reduce((sum, row) => sum + row.seconds, 0),
        stats: played.length ? combine(played.map(row => row.stats)) : null };
    }).sort((a, b) => (b.stats?.points ?? -1) - (a.stats?.points ?? -1) || a.number - b.number);
  }

  const pct = ([made, tried]) => (tried ? (made * 100 / tried).toFixed(1) : '0.0') + '%';
  const clock = seconds => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
  const date = value => value.replaceAll('-', '.');
  const signed = value => value > 0 ? '+' + value : String(value);

  const cell = (stats, key) => {
    const value = stats?.[key];
    if (value === null || value === undefined) return '<td>—</td>';
    if (Array.isArray(value)) return `<td class="shooting"><span>${value.join('/')}</span><small>${pct(value)}</small></td>`;
    return `<td${key === 'points' ? ' class="stat-points"' : ''}>${key === 'plusMinus' ? signed(value) : value}</td>`;
  };

  const headings = () => columns.map(([key, label, title]) =>
    `<th scope="col" title="${title}"${key === 'points' ? ' class="stat-points"' : ''}>${label}</th>`).join('');
  const cells = stats => columns.map(([key]) => cell(stats, key)).join('');

  function table(players, game, escape) {
    const rows = players.map(player => {
      if (!game) return player;
      const report = game.players.find(row => row.id === player.reportId);
      return { ...player, reportNumber: report?.number, seconds: report?.seconds,
        played: report?.played, started: report?.started, hasRow: Boolean(report), stats: report?.stats };
    });
    return `<div class="table-scroll stats-scroll" tabindex="0" role="region" aria-label="Тоглогчдын дэлгэрэнгүй статистик">
      <table class="box-score"><thead><tr><th scope="col" class="sticky-player">Тоглогч</th><th scope="col">Одоогийн №</th><th scope="col">Тайлангийн №</th>
      ${game ? '' : '<th scope="col" title="Тоглосон">GP</th><th scope="col" title="Гараанд гарсан">GS</th>'}
      <th scope="col">MIN</th>${headings()}</tr></thead><tbody>
      ${rows.map(row => `<tr><th scope="row" class="sticky-player"><button class="player-link" data-stats-player="${escape(row.id)}">${escape(row.name)}</button>${row.reportName ? `<small class="report-identity">${escape(row.reportName)}</small>` : ''}</th>
      <td>#${row.number}</td><td>${game
        ? row.reportNumber === undefined ? '—' : '#' + row.reportNumber + (row.started ? '<sup aria-label="Гараа">*</sup>' : '')
        : row.reportNumbers.length ? row.reportNumbers.map(number => '#' + number).join(', ') : '—'}</td>
      ${game ? '' : `<td>${row.reported ? row.played : '—'}</td><td>${row.reported ? row.started : '—'}</td>`}
      <td>${row.played ? clock(row.seconds) : !row.reported ? 'Холбоогүй' : game ? row.hasRow ? 'DNP' : 'Бүртгэлгүй' : 'DNP'}</td>${cells(row.stats)}</tr>`).join('')}
      </tbody><tfoot><tr><th scope="row" class="sticky-player">Багийн нийт</th><td>—</td><td>—</td>
      ${game ? '' : `<td>${games.length}</td><td>—</td>`}<td>—</td>${cells(game?.team ?? team)}</tr></tfoot></table>
      </div>`;
  }

  function cards(items) {
    return `<div class="stats expanse-kpis">${items.map(([label, value]) =>
      `<div class="card stat"><small>${label}</small><strong>${value}</strong></div>`).join('')}</div>`;
  }

  const individualNotes = {
    0: ['3 гараа, 2 довтолгооны самбар, 2 дамжуулалт.', 'Дамжуулсны дараа сул зай руу зүс.'],
    3: ['21 оноо, 14 самбар, 4 хаалт. 3P 4/7.', 'Довтолгооны самбарын дараа шидэх эсвэл бөмбөг гаргах шийдвэрээ давт.'],
    4: ['23 оноо, 7 дамжуулалт, 5 таслалт.', '13 алдалт. Дарамт ирэхээс өмнө ойрын гарцаа хар.'],
    5: ['11 оноо, 5 самбар, 3 таслалт.', '3P 3/10, 4 алдалт. Сул шидэлтээ ялгаж, шахалт ирвэл бөмбөгөө гарга.'],
    6: ['37 оноо, 15 самбар. 2P 13/22.', 'Заслонгийн дараа цагираг руу ор. Торгуулийн шидэлт 11/17.'],
    7: ['3 самбар, 2 таслалт.', 'Самбарын дараах эхний дамжуулалт, торгуулийн шидэлтээ давт.'],
    8: ['10 оноо, 5 самбар. 3P 2/3.', '2P 2/10, 5 алдалт. Бөмбөг авмагцаа шийдвэрээ гарга.'],
    9: ['21 оноо, 15 самбарын 7 нь довтолгоо, 5 таслалт.', '2P 2/9. Шахалттай ойрын шидэлт, бөмбөгөө гадна буцаахыг давт.'],
    10: ['10 самбар, 3 дамжуулалт. FG 3/4.', 'Самбарын дараа эхний дамжуулалтаа хурдан гарга.'],
    13: ['15 оноо, 3 дамжуулалт, 1 алдалт. 3P 4/9.', 'Эсрэг баг шидэлтийг хаахаар ирэхэд нэвтрэх, дамжуулахыг давт.'],
    15: ['9 оноо, 8 самбар, 6 дамжуулалт, 4 таслалт.', '3P 2/11. Дарамттай үеийн дамжуулалт, сул шидэлтээ давт.'],
    17: ['8 оноо, 8 самбар. 2P 4/6.', '3P 0/6. Сул зай руу зүсэж, дарамтын үед ойрын гарцаа ашигла.'],
    18: ['2:59 минут. Дүгнэхэд бага түүвэр.', 'Самбарын өмнө хүнээ хааж, бөмбөгөө хамгаалан ойрын хүнд гарга.'],
    19: ['2:22 минутад 4 оноо.', 'Бөмбөг авахаасаа өмнө шидэх эсвэл дамжуулах сонголтоо хар.'],
  };

  function analysisContent(player, escape) {
    if (!player.reported) return `<p class="analysis-warning"><a href="#roster">Бүрэлдэхүүн</a> дээр тайлангийн нэрийг холбоно.</p>`;
    const notes = individualNotes[player.reportId];
    const sample = player.played > 0 ? `${player.played} тоглолт · ${clock(player.seconds)} мин · ${player.stats.points} оноо`
      : `${player.reported} тайланд DNP`;
    const strength = notes?.[0] || (player.played
      ? `Тайланд ${player.stats.points} оноо, ${player.stats.rebounds} самбар, ${player.stats.assists} оновчтой дамжуулалт бүртгэгдсэн.`
      : 'Тоглоогүй.');
    const work = notes?.[1] || 'Шидэлт, алдалт, хамгаалалтын байрлалыг тэмдэглэ.';
    return `
      <p class="analysis-sample">${sample} · EFF/8 ${formatRate(efficiencyRate(player))}</p>
      <p class="analysis-sample">Тайлан · ${escape(player.reportName)} ${player.reportNumbers.map(number => '#' + number).join(', ')}</p>
      <dl class="player-observations"><dt>Сайн үзүүлэлт</dt><dd>${strength}</dd><dt>Ажиллах зүйл</dt><dd>${work}</dd></dl>`;
  }

  function playerAnalysis(player, escape) {
    return `<section class="card analysis-profile"><div class="section-heading"><h2>#${player.number} ${escape(player.name)}</h2></div>
      <div class="player-analysis-body">${analysisContent(player, escape)}</div></section>`;
  }

  const sampleSeconds = 8 * 60;
  const efficiency = stats => stats
    ? stats.points + stats.rebounds + stats.assists + stats.steals + stats.blocks
      - (stats.fg[1] - stats.fg[0]) - (stats.free[1] - stats.free[0]) - stats.turnovers
    : null;
  const efficiencyRate = player => player.seconds ? efficiency(player.stats) * sampleSeconds / player.seconds : null;
  const formatRate = value => value === null ? '—' : value.toFixed(1);

  function efficiencyTable(players, escape) {
    const ranked = [...players].sort((a, b) =>
      Number(b.seconds >= sampleSeconds) - Number(a.seconds >= sampleSeconds)
      || (efficiencyRate(b) ?? -Infinity) - (efficiencyRate(a) ?? -Infinity)
      || a.number - b.number);
    return `<section class="card table-card efficiency-card" id="efficiency-list" tabindex="-1">
      <div class="section-heading"><h2>Efficiency</h2><span class="count">${ranked.length}</span></div>
      <div class="table-scroll stats-scroll" tabindex="0" role="region" aria-label="Тоглогчдын efficiency эрэмбэ">
      <table class="box-score efficiency-table"><thead><tr><th scope="col" class="sticky-player">Тоглогч</th>
      <th scope="col">Мин</th><th scope="col">EFF</th><th scope="col">EFF/8</th></tr></thead>
      <tbody>${ranked.map(player => `<tr>
        <th scope="row" class="sticky-player"><button class="player-link" data-stats-player="${escape(player.id)}">#${player.number} ${escape(player.name)}</button>
          <small class="report-identity">${escape(player.position || '—')}${player.seconds > 0 && player.seconds < sampleSeconds ? ' · Бага түүвэр' : ''}</small></th>
        <td>${player.seconds ? clock(player.seconds) : player.reported ? 'DNP' : '—'}</td>
        <td>${efficiency(player.stats) ?? '—'}</td><td class="stat-points">${formatRate(efficiencyRate(player))}</td>
      </tr>`).join('')}</tbody></table></div>
      <details class="stats-formula"><summary>EFF тооцоо</summary><p>Оноо + самбар + дамжуулалт + таслалт + хаалт − алдсан шидэлт − алдсан торгууль − алдалт. 8 минутаас бага тоглосон хүмүүсийг жагсаалтын доор харуулна.</p></details></section>`;
  }

  function lineupEditor(roster, lineups, renderSelect) {
    const players = new Map(summarize(roster).map(player => [player.id, player]));
    const metrics = lineups.map(lineup => {
      const observed = lineup.map(id => players.get(id)).filter(player => player?.seconds > 0);
      const seconds = observed.reduce((sum, player) => sum + player.seconds, 0);
      const scale = seconds ? observed.length * sampleSeconds / seconds : 0;
      const total = key => seconds ? observed.reduce((sum, player) => sum + player.stats[key], 0) * scale : null;
      return { count: observed.length, seconds, limited: observed.some(player => player.seconds < sampleSeconds),
        eff: seconds ? observed.reduce((sum, player) => sum + efficiency(player.stats), 0) * scale : null,
        points: total('points'), rebounds: total('rebounds'), assists: total('assists'), turnovers: total('turnovers') };
    });
    return `<section class="card opening-lineups"><div class="section-heading"><div>
      <h2>Эхний хоёр үеийн тавт</h2><p>8 мин × 2 · 10 өөр тоглогч</p></div>
      <button class="secondary" data-action="reset-opening">Анхны тавт</button></div>
      <div class="opening-comparison" aria-label="Тавтын түүхэн EFF / 8 мин">${metrics.map((metric, index) =>
        `<div><small>${index + 1}-р үе · EFF/8</small><strong>${formatRate(metric.count === 5 ? metric.eff : null)}</strong>
        ${metric.limited ? '<small>Бага түүвэр</small>' : ''}</div>`).join('')}</div>
      <div class="opening-grid">${lineups.map((lineup, period) => {
        const metric = metrics[period];
        return `<section class="opening-team"><h3>${period + 1}-р үе</h3>
          <div class="opening-picks">${lineup.map((id, slot) => {
            const position = CourtlineRotation.positions[slot];
            const player = players.get(id);
            return `<div><span class="position">${position}</span>
              ${renderSelect(id, `${period + 1}-р үе · ${position}`, `data-opening-period="${period}" data-opening-slot="${slot}"`, true)}
              ${player?.position && player.position !== position ? `<small class="pick-evidence">Үндсэн ${player.position}</small>` : ''}
            </div>`;
          }).join('')}</div>
          <details class="stats-formula"><summary>Тавтын үзүүлэлт</summary>
            <div class="opening-metrics">${[['PTS', metric.points], ['REB', metric.rebounds], ['AST', metric.assists], ['TO', metric.turnovers]]
              .map(([label, value]) => `<div><small>${label}</small><strong>${formatRate(metric.count === 5 ? value : null)}</strong></div>`).join('')}</div>
            <p>${metric.count}/5 тоглогч · Түүхэн минут ${clock(metric.seconds)}</p>
          </details>
        </section>`;
      }).join('')}</div>
      <p class="box-legend">Түүхэн үзүүлэлтийг 8 минутад хөрвүүлэв. Өөр тавтын тоглогчийг сонгоход байр солигдоно.</p></section>`;
  }

  function positionReview() {
    return `<details class="card stats-details"><summary>Байрлалын зөвлөмж</summary>
      <ul class="compact-notes">
        <li><strong>PG</strong> Ja-д ойрын гарц бэлд. Bat-Enkh-ээр бөмбөг зөөлт хуваалц.</li>
        <li><strong>SG</strong> Ensapi-аар нэмэлт дамжуулалт хийлгэ. Bilguun-ийг цагираг руу зүсүүл.</li>
        <li><strong>SF</strong> Jamka, Jack буланд зай барина. Uko ойрын гарц өгнө.</li>
        <li><strong>PF</strong> Temka заслонгийн дараа орно. Tugsuu сул талаас самбарт орно.</li>
        <li><strong>C</strong> #3 Ochko цагираг хамгаална. Bamo самбарын дараа бөмбөг гаргана. #27 Ochko-г самбарын хаалтаар үнэл.</li>
      </ul></details>`;
  }

  function teamAnalysis() {
    return `<section class="card team-analysis"><div class="section-heading"><h2>Бэлтгэлийн зорилт</h2></div>
      <ul class="compact-notes">
        <li><strong>Алдалт ≤17.</strong> Хоёр хожигдолд 45 алдалт. Дарамтын үед ойрын ба голын гарцаа давт.</li>
        <li><strong>Хоёр онооны боломж.</strong> Хожигдлуудад 2P оноо 40–78, 3P оноо 51–30. Цагираг руу зүсэх, хамгаалалтын самбар хаахыг давт.</li>
        <li><strong>Төгсгөл ба торгууль.</strong> +4 оноо, 4:00 үлдсэн нөхцөлөөс тогло. Торгуулийн зорилт 70%.</li>
      </ul></section>`;
  }

  function profile(player, escape) {
    if (!player.reported) return playerAnalysis(player, escape);
    const history = games.map(game => {
      const row = game.players.find(item => item.id === player.reportId);
      return `<tr><th scope="row" class="sticky-player"><button class="player-link" data-stats-game="${game.id}">${game.opponent}</button></th>
      <td>${row ? '#' + row.number + (row.started ? '<sup aria-label="Гараа">*</sup>' : '') : '—'}</td>
      <td>${row?.played ? clock(row.seconds) : row ? 'DNP' : 'Бүртгэлгүй'}</td>${cells(row?.stats)}</tr>`;
    }).join('');
    return `${playerAnalysis(player, escape)}
      <details class="card stats-details"><summary>Тоглолтын дэлгэрэнгүй</summary>
      <div class="table-scroll stats-scroll" tabindex="0" role="region" aria-label="Тоглогчийн тоглолтын түүх">
      <table class="box-score"><thead><tr><th scope="col" class="sticky-player">Өрсөлдөгч</th><th scope="col">Тайлангийн №</th>
      <th scope="col">MIN</th>${headings()}</tr></thead><tbody>${history}</tbody>
      <tfoot><tr><th scope="row" class="sticky-player">Нийт</th><td>—</td>
      <td>${player.played ? clock(player.seconds) : '—'}</td>${cells(player.stats)}</tr></tfoot></table></div>
      <p class="box-legend">* Гараа · DNP — Тоглоогүй</p></details>`;
  }

  function overview(game) {
    if (game) return `<section class="card game-overview">
      <div class="score-heading"><div><small>${date(game.date)}</small><h2>${game.opponent}</h2></div>
      <div class="game-score"><strong>${game.score.join('–')}</strong><span class="${game.score[0] > game.score[1] ? 'win' : 'loss'}">${game.score[0] > game.score[1] ? 'Хожил' : 'Хожигдол'}</span></div></div>
      <div class="quarter-list">${game.quarters.map(([a, b], index) =>
        `<div><small>${index + 1}-р үе</small><strong>${a}–${b}</strong></div>`).join('')}</div>
      <p class="match-analysis">${gameConclusions[game.id]}</p>
      <p class="game-quick-stats">${game.team.rebounds} самбар · ${game.team.assists} дамжуулалт · ${game.team.turnovers} алдалт</p></section>`;

    const wins = games.filter(item => item.score[0] > item.score[1]).length;
    const scored = games.reduce((sum, item) => sum + item.score[0], 0);
    return `${cards([
      ['Хожил–хожигдол', `${wins}–${games.length - wins}`],
      ['Оноо / тоглолт', (scored / games.length).toFixed(0)],
      ['Алдалт / тоглолт', (team.turnovers / games.length).toFixed(0)],
      ['Торгуулийн шидэлт', pct(team.free)],
    ])}
    <section class="card history-section"><div class="section-heading"><h2>Тоглолтууд</h2></div>
    <div class="game-list">${[...games].reverse().map(item => `<button class="game-row" data-stats-game="${item.id}">
      <span><small>${date(item.date)}</small><strong>${item.opponent}</strong></span>
      <span class="game-result"><strong>${item.score.join('–')}</strong><small class="${item.score[0] > item.score[1] ? 'win' : 'loss'}">${item.score[0] > item.score[1] ? 'Хожил' : 'Хожигдол'}</small></span></button>`).join('')}</div></section>
    ${teamAnalysis()}
    <details class="card stats-details"><summary>Багийн нийт</summary>
      <div class="table-scroll stats-scroll" tabindex="0" role="region" aria-label="Багийн нийт үзүүлэлт">
      <table class="box-score"><thead><tr>${headings()}</tr></thead>
      <tbody><tr>${cells(team)}</tr></tbody></table></div></details>`;
  }

  const views = [['team', 'Баг'], ['lineups', 'Тавт'], ['players', 'Тоглогчид']];
  let view = 'team';
  let selection = '';
  let playerId = null;

  function render(root, roster, escape, openingEditor) {
    const players = summarize(roster);
    const game = games.find(item => item.id === selection);
    const player = players.find(item => item.id === playerId);
    if (!player) playerId = null;
    const content = {
      team: () => game
        ? `<button class="quiet page-back" data-stats-game="">← Тоглолтууд</button>
           ${overview(game)}
           <details class="card stats-details"><summary>Тоглолтын дэлгэрэнгүй</summary>${table(players, game, escape)}</details>`
        : overview(),
      lineups: () => openingEditor() + positionReview(),
      players: () => player
        ? `<button class="quiet page-back" data-stats-player="">← Тоглогчид</button>${profile(player, escape)}`
        : `${efficiencyTable(players, escape)}
           <details class="card stats-details"><summary>Бүх тоглогчийн дэлгэрэнгүй</summary>${table(players, null, escape)}</details>`,
    };

    root.innerHTML = `<header class="page-header expanse-header"><div><h1>Expanse статистик</h1><p>Space D League</p></div></header>
      <div class="stats-tabs" role="group" aria-label="Статистикийн хэсэг">
        ${views.map(([key, label]) => `<button type="button" data-stats-view="${key}" aria-pressed="${view === key}">${label}</button>`).join('')}
      </div>
      ${content[view]()}`;
    function show(next, focusSelector) {
      view = next;
      render(root, roster, escape, openingEditor);
      root.querySelector(focusSelector)?.focus();
    }
    root.querySelectorAll('[data-stats-view]').forEach(button => {
      button.onclick = () => {
        selection = '';
        playerId = null;
        show(button.dataset.statsView, `[data-stats-view="${button.dataset.statsView}"]`);
      };
    });
    root.querySelectorAll('[data-stats-player]').forEach(button => {
      button.onclick = () => {
        playerId = button.dataset.statsPlayer || null;
        show('players', playerId ? '[data-stats-player=""]' : '[data-stats-view="players"]');
      };
    });
    root.querySelectorAll('[data-stats-game]').forEach(button => {
      button.onclick = () => {
        selection = button.dataset.statsGame;
        show('team', selection ? '[data-stats-game=""]' : '[data-stats-view="team"]');
      };
    });
  }

  return { render, lineupEditor };
})();

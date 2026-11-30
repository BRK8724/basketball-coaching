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
    '2026111406': 'Хоёрдугаар үеийг 23–5-аар авч, баг 14 бөмбөг тасалж, довтолгооны 16 самбар авсан. Гурваас 10/32, торгуулиас 4/10 шидсэн тул 35 онооны зөрүүгээр шидэлтийн чанарыг дүгнэхэд эрт.',
    '202611220': 'Бөмбөг алдалт 27–16, довтолгооны самбар 12–16, талбайн шидэлтийн оролдлого 53–70. Хоёр онооны шидэлтээс 20–46, торгуулиас 9–17 оноо авсан. Гурваас 24–12 оноогоор давсан ч энэ нь дотроос алдсан 26 оноог нөхөөгүй. Гуравдугаар үеийг 10–22-оор алдсан.',
    '2026112902': 'Гуравдугаар үеийн дараа 50–46-аар тэргүүлсэн. Дөрөвдүгээр үеийг 8–15-аар алдаж, 58–61-ээр хожигдов. Expanse гурваас 27–18 оноогоор давсан ч хоёр онооны шидэлтээс 20–32-оор хоцорсон. Торгуулиас 11/18; сүүлийн үеийн довтолгоо бүрийг бичлэгээр шалгах хэрэгтэй.',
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
    return `<div class="stats expanse-kpis">${items.map(([label, value, detail]) =>
      `<div class="card stat"><small>${label}</small><strong>${value}</strong>${detail ? `<small class="kpi-detail">${detail}</small>` : ''}</div>`).join('')}</div>`;
  }

  const individualNotes = {
    1: [
      'Хоёр тоглолтод 13:45 минут тоглосон. Дөрвөн шидэлтийн оролдлого бүртгэгдсэн.',
      'Сул шидэлт, шахалттай шидэлтийг бичлэгээр ялга. Дамжуулсны дараа дахин сул гарах, бөмбөг алдалтгүй эхний дамжуулалтад анхаар.',
    ],
    2: [
      'Lumberjack-ийн эсрэг 3:18 минутанд 1 оновчтой дамжуулалт, 1 таслалт.',
      'Нэг алдалт гарсан. Бөмбөг авмагцаа ойрын гарцаа харах, хамгаалалтаас довтолгоонд шилжих үеийн шийдвэрээ давт.',
    ],
    18: [
      'Хоёр тоглолтод нийлээд 2:59 минут тоглосон. Тоглолтын тогтвортой давуу талыг үнэлэхэд бага хугацаа.',
      'Хоёр алдалт бүртгэгдсэн. Төвийн тоглогчийн хувьд самбарын өмнө хүнээ хаах, бөмбөгөө хамгаалж ойрын тоглогчид гаргахыг дараагийн минутуудад ажигла.',
    ],
    0: [
      'Гурван тоглолтод 2 довтолгооны самбар, 2 оновчтой дамжуулалт. Тайланд гурвууланд нь гараанд бүртгэгдсэн.',
      'Дөрвөн шидэлтийн оролдлогоор шидэлтийг дүгнэхэд эрт. Дараагийн тоглолтод бөмбөг авахаас өмнө сул тоглогчоо харж, цагираг руу зүсэх болон дамжуулсны дараа дахин сул гарахыг үнэл.',
    ],
    3: [
      '21 оноо, 14 самбарын 7 нь довтолгооны самбар, 4 хаалт. Гурваас 4/7 шидсэн.',
      'Довтолгооны самбарын дараа шууд шидэх, сул тоглогчид гаргах шийдвэрээ давт. Торгуулийн 1/3 гэсэн бага түүврийг бэлтгэл дээр олон оролдлогоор шалга.',
    ],
    4: [
      '23 оноо, 7 оновчтой дамжуулалт, 5 таслалт. Ignite-ийн эсрэг 12 оноо авсан.',
      '13 алдалтын 6 нь Lumberjack-ийн эсрэг гарсан. Дарамт ирэхээс өмнө ойрын гарцаа харж, дамжуулсны дараа дахин бөмбөг авах байрлалд шилж. Гурваас 3/12 тул чөлөөтэй, хөл тэнцвэртэй оролдлогоо ялгаж тэмдэглэ.',
    ],
    5: [
      '11 оноо, 5 самбар, 3 таслалт. Montebello-ийн эсрэг 8 оноо авсан.',
      'Гурваас 3/10, 4 бөмбөг алдалт. Бөмбөг авахдаа шидэхэд бэлэн зогсож, хамгаалагч хаахаар ирвэл нэвтлэх эсвэл ойрын дамжуулалт өгөх сонголтоо давт.',
    ],
    6: [
      '37 оноо, 15 самбар. Хоёр онооны шидэлт 13/22 (59.1%), гурван тоглолтод тус бүр дор хаяж 10 оноо авсан.',
      'Заслонгийн дараа цагираг руу орох, бөмбөггүй зүсэлтээр хоёр онооны оролдлого гаргах хувилбар турш. Торгуулиас 11/17 (64.7%) тул ядралттай үед торгуулийн шидэлтээ давт.',
    ],
    7: [
      'Хоёр тоглолтод 3 самбар, 2 таслалт. Довтолгооны нэг самбар авсан.',
      'Торгуулиас 0/2 гэсэн бага түүвэртэй. Самбарын дараах эхний дамжуулалт, бөмбөггүй зүсэлт, торгуулийн шидэлтийг бэлтгэл дээр тусад нь ажигла.',
    ],
    8: [
      '10 оноо, 5 самбар. Гурваас 2/3 оруулсан, довтолгооны 2 самбар авсан.',
      'Хоёроос 2/10, 5 алдалт. Бичлэгээр ойрын болон дундын оролдлогыг ялгаж, бөмбөг хүлээж авахдаа нэг алхмаар шийдвэрлэхийг давт.',
    ],
    9: [
      '21 оноо, 15 самбарын 7 нь довтолгооны самбар, 5 таслалт. Ignite-ийн эсрэг 9 самбар, Montebello-ийн эсрэг 12 оноо.',
      'Хоёр онооны шидэлт 2/9. Бичлэгээр цагираг орчмын дуусгалтаа ялгаж хар. Довтолгооны самбарын дараа боломжгүй шидэлт гарвал бөмбөгөө гадна талд буцаахыг давт.',
    ],
    10: [
      '10 самбарын 3 нь довтолгооны самбар, 3 оновчтой дамжуулалт. Талбайгаас 3/4 оруулсан.',
      'Самбарын дараах шуурхай эхний дамжуулалт, заслонгийн дараа сул гарсан үед бөмбөг авах шийдвэрээ давт. Дөрвөн оролдлогоор тогтвортой шидэгч гэж үнэлэхэд эрт.',
    ],
    13: [
      '15 оноо, 6 самбар, 3 оновчтой дамжуулалт, нэг алдалт. Гурваас 4/9, Ignite-ийн эсрэг 11 оноо авсан.',
      'Сул зайд бөмбөг аваад шидэх хувилбарыг давт. Хамгаалагч шидэлтийг хаахаар ирвэл нэвтрэх эсвэл нэмэлт дамжуулалт өгөхийг бичлэг дээр тусад нь шалга.',
    ],
    15: [
      '9 оноо, 8 самбар, 6 оновчтой дамжуулалт, 4 таслалт. Ignite-ийн эсрэг 3 дамжуулалт, 4 таслалт.',
      'Гурваас 2/11, дөрвөн алдалт бүгд Lumberjack-ийн тоглолтод гарсан. Дарамттай үеийн дамжуулалтын сонголт болон чөлөөтэй гурван онооны шидэлтийг тусад нь давт.',
    ],
    17: [
      '8 оноо, 8 самбарын 4 нь довтолгооны самбар, 3 оновчтой дамжуулалт. Хоёр онооны шидэлт 4/6.',
      'Гурваас 0/6, Montebello-ийн эсрэг 4 алдалт. Бичлэгээр сул шидэлт ба шахалттай шидэлтийг ялгаж, бөмбөгтэй тулгарах дарамтад ойрын гарцаа урьдчилан хар.',
    ],
    19: [
      'Montebello-ийн эсрэг 2:22 минутанд 4 оноо. Гурваас 1/1, торгуулиас 1/1.',
      'Сэлгээнээс орж ирээд бөмбөг авахаасаа өмнө шидэх болон нэмэлт дамжуулалтын хувилбараа хар. Дараагийн тоглолтод хэд хэдэн эзэмшилтээр үнэл.',
    ],
  };

  function analysisContent(player, escape) {
    if (!player.reported) return `<p class="analysis-warning">Тайлан дахь нэрийг баталгаажуулсны дараа статистик, хувийн дүгнэлт гарна. <a href="#roster">Бүрэлдэхүүн</a> цэснээс холбоно.</p>`;
    const notes = individualNotes[player.reportId];
    const sample = player.played > 0 ? `${player.played} тоглолт · ${clock(player.seconds)} мин · ${player.stats.points} оноо`
      : `${player.reported} тайланд DNP`;
    const strength = notes?.[0] || (player.played
      ? `Тайланд ${player.stats.points} оноо, ${player.stats.rebounds} самбар, ${player.stats.assists} оновчтой дамжуулалт бүртгэгдсэн.`
      : 'Тайланд бүртгэлтэй, тоглосон минутгүй тул тоглолтын давуу талыг хараахан үнэлэх боломжгүй.');
    const work = notes?.[1] || 'Дараагийн тоглолтод минут, шидэлтийн шийдвэр, бөмбөг алдалт болон хамгаалалтын байрлалыг тэмдэглэ.';
    return `
      <p class="analysis-sample">${sample}</p>
      <p class="analysis-sample">Тайланд ${escape(player.reportName)} · ${player.reportNumbers.map(number => '#' + number).join(', ')}</p>
      <dl class="player-observations"><dt>Сайн үзүүлэлт</dt><dd>${strength}</dd><dt>Ажиллах зүйл</dt><dd>${work}</dd></dl>`;
  }

  function playerAnalysis(player, escape) {
    return `<section class="card analysis-profile"><div class="section-heading"><h2>#${player.number} ${escape(player.name)} · Дасгалжуулагчийн үнэлгээ</h2></div>
      <div class="player-analysis-body">${analysisContent(player, escape)}</div></section>`;
  }

  function playerAnalysisList(players, escape) {
    const ordered = [...players].sort((a, b) => a.number - b.number);
    return `<section class="card player-analysis-list" id="player-analysis" tabindex="-1">
      <div class="section-heading"><h2>Тоглогч бүрийн дүгнэлт</h2><span class="count">${ordered.length}</span></div>
      <div class="player-analysis-grid">${ordered.map(player => `<article class="player-analysis-card">
        <h3><button class="player-link" data-stats-player="${escape(player.id)}">#${player.number} ${escape(player.name)}</button></h3>
        ${analysisContent(player, escape)}</article>`).join('')}</div></section>`;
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
      <div class="section-heading"><h2>Тоглогчдын efficiency</h2><span class="count">${ranked.length}</span></div>
      <div class="table-scroll stats-scroll" tabindex="0" role="region" aria-label="Тоглогчдын efficiency эрэмбэ">
      <table class="box-score efficiency-table"><thead><tr><th scope="col" class="sticky-player">Тоглогч</th>
      <th scope="col">Байрлал</th><th scope="col">Тоглолт</th><th scope="col">Минут</th>
      <th scope="col">Нийт EFF</th><th scope="col">EFF / 8 мин</th></tr></thead>
      <tbody>${ranked.map(player => `<tr>
        <th scope="row" class="sticky-player"><button class="player-link" data-stats-player="${escape(player.id)}">#${player.number} ${escape(player.name)}</button>
          ${player.seconds > 0 && player.seconds < sampleSeconds ? '<small class="report-identity">8 минутаас бага</small>' : ''}</th>
        <td>${escape(player.position || '—')}</td><td>${player.reported ? player.played : '—'}</td>
        <td>${player.seconds ? clock(player.seconds) : player.reported ? 'DNP' : '—'}</td>
        <td>${efficiency(player.stats) ?? '—'}</td><td class="stat-points">${formatRate(efficiencyRate(player))}</td>
      </tr>`).join('')}</tbody></table></div>
      <p class="box-legend">EFF = оноо + самбар + оновчтой дамжуулалт + таслалт + хаалт − алдсан шидэлт − алдсан торгууль − бөмбөг алдалт.
      Нийтдээ 8 минут ба түүнээс дээш тоглосон хүмүүсийг EFF / 8 мин-аар эхэнд эрэмбэлэв.</p></section>`;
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
    const comparable = metrics.every(metric => metric.count === 5 && !metric.limited);
    const gap = comparable ? metrics[0].eff - metrics[1].eff : 0;
    const comparison = Math.abs(gap) >= 0.05
      ? `${gap > 0 ? '1-р' : '2-р'} үеийн тавтын түүхэн EFF / 8 мин ${Math.abs(gap).toFixed(1)}-ээр өндөр.`
      : comparable ? 'Хоёр тавтын түүхэн EFF / 8 мин ойролцоо.' : '';
    return `<section class="card opening-lineups"><div class="section-heading"><div>
      <h2>Эхний хоёр үеийн тавт</h2><p>Үе бүр 8 минут. Хоёр тавтад нийт 10 өөр тоглогч сонгоно.</p></div>
      <button class="secondary" data-action="reset-opening">Анхны тавт</button></div>
      <div class="opening-grid">${lineups.map((lineup, period) => {
        const metric = metrics[period];
        const covered = metric.count === 5;
        return `<section class="opening-team"><div class="opening-score"><h3>${period + 1}-р үеийн тавт</h3>
          <div><strong>${formatRate(covered ? metric.eff : null)}</strong><small>EFF / 8 мин</small></div></div>
          <div class="opening-picks">${lineup.map((id, slot) => {
            const position = CourtlineRotation.positions[slot];
            const player = players.get(id);
            return `<div><span class="position">${position}</span>
              ${renderSelect(id, `${period + 1}-р үе · ${position}`, `data-opening-period="${period}" data-opening-slot="${slot}"`, true)}
              <small class="pick-evidence">${player?.seconds ? `${clock(player.seconds)} мин · EFF/8 ${formatRate(efficiencyRate(player))}` : '—'}
              ${player?.position && player.position !== position ? ` · Үндсэн ${player.position}` : ''}</small>
            </div>`;
          }).join('')}</div>
          <div class="opening-metrics">
            ${[['PTS', metric.points], ['REB', metric.rebounds], ['AST', metric.assists], ['TO', metric.turnovers]]
              .map(([label, value]) => `<div><small>${label}</small><strong>${formatRate(covered ? value : null)}</strong></div>`).join('')}
          </div>
          <p class="opening-note">Түүхэн минут ${clock(metric.seconds)} · Үзүүлэлттэй тоглогч ${metric.count}/5${metric.limited ? ' · Бага минутын түүвэртэй' : ''}</p>
        </section>`;
      }).join('')}</div>
      ${comparison ? `<p class="opening-summary" role="status">${comparison}</p>` : ''}
      <p class="box-legend">Тавтын тооцоо нь сонгосон тоглогчдын статистикийн нийлбэрийг тэдний нийт минутаар жигнэж, 8 минутад хөрвүүлсэн харьцуулалт.
      Тавтуудын хамт тоглосон үеийн +/- тооцоход сэлгээний бүртгэл шаардлагатай. Өөр тавтын хүнийг сонгоход хоёр тоглогч байр солилцоно.</p></section>`;
  }

  function positionReview() {
    return `<section class="card team-analysis position-review"><div class="section-heading"><h2>Байрлал бүрийн үүрэг ба бэлтгэл</h2></div>
      <div class="analysis-grid">
        <article><h3>PG · Бөмбөгийн хяналт</h3><p>Ja 7 оновчтой дамжуулалт, 13 алдалттай. Bilguun эсвэл Uko-д ойрын буцаах гарц өг. Bat-Enkh 3 дамжуулалт, 1 алдалттай тул дарамттай үед хоёр дахь бөмбөг зөөгчөөр турш. Baganaa 2:22 тоглосон тул тогтвортой үнэлгээ хийхэд эрт.</p></article>
        <article><h3>SG · Шидэлт ба нэмэлт дамжуулалт</h3><p>Ensapi 6 дамжуулалт, 4 таслалттай. Bilguun хоёроос 4/6, гурваас 0/6 тул бөмбөг хүлээж аваад цагираг руу зүсэх, шахалт ирвэл дамжуулахыг түлхүү давт. Debe 2 таслалттай, хамгаалалтын дараах дамжуулалт дээр ажилла.</p></article>
        <article><h3>SF · Талбайн өргөн</h3><p>Jamka гурваас 2/3, Jack 3/10. Uko гурван удаа гараанд гарч, 2 оновчтой дамжуулалт өгсөн. Булан болон жигүүрт зайгаа хадгалж, чөлөөтэй шидэлт, нэмэлт дамжуулалт хоёроо ялгаж тогло.</p></article>
        <article><h3>PF · Цагираг орчим ба самбар</h3><p>Temka 37 оноо, хоёроос 13/22; Tugsuu 15 самбарын 7 нь довтолгооны самбар. Temka-д заслонгийн дараах оролт, Tugsuu-д сул талаас самбарт орох болон бөмбөгийг гадна буцаах үүрэг өгч турш.</p></article>
        <article><h3>C · Самбар ба цагираг хамгаалалт</h3><p>#3 Ochko 14 самбар, 4 хаалттай. Bamo 10 самбар, 3 оновчтой дамжуулалттай. #27 Ochko-ийн 2:59 минут дүгнэлт хийхэд бага. Түүнийг хоёрдугаар үед туршихдаа хүнээ хаасан байдал, өрсөлдөгчийн довтолгооны самбар, дараах дамжуулалтыг тэмдэглэ.</p></article>
        <article><h3>3–4-р үе · Тоглолтын нөхцөл</h3><p>Эхний хоёр үед тоглоогүй хүмүүсийг гуравдугаар үед турших боломжтой. Төгсгөлд онооны байдал, алдаа болон өрсөлдөгчийн тавтаар сонголтоо хий. Bilegt, Togoo-ийн үндсэн байрлалыг дасгалжуулагч баталгаажуулна.</p></article>
      </div></section>`;
  }

  function teamAnalysis() {
    return `<section class="card team-analysis"><div class="section-heading"><h2>Expanse · Багийн дүгнэлт</h2></div>
    <div class="coach-totals" aria-label="Багийн нийт статистик">
      <div><strong>${team.points}</strong><span>Оноо</span></div>
      <div><strong>${team.rebounds}</strong><span>Самбар · ${team.offensive} довтолгоо</span></div>
      <div><strong>${team.assists}</strong><span>Оновчтой дамжуулалт</span></div>
      <div><strong>${team.turnovers}</strong><span>Бөмбөг алдалт</span></div>
      <div><strong>${team.steals}</strong><span>Таслалт</span></div>
      <div><strong>${pct(team.three)}</strong><span>3P · ${team.three.join('/')}</span></div>
    </div>
    <div class="analysis-grid team-findings">
      <article><h3>Юу сайн ажиллав</h3><p>Хоёр хожигдолд гурван онооны шидэлтээс 51–30-аар давсан. Ignite-ийн эсрэг хоёрдугаар үеийг 23–5-аар авч, бүтэн тоглолтод 14 бөмбөг тасалж, 16 довтолгооны самбар авсан. Довтолгооны самбар, таслалтаас гарсан боломжоо бичлэгээр ялгаж, давтаж болох нөхцөлийг ол.</p></article>
      <article><h3>Юу ажиллахгүй байна</h3><p>Гурван тоглолтод 35 оновчтой дамжуулалт, 60 алдалт (AST/TO 0.58). Хоёр хожигдолд 45 алдалт гарсан. Lumberjack 17 таслалт хийж, 17-оор илүү шидсэн. Хоёр хожигдолд хоёр онооны шидэлтээс 40–78-аар хоцорсон. Талбайгаас 63/171 (36.8%), хоёроос 36/86 (41.9%).</p></article>
      <article><h3>Багт юу дутаж байна</h3><p>Дарамтын үед ойрын, голын, эсрэг талын гурван дамжуулалтын гарц давтах хэрэгтэй. Цагираг руу нэвтрээд шидэх эсвэл буланд гаргах хоёр сонголт бэлд. Төгсгөлд үндсэн довтолгоо зогсвол хоёр дахь хувилбараа шууд эхлүүлэхээр тохир.</p></article>
    </div>
    <div class="coach-detail">
      <h3>Дараагийн бэлтгэлийн тэргүүлэх зорилт</h3>
      <ol class="coach-priorities">
        <li><strong>Дарамтаас гарах.</strong> Хоёр бөмбөг зөөгч, голын дэмжлэгтэйгээр бөмбөг гаргах хувилбарыг бүтэн талбайд давт. Дараагийн тоглолтын зорилт 17 буюу түүнээс цөөн алдалт.</li>
        <li><strong>Хоёр онооны боломж.</strong> Бичлэгээс цагираг орчим, дундын зайг ялгаж тэмдэглэ. Хамгаалалтад нэвтрэлтийг зогсоосны дараа эргэж хүнээ хаах, довтолгоонд цагираг руу зүсэх болон сул хүнд гаргахыг давт.</li>
        <li><strong>Төгсгөлийн дөрвөн минут.</strong> Montebello-ийн эсрэг 50–46-аар тэргүүлээд дөрөвдүгээр үеийг 8–15-аар алдсан. +4 оноо, 4:00 үлдсэн нөхцөлөөс бөмбөг гаргалт, үндсэн довтолгоо, хоёр дахь сонголтоо давт. Тоглолтын сүүлийн дөрвөн минутын эзэмшилт бүрийг тэмдэглэ. Торгуулийн шидэлт 24/43 (55.8%) байсан тул дараагийн тоглолтын зорилтыг 70% гэж тавь.</li>
      </ol>
      <p class="analysis-context">Нийт онооны зөрүү +10. Ignite-ийн +35-ыг хасвал хоёр хожигдлын нийлбэр −25. Тайлангаас шидэлтийн байршил, алдалтын нөхцөл, талбайд хамт тоглосон тавтыг тогтоох боломжгүй. Эдгээрийг тоглолтын бичлэгээр шалгана.</p>
    </div></section>`;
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
      <section class="card table-card"><div class="section-heading"><h2>#${player.number} ${escape(player.name)} · Тоглолт тус бүр</h2></div>
      <div class="table-scroll stats-scroll" tabindex="0" role="region" aria-label="Тоглогчийн тоглолтын түүх">
      <table class="box-score"><thead><tr><th scope="col" class="sticky-player">Өрсөлдөгч</th><th scope="col">Тайлангийн №</th>
      <th scope="col">MIN</th>${headings()}</tr></thead><tbody>${history}</tbody>
      <tfoot><tr><th scope="row" class="sticky-player">Нийт</th><td>—</td>
      <td>${player.played ? clock(player.seconds) : '—'}</td>${cells(player.stats)}</tr></tfoot></table></div>
      <p class="box-legend">* Гарааны тоглогч · DNP — Тоглоогүй · Бүртгэлгүй — Тухайн тоглолтын тайланд тоглогчийн нэр байхгүй.</p></section>`;
  }

  function overview(game) {
    if (game) return `<section class="card game-overview">
      <div class="score-heading"><div><small>${date(game.date)} · Space D League</small><h2>${game.opponent}</h2></div>
      <div class="game-score"><strong>${game.score.join('–')}</strong><span class="${game.score[0] > game.score[1] ? 'win' : 'loss'}">${game.score[0] > game.score[1] ? 'Хожил' : 'Хожигдол'}</span></div></div>
      <div class="quarter-list">${game.quarters.map(([a, b], index) =>
        `<div><small>${index + 1}-р үе</small><strong>${a}–${b}</strong></div>`).join('')}</div>
      <p class="match-analysis">${gameConclusions[game.id]}</p></section>`;

    const wins = games.filter(item => item.score[0] > item.score[1]).length;
    const scored = games.reduce((sum, item) => sum + item.score[0], 0);
    const allowed = games.reduce((sum, item) => sum + item.score[1], 0);
    return `${cards([
      ['Амжилт', `${wins}–${games.length - wins}`, `${games.length} тоглолт`],
      ['Дундаж оноо', (scored / games.length).toFixed(1), `Авсан ${scored} · Алдсан ${allowed}`],
      ['Үр дүнт шидэлт (eFG)', pct([team.fg[0] + .5 * team.three[0], team.fg[1]]), `FG ${pct(team.fg)} · ${team.fg.join('/')}`],
      ['Торгуулийн шидэлт', pct(team.free), `Оносон ${team.free[0]} / ${team.free[1]}`],
    ])}
    <section class="card history-section"><div class="section-heading"><h2>Тоглолтын түүх</h2></div>
    <div class="game-list">${[...games].reverse().map(item => `<button class="game-row" data-stats-game="${item.id}">
      <span><small>${date(item.date)}</small><strong>${item.opponent}</strong></span>
      <span class="game-result"><strong>${item.score.join('–')}</strong><small class="${item.score[0] > item.score[1] ? 'win' : 'loss'}">${item.score[0] > item.score[1] ? 'Хожил' : 'Хожигдол'}</small></span></button>`).join('')}</div></section>
    ${teamAnalysis()}`;
  }

  let selection = '';
  let playerId = null;
  function render(root, roster, escape, openingEditor) {
    const players = summarize(roster);
    const game = games.find(item => item.id === selection);
    const player = players.find(item => item.id === playerId);
    const unlinked = players.filter(item => !item.reported).length;
    if (!player) playerId = null;
    root.innerHTML = `<header class="page-header expanse-header">
      <div><h1>Expanse статистик</h1><p>Space D League · 2026 оны 11-р сарын 14–29</p></div>${player ? '<button class="secondary" data-stats-back>← Багийн статистик</button>'
        : !game ? '<div class="header-actions"><button class="secondary" data-stats-jump="efficiency-list">Efficiency</button><button class="secondary" data-stats-jump="player-analysis">Тоглогчийн дүгнэлт</button></div>' : ''}</header>
      <section class="card expanse-filters" aria-label="Статистик шүүх">
      <label>Тоглолт<select data-stats-filter><option value="">Бүх тоглолт</option>
      ${[...games].reverse().map(item => `<option value="${item.id}"${item.id === selection && !player ? ' selected' : ''}>${date(item.date)} · ${item.opponent}</option>`).join('')}</select></label>
      <label>Тоглогч<select data-player-filter><option value="">Бүх тоглогч</option>
      ${[...players].sort((a, b) => a.name.localeCompare(b.name, 'mn')).map(item =>
        `<option value="${escape(item.id)}"${item.id === playerId ? ' selected' : ''}>#${item.number} ${escape(item.name)}</option>`).join('')}</select></label></section>
      ${player ? profile(player, escape) : `${overview(game)}
      ${game ? '' : openingEditor() + positionReview() + efficiencyTable(players, escape)}
      ${unlinked ? `<p class="card identity-help">${unlinked} тоглогчийн тайлан дахь нэр холбогдоогүй байна. <a href="#roster">Бүрэлдэхүүн → Засах</a> хэсгээс холбоно.</p>` : ''}
      <section class="card table-card box-card"><div class="section-heading"><h2>Тоглогчдын статистик</h2>
      <span class="count">${players.length}</span></div>${table(players, game, escape)}
      <p class="box-legend">${game ? '* Гарааны тоглогч · DNP — Тоглоогүй.' : 'GP — Тоглосон · GS — Гараанд гарсан · MIN — Нийт минут.'}
      Статистикийг тайлан дахь тоглогчийн нэрээр тулгав. Одоогийн № нь багийн бүрэлдэхүүний дугаар. Тайлангийн № нь тухайн тоглолтод өмссөн дугаар. Багийн нийт нь албан ёсны дүн.</p></section>
      ${game ? '' : playerAnalysisList(players, escape)}`}
      <p class="stats-source">Эх сурвалж · Space D League-ийн албан ёсны тоглолтын тайлан · ${!player && game ? game.source : 'IMG_0756.PNG, IMG_0757.PNG, IMG_0758.PNG'}</p>`;
    root.querySelector('[data-stats-filter]').onchange = event => {
      selection = event.target.value;
      playerId = null;
      render(root, roster, escape, openingEditor);
      root.querySelector('[data-stats-filter]').focus();
    };
    root.querySelector('[data-player-filter]').onchange = event => {
      playerId = event.target.value || null;
      render(root, roster, escape, openingEditor);
      root.querySelector('[data-player-filter]').focus();
    };
    root.querySelectorAll('[data-stats-player]').forEach(button => {
      button.onclick = () => {
        playerId = button.dataset.statsPlayer;
        render(root, roster, escape, openingEditor);
        root.querySelector('[data-player-filter]').focus();
      };
    });
    root.querySelectorAll('[data-stats-game]').forEach(button => {
      button.onclick = () => {
        selection = button.dataset.statsGame;
        playerId = null;
        render(root, roster, escape, openingEditor);
        root.querySelector('[data-stats-filter]').focus();
      };
    });
    root.querySelectorAll('[data-stats-jump]').forEach(button => {
      button.onclick = () => document.getElementById(button.dataset.statsJump).focus();
    });
    const back = root.querySelector('[data-stats-back]');
    if (back) back.onclick = () => {
      playerId = null;
      render(root, roster, escape, openingEditor);
      root.querySelector('[data-player-filter]').focus();
    };
  }

  return { render, lineupEditor };
})();

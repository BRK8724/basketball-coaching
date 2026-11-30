globalThis.CourtlineStatsData = (() => {
  const players = [
    'Ухаарал', 'Билэгт', 'Отгонбат', 'Очирбат', 'Жамсранжав', 'Жамц', 'Тэмүүжин',
    'Дэлгэрням', 'Жамсьяншарав', 'Төгсжаргал', 'Батмөнх', 'Ууганбаяр',
    'Хангай', 'Бат-Энх', 'Баярцогт', 'Энхсайхан', 'Цогт', 'Билгүүн',
    'Сүх-Очир', 'Баганаа', 'Гомбоо',
  ];
  const reports = [
    {
      id: '2026111406', date: '2026-11-14', opponent: 'Ignite', score: [66, 31],
      quarters: [[13,10],[23,5],[12,10],[18,6]], source: 'IMG_0758.PNG',
      team: '16/36 10/32 4/10 16 28 14 15 14 0 12 10 66',
      adjustment: { offensive: 1, defensive: 3, turnovers: 0 },
      rows: `
0 0* 01:43 0/1 0/0 0/0 0 0 1 1 0 0 0 0 -3 0
1 1 10:15 0/1 0/1 0/0 0 0 0 2 0 0 1 0 2 0
2 2
3 3* 14:42 1/2 2/4 1/2 2 0 1 2 0 0 1 2 14 9
4 4* 21:23 4/5 1/5 1/2 0 1 2 4 3 0 0 1 13 12
5 5 04:18 0/1 0/2 0/0 0 1 0 1 1 0 1 1 -1 0
6 6 19:49 5/10 0/0 1/4 2 4 0 0 0 0 2 3 20 11
7 7 13:46 0/2 0/0 0/0 0 2 0 0 1 0 0 0 10 0
8 8 10:53 1/4 1/2 0/0 2 1 1 2 0 0 2 1 28 5
9 9 11:55 1/3 2/4 1/2 5 4 2 1 2 0 1 2 27 9
10 10* 17:18 1/1 0/0 0/0 1 5 1 0 0 0 3 0 6 2
11 11
12 13
13 17 08:51 1/1 3/5 0/0 1 3 1 1 1 0 0 0 18 11
14 19
15 22 10:11 0/1 1/6 0/0 0 2 3 0 4 0 1 0 24 3
16 23
17 24* 14:56 2/4 0/3 0/0 2 2 2 1 2 0 0 0 17 4
18 27`,
    },
    {
      id: '202611220', date: '2026-11-22', opponent: 'Lumberjack', score: [53, 75],
      quarters: [[15,18],[16,19],[10,22],[12,16]], source: 'IMG_0757.PNG',
      team: '10/26 8/27 9/15 12 27 10 27 10 3 16 15 53',
      adjustment: { offensive: 1, defensive: 4, turnovers: 2 },
      rows: `
0 0* 06:21 0/1 0/0 0/0 0 0 0 0 0 0 1 0 -2 0
1 1 03:30 0/1 0/1 0/0 0 0 0 0 0 0 0 0 -10 0
2 2 03:18 0/1 0/0 0/0 0 0 1 1 1 0 0 0 -1 0
3 3* 13:55 1/4 1/1 0/0 2 3 1 1 0 3 2 0 -14 5
4 4* 20:38 1/5 0/3 1/2 1 2 1 6 2 0 2 5 -24 3
5 5 06:08 0/0 1/2 0/0 2 1 1 3 1 0 0 1 -3 3
6 6 18:05 5/6 0/0 6/8 3 2 0 0 2 0 0 4 -8 16
8 7 02:40 0/0 1/1 0/0 0 0 0 2 0 0 3 0 0 3
9 8 18:54 0/3 0/3 0/0 2 2 0 2 2 0 1 2 -16 0
20 9 19:06 1/2 3/9 0/1 1 6 1 3 2 0 1 1 -17 11
10 10* 16:36 1/1 1/1 0/0 0 1 2 2 0 0 1 0 -12 5
11 11
12 13 01:29 0/0 0/0 0/0 0 1 0 0 0 0 0 0 2 0
13 17 11:17 0/1 1/3 1/2 0 2 1 0 0 0 1 2 -6 4
14 19
15 22 14:11 1/1 0/3 1/1 0 3 2 4 0 0 4 0 1 3
16 23
17 24* 02:02 0/0 0/0 0/1 0 0 0 1 0 0 0 0 -2 0
18 27 01:29 0/0 0/0 0/0 0 0 0 0 0 0 0 0 2 0`,
    },
    {
      id: '2026112902', date: '2026-11-29', opponent: 'Montebello Tengri Force', score: [58, 61],
      quarters: [[17,15],[13,18],[20,13],[8,15]], source: 'IMG_0756.PNG',
      team: '10/24 9/26 11/18 12 20 11 18 6 2 14 11 58',
      adjustment: { offensive: 1, defensive: 2, turnovers: 0 },
      rows: `
0 0* 07:04 0/1 0/1 0/0 2 0 1 1 0 0 0 0 0 0
1 1
2 2
3 3* 14:37 2/2 1/2 0/1 3 4 0 0 0 1 2 3 2 7
4 4* 20:04 0/1 2/4 2/4 0 0 4 3 0 0 1 0 3 8
5 5 10:05 1/1 2/6 0/0 0 1 1 0 1 0 0 0 2 8
6 6* 18:14 3/6 0/0 4/5 0 4 0 2 0 0 3 3 9 10
7 7 07:31 0/0 0/0 0/2 1 0 1 1 1 0 0 1 -7 0
8 8 11:19 1/6 0/0 0/0 0 2 1 1 2 0 0 0 -7 2
9 9 18:40 1/3 2/6 4/5 0 2 0 2 1 1 2 2 -12 12
10 10 09:43 0/1 0/0 0/0 2 1 0 2 0 0 2 0 -7 0
11 11
12 13
13 17 08:17 0/1 0/1 0/0 0 0 1 0 1 0 0 0 2 0
14 19
15 22 13:45 0/0 1/2 0/0 1 2 1 0 0 0 1 0 -7 3
16 23
17 24* 16:49 2/2 0/3 0/0 2 2 1 4 0 0 1 1 -1 4
18 27 01:30 0/0 0/0 0/0 0 0 0 2 0 0 1 0 1 0
19 77 02:22 0/0 1/1 1/1 0 0 0 0 0 0 1 1 7 4`,
    },
  ];

  const statKeys = ['offensive', 'defensive', 'assists', 'turnovers', 'steals', 'blocks', 'fouls', 'drawn'];
  function parseStats(tokens, individual) {
    const [two, three, free] = tokens.slice(0, 3).map(shot => shot.split('/').map(Number));
    const count = Object.fromEntries(statKeys.map((key, index) => [key, Number(tokens[index + 3])]));
    return { two, three, free, fg: [two[0] + three[0], two[1] + three[1]], ...count,
      rebounds: count.offensive + count.defensive, plusMinus: individual ? Number(tokens[11]) : null,
      points: Number(tokens[individual ? 12 : 11]) };
  }

  const games = reports.map(({ rows, team, ...report }) => ({
    ...report,
    team: parseStats(team.split(' '), false),
    players: rows.trim().split('\n').map(row => {
      const [id, jersey, time, ...tokens] = row.trim().split(' ');
      const [minutes, seconds] = time ? time.split(':').map(Number) : [0, 0];
      return { id: Number(id), name: players[id], number: Number(jersey.replace('*', '')),
        started: jersey.endsWith('*'), seconds: minutes * 60 + seconds, played: Boolean(time),
        stats: time ? parseStats(tokens, true) : null };
    }),
  }));

  const rosterDefinition = [
    ['expanse-2', 9, 'Tugsuu', 'PF', 9],
    ['expanse-3', 3, 'Ochko', 'C', 3],
    ['expanse-4', 8, 'Jamka', 'SF', 8],
    ['expanse-5', 6, 'Temka', 'PF', 6],
    ['expanse-7', 0, 'Uko', 'SF', 0],
    ['expanse-8', 5, 'Jack', 'SF', 5],
    ['expanse-9', 17, 'Bat-Enkh', 'PG', 13],
    ['expanse-10', 24, 'Bilguun', 'SG', 17],
    ['expanse-11', 4, 'Ja', 'PG', 4],
    ['expanse-12', 7, 'Debe', 'SG', 7],
    ['expanse-13', 22, 'Ensapi', 'SG', 15],
    ['expanse-14', 27, 'Ochko', 'C', 18],
    ['expanse-15', 10, 'Bamo', 'C', 10],
    ['expanse-77', 77, 'Baganaa', 'PG', 19],
  ];
  const roster = rosterDefinition.map(([id, number, name, position]) => ({ id, number, name, position }));
  const defaultReports = new Map(rosterDefinition.map(([id, , , , reportId]) => [id, reportId]));
  const openingNumbers = [[4, 24, 0, 6, 3], [17, 22, 8, 9, 10]];
  const reportsByPlayer = Map.groupBy(games.flatMap(game => game.players), row => row.id);
  const reportPlayers = [...reportsByPlayer].filter(([id]) => id !== 1 && id !== 2).map(([id, rows]) => ({
    id, name: rows[0].name, numbers: [...new Set(rows.map(row => row.number))].sort((a,b) => a-b),
  })).sort((a,b) => a.name.localeCompare(b.name, 'mn'));

  function reportIdFor(player) {
    if (!player) return null;
    const id = Object.hasOwn(player, 'reportId') ? player.reportId : defaultReports.get(player.id);
    return id === 1 || id === 2 ? null : id ?? null;
  }

  return { games, roster, openingNumbers, reportIdFor, reportsByPlayer, reportPlayers };
})();

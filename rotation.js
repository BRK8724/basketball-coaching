globalThis.CourtlineRotation = (() => {
  const positions = ['PG', 'SG', 'SF', 'PF', 'C'];
  const league = { periodCount: 4, periodLength: 8 };

  const orders = (items) => {
    if (!items.length) return [[]];
    return items.flatMap((item, index) => orders(items.filter((_, i) => i !== index))
      .map(rest => [item, ...rest]));
  };
  const permutations = orders([0, 1, 2, 3, 4]);

  function positionDistance(position, index) {
    const preferred = positions.indexOf(position);
    return preferred === -1 ? 0 : Math.abs(preferred - index);
  }

  function assignPositions(players, previous = []) {
    let best = players;
    let bestCost = Infinity;
    for (const order of permutations) {
      const lineup = order.map(index => players[index]);
      const cost = lineup.reduce((total, player, index) => total
        + positionDistance(player.position, index) * 3
        + Number(previous.includes(player.id) && previous[index] !== player.id), 0);
      if (cost < bestCost) {
        best = lineup;
        bestCost = cost;
      }
    }
    return best.map(player => player.id);
  }

  function makeRotation(roster, { periodCount, periodLength, shiftLength }, openingLineups = []) {
    if (roster.length < 5) throw new RangeError('Хамгийн багадаа 5 тоглогч шаардлагатай.');
    if (![periodCount, periodLength, shiftLength].every(value => Number.isInteger(value) && value > 0)) {
      throw new RangeError('Тоглолтын хугацааг бүтэн минутаар оруулна уу.');
    }
    const totals = new Map(roster.map(player => [player.id, 0]));
    const priority = new Map(roster.map((player, index) => [player.id, index]));
    const segments = [];
    let previous = [];
    for (let period = 1; period <= periodCount; period++) {
      const locked = openingLineups[period - 1];
      const interval = locked ? periodLength : shiftLength;
      for (let start = 0; start < periodLength; start += interval) {
        const end = Math.min(start + interval, periodLength);
        const ranked = [...roster].sort((a, b) => totals.get(a.id) - totals.get(b.id)
          || Number(previous.includes(b.id)) - Number(previous.includes(a.id))
          || priority.get(a.id) - priority.get(b.id));
        const lineup = locked ? [...locked] : assignPositions(ranked.slice(0, 5), previous);
        lineup.forEach(id => totals.set(id, totals.get(id) + end - start));
        segments.push({ period, start, end, lineup });
        previous = lineup;
      }
    }
    return segments;
  }

  function openingLineupsValid(roster, lineups) {
    const ids = lineups.flat();
    const rosterIds = new Set(roster.map(player => player.id));
    return lineups.length === 2 && lineups.every(lineup => lineup.length === 5)
      && new Set(ids).size === 10 && ids.every(id => rosterIds.has(id));
  }

  function makeLeagueRotation(roster, shiftLength, lineups) {
    if (!openingLineupsValid(roster, lineups)) {
      throw new RangeError('Эхний хоёр үед давхцахгүй 10 тоглогч сонгоно уу.');
    }
    if (!Number.isInteger(shiftLength) || shiftLength < 1 || shiftLength > league.periodLength) {
      throw new RangeError('3–4-р үеийн сэлгээний интервал 1–8 минут байна.');
    }
    return makeRotation(roster, { ...league, shiftLength }, lineups);
  }

  function totalMinutes(roster, segments) {
    const playerPositions = new Map(roster.map(player => [player.id, player.position]));
    const totals = new Map(roster.map(player => [player.id, { minutes: 0, outOfPosition: 0 }]));
    for (const { start, end, lineup } of segments) {
      lineup.forEach((id, index) => {
        const total = totals.get(id);
        if (!total) return;
        total.minutes += end - start;
        const position = playerPositions.get(id);
        if (positions.includes(position) && position !== positions[index]) total.outOfPosition += end - start;
      });
    }
    return totals;
  }

  return { league, makeLeagueRotation, openingLineupsValid, positions, totalMinutes };
})();

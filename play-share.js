globalThis.CourtlinePlayShare = (() => {
  const categories = {
    uncategorized: 'Ангилаагүй', offense: 'Довтолгоо', defense: 'Хамгаалалт',
    inbound: 'Бөмбөг оруулах', transition: 'Шилжилт',
  };
  const markTypes = ['run', 'pass', 'screen'];
  const viewerUrl = 'https://courtline-coach.vercel.app/play-viewer.html';

  function categoryLabel(category) {
    return Object.hasOwn(categories, category) ? categories[category] : categories.uncategorized;
  }

  function packPoint({ x, y }) {
    return [Math.round(x * 1000), Math.round(y * 1000)];
  }

  function isPoint(value) {
    // Half-court projection can keep elements outside its viewport.
    return Array.isArray(value) && value.length === 2 && value.every(n => Number.isInteger(n) && Math.abs(n) <= 4000);
  }

  function unpackPoint([x, y]) {
    return { x: x / 1000, y: y / 1000 };
  }

  function pack(play) {
    return [2, (play.name || 'Нэргүй хувилбар').slice(0, 70),
      Object.hasOwn(categories, play.category) ? play.category : 'uncategorized',
      play.mode === 'full' ? 1 : 0,
      play.frames.map(frame => [
        CourtlineCourt.opponentMask(frame), frame.players.map(packPoint),
        frame.marks.map(mark => [markTypes.indexOf(mark.kind), mark.points.map(packPoint)]),
      ])];
  }

  function unpack(value) {
    if (!Array.isArray(value) || value.length !== 5) throw Error('Invalid play');
    const [version, name, category, mode, frames] = value;
    if (![1, 2].includes(version) || typeof name !== 'string' || name.length > 70 || !Object.hasOwn(categories, category)
      || ![0, 1].includes(mode) || !Array.isArray(frames) || !frames.length) throw Error('Invalid play');
    const decodedFrames = frames.map(frame => {
      if (!Array.isArray(frame) || frame.length !== 3) throw Error('Invalid frame');
      const [opponents, players, marks] = frame;
      const maxMask = version === 1 ? 1 : CourtlineCourt.allOpponents;
      if (!Number.isInteger(opponents) || opponents < 0 || opponents > maxMask || !Array.isArray(players) || players.length !== 10
        || !players.every(isPoint) || !Array.isArray(marks)) throw Error('Invalid frame');
      return {
        players: players.map((position, index) => ({
          id: `${Math.floor(index / 5)}-${index % 5 + 1}`, number: index % 5 + 1,
          team: Math.floor(index / 5), ...unpackPoint(position),
        })),
        opponentMask: version === 1 && opponents === 1 ? CourtlineCourt.allOpponents : opponents,
        marks: marks.map(mark => {
          if (!Array.isArray(mark) || mark.length !== 2) throw Error('Invalid mark');
          const [kind, points] = mark;
          if (!Number.isInteger(kind) || !markTypes[kind] || !Array.isArray(points)
            || points.length < 2 || !points.every(isPoint)) throw Error('Invalid mark');
          return { kind: markTypes[kind], points: points.map(unpackPoint) };
        }),
      };
    });
    return { name, category, mode: mode ? 'full' : 'half', frames: decodedFrames };
  }

  async function collect(stream, limit) {
    const reader = stream.getReader();
    const pieces = [];
    let length = 0;
    try {
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        length += value.length;
        if (length > limit) throw Error('Тактик хэт том байна.');
        pieces.push(value);
      }
    } finally {
      await reader.cancel().catch(() => {});
      reader.releaseLock();
    }
    const bytes = new Uint8Array(length);
    let offset = 0;
    for (const piece of pieces) {
      bytes.set(piece, offset);
      offset += piece.length;
    }
    return bytes;
  }

  async function makeLink(play, base = viewerUrl) {
    const json = JSON.stringify(pack(play));
    const raw = new TextEncoder().encode(json);
    if (raw.length > 500000) throw Error('Энэ тактик хуваалцахад хэт олон шугамтай байна.');
    const zipped = typeof CompressionStream === 'function';
    const bytes = zipped ? await collect(new Blob([raw]).stream().pipeThrough(new CompressionStream('gzip')), 120000) : raw;
    let binary = '';
    for (const byte of bytes) binary += String.fromCharCode(byte);
    const token = btoa(binary).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
    if (token.length > 160000) throw Error('Энэ тактикийн линк хэт урт байна.');
    const url = new URL(base);
    url.hash = `play=${zipped ? 'z' : 'u'}${token}`;
    return url.href;
  }

  async function readLink(hash) {
    const match = /^#play=([zu])([A-Za-z0-9_-]{1,160000})$/.exec(hash);
    if (!match) throw Error('Invalid link');
    const binary = atob(match[2].replaceAll('-', '+').replaceAll('_', '/'));
    const bytes = Uint8Array.from(binary, char => char.charCodeAt(0));
    const raw = match[1] === 'z'
      ? await collect(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip')), 500000) : bytes;
    return unpack(JSON.parse(new TextDecoder().decode(raw)));
  }

  return { categories, categoryLabel, makeLink, readLink };
})();

globalThis.CourtlineCourt = (() => {
  const width = 750;
  const height = 460;
  const colors = { ink: '#69462e', offense: '#22313a', defense: '#994638', run: '#24343d', pass: '#9b402c', screen: '#24343d' };

  function freshFrame(mode = 'half') {
    const offense = [[.5, .83], [.79, .59], [.20, .59], [.27, .31], [.62, .30]];
    const defense = [[.5, .70], [.72, .53], [.27, .52], [.34, .28], [.57, .26]];
    const players = [offense, defense].flatMap((group, team) => group.map(([x, y], index) => ({
      id: `${team}-${index + 1}`, number: index + 1, team,
      x: mode === 'half' ? x : .14 + y * .30, y: mode === 'half' ? y : x,
    })));
    return { players, marks: [], defense: false };
  }

  function toCourtPoint(canvas, event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: Math.min(.98, Math.max(.02, (event.clientX - rect.left) / rect.width)),
      y: Math.min(.97, Math.max(.03, (event.clientY - rect.top) / rect.height)),
    };
  }

  function nearPlayer(frame, point) {
    return frame.players.toReversed().find(player => (!player.team || frame.defense)
      && Math.hypot((player.x - point.x) * width, (player.y - point.y) * height) < 25);
  }

  function distanceToSegment(point, a, b) {
    const x = (b.x - a.x) * width;
    const y = (b.y - a.y) * height;
    const px = (point.x - a.x) * width;
    const py = (point.y - a.y) * height;
    const t = Math.max(0, Math.min(1, (px * x + py * y) / (x * x + y * y || 1)));
    return Math.hypot(px - x * t, py - y * t);
  }

  function nearMark(frame, point) {
    return frame.marks.findLastIndex(mark => mark.points.slice(1)
      .some((end, index) => distanceToSegment(point, mark.points[index], end) < 16));
  }

  function line(ctx, points) {
    ctx.beginPath();
    ctx.moveTo(...points[0]);
    points.slice(1).forEach(point => ctx.lineTo(...point));
    ctx.stroke();
  }

  function arc(ctx, x, y, rx, ry, start = 0, end = Math.PI * 2) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, start, end);
    ctx.stroke();
  }

  function halfLines(ctx, w, h, full) {
    const center = w / 2;
    const rim = h * .126;
    const keyHalf = w * .121;
    const foul = h * .425;
    const arcHalf = w * .367;
    const circleHalf = w * .106;

    ctx.fillStyle = '#bb7950';
    ctx.fillRect(center - keyHalf, 0, keyHalf * 2, foul);
    ctx.strokeRect(center - keyHalf, 0, keyHalf * 2, foul);
    arc(ctx, center, foul, keyHalf, h * .143, 0, Math.PI);
    ctx.setLineDash([5, 7]);
    arc(ctx, center, foul, keyHalf, h * .143, Math.PI, Math.PI * 2);
    ctx.setLineDash([]);

    const cornerEnd = h * .286;
    line(ctx, [[center - arcHalf, 0], [center - arcHalf, cornerEnd]]);
    line(ctx, [[center + arcHalf, 0], [center + arcHalf, cornerEnd]]);
    arc(ctx, center, cornerEnd, arcHalf, h * .37, 0, Math.PI);
    line(ctx, [[center - w * .049, rim - h * .036], [center + w * .049, rim - h * .036]]);
    arc(ctx, center, rim, w * .016, h * .017);
    arc(ctx, center, rim, w * .067, h * .088, 0, Math.PI);
    arc(ctx, center, h, circleHalf, h * .16, Math.PI, Math.PI * 2);
    if (full) line(ctx, [[0, h], [w, h]]);
  }

  const boardCache = new Map();
  function background(mode) {
    if (boardCache.has(mode)) return boardCache.get(mode);
    const canvas = document.createElement('canvas');
    canvas.width = width * 2;
    canvas.height = height * 2;
    const ctx = canvas.getContext('2d');
    ctx.scale(2, 2);
    ctx.fillStyle = '#dda773';
    ctx.fillRect(0, 0, width, height);
    const plankColors = ['#dfaa77', '#e1ad79', '#dba573', '#d9a372', '#e0aa76'];
    for (let y = 0; y < height; y += 15) {
      const row = y / 15;
      for (let x = -(row * 57 % 163); x < width; x += 163) {
        ctx.fillStyle = plankColors[((row * 7 + Math.floor((x + 163) / 163) * 13) % plankColors.length)];
        ctx.fillRect(x, y, 163, 15);
        ctx.fillStyle = '#77513217';
        ctx.fillRect(x, y, 163, .55);
        ctx.fillRect(x, y, .6, 15);
        ctx.fillStyle = '#fff1d126';
        ctx.fillRect(x + 14, y + 5 + row % 6, 88 + row % 35, .5);
      }
    }
    ctx.strokeStyle = colors.ink;
    ctx.lineWidth = 1.8;
    ctx.strokeRect(15, 15, width - 30, height - 30);
    if (mode === 'half') {
      ctx.translate(15, 15);
      halfLines(ctx, width - 30, height - 30, false);
    } else {
      const halfWidth = (width - 30) / 2;
      ctx.save();
      ctx.translate(15, height - 15);
      ctx.rotate(-Math.PI / 2);
      halfLines(ctx, height - 30, halfWidth, true);
      ctx.restore();
      ctx.translate(width - 15, 15);
      ctx.rotate(Math.PI / 2);
      halfLines(ctx, height - 30, halfWidth, false);
    }
    boardCache.set(mode, canvas);
    return canvas;
  }

  function paintMark(ctx, mark) {
    const points = mark.points.map(point => [point.x * width, point.y * height]);
    const end = points.at(-1);
    const from = points.slice(0, -1).reverse().find(point => Math.hypot(end[0] - point[0], end[1] - point[1]) > 7);
    if (!from) return;
    const angle = Math.atan2(end[1] - from[1], end[0] - from[0]);
    ctx.strokeStyle = colors[mark.kind];
    ctx.lineWidth = 3.4;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.setLineDash(mark.kind === 'pass' ? [8, 7] : []);
    line(ctx, points);
    ctx.setLineDash([]);
    const wing = (offset, length) => [end[0] + Math.cos(angle + offset) * length, end[1] + Math.sin(angle + offset) * length];
    if (mark.kind === 'screen') {
      line(ctx, [wing(Math.PI / 2, 10), wing(-Math.PI / 2, 10)]);
    } else {
      line(ctx, [wing(2.55, 15), end, wing(-2.55, 15)]);
    }
  }

  function paintCourt(canvas, mode, frame, draft) {
    const ratio = devicePixelRatio || 1;
    const size = canvas.getBoundingClientRect();
    const pixelWidth = Math.round(size.width * ratio);
    const pixelHeight = Math.round(size.height * ratio);
    if (!pixelWidth || !pixelHeight) return;
    if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
      canvas.width = pixelWidth;
      canvas.height = pixelHeight;
    }
    const ctx = canvas.getContext('2d');
    ctx.setTransform(pixelWidth / width, 0, 0, pixelHeight / height, 0, 0);
    ctx.drawImage(background(mode), 0, 0, width, height);
    frame.marks.forEach(mark => paintMark(ctx, mark));
    if (draft?.kind) paintMark(ctx, draft);
    const visible = frame.players.filter(player => !player.team || frame.defense);
    for (const player of visible) {
      const point = draft?.playerId === player.id ? draft.point : player;
      const x = point.x * width;
      const y = point.y * height;
      ctx.beginPath();
      ctx.arc(x, y, 17, 0, Math.PI * 2);
      ctx.fillStyle = player.team ? '#f4bf9e' : colors.offense;
      ctx.strokeStyle = player.team ? colors.defense : '#fff1dc';
      ctx.lineWidth = 2;
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = player.team ? '#713229' : '#fff7ec';
      ctx.font = '700 16px system-ui';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(player.team ? '×' : player.number, x, y + (player.team ? 0 : 1));
    }
  }

  return { freshFrame, nearMark, nearPlayer, paintCourt, toCourtPoint };
})();

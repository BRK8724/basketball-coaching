globalThis.CourtlineCourt = (() => {
  const width = 750;
  const height = 460;
  const colors = { ink: '#8297b7', offense: '#1557ce', defense: '#b61e32', run: '#152540', pass: '#1759c6', screen: '#152540' };
  const allOpponents = 31;
  const opponentBit = number => 1 << (number - 1);
  const opponentMask = frame => frame.opponentMask ?? (frame.defense ? allOpponents : 0);
  const isVisible = (frame, player) => !player.team || Boolean(opponentMask(frame) & opponentBit(player.number));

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

  function courtDistance(a, b) {
    return Math.hypot((a.x - b.x) * width, (a.y - b.y) * height);
  }

  function markerRadius(viewWidth) {
    return Math.max(18, 10 * width / viewWidth);
  }

  function nearPlayer(frame, point, radius = 25) {
    let closest;
    let distance = radius;
    for (const player of frame.players.toReversed()) {
      if (!isVisible(frame, player) || player.x < 0 || player.x > 1 || player.y < 0 || player.y > 1) continue;
      const candidate = courtDistance(player, point);
      if (candidate < distance) {
        closest = player;
        distance = candidate;
      }
    }
    return closest;
  }

  function trimEndpoint(points, player, padding) {
    if (!player) return points;
    const nextIndex = points.findIndex((point, index) => index > 0 && courtDistance(point, player) > padding);
    if (nextIndex < 0) return points;
    const next = points[nextIndex];
    const offset = padding / courtDistance(next, player);
    return [{ x: player.x + (next.x - player.x) * offset, y: player.y + (next.y - player.y) * offset },
      ...points.slice(nextIndex)];
  }

  function snapMark(frame, mark, viewWidth) {
    const padding = markerRadius(viewWidth) + 6;
    const hit = padding + 7;
    const start = nearPlayer(frame, mark.points[0], hit);
    const end = mark.kind === 'pass' ? nearPlayer(frame, mark.points.at(-1), hit) : null;
    let points = trimEndpoint(mark.points, start, padding);
    if (end && end !== start) points = trimEndpoint(points.toReversed(), end, padding).toReversed();
    return { ...mark, points };
  }

  function distanceToSegment(point, a, b) {
    const x = (b.x - a.x) * width;
    const y = (b.y - a.y) * height;
    const px = (point.x - a.x) * width;
    const py = (point.y - a.y) * height;
    const t = Math.max(0, Math.min(1, (px * x + py * y) / (x * x + y * y || 1)));
    return Math.hypot(px - x * t, py - y * t);
  }

  function nearMark(frame, point, radius = 16) {
    return frame.marks.findLastIndex(mark => mark.points.slice(1)
      .some((end, index) => distanceToSegment(point, mark.points[index], end) < radius));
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

    ctx.fillStyle = '#ddeaff';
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
    ctx.fillStyle = '#f6f9ff';
    ctx.fillRect(0, 0, width, height);
    ctx.strokeStyle = colors.ink;
    ctx.lineWidth = 2.2;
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
    ctx.lineWidth = 4.5;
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

  function paintCourt(canvas, mode, frame, draft, pending) {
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
    const radius = markerRadius(size.width);
    const markerAspect = (pixelWidth / width) / (pixelHeight / height);
    const visible = frame.players.filter(player => isVisible(frame, player));
    for (const player of visible) {
      const point = draft?.playerId === player.id ? draft.point : player;
      const x = point.x * width;
      const y = point.y * height;
      if (pending?.playerId === player.id && !draft) {
        ctx.beginPath();
        ctx.ellipse(x, y, radius + 5, (radius + 5) * markerAspect, 0, 0, Math.PI * 2);
        ctx.strokeStyle = colors.offense;
        ctx.lineWidth = 3;
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.ellipse(x, y, radius, radius * markerAspect, 0, 0, Math.PI * 2);
      ctx.fillStyle = player.team ? colors.defense : colors.offense;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.font = `750 ${Math.round(radius * .91)}px system-ui`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(1, markerAspect);
      ctx.fillText(player.number, 0, 1);
      ctx.restore();
    }
    if (pending?.point && !draft) {
      ctx.beginPath();
      ctx.ellipse(pending.point.x * width, pending.point.y * height, radius + 5, (radius + 5) * markerAspect, 0, 0, Math.PI * 2);
      ctx.strokeStyle = colors.offense;
      ctx.lineWidth = 3;
      ctx.setLineDash([6, 4]);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }

  return { allOpponents, freshFrame, markerRadius, nearMark, nearPlayer, opponentBit,
    opponentMask, paintCourt, snapMark, toCourtPoint };
})();

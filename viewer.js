(() => {
  const status = document.querySelector('#viewer-status');
  const viewer = document.querySelector('#viewer');
  const canvas = document.querySelector('#viewer-court');
  const previous = document.querySelector('#viewer-prev');
  const next = document.querySelector('#viewer-next');
  const playButton = document.querySelector('#viewer-play');

  let currentPlay;
  let index = 0;
  let timer;
  let loadAttempt = 0;
  function draw() {
    if (currentPlay) CourtlineCourt.paintCourt(canvas, currentPlay.mode, currentPlay.frames[index]);
  }
  function showFrame() {
    const count = currentPlay.frames.length;
    previous.disabled = index === 0;
    next.disabled = index === count - 1;
    playButton.hidden = count === 1;
    playButton.textContent = timer ? 'Ⅱ Түр зогсоох' : '▷ Дарааллаар үзэх';
    document.querySelector('#viewer-step').textContent = `Үе шат ${index + 1} / ${count}`;
    draw();
  }
  function stop() {
    clearInterval(timer);
    timer = undefined;
  }
  async function openPlay() {
    const attempt = ++loadAttempt;
    stop();
    viewer.hidden = true;
    status.hidden = false;
    status.textContent = 'Тактикийг нээж байна…';
    try {
      const play = await CourtlinePlayShare.readLink(location.hash);
      if (attempt !== loadAttempt) return;
      currentPlay = play;
      index = 0;
      document.querySelector('#viewer-title').textContent = play.name;
      document.querySelector('#viewer-category').textContent = CourtlinePlayShare.categoryLabel(play.category);
      document.title = `${play.name} · Courtline`;
      status.hidden = true;
      viewer.hidden = false;
      showFrame();
    } catch {
      if (attempt === loadAttempt) {
        currentPlay = undefined;
        status.textContent = location.hash
          ? 'Тактикийн линкийг уншиж чадсангүй. Бүтэн линкийг дахин нээнэ үү.'
          : 'Тактикийн самбараас хуулсан хуваалцах линкийг нээнэ үү.';
      }
    }
  }
  previous.addEventListener('click', () => { stop(); index--; showFrame(); });
  next.addEventListener('click', () => { stop(); index++; showFrame(); });
  playButton.addEventListener('click', () => {
    if (timer) stop();
    else {
      index = 0;
      timer = setInterval(() => {
        if (index === currentPlay.frames.length - 1) stop();
        else index++;
        showFrame();
      }, 1050);
    }
    showFrame();
  });
  const observer = new ResizeObserver(draw);
  observer.observe(canvas);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden || !timer) return;
    stop();
    showFrame();
  });
  window.addEventListener('hashchange', openPlay);
  openPlay();
})();

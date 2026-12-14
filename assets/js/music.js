(() => {
  const menu = document.querySelector('.music');
  const get = selector => menu.querySelector(selector);
  const audio = get('audio');
  const songs = [...menu.querySelectorAll('[data-src]')];
  const count = songs.length;
  const modes = [
    ['列表循环', 'fa-sync-alt'],
    ['单曲循环', 'fa-redo-alt'],
    ['随机播放', 'fa-random'],
    ['顺序播放', 'fa-long-arrow-alt-right']
  ];
  let mode = 0;
  let current = 0;
  const history = [];
  const queue = [];
  const toggle = get('#music-toggle');
  const volume = get('.volume input');
  const seek = get('#seek');
  const playlist = get('#playlist');
  const list = get('#track');

  function updateMode() {
    const [label, icon] = modes[mode];
    get('.mode-label').textContent = label;
    get('#mode i').className = 'fas ' + icon;
    get('#mode').title = label + ' · 点击切换';
    get('#mode').setAttribute('aria-label', get('#mode').title);
    audio.loop = mode === 1;
    history.length = queue.length = 0;
  }
  get('#mode').onclick = () => {
    mode = (mode + 1) % modes.length;
    updateMode();
  };

  const artwork = get('#artwork');
  artwork.onload = () => { artwork.hidden = false; };
  artwork.onerror = () => { artwork.hidden = true; };
  function highlight() {
    const cover = songs[current].dataset.cover;
    if (artwork.getAttribute('src') !== cover) {
      artwork.hidden = true;
      if (cover) artwork.src = cover;
      else artwork.removeAttribute('src');
    }
    get('#song-name').textContent = songs[current].textContent;
    songs.forEach((song, i) => song.setAttribute('aria-current', i === current));
    if (!list.hidden) songs[current].scrollIntoView({block: 'nearest'});
  }
  async function play() {
    highlight();
    get('[role=status]').textContent = '';
    const src = songs[current].dataset.src;
    if (audio.getAttribute('src') !== src) audio.src = src;
    try {
      await audio.play();
    } catch (error) {
      if (error.name !== 'AbortError') get('[role=status]').textContent = '无法播放，请切换曲目。';
    }
  }
  function step(direction) {
    if (mode !== 2) {
      current = (current + direction + count) % count;
    } else if (direction < 0 && history.length) {
      queue.push(current);
      current = history.pop();
    } else {
      if (!queue.length) {
        queue.push(...songs.map((_, i) => i).filter(i => i !== current));
        for (let i = queue.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [queue[i], queue[j]] = [queue[j], queue[i]];
        }
      }
      history.push(current);
      current = queue.pop();
    }
    play();
  }
  audio.onended = () => {
    if (mode === 3 && current === count - 1) return;
    if (!audio.loop) step(1);
  };
  audio.onplay = audio.onpause = () => {
    menu.classList.toggle('playing', !audio.paused);
    toggle.classList.toggle('is-playing', !audio.paused);
    toggle.setAttribute('aria-label', audio.paused ? '播放' : '暂停');
  };
  toggle.onclick = () => audio.paused ? play() : audio.pause();
  get('#previous-song').onclick = () => step(-1);
  get('#next-song').onclick = () => step(1);
  songs.forEach((song, i) => song.onclick = () => {
    current = i;
    history.length = queue.length = 0;
    play();
  });
  playlist.onclick = () => {
    list.hidden = !list.hidden;
    playlist.setAttribute('aria-expanded', !list.hidden);
    if (!list.hidden) songs[current].focus();
  };

  function time(seconds) {
    return Math.floor(seconds / 60) + ':' + String(Math.floor(seconds % 60)).padStart(2, '0');
  }
  function paint(input) {
    input.style.setProperty('--fill', 100 * input.value / input.max + '%');
  }
  audio.ontimeupdate = audio.ondurationchange = audio.onemptied = () => {
    seek.disabled = !Number.isFinite(audio.duration) || !audio.duration;
    seek.value = seek.disabled ? 0 : audio.currentTime / audio.duration * seek.max;
    get('#elapsed').textContent = time(audio.currentTime);
    get('#duration').textContent = seek.disabled ? '--:--' : time(audio.duration);
    paint(seek);
  };
  seek.oninput = () => {
    audio.currentTime = audio.duration * seek.value / seek.max;
    paint(seek);
  };
  volume.oninput = () => {
    audio.volume = volume.value / 100;
    paint(volume);
  };
  volume.oninput();
  updateMode();
  highlight();
  document.addEventListener('pointerdown', e => {
    if (!menu.contains(e.target)) menu.open = false;
  });
  menu.onkeydown = e => {
    if (e.key !== 'Escape') return;
    if (!list.hidden) {
      playlist.click();
      playlist.focus();
    } else {
      menu.open = false;
      get('summary').focus();
    }
  };
})();

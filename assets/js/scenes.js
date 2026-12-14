const albums = {
  people: [
    [27, '雪夜的白发少女', 76], [94, '花海与晚霞', 55],
    [24, '樱花树下', 34], [42, '蓝色花园', 78],
    [40, '水中的倒影', 48], [41, '三人的春日', 60]
  ],
  places: [
    [20, '夜樱', 50], [11, '夕照', 50], [7, '月下鸟居', 42],
    [18, '星空花枝', 50], [0, '灯火', 65]
  ]
};
const $ = selector => document.querySelector(selector);
const sky = $('.sky');
const strip = $('.strip');
const viewer = $('dialog');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
let album, index, timer, resume;
let playing = false;
const images = new Map([['opening', $('.opening')]]);

let pendingScene = 0;
async function reveal(image) {
  const request = ++pendingScene;
  // Keep the previous scene visible until the next frame is ready to paint.
  try {
    await image.decode();
  } catch {
    if (!image.naturalWidth) return;
  }
  if (request !== pendingScene) return;
  // Newly inserted images need a painted transparent state before activation.
  requestAnimationFrame(() => requestAnimationFrame(() => {
    if (request !== pendingScene) return;
    for (const photo of images.values()) photo.classList.toggle('active', photo === image);
  }));
}

function show(n) {
  index = (n + album.length) % album.length;
  const [id, title, focus] = album[index];
  const thumb = strip.children[index].firstChild;
  let image = images.get(id);
  if (!image) {
    image = thumb.cloneNode();
    image.dataset.scene = id;
    image.style.setProperty('--focus', focus + '%');
    sky.append(image);
    images.set(id, image);
  }
  reveal(image);
  Array.from(strip.children).forEach((button, i) => button.setAttribute('aria-pressed', i === index));
  const full = viewer.querySelector('img');
  if (full.src !== thumb.src) {
    full.src = thumb.src;
    full.alt = title;
    if (viewer.open && !motion.matches) full.onload = () => {
      full.animate([{opacity: .35}, {opacity: 1}], {duration: 300});
    };
  }
}

function play(on) {
  playing = on;
  clearInterval(timer);
  if (on) timer = setInterval(() => show(index + 1), 9000);
  document.body.classList.toggle('paused', !on);
  $('#play').classList.toggle('is-playing', on);
  $('#play').setAttribute('aria-label', on ? '暂停轮播' : '播放轮播');
}

function select(key) {
  album = albums[key];
  document.querySelectorAll('[data-set]').forEach(b => b.setAttribute('aria-pressed', b.dataset.set === key));
  strip.replaceChildren(...album.map(([id, title, focus], i) => {
    const button = document.createElement('button');
    const thumb = new Image();
    thumb.src = 'images/scenes/' + id + '.jpg';
    thumb.alt = title;
    thumb.style.objectPosition = focus + '% 30%';
    button.append(thumb);
    button.onclick = () => { show(i); play(false); };
    return button;
  }));
  show(0);
  play(playing);
}

document.querySelectorAll('[data-set]').forEach(b => b.onclick = () => select(b.dataset.set));
$('#play').onclick = () => play(!playing);
$('#expand').onclick = () => {
  resume = playing;
  play(false);
  viewer.showModal();
};
$('#close').onclick = () => viewer.close();
viewer.onclose = () => play(resume);
$('#prev').onclick = () => show(index - 1);
$('#next').onclick = () => show(index + 1);
viewer.onkeydown = e => {
  if (e.key === 'ArrowLeft') show(index - 1);
  if (e.key === 'ArrowRight') show(index + 1);
};
motion.onchange = () => play(!motion.matches && !viewer.open && !$(".gallery").hidden);

for (let i = 0; i < 18; i++) {
  const petal = document.createElement('i');
  petal.style.left = Math.random() * 110 + '%';
  petal.style.animationDuration = 10 + Math.random() * 12 + 's';
  petal.style.animationDelay = -Math.random() * 22 + 's';
  petal.style.width = 5 + Math.random() * 9 + 'px';
  sky.append(petal);
}

const line = $('#line');
const greeting = line.textContent;
const replies = {
  gallery: '在看几张喜欢的 CG。……你也要看吗？那我往旁边挪一点。',
  contact: '通过上面的联系方式联系我就好。……想写什么都可以。'
};
const routes = document.querySelectorAll('[data-route]');
let typing;
let message;
function finishLine() {
  clearInterval(typing);
  line.textContent = message;
  $('.cue').hidden = true;
}
function speak(text) {
  clearInterval(typing);
  message = text;
  $('#talk').setAttribute('aria-label', text + ' 点击显示全文');
  if (motion.matches) return finishLine();
  line.textContent = '';
  $('.cue').hidden = false;
  let length = 0;
  typing = setInterval(() => {
    line.textContent = text.slice(0, ++length);
    if (length >= text.length) finishLine();
  }, 52);
}
function choose(route) {
  $('.gallery').hidden = route !== 'gallery';
  $('#contact').hidden = route !== 'contact';
  $('.options').hidden = !!route;
  document.body.dataset.route = route || 'menu';
  if (route === 'gallery') {
    if (album) show(index);
    else select('people');
  } else {
    reveal(images.get('opening'));
  }
  $('#return').hidden = !route;
  play(route === 'gallery' && !motion.matches);
  speak(replies[route] || greeting);
  (route ? $('#return') : routes[0]).focus({preventScroll: true});
  if (route) $('.conversation').scrollIntoView({block: 'nearest'});
  else window.scrollTo(0, 0);
}
routes.forEach(button => button.onclick = () => choose(button.dataset.route));
$('#return').onclick = () => choose(null);
$('#talk').onclick = finishLine;
motion.addEventListener('change', finishLine);
speak(greeting);

const clearView = $('#clear-view');
function setClearView(hidden) {
  document.body.classList.toggle('clear-view', hidden);
  clearView.setAttribute('aria-pressed', hidden);
  const label = hidden ? '显示界面' : '隐藏界面';
  clearView.title = label + ' (H)';
  clearView.setAttribute('aria-label', label);
  clearView.firstElementChild.className = hidden ? 'far fa-eye-slash' : 'far fa-eye';
  if (hidden) $('.music').open = false;
}
clearView.onclick = () => setClearView(!document.body.classList.contains('clear-view'));
document.addEventListener('keydown', event => {
  if (viewer.open || event.repeat || event.altKey || event.ctrlKey || event.metaKey) return;
  if (event.key.toLowerCase() === 'h') clearView.click();
  if (event.key === 'Escape') setClearView(false);
});

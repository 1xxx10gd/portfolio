const $ = selector => document.querySelector(selector);
const esc = value => String(value).replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[char]));

let activeCode;
let copyTimer;
const dialog = $('#project-dialog');

$('#project-grid').innerHTML = projects.map(project => `
  <article class="project" data-project-id="${project.id}">
    <button class="still" data-project="${project.id}" aria-label="Открыть галерею — ${esc(project.title)}"><img class="project-cover" src="${project.hero}" alt="Кадр из ${esc(project.title)}" loading="lazy"></button>
    <div class="project-content">
      <h3>${esc(project.title)}</h3>
      <p class="desc">${esc(project.desc)}</p>
      <button class="project-button" data-project="${project.id}">Галерея и код <span aria-hidden="true">↗</span></button>
    </div>
  </article>
`).join('');

$('#code-list').innerHTML = projects.map(project => `
  <div class="code-group">${esc(project.title)}</div>
  ${project.codes.map((code, index) => `<button class="code-item" data-p="${project.id}" data-i="${index}">${esc(code.name)}</button>`).join('')}
`).join('');

$('#code-select').innerHTML = projects.map(project => `
  <optgroup label="${esc(project.title)}">
    ${project.codes.map((code, index) => `<option value="${project.id}:${index}">${esc(code.name)}</option>`).join('')}
  </optgroup>
`).join('');

const keywords = new Set('and break continue do else elseif end false for function if in local nil not or repeat return then true until while'.split(' '));
const builtins = new Set('game workspace script task math string table pcall ipairs pairs next type typeof tostring tonumber Vector2 Vector3 CFrame UDim UDim2 Instance TweenInfo Color3 Enum RaycastParams'.split(' '));

function highlight(line, target) {
  const pattern = /"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`|\b[A-Za-z_]\w*\b|(?:\d+(?:\.\d+)?|\.\d+)(?:[eE][+-]?\d+)?|\.{2,3}|==|~=|<=|>=|\+=|-=|[+*/=<>%-]/g;
  let previous = 0;
  for (const match of line.matchAll(pattern)) {
    const value = match[0];
    target.append(document.createTextNode(line.slice(previous, match.index)));
    const part = document.createElement('span');
    if (/^["'`]/.test(value)) part.className = 'syntax-string';
    else if (keywords.has(value)) part.className = 'syntax-keyword';
    else if (builtins.has(value)) part.className = 'syntax-builtin';
    else if (/^(?:\d|\.\d)/.test(value)) part.className = 'syntax-number';
    else if (/^[-+*/=<>~%.]/.test(value)) part.className = 'syntax-operator';
    else if (/^\s*\(/.test(line.slice(match.index + value.length))) part.className = 'syntax-function';
    part.textContent = value;
    target.append(part);
    previous = match.index + value.length;
  }
  target.append(document.createTextNode(line.slice(previous)));
}

function renderCode() {
  const view = $('#code-view');
  const fragment = document.createDocumentFragment();
  activeCode.code.trimEnd().split('\n').forEach((line, i) => {
    const row = document.createElement('div');
    row.className = 'code-line';
    const number = document.createElement('span');
    number.className = 'line-num';
    number.textContent = String(i + 1);
    number.setAttribute('aria-hidden', 'true');
    const source = document.createElement('span');
    source.className = 'code-text';
    highlight(line, source);
    row.append(number, source);
    fragment.append(row);
  });
  view.replaceChildren(fragment);
  view.scrollTop = 0;
  view.scrollLeft = 0;
  $('#code-meta').textContent = activeCode.description;
}

function showCode(project, index) {
  activeCode = project.codes[index];
  $('#filename').textContent = activeCode.name;
  $('#filepath').textContent = activeCode.path;
  $('#code-select').value = `${project.id}:${index}`;
  $('#copy-code').textContent = 'Копировать';
  renderCode();
  document.querySelectorAll('.code-item').forEach(button => {
    const selected = button.dataset.p === project.id && Number(button.dataset.i) === index;
    button.classList.toggle('active', selected);
    button.setAttribute('aria-current', selected ? 'true' : 'false');
  });
}

function openProject(project) {
  $('#detail-title').textContent = project.title;
  $('#project-detail').innerHTML = `
    <p class="detail-text">${esc(project.desc)}</p>
    <img id="gallery-main" class="gallery-main" alt="">
    <p class="gallery-caption" id="gallery-caption"></p>
    <div class="thumbs">${project.images.map((image, i) => `
      <button class="thumb" data-img="${i}" aria-label="${esc(image.caption)}">
        <img src="${image.src}" alt="${esc(image.caption)}" loading="lazy">
      </button>
    `).join('')}</div>
    <h3>Примеры кода</h3>
    <div class="detail-code">${project.codes.map((code, i) => `<button data-code="${i}">${esc(code.name)}</button>`).join('')}</div>
  `;
  function showImage(i) {
    const image = project.images[i];
    $('#gallery-main').src = image.src;
    $('#gallery-main').alt = image.caption;
    $('#gallery-caption').textContent = image.caption;
    document.querySelectorAll('.thumb').forEach(button => {
      button.classList.toggle('active', Number(button.dataset.img) === i);
    });
  }
  showImage(0);
  document.querySelectorAll('.thumb').forEach(button => {
    button.onclick = () => showImage(Number(button.dataset.img));
  });
  document.querySelectorAll('[data-code]').forEach(button => {
    button.onclick = () => {
      showCode(project, Number(button.dataset.code));
      dialog.close();
      $('#code').scrollIntoView();
    };
  });
  dialog.showModal();
  dialog.scrollTop = 0;
}

document.querySelectorAll('[data-project]').forEach(button => {
  button.onclick = () => openProject(projects.find(project => project.id === button.dataset.project));
});
document.querySelectorAll('.code-item').forEach(button => {
  button.onclick = () => showCode(projects.find(project => project.id === button.dataset.p), Number(button.dataset.i));
});
$('#code-select').onchange = event => {
  const [id, index] = event.target.value.split(':');
  showCode(projects.find(project => project.id === id), Number(index));
};
$('#close-project').onclick = () => dialog.close();
dialog.addEventListener('click', event => {
  if (event.target === dialog) dialog.close();
});
$('#copy-code').onclick = async () => {
  const button = $('#copy-code');
  clearTimeout(copyTimer);
  try {
    await navigator.clipboard.writeText(activeCode.code);
    button.textContent = 'Скопировано';
  } catch {
    button.textContent = 'Не удалось';
  }
  copyTimer = setTimeout(() => { button.textContent = 'Копировать'; }, 1400);
};
showCode(projects[0], 0);

const shots = [projects[1], projects[2], projects[0]];
const colors = {LowerRooms: '#62ddff', LightInRoom: '#81e5aa', OneDayAtScaryHome: '#ffad67'};
let shot = 0;
function switchShot(direction) {
  shot = (shot + direction + shots.length) % shots.length;
  const project = shots[shot];
  const img = $('#scene-shot');
  img.src = project.hero;
  img.alt = 'Кадр из ' + project.title;
  $('#showcase').style.setProperty('--signal', colors[project.id]);
  $('#scene-image').dataset.project = project.id;
  $('#scene-image').setAttribute('aria-label', 'Галерея ' + project.title);
  $('#scene').dataset.project = project.id;
  $('#scene').textContent = project.title + ' ↗';
}
$('#prev').onclick = () => switchShot(-1);
$('#next').onclick = () => switchShot(1);

function matrix() {
  const bg = $('#matrix-bg');
  if (!bg) {
    return;
  }
  const chars = '01010101ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz{}[]+=<>;:';
  const rand = (min, max) => min + Math.random() * (max - min);
  const char = () => chars[Math.floor(Math.random() * chars.length)];
  let count = 0;
  let timer;
  function build() {
    const w = window.innerWidth;
    const n = Math.min(w <= 760 ? 18 : 46, Math.max(9, Math.round(w / 31)));
    if (n === count) {
      return;
    }
    count = n;
    const fragment = document.createDocumentFragment();
    for (let i = 0; i < n; i++) {
      const col = document.createElement('span');
      const len = Math.floor(rand(9, 23));
      const time = rand(15, 30);
      const green = Math.random() > .38;
      col.className = 'rain-col';
      col.textContent = Array.from({length: len}, char).join('\n');
      col.style.left = ((i + rand(.15, .85)) / n * 100) + '%';
      col.style.setProperty('--speed', time + 's');
      col.style.setProperty('--delay', -rand(0, time) + 's');
      col.style.setProperty('--rest', rand(-15, 80) + 'vh');
      col.style.setProperty('--tail', green ? '#5bf49a4d' : '#5adbff4d');
      col.style.setProperty('--head', green ? '#c5ffdd89' : '#c5f8ff89');
      fragment.append(col);
    }
    bg.replaceChildren(fragment);
  }
  function sync() {
    document.body.classList.toggle('effects-paused', document.hidden);
  }
  build();
  sync();
  window.addEventListener('resize', () => {
    clearTimeout(timer);
    timer = setTimeout(build, 120);
  }, {passive: true});
  document.addEventListener('visibilitychange', sync);
}
matrix();

const $ = selector => document.querySelector(selector);
const esc = value => String(value).replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[char]));

let activeCode;
let copyTimer;
const dialog = $('#project-dialog');

$('#project-grid').innerHTML = projects.map(project => `
  <article class="project">
    <img class="project-cover" src="${project.hero}" alt="${esc(project.title)}" loading="lazy">
    <div class="project-content">
      <p class="genre">${esc(project.genre)}</p>
      <h3>${esc(project.title)}</h3>
      <p class="desc">${esc(project.desc)}</p>
      <div class="tags">${project.tags.map(tag => `<span class="tag">${esc(tag)}</span>`).join('')}</div>
      <button class="project-button" data-project="${project.id}">Подробнее <span>${project.images.length} кадров</span></button>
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

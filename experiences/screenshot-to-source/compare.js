const find = id => document.getElementById(id);
const status = find('status');
const compare = find('compare');
const list = find('result-list');
const fileLink = find('result-file');
const appearance = find('appearance');
const systemTheme = matchMedia('(prefers-color-scheme: dark)');
const supported = () => new Set([...find('formats').querySelectorAll('input:checked')].flatMap(input => input.value.split(',')));
const demoEntries = ['A', 'B', 'C'].map(letter => ({
  image: 'sample-' + letter + '.png',
  path: '导出图 ' + letter + '.png',
  source: 'source-' + letter + '.svg',
  sourcePath: '可编辑原稿 ' + letter + '.svg',
  artboard: '画板 ' + letter
}));
const localUrls = new Set();
let candidates = [];
let query;
let fromDemo = false;
let folderFiles = [];
let revision = 0;
let busy = false;

try {
  const saved = localStorage.getItem('screenshot-preview-theme');
  if (['dark', 'light', 'system'].includes(saved)) appearance.value = saved;
} catch {}
function setTheme() {
  document.documentElement.dataset.theme = appearance.value === 'system' ? (systemTheme.matches ? 'dark' : 'light') : appearance.value;
}
setTheme();
appearance.addEventListener('change', () => {
  setTheme();
  try { localStorage.setItem('screenshot-preview-theme', appearance.value); } catch {}
});
systemTheme.addEventListener('change', setTheme);

function localUrl(file) {
  const url = URL.createObjectURL(file);
  localUrls.add(url);
  return url;
}
function release(url) {
  if (localUrls.delete(url)) URL.revokeObjectURL(url);
}
function resetResults() {
  revision++;
  busy = false;
  list.replaceChildren();
  find('empty-results').hidden = false;
  find('summary').hidden = true;
  find('match-hint').hidden = false;
  find('matched').parentElement.hidden = true;
  find('matched').removeAttribute('src');
  find('evidence').textContent = '';
  find('result-path').value = '';
  fileLink.removeAttribute('href');
  fileLink.setAttribute('aria-disabled', 'true');
  find('progress-wrap').hidden = true;
  compare.disabled = !query || candidates.length === 0;
  compare.lastElementChild.textContent = '开始对比';
}
function setQuery(image, crop) {
  release(query?.image);
  query = image ? { image, crop } : undefined;
  find('query-preview').hidden = !query;
  find('query-hint').hidden = !!query;
  if (query) find('query-preview').src = query.image;
  else find('query-preview').removeAttribute('src');
  find('paste-label').textContent = query ? '更换截图' : '粘贴截图';
  find('clear').disabled = !query;
  resetResults();
  status.textContent = query ? (candidates.length ? '已载入截图，点击「开始对比」。' : '已载入截图，请选择搜索文件夹。') : '粘贴截图，或试用内置样例。';
}
function useFolder() {
  for (const item of candidates) release(item.image);
  const extensions = supported();
  const filtered = folderFiles.filter(file => extensions.has(file.name.split('.').pop().toLowerCase()));
  candidates = filtered.slice(0, 60).map(file => {
    const image = localUrl(file);
    return { image, source: image, path: file.webkitRelativePath || file.name, sourcePath: file.name };
  });
  resetResults();
  status.textContent = candidates.length
    ? (filtered.length > 60 ? '本次对比前 60 张图片。完整目录请用桌面版。' : '已找到 ' + candidates.length + ' 张图片。' + (query ? ' 点击「开始对比」。' : ' 请载入截图。'))
    : '文件夹里没有符合所选格式的图片。';
}

find('demo').addEventListener('click', () => {
  for (const item of candidates) release(item.image);
  fromDemo = true;
  candidates = demoEntries;
  find('scope').textContent = '演示项目（含子文件夹）';
  setQuery('query.jpg', [54, 67, 438, 449]);
});
find('choose-folder').addEventListener('click', () => find('folder-file').click());
find('folder-file').addEventListener('change', event => {
  folderFiles = [...event.target.files];
  if (!folderFiles.length) return;
  fromDemo = false;
  find('scope').textContent = folderFiles[0].webkitRelativePath.split('/')[0] || '已选择文件夹';
  useFolder();
});
find('apply-formats').addEventListener('click', () => {
  find('formats').open = false;
  if (!fromDemo && folderFiles.length) useFolder();
});
find('choose-image').addEventListener('click', () => find('query-file').click());
find('query-file').addEventListener('change', event => {
  const file = event.target.files[0];
  if (file) setQuery(localUrl(file));
  event.target.value = '';
});
find('clear').addEventListener('click', () => setQuery());
function readPasted(items) {
  const item = [...items].find(entry => entry.type.startsWith('image/'));
  const file = item?.getAsFile();
  if (!file) return false;
  setQuery(localUrl(file));
  return true;
}
document.addEventListener('paste', event => {
  if (event.clipboardData && readPasted(event.clipboardData.items)) event.preventDefault();
});
find('paste').addEventListener('click', async () => {
  try {
    const contents = await navigator.clipboard.read();
    for (const item of contents) {
      const type = item.types.find(value => value.startsWith('image/'));
      if (type) {
        setQuery(localUrl(await item.getType(type)));
        return;
      }
    }
  } catch {}
  status.textContent = '请按 Ctrl+V 粘贴截图，或点击「选择截图」。';
});
const stage = find('query-stage');
stage.addEventListener('dragover', event => {
  event.preventDefault();
  stage.classList.add('drag-active');
});
stage.addEventListener('dragleave', () => stage.classList.remove('drag-active'));
stage.addEventListener('drop', event => {
  event.preventDefault();
  stage.classList.remove('drag-active');
  if (!readPasted(event.dataTransfer.items)) status.textContent = '请选择 PNG、JPG 或其他浏览器支持的图片。';
});
addEventListener('pagehide', event => {
  if (!event.persisted) for (const url of localUrls) URL.revokeObjectURL(url);
});

async function loadPixels(src, crop) {
  const image = new Image();
  image.src = src;
  await image.decode();
  const canvas = document.createElement('canvas');
  const box = crop ?? [0, 0, image.width, image.height];
  const scale = 96 / Math.max(box[2], box[3]);
  canvas.width = Math.max(1, Math.round(box[2] * scale));
  canvas.height = Math.max(1, Math.round(box[3] * scale));
  const ctx = canvas.getContext('2d');
  ctx.drawImage(image, ...box, 0, 0, canvas.width, canvas.height);
  return ctx.getImageData(0, 0, canvas.width, canvas.height);
}
function difference(queryPixels, candidate) {
  const offsets = [];
  for (let row = 1; row < 12; row++) {
    for (let col = 1; col < 12; col++) {
      const x = col / 12, y = row / 12;
      const index = (Math.floor(y * queryPixels.height) * queryPixels.width + Math.floor(x * queryPixels.width)) * 4;
      offsets.push([x, y, queryPixels.data[index], queryPixels.data[index + 1], queryPixels.data[index + 2]]);
    }
  }
  const ratio = queryPixels.height / queryPixels.width;
  const maxWidth = Math.min(candidate.width, Math.floor(candidate.height / ratio));
  const widths = Array.from({length: Math.ceil(maxWidth / 3)}, (_, i) => maxWidth - i * 3).filter(width => width >= Math.min(20, maxWidth));
  let best = { score: Infinity };
  for (const width of widths) {
    const height = Math.round(width * ratio);
    for (let top = 0; top + height <= candidate.height; top += 2) {
      for (let left = 0; left + width <= candidate.width; left += 2) {
        let score = 0;
        for (const [x,y,r,g,b] of offsets) {
          const ix = ((top + Math.floor(y * height)) * candidate.width + left + Math.floor(x * width)) * 4;
          score += Math.min(100, Math.abs(candidate.data[ix] - r) + Math.abs(candidate.data[ix + 1] - g) + Math.abs(candidate.data[ix + 2] - b));
        }
        score /= offsets.length;
        if (score < best.score) best = { score, box: [left/candidate.width, top/candidate.height, width/candidate.width, height/candidate.height] };
      }
    }
  }
  return best;
}
function pickResult(record, control) {
  list.querySelector('[aria-pressed="true"]')?.setAttribute('aria-pressed', 'false');
  control.setAttribute('aria-pressed', 'true');
  const matched = find('matched');
  matched.src = record.image;
  matched.parentElement.hidden = false;
  find('match-hint').hidden = true;
  const highlight = find('match-box');
  ['left', 'top', 'width', 'height'].forEach((property, i) => highlight.style[property] = record.box[i] * 100 + '%');
  find('result-path').value = record.sourcePath;
  find('evidence').textContent = '黄色框标出了截图对应的位置' + (record.artboard ? ' · ' + record.artboard : '');
  fileLink.href = record.source;
  fileLink.download = record.sourcePath;
  fileLink.removeAttribute('aria-disabled');
  fileLink.textContent = record.artboard ? '下载对应原稿' : '下载匹配图片';
}
function renderResults(results, count) {
  const summary = find('summary');
  summary.hidden = false;
  summary.textContent = '已比对 ' + count + ' 份 · ' + results.length + ' 个候选';
  if (!results.length) {
    status.textContent = '对比完成，未找到相近图片。';
    return;
  }
  find('empty-results').hidden = true;
  for (const result of results) {
    const item = document.createElement('li');
    const button = document.createElement('button');
    button.type = 'button';
    button.setAttribute('aria-pressed', 'false');
    const name = document.createElement('span');
    const kind = document.createElement('span');
    name.textContent = result.path.split('/').pop();
    kind.textContent = '局部匹配';
    button.append(name, kind);
    button.onclick = () => pickResult(result, button);
    item.append(button);
    list.append(item);
  }
  pickResult(results[0], list.querySelector('button'));
  status.textContent = '对比完成，找到 ' + results.length + ' 个候选。请查看右侧对照。';
}
compare.addEventListener('click', async () => {
  if (busy || !query || !candidates.length) return;
  resetResults();
  const request = revision;
  const files = candidates.slice();
  busy = true;
  compare.disabled = true;
  compare.lastElementChild.textContent = '正在查找…';
  status.textContent = '正在对比…';
  find('progress-wrap').hidden = false;
  find('progress').value = 0;
  find('progress-label').textContent = '0 / ' + files.length + ' 份';
  try {
    const pixels = await loadPixels(query.image, query.crop);
    const records = [];
    for (const [i,file] of files.entries()) {
      if (request !== revision) return;
      try {
        const result = difference(pixels, await loadPixels(file.image));
        if (request !== revision) return;
        if (result.score <= 46) records.push({ ...file, ...result });
      } catch {}
      const progress = Math.round(100 * (i + 1) / files.length);
      find('progress').value = progress;
      find('progress-label').textContent = progress + '% · ' + (i + 1) + '/' + files.length + ' 份';
    }
    records.sort((a, b) => a.score - b.score);
    const matches = records.filter(record => record.score <= records[0].score + 9).slice(0, 8);
    if (request === revision) renderResults(matches, files.length);
  } catch {
    if (request === revision) status.textContent = '截图无法读取，请换一张图片。';
  } finally {
    if (request === revision) {
      busy = false;
      compare.disabled = false;
      compare.lastElementChild.textContent = '开始对比';
    }
  }
});

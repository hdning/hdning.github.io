const desktop = document.querySelector('#desktop');
const taskbar = document.querySelector('#tasks');
const soundToggle = document.querySelector('#sound-toggle');
const otter = document.querySelector('#otter');
let audio;
let soundEnabled = false;
let lastOtterTap = -Infinity;
const start = document.querySelector('#start');
const startMenu = document.querySelector('#start-menu');
const popup = document.querySelector('#popup');
const frames = new Map();
let active = null;
let menuTrigger = null;
let layer = 0;
let theme = 'light';
try {
  if (localStorage.getItem('portfolio-theme') === 'dark') theme = 'dark';
} catch {
  // Local previews can restrict storage.
}

const entries = {
  work: {title:'Selected Project', icon:'folder', path:'C:\\Portfolio\\Selected Project', summary:'Open a file to view project notes and links.', files:['nearby','asl','furry','pet-adopter','tok']},
  computer: {title:'My Computer', icon:'computer', path:'C:\\Portfolio', summary:'Browse the project folder and personal documents.', files:['work','about','contact']},
  nearby: {title:'What’s Near Me', file:'01 What’s Near Me', icon:'artwork', type:'Campus discovery', category:'apps'},
  asl: {title:'ASL Translator', file:'02 ASL Translator', icon:'artwork', type:'Computer vision', category:'lab'},
  furry: {title:'Furry Sound', file:'03 Furry Sound', icon:'artwork', type:'Audio & interaction', category:'lab'},
  tok: {title:'TOK', file:'05 TOK', icon:'artwork', type:'Hardware prototype', category:'lab'},
  'pet-adopter': {title:'Pet Adaptation App', file:'04 Pet Adaptation App', icon:'artwork', type:'Desktop app', category:'apps'},
  about: {title:'About Me.txt', icon:'note', type:'Text document'},
  contact: {title:'Contact', icon:'mail', type:'Contact card'},
  settings: {title:'Display Properties', icon:'computer'},
  'otter-desk': {title:'Otter’s Desk', icon:'shell'},
  instagram: {title:'Instagram.exe', icon:'instagram'},
  terminal: {title:'MS-DOS Prompt', icon:'terminal'},
  help: {title:'Desktop Help', icon:'note'}
};
function icon(name) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg','svg');
  const use = document.createElementNS(svg.namespaceURI,'use');
  svg.classList.add('icon');
  svg.setAttribute('aria-hidden','true');
  use.setAttribute('href','#'+name);
  svg.append(use);
  return svg;
}
function fragment(id) {
  return document.getElementById(id).content.cloneNode(true);
}
function button(label, action, value, image) {
  const node = document.createElement('button');
  node.type = 'button';
  node.dataset[action] = value;
  if (image) node.append(icon(image));
  const text = document.createElement('span');
  text.textContent = label;
  node.append(text);
  return node;
}
function closeMenus() {
  startMenu.hidden = true;
  start.setAttribute('aria-expanded','false');
  popup.hidden = true;
  menuTrigger?.setAttribute('aria-expanded','false');
  menuTrigger = null;
}
function focusFrame(frame, keyboard = false) {
  active?.node.classList.remove('active');
  active?.task.setAttribute('aria-pressed','false');
  active = frame;
  if (!frame) return;
  frame.node.hidden = false;
  frame.order = ++layer;
  frame.node.style.zIndex = frame.order;
  frame.node.classList.add('active');
  frame.task.setAttribute('aria-pressed','true');
  if (keyboard) (frame.node.querySelector('.terminal-line input') ?? frame.node).focus({preventScroll:true});
}
function fallbackFocus() {
  const visible = [...frames.values()].filter(frame => !frame.node.hidden);
  visible.sort((a,b) => b.order - a.order);
  focusFrame(visible[0] ?? null, visible.length > 0);
  if (!visible.length) start.focus();
}
function hideFrame(frame) {
  frame.node.hidden = true;
  if (active === frame) fallbackFocus();
}
function closeFrame(frame) {
  frames.delete(frame.id);
  frame.node.remove();
  frame.task.remove();
  if (active === frame) fallbackFocus();
}
function maximize(frame) {
  const max = frame.node.classList.toggle('max');
  const control = frame.node.querySelector('[data-window=max]');
  control.textContent = max ? '❐' : '□';
  control.title = max ? 'Restore' : 'Maximize';
  control.setAttribute('aria-label',control.title);
}
function windowPosition(node, x, y) {
  return [
    Math.max(0, Math.min(x,desktop.clientWidth - node.offsetWidth)),
    Math.max(0, Math.min(y,desktop.clientHeight - node.offsetHeight))
  ];
}
function place(frame, x, y) {
  const [left, top] = windowPosition(frame.node,x,y);
  frame.node.style.left = left + 'px';
  frame.node.style.top = top + 'px';
}
function buildExplorer(entry) {
  const content = fragment('explorer');
  content.querySelector('.path').append(icon(entry.icon),entry.path);
  content.querySelector('.sidebar use').setAttribute('href','#'+entry.icon);
  content.querySelector('.sidebar h1').textContent = entry.title;
  content.querySelector('.sidebar p').textContent = entry.summary;
  content.querySelector('.files .label').textContent = entry.icon === 'folder' ? 'ALL PROJECTS' : 'PORTFOLIO CONTENTS';
  const grid = content.querySelector('.file-grid');
  for (const id of entry.files) {
    const file = entries[id];
    const node = button(file.file ?? file.title,'open',id,file.icon);
    node.className = 'file';
    if (entry === entries.work) {
      node.dataset.preview = id;
      node.setAttribute('aria-pressed','false');
    }
    const type = document.createElement('small');
    type.textContent = file.type ?? 'File folder';
    node.append(type);
    grid.append(node);
  }
  content.querySelector('.statusbar span').textContent = entry.files.length + ' objects';
  content.querySelector('.toolbar [data-open=computer]').disabled = entry.icon === 'computer';
  return content;
}
function selectProject(frame, id) {
  const sidebar = frame.node.querySelector('.sidebar');
  const entry = id ? entries[id] : entries.work;
  sidebar.querySelector('use').setAttribute('href','#'+(id ? 'preview-'+id : entry.icon));
  const photo = sidebar.querySelector('.preview-image');
  const screenshot = photo.querySelector('img');
  const image = projectScreenshots[id];
  screenshot.hidden = !image;
  photo.querySelector('svg').toggleAttribute('hidden',Boolean(image));
  if (image) screenshot.src = image;
  else screenshot.removeAttribute('src');
  if (id) photo.href = '#post-'+id;
  else photo.removeAttribute('href');
  sidebar.querySelector('h1').textContent = entry.title;
  sidebar.querySelector('p').textContent = id
    ? document.getElementById(id+'-doc').content.querySelector('h3 + p').textContent
    : entry.summary;
  const open = sidebar.querySelector('.preview-open');
  open.hidden = !id;
  open.dataset.open = id ?? '';
  for (const file of frame.node.querySelectorAll('[data-preview]')) {
    file.setAttribute('aria-pressed',String(file.dataset.preview === id));
  }
}
function openFrame(id) {
  closeMenus();
  if (frames.has(id)) {
    focusFrame(frames.get(id),true);
    return;
  }
  const entry = entries[id];
  const node = fragment('frame').firstElementChild;
  if (id === 'instagram') node.classList.add('instagram-window');
  const title = node.querySelector('h2');
  title.textContent = entry.title + (entry.icon === 'artwork' ? ' — Project Viewer' : '');
  title.id = 'title-' + id;
  node.setAttribute('aria-labelledby',title.id);
  node.querySelector('.titlebar use').setAttribute('href','#'+entry.icon);
  node.querySelector('.win-body').append(entry.files ? buildExplorer(entry) : fragment(id+'-doc'));
  const task = button(entry.title,'task',id,entry.icon);
  task.className = 'task raised';
  task.title = entry.title;
  const frame = {id,node,task,order:0};
  frames.set(id,frame);
  taskbar.append(task);
  desktop.append(node);
  if (id === 'otter-desk') node.querySelector('[data-splash]').append(otter.querySelector('svg').cloneNode(true));
  playSound('window');
  if (id === 'terminal') setupTerminal(frame);
  const narrow = matchMedia('(max-width: 720px), (max-height: 460px)').matches;
  const margin = narrow ? 7 : 118;
  const top = narrow ? 77 : 44;
  const explorer = Boolean(entry.files);
  const project = entry.icon === 'artwork';
  const width = explorer ? 720 : project || id === 'terminal' ? 565 : 435;
  const height = id === 'instagram' ? 690 : explorer ? 399 : project ? 460 : id === 'terminal' || id === 'otter-desk' ? 330 : 242;
  node.style.width = Math.min(width,desktop.clientWidth - margin - 7) + 'px';
  node.style.height = Math.max(155,Math.min(height,desktop.clientHeight - top - 9)) + 'px';
  const offset = ((frames.size-1)%5)*23;
  place(frame,Math.max(margin,(desktop.clientWidth-node.offsetWidth)*.39)+offset,top+offset);
  if (id === 'settings') updateTheme(theme);
  focusFrame(frame,true);
}
const projectScreenshots = {
  tok: 'images/tok-hardware.jpg',
  furry: 'images/furrysound-rhythm.jpg',
  'furry-accessible': 'images/furrysound-accessible.jpg',
  'furry-spectrum': 'images/furrysound-spectrum.jpg',
  'furry-water': 'images/furrysound-water.jpg'
};

const snapshots = {
  'furry-accessible': {title:'Furry Sound · Accessible Rhythm', caption:'Color and shape translate percussion into visual cues.', project:'furry'},
  'furry-spectrum': {title:'Furry Sound · Rhythm Pulse Wall', caption:'Frequency bars react to the music in real time.', project:'furry'},
  'furry-water': {title:'Furry Sound · Resonance Water', caption:'Expanding rings make the beat visible.', project:'furry'},
  evening: {title:'Evening colors', caption:'A tiny pixel study in dusk colors.'},
  'desk-note': {title:'A note from the desk', caption:'A little paper-and-pencil doodle.'}
};

function photoLink(label, hash) {
  const link = document.createElement('a');
  link.textContent = label;
  link.href = '#'+hash;
  link.dataset.photoRoute = '';
  return link;
}

function photoArt(id, title) {
  const source = projectScreenshots[id];
  if (!source) return icon('preview-'+id);
  const image = document.createElement('img');
  image.src = source;
  image.alt = title;
  return image;
}

function showPhotos(id, projectsOnly = false) {
  openFrame('instagram');
  const app = frames.get('instagram').node.querySelector('.photo-app');
  const wall = app.querySelector('.photo-wall');
  app.querySelector('.photo-profile').hidden = Boolean(id);
  for (const link of app.querySelectorAll('.photo-nav a')) {
    const current = !id && link.hash === (projectsOnly ? '#instagram-projects' : '#instagram');
    if (current) link.setAttribute('aria-current','page');
    else link.removeAttribute('aria-current');
  }
  const content = wall.querySelector('.photo-content');
  const posts = ['tok','furry','nearby','evening','furry-water','asl','furry-spectrum','pet-adopter','furry-accessible'];
  content.replaceChildren();
  wall.scrollTop = 0;
  if (!id) {
    const grid = document.createElement('div');
    grid.className = 'photo-grid';
    for (const key of posts) {
      if (projectsOnly && !entries.work.files.includes(key) && !snapshots[key]?.project) continue;
      const title = (snapshots[key] ?? entries[key]).title;
      const link = photoLink('', 'post-'+key);
      link.setAttribute('aria-label',title);
      link.title = title;
      link.append(photoArt(key,''));
      grid.append(link);
    }
    content.append(grid);
    grid.querySelector('a').focus({preventScroll:true});
    return;
  }
  const post = snapshots[id] ?? entries[id];
  const projectId = post.project ?? (entries.work.files.includes(id) ? id : null);
  const back = photoLink('← All posts','instagram');
  const image = photoArt(id,id === 'tok' ? 'TOK breadboard prototype with a lit token counter' : post.title);
  image.classList.add('post-image');
  const title = document.createElement('h2');
  title.textContent = post.title;
  const caption = document.createElement('p');
  caption.textContent = post.caption
    ?? document.getElementById(id+'-doc').content.querySelector('h3 + p').textContent;
  const author = document.createElement('div');
  author.className = 'photo-author';
  author.append(icon('shell'),'@hhdning21');
  content.append(back,author,image,title,caption);
  if (id === 'tok') content.append(fragment('tok-photos'));
  if (projectId) {
    const open = button('Open project','open',projectId);
    open.className = 'raised preview-open';
    content.append(open);
  }
  if (projectId === 'furry') {
    const source = document.createElement('a');
    source.href = 'https://devpost.com/software/furrysound';
    source.className = 'post-source';
    source.textContent = 'View on Devpost ↗';
    content.append(source);
  }
  back.focus({preventScroll:true});
}

function setupTerminal(frame) {
  const terminal = frame.node.querySelector('.terminal');
  const log = terminal.querySelector('.terminal-log');
  const form = terminal.querySelector('form');
  const input = form.querySelector('input');
  const history = [];
  let position = 0;
  let draft = '';
  const commands = {
    help: ['List commands', () => print(Object.entries(commands).map(([name, [description]]) =>
      name.padEnd(10) + description).join('\n'))],
    dir: ['List selected projects', () => print(entries.work.files.map((id,i) => `${i+1}  ${entries[id].title}`).join('\n'))],
    open: ['Open a project, e.g. open 2', (arg) => {
      const id = entries.work.files.find((id,i) => arg === String(i+1) || arg === entries[id].title.toLowerCase());
      if (id) openFrame(id);
      else print('Project not found. Type dir to list projects.');
    }],
    projects: ['Open Selected Project', () => openFrame('work')],
    about: ['Open About Me.txt', () => openFrame('about')],
    contact: ['Open Contact', () => openFrame('contact')],
    otter: ['Make the sea otter splash', () => {
      splash(otter);
      print('Splash!');
    }],
    desk: ['Open Otter’s Desk', () => openFrame('otter-desk')],
    cls: ['Clear the screen', () => log.replaceChildren()],
    exit: ['Close this terminal', () => closeFrame(frame)]
  };

  function print(text) {
    const line = document.createElement('div');
    line.textContent = text;
    log.append(line);
  }
  form.addEventListener('submit', event => {
    event.preventDefault();
    const command = input.value.trim();
    input.value = '';
    if (!command) return;
    history.push(command);
    position = history.length;
    draft = '';
    print('C:\\Portfolio> ' + command);
    const [name, ...args] = command.toLowerCase().split(/\s+/);
    if (Object.hasOwn(commands,name)) commands[name][1](args.join(' '));
    else print('Unknown command. Type help to see what you can run.');
    terminal.scrollTop = terminal.scrollHeight;
  });
  input.addEventListener('keydown', event => {
    if (!history.length || !['ArrowUp','ArrowDown'].includes(event.key)) return;
    event.preventDefault();
    if (position === history.length) draft = input.value;
    position = Math.max(0, Math.min(history.length, position + (event.key === 'ArrowUp' ? -1 : 1)));
    input.value = history[position] ?? draft;
    input.setSelectionRange(input.value.length,input.value.length);
  });
}
function toggleSound() {
  if (!soundEnabled && !audio) {
    const Audio = window.AudioContext ?? window.webkitAudioContext;
    if (!Audio) {
      soundToggle.title = 'Sound effects unavailable';
      return;
    }
    audio = new Audio();
  }
  soundEnabled = !soundEnabled;
  soundToggle.setAttribute('aria-pressed', String(soundEnabled));
  soundToggle.title = soundEnabled ? 'Sound effects on' : 'Sound effects off';
  if (soundEnabled) playSound('window');
}

async function playSound(effect) {
  if (!soundEnabled) return;
  try {
    if (audio.state === 'suspended') await audio.resume();
    if (!soundEnabled || audio.state !== 'running') return;
    const now = audio.currentTime;
    const tone = audio.createOscillator();
    const volume = audio.createGain();
    const water = effect === 'water';
    const duration = water ? .19 : .085;
    tone.type = water ? 'sine' : 'triangle';
    tone.frequency.setValueAtTime(water ? 680 : 440, now);
    tone.frequency.exponentialRampToValueAtTime(water ? 240 : 690, now + duration);
    volume.gain.setValueAtTime(.001, now);
    volume.gain.exponentialRampToValueAtTime(water ? .12 : .055, now + .014);
    volume.gain.exponentialRampToValueAtTime(.001, now + duration);
    tone.connect(volume).connect(audio.destination);
    tone.start(now);
    tone.stop(now + duration);
  } catch {
    // Browser audio may be unavailable even after a gesture.
  }
}

function splash(target) {
  playSound('water');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  for (const [index, ring] of [...target.querySelectorAll('.otter-ripple')].entries()) {
    for (const animation of ring.getAnimations()) animation.cancel();
    ring.animate([
      {opacity: .75, transform: reducedMotion ? 'none' : 'scale(.72)'},
      {opacity: 0, transform: reducedMotion ? 'none' : 'scale(1.22)'}
    ], {duration: 950, delay: index * 180, easing: 'ease-out'});
  }
}

function setView(frame, mode) {
  frame.node.querySelector('.files').classList.toggle('list',mode === 'list');
  for (const toggle of frame.node.querySelectorAll('.toolbar [data-view]')) {
    toggle.setAttribute('aria-pressed',String(toggle.dataset.view === mode));
  }
}
function filterWork(frame, category) {
  let count = 0;
  for (const file of frame.node.querySelectorAll('.file')) {
    file.hidden = category !== 'all' && entries[file.dataset.open].category !== category;
    if (!file.hidden) count++;
  }
  const selected = frame.node.querySelector('[data-preview][aria-pressed=true]');
  if (selected?.hidden) selectProject(frame,null);
  const label = {all:'All projects',apps:'Apps',lab:'Experiments'}[category];
  frame.node.querySelector('.files .label').textContent = label.toUpperCase();
  frame.node.querySelector('.statusbar span').textContent = count + (count === 1 ? ' object' : ' objects');
}
function updateTheme(value) {
  theme = value;
  document.documentElement.dataset.theme = value;
  document.querySelector('meta[name=theme-color]').content = value === 'dark' ? '#22232a' : '#f4efe3';
  for (const item of desktop.querySelectorAll('button[data-theme]')) {
    item.setAttribute('aria-pressed', String(item.dataset.theme === value));
  }
  document.querySelector('[data-toggle-theme]').setAttribute('aria-pressed', String(value === 'dark'));
  try {
    localStorage.setItem('portfolio-theme', value);
  } catch {
    // The theme still works for the current visit.
  }
}
function showPopup(items, x, y, trigger) {
  closeMenus();
  menuTrigger = trigger;
  trigger?.setAttribute('aria-expanded','true');
  popup.replaceChildren(...items);
  popup.hidden = false;
  popup.style.left = Math.max(0,Math.min(x,desktop.clientWidth-popup.offsetWidth))+'px';
  popup.style.top = Math.max(0,Math.min(y,desktop.clientHeight-popup.offsetHeight))+'px';
  popup.querySelector('button').focus();
}
function resetDesktop() {
  closeMenus();
  for (const frame of [...frames.values()]) {
    frame.node.remove();
    frame.task.remove();
  }
  frames.clear();
  active = null;
  openFrame('work');
}
let drag = null;
desktop.addEventListener('pointerdown', event => {
  const node = event.target.closest('.window');
  if (!node || event.button !== 0 || !event.isPrimary) return;
  const frame = [...frames.values()].find(item => item.node === node);
  focusFrame(frame);
  const bar = event.target.closest('.titlebar');
  if (!bar || event.target.closest('button') || node.classList.contains('max')) return;
  drag = {frame, pointerId:event.pointerId, startX:event.clientX, startY:event.clientY,
    left:node.offsetLeft, top:node.offsetTop};
  bar.setPointerCapture(event.pointerId);
});
desktop.addEventListener('pointermove', event => {
  if (!drag || event.pointerId !== drag.pointerId) return;
  place(drag.frame,drag.left+event.clientX-drag.startX,drag.top+event.clientY-drag.startY);
});
for (const name of ['pointerup','pointercancel','lostpointercapture']) {
  desktop.addEventListener(name,event => {
    if (event.pointerId === drag?.pointerId) drag = null;
  });
}
desktop.addEventListener('dblclick',event => {
  if (event.target.closest('#otter')) openFrame('otter-desk');
  const file = event.target.closest('[data-preview]');
  if (file) openFrame(file.dataset.preview);
  const bar = event.target.closest('.titlebar');
  if (bar && !event.target.closest('button') && active) maximize(active);
});
desktop.addEventListener('contextmenu',event => {
  if (event.target.closest('.window,button,.popup')) return;
  event.preventDefault();
  showPopup([button('Show desktop','desktop','show'),button('Open Terminal','open','terminal','terminal'),button('Display Properties','open','settings','computer')],event.clientX,event.clientY);
});
document.addEventListener('focusin',event => {
  const node = event.target.closest('.window');
  const frame = [...frames.values()].find(item => item.node === node);
  if (frame && frame !== active) focusFrame(frame);
});
document.addEventListener('click',event => {
  const route = event.target.closest('a[data-photo-route][href]');
  if (route && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
    event.preventDefault();
    openRoute(route.hash.slice(1));
    return;
  }
  const target = event.target.closest('button');
  if (!target) {
    if (!event.target.closest('.start-menu,.popup')) closeMenus();
    return;
  }
  const {open,task,window:control,view,menu,filter,theme:chosen} = target.dataset;
  const owner = target.closest('.window');
  const frame = owner ? [...frames.values()].find(item => item.node === owner) : active;
  if (target === start) {
    const wasOpen = !startMenu.hidden;
    closeMenus();
    if (!wasOpen) {
      startMenu.hidden = false;
      start.setAttribute('aria-expanded','true');
      startMenu.querySelector('button').focus();
    }
  } else if (menu) {
    const wasOpen = menuTrigger === target;
    closeMenus();
    if (wasOpen) return;
    const rect = target.getBoundingClientRect();
    const items = menu === 'view'
      ? [button('Icons','view','icons'),button('List','view','list')]
      : [button('Open project folder','open','work','folder'),button('Close window','window','close')];
    if (frame?.id === 'about') {
      const notepadItems = {
        file: [button('Close window','window','close')],
        edit: [button('Select all','notepad','select')],
        view: [button('Toggle word wrap','notepad','wrap')]
      };
      showPopup(notepadItems[menu],rect.left,rect.bottom,target);
      return;
    }
    if (menu === 'view' && frame?.id === 'work') {
      items.push(document.createElement('hr'),button('All projects','filter','all'),button('Apps','filter','apps'),button('Experiments','filter','lab'));
    }
    showPopup(items,rect.left,rect.bottom,target);
  } else {
    const returnFocus = popup.contains(target) ? menuTrigger : null;
    closeMenus();
    if (target.dataset.preview && event.detail > 0 && event.pointerType !== 'touch'
        && matchMedia('(pointer: fine)').matches && frame.node.querySelector('.sidebar').offsetWidth) {
      selectProject(frame,target.dataset.preview);
    } else if (open === 'instagram') showPhotos();
    else if (open) openFrame(open);
    else if (target.dataset.notepad && frame?.id === 'about') {
      const paper = frame.node.querySelector('.notepad');
      if (target.dataset.notepad === 'wrap') paper.classList.toggle('nowrap');
      else {
        const range = document.createRange();
        range.selectNodeContents(paper);
        const selection = window.getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
      }
    }
    else if (task) {
      const selected = frames.get(task);
      if (selected === active) hideFrame(selected);
      else focusFrame(selected,true);
    } else if (control && frame) {
      if (control === 'min') hideFrame(frame);
      if (control === 'max') maximize(frame);
      if (control === 'close') closeFrame(frame);
    } else if (view && frame) {
      setView(frame,view);
      returnFocus?.focus();
    } else if (filter && frame) {
      filterWork(frame,filter);
      returnFocus?.focus();
    } else if (chosen) updateTheme(chosen);
    else if (target.hasAttribute('data-toggle-theme')) {
      updateTheme(theme === 'dark' ? 'light' : 'dark');
      start.focus();
    } else if (target === soundToggle) toggleSound();
    else if (target.hasAttribute('data-splash')) splash(target);
    else if (target === otter) {
      splash(otter);
      if (event.detail === 0) openFrame('otter-desk');
      if (event.pointerType === 'touch') {
        const now = performance.now();
        if (now - lastOtterTap < 420) openFrame('otter-desk');
        lastOtterTap = now;
      }
    }
    else if (target.hasAttribute('data-reset')) resetDesktop();
    else if (target.id === 'show-desktop' || target.dataset.desktop) {
      for (const item of frames.values()) item.node.hidden = true;
      focusFrame(null);
      start.focus();
    }
  }
});
document.addEventListener('keydown',event => {
  if (event.key !== 'Escape') return;
  if (drag) {
    place(drag.frame,drag.left,drag.top);
    drag = null;
    return;
  }
  if (startMenu.hidden && popup.hidden) return;
  const trigger = menuTrigger ?? start;
  closeMenus();
  trigger.focus();
});
window.addEventListener('resize',() => {
  for (const frame of frames.values()) {
    if (!frame.node.hidden && !frame.node.classList.contains('max')) place(frame,frame.node.offsetLeft,frame.node.offsetTop);
  }
});
function tick() {
  const now = new Date();
  const clock = document.querySelector('#clock');
  clock.textContent = new Intl.DateTimeFormat('en',{hour:'numeric',minute:'2-digit'}).format(now);
  clock.dateTime = now.toISOString();
  clock.title = new Intl.DateTimeFormat('en',{dateStyle:'full'}).format(now);
}
updateTheme(theme);
tick();
setInterval(tick,10000);
function openRoute(id) {
  if (id === 'instagram' || id === 'instagram-projects') {
    showPhotos(null,id === 'instagram-projects');
    return;
  }
  if (id.startsWith('post-')) {
    const key = id.slice(5);
    if (Object.hasOwn(snapshots,key) || entries.work.files.includes(key)) {
      showPhotos(key);
      return;
    }
  }
  openFrame(['work','about','contact','terminal',...entries.work.files].includes(id) ? id : 'work');
}
window.addEventListener('hashchange',() => openRoute(location.hash.slice(1)));
const initialRoute = location.hash.slice(1);
if (initialRoute === 'instagram' || initialRoute === 'instagram-projects') {
  history.replaceState(history.state,'',location.href.split('#')[0]);
  openFrame('work');
} else openRoute(initialRoute);

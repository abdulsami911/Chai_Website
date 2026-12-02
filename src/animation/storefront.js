import { teas } from '../../catalog.js';
import { drawBrew, drawCup } from './brew-motion.js';

const ingredients = {
  doodh: 'Milk, black tea and cardamom',
  masala: 'Black tea, milk, cinnamon, ginger, cardamom and clove',
  kahwa: 'Green tea, saffron, cardamom and cinnamon',
  green: 'Loose green tea and water',
};
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
const photo = base => `/visuals/${base}.webp`;
const brewPhoto = index => `/visuals/brew-${index+1}.webp`;
const clamp = value => Math.min(1, Math.max(0,value));
const footage = import.meta.glob('../../footage/doodh-patti.mp4', {
  eager:true, query:'?url', import:'default',
})['../../footage/doodh-patti.mp4'];

function scrollVideo(host, invalidate) {
  if (!footage) return null;
  const video = document.createElement('video');
  video.muted = true;
  video.playsInline = true;
  video.preload = 'auto';
  video.setAttribute('aria-hidden','true');
  host.append(video);
  let desired = 0;
  let firstFrameReady = false;
  function seek() {
    if (reduced.matches || video.readyState < 1 || !Number.isFinite(video.duration) || video.seeking) return;
    const fps = 30;
    const lastFrame = Math.max(0,Math.round(video.duration*fps)-1);
    const frame = Math.round(desired*lastFrame);
    const next = Math.min(video.duration-.001,(frame+.5)/fps);
    if (Math.abs(video.currentTime-next) > .5/fps) video.currentTime = next;
  }
  video.addEventListener('loadeddata',() => {
    firstFrameReady = true;
    seek();
    invalidate();
  });
  video.addEventListener('seeked',seek);
  video.addEventListener('error',() => video.classList.remove('film-ready'));
  video.src = footage;
  return progress => {
    desired = clamp(progress);
    // Seeking can temporarily drop readyState to HAVE_METADATA. Keep the
    // last decoded frame visible until the replacement frame is available.
    const ready = !reduced.matches && !video.error && firstFrameReady;
    video.classList.toggle('film-ready',ready);
    seek();
    return ready;
  };
}

export function brewFilm() {
  const ritual = document.querySelector('#ritual');
  const chapters = [...ritual.querySelectorAll('.chapter')];
  for (const chapter of chapters) {
    const title = chapter.querySelector('h1,h2');
    const walker = document.createTreeWalker(title,NodeFilter.SHOW_TEXT);
    const words = [];
    while (walker.nextNode()) words.push(walker.currentNode);
    let index = 0;
    for (const text of words) {
      const fragment = document.createDocumentFragment();
      for (const char of text.data) {
        if (/\s/.test(char)) { fragment.append(char); continue; }
        const letter = document.createElement('span');
        letter.className = 'brew-letter';
        letter.style.setProperty('--index',index++);
        letter.textContent = char;
        fragment.append(letter);
      }
      text.replaceWith(fragment);
    }
  }
  const film = ritual.querySelector('.film');
  const shots = [...film.querySelectorAll('img')];
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  film.append(canvas);
  const video = scrollVideo(film,schedule);
  const mobile = matchMedia('(max-width:600px)');
  const width = 760;
  const height = 505;
  let scene = 0;
  let frame = 0;
  let dimensions;
  const maxScene = 5;
  function measure() {
    const rect = ritual.getBoundingClientRect();
    scene = Math.min(maxScene,Math.max(0,-rect.top / (film.offsetHeight || 1)));
    schedule();
  }
  function resize() {
    const density = Math.min(devicePixelRatio || 1,1.5);
    canvas.width = Math.round(film.clientWidth*density);
    canvas.height = Math.round(film.clientHeight*density);
    const scale = Math.max(canvas.width/width,canvas.height/height);
    dimensions = [scale, (canvas.width-width*scale)*(mobile.matches?.70:.62),
      (canvas.height-height*scale)*.5];
    measure();
  }
  function draw() {
    frame = 0;
    chapters.forEach((chapter,index) => {
      chapter.style.setProperty('--entrance', reduced.matches || index===0 ? 2 :
        clamp((scene-index+.85)/.55)*2);
    });
    if (video?.(scene / maxScene)) return;
    const reveal = reduced.matches ? 0 : clamp((scene-2.65)/1.4);
    const zoom = 1.14 - reveal*.14;
    for (const [index, shot] of shots.entries()) {
      const mix = reduced.matches ? Number(scene >= index - .5) : clamp((scene-index+.39)/.44);
      shot.style.opacity = index === 0 ? 1 : mix * mix * (3 - 2 * mix);
      shot.style.transform = reduced.matches ? '' : `scale(${zoom})`;
    }
    if (ctx && dimensions) {
      const [scale,x,y] = dimensions;
      ctx.resetTransform();
      ctx.clearRect(0,0,canvas.width,canvas.height);
      const effectZoom = reduced.matches ? 1 : zoom;
      const originX = canvas.width*(mobile.matches?.70:.62);
      const originY = canvas.height*.5;
      ctx.translate(originX,originY);
      ctx.scale(effectZoom,effectZoom);
      ctx.translate(-originX,-originY);
      ctx.transform(scale,0,0,scale,x,y);
      if (!reduced.matches) drawBrew(ctx,scene,scene*3.1);
    }
  }
  function schedule() {
    if (!frame) frame = requestAnimationFrame(draw);
  }
  addEventListener('scroll',measure,{passive:true});
  addEventListener('resize',resize);
  reduced.addEventListener('change',measure);
  resize();
}

export function productCards(host, select) {
  for (const [base, tea] of Object.entries(teas)) {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'tea-card';
    const image = new Image();
    image.src = photo(base);
    image.alt = '';
    image.loading = 'lazy';
    const name = document.createElement('strong');
    name.textContent = tea.name;
    const contents = document.createElement('span');
    contents.textContent = ingredients[base];
    const order = document.createElement('span');
    order.className = 'tea-order';
    order.textContent = 'Customize & order';
    const visual = document.createElement('span');
    visual.className = 'tea-visual';
    const vapor = document.createElement('canvas');
    vapor.width = vapor.height = 240;
    vapor.setAttribute('aria-hidden','true');
    const vaporContext = vapor.getContext('2d');
    visual.append(image,vapor);
    card.append(visual,name,contents,order);
    card.onclick = () => select(base);
    let hover = false;
    let focus = false;
    let frame = 0;
    function animate(now) {
      frame = 0;
      if (!vaporContext) return;
      vaporContext.clearRect(0,0,240,240);
      if (reduced.matches || (!hover && !focus)) return;
      drawCup(vaporContext,now/1000);
      frame = requestAnimationFrame(animate);
    }
    function start() {
      if (!frame && !reduced.matches) frame = requestAnimationFrame(animate);
    }
    card.addEventListener('pointerenter',() => { hover = finePointer.matches; start(); });
    card.addEventListener('focus',() => { focus = true; start(); });
    card.addEventListener('blur',() => { focus = false; });
    card.addEventListener('pointermove',event => {
      if (reduced.matches || !finePointer.matches) return;
      const rect = card.getBoundingClientRect();
      const x = (event.clientX-rect.left)/rect.width;
      const y = (event.clientY-rect.top)/rect.height;
      card.style.setProperty('--tilt-x',`${(.5-y)*9}deg`);
      card.style.setProperty('--tilt-y',`${(x-.5)*9}deg`);
      visual.style.setProperty('--light-x',`${x*100}%`);
      visual.style.setProperty('--light-y',`${y*100}%`);
    });
    card.addEventListener('pointerleave',() => {
      hover = false;
      card.style.removeProperty('--tilt-x');
      card.style.removeProperty('--tilt-y');
    });
    host.append(card);
  }
}

export function recipePreview(host) {
  const image = new Image();
  image.alt = '';
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 505;
  canvas.setAttribute('aria-hidden','true');
  const ctx = canvas.getContext('2d');
  host.append(image,canvas);
  let current;
  return ({base, progress, playing}) => {
    const chapter = progress*4;
    const stage = Math.min(3,Math.floor(chapter));
    const source = base === 'doodh' && playing
      ? stage === 0 && !reduced.matches ? '/visuals/brew-empty.webp' : brewPhoto(stage)
      : photo(base);
    if (source !== current) {
      current = source;
      image.src = source;
    }
    if (!ctx) return;
    ctx.clearRect(0,0,505,505);
    if (!playing || reduced.matches) return;
    ctx.save();
    if (base === 'doodh') {
      ctx.translate(-127.5,0);
      drawBrew(ctx,chapter,progress*10);
    } else {
      ctx.scale(505/240,505/240);
      drawCup(ctx,progress*10);
    }
    ctx.restore();
  };
}

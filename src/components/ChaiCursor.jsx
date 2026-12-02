import { useEffect } from 'react';

export default function ChaiCursor() {
  useEffect(() => {
    const fine = matchMedia('(hover: hover) and (pointer: fine)');
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let active;
    function clear() {
      active?.remove();
      active = null;
      document.documentElement.classList.remove('chai-tipping');
    }
    function spill(event) {
      if (!fine.matches || reduced.matches || event.button !== 0 || event.pointerType === 'touch' ||
          event.target.closest('input,textarea,select,[contenteditable="true"]')) return;
      clear();
      const layer = document.createElement('span');
      layer.className = 'chai-spill';
      layer.setAttribute('aria-hidden','true');
      layer.style.left = event.clientX+'px';
      layer.style.top = event.clientY+'px';
      (event.target.closest('dialog[open]') || document.body).append(layer);
      active = layer;
      document.documentElement.classList.add('chai-tipping');
      const cup = document.createElement('img');
      cup.src = '/visuals/chai-cursor.svg';
      cup.alt = '';
      layer.append(cup);
      cup.animate([{transform:'rotate(0)'},{transform:'rotate(-57deg)',offset:.4},{transform:'rotate(0)'}],
        {duration:370,easing:'ease-in-out'}).onfinish = () => {
        cup.remove();
        if (active === layer) document.documentElement.classList.remove('chai-tipping');
      };
      for (let i=0;i<6;i++) {
        const drop = document.createElement('i');
        layer.append(drop);
        const dx = -8-i*3;
        const dy = 13+(i%3)*6;
        const animation = drop.animate([
          {transform:'translate(0,0) scale(.3)',opacity:0},
          {transform:`translate(${dx*.65}px,-4px) scale(1)`,opacity:1,offset:.35},
          {transform:`translate(${dx}px,${dy}px) scale(.55)`,opacity:0}
        ],{duration:400,delay:80+i*15,fill:'both'});
        if (i===5) animation.onfinish = () => { if(active===layer) clear(); };
      }
    }
    // Restore the native cup immediately if the pointer leaves the splash.
    function move() {
      if (!active) return;
      active.querySelector('img')?.remove();
      document.documentElement.classList.remove('chai-tipping');
    }
    document.addEventListener('pointerdown',spill,true);
    document.addEventListener('pointermove',move,{passive:true});
    return () => {
      document.removeEventListener('pointerdown',spill,true);
      document.removeEventListener('pointermove',move);
      clear();
    };
  },[]);
  return null;
}

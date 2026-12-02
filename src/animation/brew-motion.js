const clamp = x => Math.max(0, Math.min(1,x));
const random = n => {
  const value = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return value - Math.floor(value);
};

function glow(ctx,x,y,rx,ry,color) {
  ctx.save();
  ctx.translate(x,y);
  ctx.scale(rx,ry);
  const fade = ctx.createRadialGradient(0,0,0,0,0,1);
  fade.addColorStop(0,color);
  fade.addColorStop(1,'transparent');
  ctx.fillStyle = fade;
  ctx.fillRect(-1,-1,2,2);
  ctx.restore();
}

function milk(ctx,scroll,time) {
  const amount = clamp((scroll-.06)*2.5);
  if (!amount || scroll >= 1.02) return;
  const surface = 279 - amount*18;
  const end = Math.min(surface,(scroll-.06)*1950);
  const flow = clamp((.75-scroll)*9);
  if (end >= surface) {
    ctx.save();
    ctx.globalAlpha = clamp((1.02-scroll)*5);
    ctx.beginPath();
    ctx.moveTo(365,263);
    ctx.bezierCurveTo(409,251,601,239,659,254);
    ctx.bezierCurveTo(624,290,416,294,365,263);
    ctx.clip();
    const shade = ctx.createLinearGradient(0,surface,0,289);
    shade.addColorStop(0,'#ebd0a7');
    shade.addColorStop(1,'#9b7051');
    ctx.fillStyle = shade;
    ctx.fillRect(360,surface-9,310,40);
    for (let i=0;i<5;i++) {
      const wave = (time*2+i/5)%1;
      ctx.strokeStyle = `rgba(255,238,213,${(1-wave)*.43*flow})`;
      ctx.beginPath();
      ctx.ellipse(552,surface+2,4+wave*85,1+wave*10,0,0,Math.PI*2);
      ctx.stroke();
    }
    ctx.restore();
  }
  if (flow <= 0 || end < 1) return;
  ctx.save();
  ctx.globalAlpha = flow;
  const edges = ctx.createLinearGradient(540,0,596,0);
  edges.addColorStop(0,'#be9a75');
  edges.addColorStop(.27,'#fff5e6');
  edges.addColorStop(.54,'#f4e8d4');
  edges.addColorStop(1,'#c49b6e');
  const center = y => 582-y*.11 + Math.sin(time*15-y*.058)*1.8;
  const width = y => 4.5+13*Math.exp(-y/78);
  ctx.fillStyle = edges;
  ctx.beginPath();
  for(let y=0;y<end;y+=3) ctx.lineTo(center(y)-width(y),y);
  for(let y=end;y>=0;y-=3) ctx.lineTo(center(y)+width(y),y);
  ctx.closePath();
  ctx.fill();
  if (end >= surface) {
    for (let i=0;i<25;i++) {
      const t = (time*(1.5+random(i))+random(i+42))%1;
      const spread = (random(i+18)-.5)*135;
      const y = surface - Math.sin(t*Math.PI)*(13+random(i+90)*43);
      ctx.globalAlpha = flow*(1-t)*.85;
      ctx.fillStyle = i%3 ? '#fff1d6' : '#dfbc95';
      ctx.beginPath();
      ctx.ellipse(center(surface)+t*spread,y,1+random(i+16)*2,1+t*1.5,spread*.02,0,Math.PI*2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function flame(ctx,time,heat) {
  if (!heat) return;
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  glow(ctx,515,466,78,19,`rgba(36,104,235,${heat*.45})`);
  for(let i=0;i<21;i++){
    const x=451+i*6.2;
    const y=467+Math.sin(i/20*Math.PI)*11;
    const h=(5+random(i+5)*10+Math.sin(time*34+i*2.1)*4)*heat;
    const lean=Math.sin(time*22+i)*2.5;
    const gradient=ctx.createLinearGradient(x,y-h,x,y);
    gradient.addColorStop(0,'rgba(141,108,255,.02)');
    gradient.addColorStop(.47,`rgba(40,111,255,${heat*.73})`);
    gradient.addColorStop(.87,`rgba(76,194,255,${heat*.9})`);
    gradient.addColorStop(1,'transparent');
    ctx.fillStyle=gradient;
    ctx.beginPath();
    ctx.moveTo(x-3,y);
    ctx.quadraticCurveTo(x-2,y-h*.5,x+lean,y-h);
    ctx.quadraticCurveTo(x+4,y-h*.38,x+3,y);
    ctx.fill();
  }
  ctx.restore();
}

function steam(ctx,x,y,time,opacity,spread=1) {
  if (opacity <= 0) return;
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  for(let i=0;i<28;i++){
    const age=(time*(.20+random(i)*.12)+i/28)%1;
    const drift=Math.sin(age*7+time*.7+i*.34)*age*41;
    const radius=5+age*24;
    glow(ctx,x+(random(i+8)-.5)*67*spread+drift*spread,y-age*175*spread,
      radius*spread,(7+age*30)*spread,`rgba(234,219,199,${opacity*Math.sin(age*Math.PI)*.12})`);
  }
  ctx.restore();
}

function leaves(ctx,time,strength) {
  if (!strength) return;
  ctx.save();
  for(let i=0;i<39;i++){
    const age=(time*(.7+random(i)*.85)+random(i+50))%1;
    const x=533+(random(i+8)-.5)*(55+age*57)+Math.sin(age*8+i)*4;
    const y=-18+age*age*281;
    ctx.globalAlpha = strength * Math.min(1,(1-age)*12);
    ctx.fillStyle = ['#533421','#2f180e','#946237','#85834e'][i%4];
    ctx.beginPath();
    ctx.ellipse(x,y,1+random(i+28)*2.9,.55+random(i)*1.4,time*5+i,0,Math.PI*2);
    ctx.fill();
  }
  ctx.restore();
}

function simmer(ctx,time,opacity) {
  if (!opacity) return;
  for (let i=0;i<20;i++) {
    const age=(time*(.6+random(i))+random(i+7))%1;
    const x=425+random(i+14)*220;
    const y=221+random(i+9)*37;
    const r=2+age*(3+random(i+56)*8);
    ctx.strokeStyle=`rgba(255,218,175,${opacity*Math.sin(age*Math.PI)*.66})`;
    ctx.beginPath();
    ctx.ellipse(x,y,r,r*.44,0,Math.PI,Math.PI*2);
    ctx.stroke();
  }
}

function serving(ctx,time,opacity) {
  if (!opacity) return;
  ctx.save();
  ctx.lineWidth=1.5;
  for (let i=0;i<7;i++) {
    const wave=(time*3+i/7)%1;
    const y=263+wave*61;
    ctx.strokeStyle=`rgba(255,198,126,${opacity*Math.sin(wave*Math.PI)*.55})`;
    ctx.beginPath();
    ctx.moveTo(549-wave*5,y);
    ctx.lineTo(548-wave*5,y+6);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawBrew(ctx,scroll,time) {
  milk(ctx,scroll,time);
  leaves(ctx,time,clamp((scroll-.70)*5)*clamp((1.66-scroll)*6));
  flame(ctx,time,clamp((scroll-.31)*3)*clamp((2.72-scroll)*5));
  simmer(ctx,time,clamp((scroll-1.5)*3)*clamp((2.72-scroll)*4));
  steam(ctx,530,238,time,clamp((scroll-.95)*.9)*clamp((2.9-scroll)*3));
  serving(ctx,time,clamp((scroll-2.48)*3));
  steam(ctx,522,320,time,clamp((scroll-2.5)*2)*.58,.8);
}

export function drawCup(ctx,time) {
  steam(ctx,120,69,time,.85,.57);
}

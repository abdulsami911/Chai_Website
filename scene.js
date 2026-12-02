import * as T from 'three';

export function teaScene(host) {
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(34, 1, .1, 40);
  camera.position.set(4, 3.5, 6);
  camera.lookAt(0, .85, 0);
  let renderer;
  try {
    renderer = new T.WebGLRenderer({ alpha: true, antialias: true });
  } catch {
    host.textContent = 'The 3D preview needs WebGL. You can still follow the brewing steps below.';
    return () => {};
  }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.7));
  host.append(renderer.domElement);
  new ResizeObserver(() => {
    if (!host.clientWidth || !host.clientHeight) return;
    camera.aspect = host.clientWidth / host.clientHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(host.clientWidth, host.clientHeight, false);
  }).observe(host);
  const light = new T.DirectionalLight('#ffe0bb', 3);
  light.position.set(-3, 6, 4);
  const rim = new T.DirectionalLight('#ffb187', 2);
  rim.position.set(4, 3, -5);
  scene.add(new T.HemisphereLight('#fff2da', '#772d15', 2), light, rim);
  const ceramic = new T.MeshPhysicalMaterial({ color: '#e0a56d', roughness: .28, clearcoat: .65 });
  const cup = new T.Group();
  scene.add(cup);
  function lathe(points, material) {
    const mesh = new T.Mesh(new T.LatheGeometry(points.map(([x,y]) => new T.Vector2(x,y)), 96), material);
    cup.add(mesh);
    return mesh;
  }
  lathe([[0,.1],[.58,.1],[.63,.15],[.76,.28],[.87,.54],[.93,.84],[.95,1.08],[.93,1.11],[.89,1.1],[.87,.85],[.81,.54],[.7,.31],[.56,.22],[0,.22]], ceramic);
  lathe([[0,0],[1.22,0],[1.42,.07],[1.53,.16],[1.5,.2],[1.27,.14],[.78,.075],[0,.075]], ceramic);
  const handle = new T.Mesh(new T.TorusGeometry(.34,.09,20,60), ceramic);
  handle.position.set(1.02,.61,0);
  handle.scale.y = 1.08;
  cup.add(handle);
  const liquidMaterial = new T.MeshPhysicalMaterial({ color:'#ac6734', roughness:.23, clearcoat:1, side:T.DoubleSide });
  const liquidGeometry = new T.CircleGeometry(1,96);
  liquidGeometry.rotateX(-Math.PI/2);
  const liquid = new T.Mesh(liquidGeometry, liquidMaterial);
  cup.add(liquid);
  const stream = new T.Mesh(new T.CylinderGeometry(.038,.063,1,12), liquidMaterial);
  scene.add(stream);
  const bowl = new T.Group();
  scene.add(bowl);
  const potBody = new T.Mesh(new T.LatheGeometry([[0,0],[.68,0],[.76,.12],[.8,.56],[.76,.61],[.71,.59],[.69,.17],[0,.12]].map(([x,y]) => new T.Vector2(x,y)),64), new T.MeshStandardMaterial({color:'#97725b',metalness:.72,roughness:.29}));
  bowl.add(potBody);
  const potTea = new T.Mesh(liquidGeometry, liquidMaterial);
  potTea.scale.setScalar(.69);
  potTea.position.y = .43;
  bowl.add(potTea);
  const drops = Array.from({length:26}, (_, i) => {
    const material = new T.MeshBasicMaterial({color:i < 12 ? '#62351f' : '#ffe1b2', transparent:true, depthWrite:false});
    const part = new T.Mesh(new T.SphereGeometry(i < 12 ? .035 : .055,8,8), material);
    scene.add(part);
    return part;
  });
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const color = new T.Color();
  const spiceColors = {Cardamom:'#798442', Cinnamon:'#9a482c', Ginger:'#f0bc66', Clove:'#48291d'};
  let state = {color:'#b9713e', progress:1, playing:false, milk:true, masala:false, extras:[], sweet:0};
  let fill = .92;
  function draw(now) {
    const t = reduced.matches ? 0 : now / 1000;
    const {progress:p, playing} = state;
    const pouring = playing && p >= .75 && p < .96;
    const brewing = playing && p < .75;
    const target = brewing ? .19 : pouring ? .19 + .75 * (p-.75)/.21 : .94;
    fill += (target - fill) * (reduced.matches ? 1 : .13);
    color.set(brewing && p < .42 ? (state.masala ? '#976030' : state.milk ? '#ead2ac' : '#c9aa6d') : state.color);
    liquidMaterial.color.lerp(color,.12);
    cup.rotation.y = -.25 + Math.sin(t*.45)*.08;
    liquid.position.y = fill;
    liquid.scale.setScalar(.55 + fill*.35);
    stream.visible = pouring;
    stream.position.set(0,(2.75+fill)/2,0);
    stream.scale.y = 2.75-fill;
    bowl.visible = brewing || pouring;
    bowl.position.set(pouring ? -.59 : -.8, pouring ? 2.38 : .22, pouring ? -.12 : -.83);
    bowl.rotation.z = pouring ? -.49 : 0;
    potTea.scale.setScalar(.69 + Math.sin(t*7)*.006);
    drops.forEach((drop,i) => {
      const u = (t*(i<12?.9:.33)+i*.137)%1;
      const angle = i*2.399+t*.65;
      if(i<12){
        const spiceEnd = 3 + state.extras.length*2;
        const ingredients = spiceEnd + state.sweet;
        drop.visible = brewing && p >= .25 && p < .50 && i < ingredients;
        drop.position.set(-.8+Math.cos(angle)*.38, .68+(1-u)*1.38, -.83+Math.sin(angle)*.33);
        const spice = state.extras[Math.floor((i-3)/2)];
        drop.material.color.set(i >= spiceEnd ? '#fff0cf' : spiceColors[spice] ?? (state.milk ? '#62351f' : '#65743c'));
        drop.material.opacity = 1;
      } else {
        drop.visible = !reduced.matches && (!playing || p>.49);
        drop.position.set((brewing?-.8:0)+Math.cos(angle)*(.1+u*.35), (brewing?.7:fill)+u*1.5, (brewing?-.83:0)+Math.sin(angle)*.25);
        drop.scale.setScalar(1+u*2.4);
        drop.material.opacity = Math.sin(u*Math.PI)*.17;
      }
    });
    renderer.render(scene,camera);
    requestAnimationFrame(draw);
  }
  requestAnimationFrame(draw);
  return (next) => { state = next; };
}

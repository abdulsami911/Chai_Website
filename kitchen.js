import * as T from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export function kitchen(host) {
  const renderer = new T.WebGLRenderer({antialias:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  const scene = new T.Scene();
  scene.background = new T.Color(0x211913);
  scene.fog = new T.FogExp2(0x211913,.075);
  const generator = new T.PMREMGenerator(renderer);
  const studio = new RoomEnvironment();
  scene.environment = generator.fromScene(studio,.04).texture;
  studio.dispose();
  generator.dispose();
  const camera = new T.PerspectiveCamera(34,1,.05,70);
  const metal = (color,metalness,roughness) => new T.MeshStandardMaterial({color,metalness,roughness});
  const loader = new T.TextureLoader();
  function grain(file,x,y) {
    const texture = loader.load('/visuals/'+file,()=>window.dispatchEvent(new Event('resize')));
    texture.colorSpace = T.SRGBColorSpace;
    texture.wrapS = texture.wrapT = T.RepeatWrapping;
    texture.repeat.set(x,y);
    texture.anisotropy = Math.min(8,renderer.capabilities.getMaxAnisotropy());
    return texture;
  }
  const brass = metal(0xffe8bd,.76,.36);
  brass.map = grain('brass-grain.webp',6,1.3);
  brass.bumpMap = brass.map;
  brass.bumpScale = .012;
  brass.roughnessMap = brass.map;
  brass.roughness = .85;
  const iron = metal(0x272523,.8,.44);
  const steel = metal(0xc5b5a0,.92,.25);
  function mesh(parent,geometry,material,x=0,y=0,z=0) {
    const object = new T.Mesh(geometry,material);
    object.position.set(x,y,z);
    object.castShadow = object.receiveShadow = true;
    parent.add(object);
    return object;
  }
  const lathe = points => new T.LatheGeometry(points.map(([r,y])=>new T.Vector2(r,y)),96);
  const cylinder = (r,h) => new T.CylinderGeometry(r,r,h,64);
  const ring = (parent,r,tube,y,material) => {
    const item = mesh(parent,new T.TorusGeometry(r,tube,10,96),material,0,y);
    item.rotation.x = Math.PI/2;
    return item;
  };
  const wood = metal(0xd6b897,.02,.65);
  wood.map = grain('counter-grain.webp',10,15);
  wood.bumpMap = wood.map;
  wood.bumpScale = .018;
  mesh(scene,new T.BoxGeometry(36,.3,22),wood,0,-.16);
  mesh(scene,cylinder(1.02,.16),iron,0,.09);
  mesh(scene,cylinder(.62,.22),steel,0,.24);
  ring(scene,.69,.055,.29,iron);
  for(let i=0;i<4;i++){
    const angle=i*Math.PI/2;
    mesh(scene,new T.BoxGeometry(.37,.14,.1),iron,.80*Math.cos(angle),.40,.80*Math.sin(angle)).rotation.y=-angle;
  }
  const pot = new T.Group();
  scene.add(pot);
  mesh(pot,lathe([[0,0],[.75,0],[.85,.08],[.95,.88],[.97,.96],[.925,.96],[.90,.87],[.81,.14],[.72,.08],[0,.08]]),brass);
  ring(pot,.951,.028,.955,steel);
  const handle = mesh(pot,new RoundedBoxGeometry(1.4,.11,.18,4,.045),iron,-1.55,.78);
  handle.rotation.z=-.09;
  for(const z of [-.14,.14]) mesh(pot,new T.SphereGeometry(.055,16,12),steel,-.915,.75,z);
  const tea = metal(0xf3deba,.02,.19);
  const surfaceGeometry=new T.RingGeometry(.001,1,96,18);
  surfaceGeometry.rotateX(-Math.PI/2);
  const surface = mesh(pot,surfaceGeometry,tea);
  const surfaceVertices=surfaceGeometry.attributes.position;
  const originalSurface=surfaceVertices.array.slice();
  const glass = new T.Group();
  scene.add(glass);
  glass.position.x=2.25;
  const crystal=new T.MeshPhysicalMaterial({color:0xfffaf1,transmission:.98,thickness:.075,ior:1.5,roughness:.055,side:T.DoubleSide});
  mesh(glass,lathe([[0,.02],[.31,.02],[.43,.85],[.41,.86],[.29,.09],[0,.09]]),crystal);
  ring(glass,.42,.012,.85,crystal);
  const drink=mesh(glass,new T.CylinderGeometry(.40,.29,1,64),metal(0xac6939,.01,.23));
  const streamGeometry=new T.CylinderGeometry(.059,.027,1,24,36,true);
  const stream=mesh(scene,streamGeometry,tea);
  const streamVertices=streamGeometry.attributes.position;
  const restStream=streamVertices.array.slice();
  const fireMat=new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:'varying vec2 vUv; void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec2 vUv; void main(){float h=vUv.y;float glow=sin(h*3.14159);gl_FragColor=vec4(mix(vec3(.05,.48,.95),vec3(.2,.12,.7),h),glow*(1.-h)*.72);}'
  });
  const flames=Array.from({length:32},(_,i)=>mesh(scene,new T.ConeGeometry(.044,.17,8),fireMat,.56*Math.cos(i*Math.PI/16),.38,.56*Math.sin(i*Math.PI/16)));
  const leafMat=metal(0x48301c,.02,.65);
  const leaves=Array.from({length:26},()=>mesh(scene,new T.SphereGeometry(.029,8,6),leafMat));
  const foam=Array.from({length:24},()=>mesh(pot,new T.SphereGeometry(.036,10,6),metal(0xdca675,.02,.27)));
  const key=new T.DirectionalLight(0xffdbad,3.6);
  key.position.set(-3,7,4);
  key.castShadow=true;
  key.shadow.mapSize.set(1024,1024);
  scene.add(key,new T.HemisphereLight(0xf7d6b4,0x54372b,1.4));
  const lip=new T.Vector3();
  const step=(p,a,b)=>T.MathUtils.smoothstep(p,a,b);
  host.append(renderer.domElement);
  let size='';
  return p=>{
    const w=host.clientWidth,h=host.clientHeight;
    if(!w||!h)return;
    if(size!==w+'x'+h){size=w+'x'+h;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}
    const fill=step(p,.08,.88), brew=step(p,1.15,2.6);
    const lift=step(p,2.66,3.48), tilt=step(p,3.48,4.14), poured=step(p,3.83,4.94);
    pot.rotation.z=-tilt*.78;
    const lipOffset=.95*Math.cos(pot.rotation.z)-.96*Math.sin(pot.rotation.z);
    pot.position.set(lift*(2.25-lipOffset),.47+lift*1.18,0);
    surface.visible=fill>.005;
    surface.position.y=.10+fill*.70-poured*.65;
    const angle=pot.rotation.z;
    const slope=-Math.tan(angle);
    for(let i=0;i<surfaceVertices.count;i++){
      const x=originalSurface[i*3],z=originalSurface[i*3+2];
      // Intersect a horizontal liquid plane with the tapering pot wall.
      const radius=(.804+.113*surface.position.y)/(1-.113*x*slope);
      const px=x*radius,pz=z*radius;
      const dist=Math.hypot(px-.16,pz);
      const ripple=.013*Math.sin(dist*34-p*55)*Math.exp(-dist*3)*(1-step(p,.8,1));
      surfaceVertices.setXYZ(i,px,Math.min(.945-surface.position.y,Math.max(.085-surface.position.y,px*slope+ripple)),pz);
    }
    surfaceVertices.needsUpdate=true;
    surfaceGeometry.computeVertexNormals();
    tea.color.set(0xf3deba).lerp(new T.Color(0xa95f30),brew);
    drink.visible=poured>.001;
    drink.scale.y=.70*poured;
    drink.position.y=.084+drink.scale.y/2;
    pot.updateMatrixWorld(true);
    lip.set(.95,.96,0).applyMatrix4(pot.matrixWorld);
    const serving=p>3.82;
    const top=serving?lip.y:4.1;
    const bottom=serving?.084+.70*poured:Math.max(.47+surface.position.y,4.1-step(p,.025,.115)*4);
    stream.visible=(p>.025&&p<.92)||(serving&&p<4.97);
    stream.position.set(serving?lip.x:.16,(top+bottom)/2,0);
    const radius=serving?step(p,3.82,3.90)*(1-step(p,4.88,4.97)):1-step(p,.81,.92);
    stream.scale.set(radius,Math.max(.001,top-bottom),radius);
    for(let i=0;i<streamVertices.count;i++){
      const y=restStream[3*i+1],u=.5-y;
      const pulse=1+.055*Math.sin(u*26-p*68);
      streamVertices.setXYZ(i,restStream[3*i]*pulse+.009*u*Math.sin(u*11-p*35),y,restStream[3*i+2]*pulse);
    }
    streamVertices.needsUpdate=true;
    streamGeometry.computeVertexNormals();
    flames.forEach((f,i)=>{f.visible=p>.24&&p<2.85;f.scale.y=step(p,.24,.45)*(1-step(p,2.62,2.85))*(1+.22*Math.sin(i+p*97));});
    leaves.forEach((leaf,i)=>{const t=(p-.94)*2.6-i/32;leaf.visible=t>0&&t<1;leaf.position.set(.22*Math.sin(i*19),3.1-t*t*1.85,.26*Math.cos(i*13));leaf.scale.set(1,.4,1.7);leaf.rotation.z=t*8+i;});
    foam.forEach((b,i)=>{const r=.73*Math.sqrt((i+.5)/24);b.visible=p>1.55&&p<2.87;b.position.set(r*Math.cos(i*2.4),surface.position.y+.01,r*Math.sin(i*2.4));b.scale.setScalar(.7+.55*Math.sin(i+p*34));});
    const wide=step(p,2.5,3.8);
    const distance=(4.45+wide*1.9)*Math.max(1,.84/camera.aspect);
    const focus=(w>750?-1.18:0)+wide*.83;
    camera.position.set(focus+distance*.27,2.95+wide*.64,distance);
    camera.lookAt(focus,1.06+wide*.1,0);
    renderer.render(scene,camera);
  };
}

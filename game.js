import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';

const $ = (s) => document.querySelector(s);
const host = $('#scene');
const scene = new THREE.Scene();
scene.background = new THREE.Color('#c8e6df');
scene.fog = new THREE.Fog('#d9e9d5', 65, 390);
const camera = new THREE.PerspectiveCamera(56, 1, .1, 700);
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.7));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.14;
host.appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight('#eff7df', '#738967', 2.15));
const sun = new THREE.DirectionalLight('#fff0cc', 3.0);
sun.position.set(-35, 65, 22); sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
sun.shadow.camera.left = -65; sun.shadow.camera.right = 65;
sun.shadow.camera.top = 80; sun.shadow.camera.bottom = -55;
sun.shadow.normalBias = .04;
scene.add(sun);
const fill = new THREE.DirectionalLight('#bfded5', .85); fill.position.set(30, 20, -50); scene.add(fill);

const mat = (color, roughness = .92) => new THREE.MeshStandardMaterial({ color, roughness });
const grassMat = mat('#86a975'), roadMat = mat('#bdac83'), edgeMat = mat('#ddcc9c');
const tireTrackMat = new THREE.MeshStandardMaterial({ color: '#786d55', roughness: 1, transparent: true, opacity: .48, polygonOffset: true, polygonOffsetFactor: -1 });
const routeLineMat = new THREE.MeshStandardMaterial({ color: '#f0d9a5', roughness: 1, transparent: true, opacity: .82, polygonOffset: true, polygonOffsetFactor: -2 });
const pineMats = ['#537d68', '#628b70', '#729676'].map(c => mat(c));
const trunkMat = mat('#705f49'), flowerMats = ['#f8e8ae', '#f1c4a9', '#e8e4bd'].map(c => mat(c));
const groundGeo = new THREE.PlaneGeometry(2600, 2600, 130, 130);
groundGeo.rotateX(-Math.PI / 2);
const groundPos = groundGeo.attributes.position;
for (let i=0;i<groundPos.count;i++) {
 const x=groundPos.getX(i), z=groundPos.getZ(i);
 groundPos.setY(i, groundY(x,z));
}
groundGeo.computeVertexNormals();
const ground = new THREE.Mesh(groundGeo, grassMat); ground.receiveShadow=true; scene.add(ground);

function routeX(z) { return Math.sin(z*.009)*8 + Math.sin(z*.021+1.4)*2.3 + Math.sin(z*.003)*4; }
function groundY(x,z) {
 const base=-.15+Math.sin(x*.021+z*.008)*.65+Math.sin(z*.035)*.45+Math.cos(x*.047)*.2;
 const acrossRoad=x-routeX(z), roadInfluence=Math.exp(-Math.pow(acrossRoad/5.4,2));
 const roundedBumps=Math.pow(Math.max(0,Math.cos(z*.24+.7*Math.sin(z*.037))),8)*.28;
 const washboard=.035*Math.sin(z*.63+Math.sin(z*.08));
 return base+roadInfluence*(roundedBumps+washboard);
}
function ribbon(width, offset, material, yOffset) {
 const positions=[], indices=[]; const samples=440;
 for(let i=0;i<=samples;i++) {
  const z=120-i*2.5, center=routeX(z), before=routeX(z-1), after=routeX(z+1);
  const dx=(after-before)/2, len=Math.hypot(dx,1), nx=1/len, nz=-dx/len;
  for(const side of [-1,1]) { const x=center+nx*(offset+side*width/2), zz=z+nz*(offset+side*width/2); positions.push(x,groundY(x,zz)+yOffset,zz); }
  if(i<samples){const a=i*2;indices.push(a,a+1,a+2,a+1,a+3,a+2)}
 }
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geo.setIndex(indices);geo.computeVertexNormals();
 const mesh=new THREE.Mesh(geo,material);mesh.receiveShadow=true;scene.add(mesh);return mesh;
}
ribbon(7.2,0,roadMat,.035);ribbon(.23,3.78,edgeMat,.05);ribbon(.23,-3.78,edgeMat,.05);
// Two soft, continuous wheel ruts and a fine golden route-thread lead around the bends to the lookout.
ribbon(.16,.72,tireTrackMat,.085);ribbon(.16,-.72,tireTrackMat,.085);ribbon(.12,0,routeLineMat,.078);
// Far rounded mountain silhouettes make a quiet horizon around the trail.
for(let i=0;i<13;i++){
 const x=-125+i*21, z=-185-(i%3)*18, h=31+(Math.sin(i*7)*.5+.5)*30;
 const mountain=new THREE.Mesh(new THREE.ConeGeometry(24+(i%4)*8,h,7),mat(i%2?'#9bbfa8':'#a8c9b2'));
 mountain.position.set(x,h*.28,z);mountain.scale.y=.72;mountain.rotation.y=i*1.8;scene.add(mountain);
}
// Individual softly layered pines scattered along both sides of the winding route.
let seed=39;function random(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}
function addPine(x,y,z,s){
 const tree=new THREE.Group();tree.position.set(x,y,z);tree.scale.setScalar(s);
 const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.12,.2,1.65,6),trunkMat);trunk.position.y=.65;trunk.castShadow=true;tree.add(trunk);
 for(let k=0;k<3;k++){const cone=new THREE.Mesh(new THREE.ConeGeometry(1.05-k*.19,1.7,7),pineMats[(k+Math.floor(random()*3))%3]);cone.position.y=1.35+k*.77;cone.castShadow=true;tree.add(cone)}
 scene.add(tree);
}
for(let z=90;z>-720;z-=8){for(const side of [-1,1]){if(random()>.28){const x=routeX(z)+side*(7+random()*25);addPine(x,groundY(x,z),z,.65+random()*1.15)}}}
// Small windflowers animate gently along the verge.
for(let i=0;i<230;i++){const z=95-random()*760,side=random()<.5?-1:1,x=routeX(z)+side*(5+random()*16);const stem=new THREE.Mesh(new THREE.CylinderGeometry(.018,.028,.42,4),mat('#718b5d'));stem.position.set(x,groundY(x,z)+.2,z);scene.add(stem);const bloom=new THREE.Mesh(new THREE.SphereGeometry(.105,7,6),flowerMats[i%3]);bloom.position.set(x,groundY(x,z)+.44,z);scene.add(bloom)}
// A few softly rounded stones break up the grass along the trail shoulders.
const stoneGeo=new THREE.DodecahedronGeometry(.42,0),stoneMats=['#9d9985','#aaa58e','#8d9783'].map(c=>mat(c));
for(let i=0;i<76;i++){
 const z=90-random()*760,side=random()<.5?-1:1,x=routeX(z)+side*(4.8+random()*9),stone=new THREE.Mesh(stoneGeo,stoneMats[i%stoneMats.length]);
 stone.position.set(x,groundY(x,z)+.12,z);stone.scale.set(.55+random()*.8,.32+random()*.48,.6+random()*.9);stone.rotation.set(random()*.45,random()*Math.PI,random()*.35);stone.receiveShadow=true;scene.add(stone);
}

// The little orange 4x4, assembled from simple rounded, toy-like parts.
const truck = new THREE.Group(); scene.add(truck);
const chassis = new THREE.Group(); truck.add(chassis);
function box(parent,w,h,d,color,x,y,z,r=.12){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat(color));m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m}
box(chassis,2.0,.48,3.45,'#536e58',0,.64,0,.16);
box(chassis,2.16,.75,2.14,'#d68058',0,1.08,.47,.2);
// Lower cab body leaves real window openings above the doors.
box(chassis,1.78,.42,1.52,'#dc8961',0,1.35,-.88,.12);
for(const side of [-1,1]){
 box(chassis,.15,.68,.16,'#dc8961',side*.82,1.81,-1.56,.045);
 box(chassis,.15,.68,.16,'#dc8961',side*.82,1.81,-.2,.045);
}
// Glass, window seals, and the tan beltline trim add layered depth to the cab.
const glassMat=new THREE.MeshStandardMaterial({color:'#a9d5cd',roughness:.2,metalness:.08,transparent:true,opacity:.58,depthWrite:false});
const windshield=box(chassis,1.61,.64,.065,'#a9d5cd',0,1.68,-1.655,.045);windshield.material=glassMat;
for(const side of [-1,1]){
 const sideGlass=box(chassis,.055,.51,1.1,'#a9d5cd',side*.905,1.69,-.91,.035);sideGlass.material=glassMat;
 box(chassis,.075,.08,.85,'#f1d09a',side*1.09,1.1,-.85,.035);
 // Door seam, recessed-looking handle, and a short running board.
 box(chassis,.018,.5,.025,'#a95f47',side*1.096,1.34,-.15,.008);
 box(chassis,.035,.045,.16,'#f0d7ad',side*1.105,1.43,-.62,.015);
 box(chassis,.16,.09,.92,'#586653',side*1.12,.73,.02,.035);
}
// Simple visible cabin furnishings give the glazed cab a sense of scale.
const seatMat=mat('#596a58'),dashMat=mat('#536355'),interiorMat=mat('#414d43');
box(chassis,1.35,.16,.24,dashMat,0,1.43,-1.34,.04);
for(const x of [-.4,.4]){
 box(chassis,.44,.12,.38,seatMat,x,1.48,-.77,.07);
 box(chassis,.44,.48,.15,seatMat,x,1.72,-.62,.07);
}
const steeringWheel=new THREE.Mesh(new THREE.TorusGeometry(.16,.025,8,20),interiorMat);steeringWheel.position.set(-.42,1.61,-1.34);chassis.add(steeringWheel);
box(chassis,.04,.04,.2,interiorMat,-.42,1.59,-1.23,.02);
box(chassis,1.9,.15,1.48,'#698469',0,2.15,-.88,.08);
box(chassis,2.28,.2,.25,'#556552',0,.68,-1.91,.06);
box(chassis,2.22,.19,.24,'#526350',0,.62,1.78,.06);
// Tailgate panel, latch, plate, and warm little rear lamps face the trailing camera.
box(chassis,1.62,.43,.025,'#cc805c',0,1.08,1.558,.03);
box(chassis,2.02,.025,.035,'#b96f52',0,1.43,1.56,.01);
box(chassis,.24,.055,.04,'#f1d09a',0,1.34,1.58,.015);
box(chassis,.44,.15,.035,'#e5d7b6',0,.88,1.58,.02);
box(chassis,.27,.025,.04,'#66776a',0,.88,1.60,.01);
for(const side of [-1,1]){
 box(chassis,.12,.27,.04,'#9b6150',side*.94,1.08,1.57,.025);
 box(chassis,.07,.12,.045,'#e2a06c',side*.94,1.08,1.60,.02);
}
// A simple slatted grille, tiny amber markers, and useful little side mirrors.
box(chassis,.72,.28,.045,'#66776a',0,.98,-1.704,.035);
for(let i=-2;i<=2;i++)box(chassis,.035,.2,.035,'#d7c9a7',i*.13,.98,-1.738,.012);
for(const side of [-1,1]){
 const lamp=new THREE.Mesh(new THREE.SphereGeometry(.14,10,8),mat('#fff0c2'));lamp.position.set(side*.83,1.04,-1.72);chassis.add(lamp);
 const marker=new THREE.Mesh(new THREE.SphereGeometry(.055,8,6),mat('#e9b875'));marker.position.set(side*1.04,1.08,-1.58);chassis.add(marker);
 box(chassis,.12,.19,.09,'#526350',side*1.08,1.81,-.78,.035);
 box(chassis,.055,.12,.2,'#536e58',side*1.04,1.9,-.91,.025);
 box(chassis,.07,.045,.18,'#ead8ad',side*1.01,1.39,-.9,.02);
}
// A slim roof rack adds a practical trail-ready touch without changing the silhouette.
for(const side of [-1,1])box(chassis,.07,.08,1.12,'#586653',side*.67,2.27,-.78,.025);
for(const z of [-1.29,-.27])box(chassis,1.4,.07,.07,'#586653',0,2.27,z,.025);
// A strapped canvas bedroll and a small trail crate give the pickup a lived-in purpose.
const canvasMat=mat('#d1b987'),strapMat=mat('#786b4f');
const bedroll=new THREE.Mesh(new THREE.CylinderGeometry(.2,.2,1.15,12),canvasMat);bedroll.rotation.z=Math.PI/2;bedroll.position.set(0,1.66,.68);bedroll.castShadow=true;chassis.add(bedroll);
for(const x of [-.32,.32]){const strap=new THREE.Mesh(new THREE.CylinderGeometry(.207,.207,.045,12),strapMat);strap.rotation.z=Math.PI/2;strap.position.set(x,1.66,.68);chassis.add(strap)}
box(chassis,.42,.4,.45,'#8a7757',-.58,1.66,1.05,.06);
box(chassis,.44,.045,.06,'#d0b98e',-.58,1.68,.82,.02);
// Raised wheel-arch flares sit just outside the tires and catch soft highlights.
const flareMat=mat('#b96f52');
for(const side of [-1,1])for(const z of [-1.12,1.2]){
 const flare=new THREE.Mesh(new THREE.TorusGeometry(.53,.07,8,24,Math.PI),flareMat);
 flare.rotation.y=Math.PI/2;flare.position.set(side*1.2,.53,z);flare.castShadow=true;chassis.add(flare);
}
const wheelPivots=[];
const tireMat=mat('#303d37'),treadMat=mat('#465249'),rimMat=new THREE.MeshStandardMaterial({color:'#a9ad91',roughness:.48,metalness:.38}),boltMat=mat('#e4d6b7');
const treadGeo=new THREE.BoxGeometry(.22,.045,.085),rimGeo=new THREE.TorusGeometry(.19,.025,6,18),boltGeo=new THREE.SphereGeometry(.025,7,6);
for(const x of [-1.12,1.12])for(const z of [-1.12,1.2]){
 const pivot=new THREE.Group();pivot.position.set(x,.53,z);chassis.add(pivot);
 const spin=new THREE.Group();pivot.add(spin);wheelPivots.push({pivot,spin,front:z<0});
 const tire=new THREE.Mesh(new THREE.CylinderGeometry(.47,.47,.34,18),tireMat);tire.rotation.z=Math.PI/2;tire.castShadow=true;spin.add(tire);
 // Chunky individual tread lugs make the tires read as rubber rather than smooth cylinders.
 for(let i=0;i<14;i++){
  const a=i/14*Math.PI*2,lug=new THREE.Mesh(treadGeo,treadMat);
  lug.position.set(0,.472*Math.cos(a),.472*Math.sin(a));lug.rotation.x=a;lug.castShadow=true;spin.add(lug);
 }
 const hub=new THREE.Mesh(new THREE.CylinderGeometry(.245,.245,.355,12),rimMat);hub.rotation.z=Math.PI/2;spin.add(hub);
 const cap=new THREE.Mesh(new THREE.CylinderGeometry(.105,.105,.37,12),mat('#ead8ad'));cap.rotation.z=Math.PI/2;spin.add(cap);
 for(const side of [-1,1]){
  const ring=new THREE.Mesh(rimGeo,rimMat);ring.rotation.y=Math.PI/2;ring.position.x=side*.185;spin.add(ring);
  for(let i=0;i<5;i++){
   const a=i/5*Math.PI*2,bolt=new THREE.Mesh(boltGeo,boltMat);bolt.position.set(side*.2,.14*Math.cos(a),.14*Math.sin(a));spin.add(bolt);
  }
 }
}
const pickupMat=mat('#f5d785');const pickups=[];
function addPickup(x,z){const group=new THREE.Group();const halo=new THREE.Mesh(new THREE.TorusGeometry(.45,.06,8,22),mat('#f8e7af'));halo.position.y=.94;group.add(halo);const flower=new THREE.Mesh(new THREE.SphereGeometry(.3,10,8),pickupMat);flower.position.y=.94;group.add(flower);group.position.set(x,groundY(x,z),z);scene.add(group);pickups.push({group,x,z,taken:false})}
for(let i=0;i<30;i++){const z=-30-i*95-random()*55,x=routeX(z)+(random()<.5?-1:1)*(8+random()*38);addPickup(x,z)}
// A cheerful trailhead sign is waiting up the road.
const signZ=-245;const sign=new THREE.Group();sign.position.set(routeX(signZ)+5,groundY(routeX(signZ)+5,signZ),signZ);scene.add(sign);
const post=new THREE.Mesh(new THREE.CylinderGeometry(.09,.13,2.4,7),trunkMat);post.position.y=1.2;post.castShadow=true;sign.add(post);
const board=box(sign,1.6,.65,.16,'#f5e8c8',0,2.08,0,.1);
const label=document.createElement('canvas');label.width=256;label.height=96;const lctx=label.getContext('2d');lctx.fillStyle='#f5e8c8';lctx.fillRect(0,0,256,96);lctx.fillStyle='#52755f';lctx.font='bold 33px system-ui';lctx.textAlign='center';lctx.fillText('LOOKOUT  →',128,61);
const signTexture=new THREE.CanvasTexture(label);const signFace=new THREE.Mesh(new THREE.PlaneGeometry(1.47,.55),new THREE.MeshBasicMaterial({map:signTexture,transparent:true}));signFace.position.set(0,2.08,.09);sign.add(signFace);

const keys={forward:false,reverse:false,brake:false};let gear='rwd',speed=0,distance=0,worldX=0,worldZ=0,heading=0,steer=0,steerTarget=0,last=performance.now(),found=0;
const wheelArt=$('#wheelArt'), steering=$('#steering');
function setSteer(value){steerTarget=THREE.MathUtils.clamp(value,-1,1);wheelArt.style.transform=`rotate(${steerTarget*150}deg)`;steering.setAttribute('aria-valuenow',Math.round(steerTarget*100))}
let dragging=false;
function steerPointer(e){const r=steering.getBoundingClientRect(),dx=e.clientX-(r.left+r.width/2),dy=e.clientY-(r.top+r.height/2);let a=Math.atan2(dy,dx)+Math.PI/2;a=((a+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI;setSteer(THREE.MathUtils.clamp(a/(Math.PI*.72),-1,1))}
steering.addEventListener('pointerdown',e=>{dragging=true;steering.setPointerCapture(e.pointerId);steerPointer(e)});
steering.addEventListener('pointermove',e=>{if(dragging)steerPointer(e)});
for(const type of ['pointerup','pointercancel','lostpointercapture'])steering.addEventListener(type,()=>{dragging=false;setSteer(0)});
steering.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='a')setSteer(-1);if(e.key==='ArrowRight'||e.key==='d')setSteer(1);if(e.key==='Home')setSteer(0)});
function setGear(g){gear=g;document.querySelectorAll('.gear-btn').forEach(b=>b.classList.toggle('active',b.dataset.gear===g));const copy={fwd:['Front wheel drive','power to the front wheels.'],rwd:['Rear wheel drive','power to the back wheels.'],awd:['All wheel drive','2× power to every wheel.']}[g];$('#gearNote').innerHTML=`<b>${copy[0]}</b> · ${copy[1]}`}
document.querySelectorAll('.gear-btn').forEach(b=>b.addEventListener('click',()=>setGear(b.dataset.gear)));
window.addEventListener('keydown',e=>{const k=e.key.toLowerCase();if(['arrowup','arrowdown','arrowleft','arrowright',' '].includes(k))e.preventDefault();if(k==='arrowup'||k==='w')keys.forward=true;if(k==='arrowdown'||k==='s')keys.reverse=true;if(k===' ')keys.brake=true;if(k==='arrowleft'||k==='a')setSteer(-1);if(k==='arrowright'||k==='d')setSteer(1);if(k==='1')setGear('fwd');if(k==='2')setGear('rwd');if(k==='3')setGear('awd');if(k==='r')reset()});
window.addEventListener('keyup',e=>{const k=e.key.toLowerCase();if(k==='arrowup'||k==='w')keys.forward=false;if(k==='arrowdown'||k==='s')keys.reverse=false;if(k===' ')keys.brake=false;if(k==='arrowleft'||k==='a'||k==='arrowright'||k==='d')setSteer(0)});
window.addEventListener('blur',()=>{keys.forward=keys.reverse=keys.brake=false;setSteer(0)});
document.querySelectorAll('[data-drive]').forEach(b=>{const key=b.dataset.drive;const down=e=>{e.preventDefault();keys[key]=true;b.setPointerCapture?.(e.pointerId)};const up=e=>{e.preventDefault();keys[key]=false};b.addEventListener('pointerdown',down);b.addEventListener('pointerup',up);b.addEventListener('pointercancel',up);b.addEventListener('lostpointercapture',up)});
function reset(){keys.forward=keys.reverse=keys.brake=false;speed=0;distance=0;worldX=0;worldZ=0;heading=0;steer=0;setSteer(0);found=0;pickups.forEach(p=>{p.taken=false;p.group.visible=true});$('#distance').textContent='0.00';$('#found').textContent='0';$('#message').classList.remove('show');$('#progress').style.width='0%'}
$('#reset').addEventListener('click',reset);
function resize(){const w=host.clientWidth,h=host.clientHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()}
window.addEventListener('resize',resize);resize();
function update(dt,now){dt=Math.min(dt,.04);
 const forward=keys.forward&&!keys.brake,reverse=keys.reverse&&!keys.brake;
 const grip=gear==='awd'?1.38:gear==='fwd'?1.12:.94;
 if(keys.brake){const brakeRate=6.5;speed-=THREE.MathUtils.clamp(speed,-brakeRate*dt,brakeRate*dt);if(Math.abs(speed)<.12)speed=0}
 else if(forward){const max=gear==='awd'?24:22,drive=forward&&speed<-.8?9:1.6*grip;speed+=THREE.MathUtils.clamp(max-speed,-drive*dt,drive*dt)}
 else if(reverse){const reverseMax=-9,drive=reverse&&speed>.8?7:1.25*grip;speed+=THREE.MathUtils.clamp(reverseMax-speed,-drive*dt,drive*dt)}
 else{speed*=Math.exp(-dt*(Math.abs(speed)>3?1.05:.42));if(Math.abs(speed)<.025)speed=0}
 if(Math.sign(speed)!==0){const drag=.0003*Math.abs(speed)*speed;speed-=drag*dt}
 steer+=(steerTarget-steer)*Math.min(1,dt*(steerTarget===0?7.5:5.5));
 const speedRatio=THREE.MathUtils.clamp(Math.abs(speed)/9,0,1);
 const steerRate=steer*(.78+.22*(1-speedRatio));
 const yaw=steerRate*speed*dt*(speed>=0?1:-1)*.035/(1+.018*Math.abs(speed));
 heading-=yaw;
 const dx=Math.sin(heading)*speed*dt,dz=-Math.cos(heading)*speed*dt;
 worldX=THREE.MathUtils.clamp(worldX+dx,-1250,1250);worldZ=THREE.MathUtils.clamp(worldZ+dz,-1250,1250);
 distance+=Math.abs(speed*dt);
 const x=worldX,z=worldZ;
 truck.rotation.y=heading;
 const wheelHeights={front:[],rear:[],left:[],right:[]};
 for(const side of [-1,1])for(const axle of [-1.12,1.2]){
  const wx=x+side*1.12*Math.cos(heading)+axle*Math.sin(heading),wz=z-side*1.12*Math.sin(heading)+axle*Math.cos(heading),height=groundY(wx,wz);
  (axle<0?wheelHeights.front:wheelHeights.rear).push(height);(side<0?wheelHeights.left:wheelHeights.right).push(height);
 }
 const avg=values=>values.reduce((sum,value)=>sum+value,0)/values.length;
 const frontHeight=avg(wheelHeights.front),rearHeight=avg(wheelHeights.rear),leftHeight=avg(wheelHeights.left),rightHeight=avg(wheelHeights.right);
 const rideHeight=(frontHeight+rearHeight)/2+.02;
 truck.position.y+=(rideHeight-truck.position.y)*Math.min(1,dt*9);
 truck.position.x=x;truck.position.z=z;
 const pitch=Math.atan2(frontHeight-rearHeight,2.32);
 chassis.rotation.x+=(THREE.MathUtils.clamp(pitch+speed*.00022,-.2,.2)-chassis.rotation.x)*Math.min(1,dt*7);
 const roll=Math.atan2(rightHeight-leftHeight,2.24)-steer*.025;
 chassis.rotation.z+=(THREE.MathUtils.clamp(roll,-.18,.18)-chassis.rotation.z)*Math.min(1,dt*8);
 wheelPivots.forEach(({pivot,spin,front})=>{
   pivot.rotation.y+=( (front?-steer*.32:0)-pivot.rotation.y)*Math.min(1,dt*9);
   spin.rotation.x=(spin.rotation.x+speed*dt/.47)%(Math.PI*2);
  });
 const camOffset=new THREE.Vector3(0,4.6+Math.min(.22,Math.abs(speed)*.012),10.8).applyAxisAngle(new THREE.Vector3(0,1,0),truck.rotation.y);
 const desired=truck.position.clone().add(camOffset);camera.position.lerp(desired,1-Math.exp(-dt*(keys.brake?5.5:3.6)));const look=truck.position.clone().add(new THREE.Vector3(0,1.3,-9).applyAxisAngle(new THREE.Vector3(0,1,0),truck.rotation.y));camera.lookAt(look);
 pickups.forEach(p=>{if(!p.taken&&Math.hypot(p.x-x,p.z-z)<3){p.taken=true;p.group.visible=false;found++;$('#found').textContent=found;$('#toast').classList.add('show');setTimeout(()=>$('#toast').classList.remove('show'),1400)}if(p.group.visible)p.group.position.y=groundY(p.x,p.z)+.9+Math.sin(now*.002+p.z)*.12});
 const km=Math.max(0,distance)/1000;$('#distance').textContent=km.toFixed(2);$('#progress').style.width=`${Math.min(100,found/pickups.length*100)}%`;const region=worldZ<-700?'NORTH PINES':worldZ>700?'SUNSET PASTURE':worldX<-500?'WEST LOOKOUT':worldX>500?'EAST MEADOW':'THE QUIET MEADOW';$('#landmark').textContent=`${region} · ${Math.round(Math.hypot(worldX,worldZ))} M`;if(found===pickups.length&&!$('#message').classList.contains('show'))$('#message').classList.add('show');
 drawMap();
}
function drawMap(){
 const canvas=$('#mapCanvas');if(!canvas)return;const ctx=canvas.getContext('2d'),w=canvas.width,h=canvas.height,scale=.065;
 ctx.clearRect(0,0,w,h);ctx.fillStyle='#2f5145';ctx.fillRect(0,0,w,h);ctx.strokeStyle='#8fae84';ctx.lineWidth=2;ctx.beginPath();
 for(let z=-900;z<=900;z+=20){const x=routeX(z)*scale*w/180+0;if(z===-900)ctx.moveTo(w/2+x,h/2-z*scale);else ctx.lineTo(w/2+x,h/2-z*scale)}ctx.stroke();
 pickups.forEach(p=>{if(p.taken)return;ctx.fillStyle='#f6d58d';ctx.beginPath();ctx.arc(w/2+(p.x-worldX)*scale,h/2+(p.z-worldZ)*scale,2.4,0,Math.PI*2);ctx.fill()});
 ctx.save();ctx.translate(w/2,h/2);ctx.rotate(-heading);ctx.fillStyle='#ed8d62';ctx.beginPath();ctx.moveTo(0,-7);ctx.lineTo(5,6);ctx.lineTo(-5,6);ctx.closePath();ctx.fill();ctx.restore();
 ctx.strokeStyle='#ffffff55';ctx.lineWidth=1;ctx.beginPath();ctx.arc(w/2,h/2,42,0,Math.PI*2);ctx.stroke();
}
function frame(now){const dt=(now-last)/1000;last=now;update(dt,now);renderer.render(scene,camera);requestAnimationFrame(frame)}
requestAnimationFrame(frame);

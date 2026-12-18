
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";

const socket = io();
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x8ed0ed);

const camera = new THREE.PerspectiveCamera(65, innerWidth / innerHeight, 0.1, 300);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
document.body.appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xffffff, 0x557744, 2));
const sun = new THREE.DirectionalLight(0xffffff, 2);
sun.position.set(-20, 35, 15);
scene.add(sun);

function block(w,h,d,color,x,y,z) {
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(w,h,d),
    new THREE.MeshLambertMaterial({color})
  );
  mesh.position.set(x,y,z);
  scene.add(mesh);
  return mesh;
}

block(120,1,120,0x58a64d,0,-0.6,0);
block(66,0.15,66,0x44484c,0,-0.02,0);
block(38,0.18,38,0x58a64d,0,0.02,0);

for(let i=-27;i<=27;i+=6){
  block(0.35,0.04,2.2,0xffffff,i,0.08,-32.5);
  block(0.35,0.04,2.2,0xffffff,i,0.08,32.5);
  block(2.2,0.04,0.35,0xffffff,-32.5,0.08,i);
  block(2.2,0.04,0.35,0xffffff,32.5,0.08,i);
}

for(let x=-48;x<=48;x+=16) for(let z of [-46,46]){
  block(2,4,2,0x79502d,x,1.5,z);
  block(6,6,6,0x268344,x,6,z);
}
for(let z=-32;z<=32;z+=16) for(let x of [-48,48]){
  block(2,4,2,0x79502d,x,1.5,z);
  block(6,6,6,0x268344,x,6,z);
}

function makeCar(color=0x24c98a){
  const car = new THREE.Group();

  const paint = new THREE.MeshStandardMaterial({
    color, roughness:0.4, metalness:0.15
  });
  const glass = new THREE.MeshStandardMaterial({
    color:0x9edce8, roughness:0.2, metalness:0.1
  });
  const dark = new THREE.MeshStandardMaterial({color:0x20242a});
  const light = new THREE.MeshStandardMaterial({
    color:0xffffff, emissive:0x555555
  });
  const red = new THREE.MeshStandardMaterial({
    color:0xff3030, emissive:0x550000
  });

  // Rounded main body
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(2.1,0.65,3.8),paint
  );
  body.position.y=0.75;
  car.add(body);

  // Hood
  const hood = new THREE.Mesh(
    new THREE.BoxGeometry(1.95,0.18,1.05),paint
  );
  hood.position.set(0,1.05,1.25);
  car.add(hood);

  // Cabin
  const cabin = new THREE.Mesh(
    new THREE.BoxGeometry(1.55,0.85,1.75),glass
  );
  cabin.position.set(0,1.48,-0.35);
  car.add(cabin);

  // Roof
  const roof = new THREE.Mesh(
    new THREE.BoxGeometry(1.5,0.12,1.5),paint
  );
  roof.position.set(0,1.94,-0.4);
  car.add(roof);

  // Circular wheels
  const wheelGeometry = new THREE.CylinderGeometry(0.48,0.48,0.32,24);
  const rimGeometry = new THREE.CylinderGeometry(0.22,0.22,0.34,20);
  const rim = new THREE.MeshStandardMaterial({color:0xbfc6cc,metalness:0.6,roughness:0.3});

  for(const x of [-1.08,1.08]){
    for(const z of [-1.2,1.2]){
      const wheel = new THREE.Mesh(wheelGeometry,dark);
      wheel.rotation.z=Math.PI/2;
      wheel.position.set(x,0.48,z);
      car.add(wheel);

      const center = new THREE.Mesh(rimGeometry,rim);
      center.rotation.z=Math.PI/2;
      center.position.set(x*1.02,0.48,z);
      car.add(center);
    }
  }

  // Headlights
  for(const x of [-0.68,0.68]){
    const head = new THREE.Mesh(
      new THREE.BoxGeometry(0.42,0.18,0.08),light
    );
    head.position.set(x,0.88,1.94);
    car.add(head);

    const tail = new THREE.Mesh(
      new THREE.BoxGeometry(0.4,0.17,0.08),red
    );
    tail.position.set(x,0.88,-1.94);
    car.add(tail);
  }

  scene.add(car);
  return car;
}

const mine=makeCar(0x20c997);
mine.position.set(0,0,25);

const others=new Map();

function addOther(id,p){
  if(id===socket.id || others.has(id)) return;
  const car=makeCar(p.color);
  car.position.set(p.x,0,p.z);
  car.rotation.y=p.rot;
  others.set(id,car);
}

socket.on("connect",()=>{
  document.querySelector("#status").textContent="Bağlandı";
});
socket.on("disconnect",()=>{
  document.querySelector("#status").textContent="Bağlantı yok";
});
socket.on("players",list=>{
  Object.entries(list).forEach(([id,p])=>addOther(id,p));
  updateCount(Object.keys(list).length);
});
socket.on("join",({id,player})=>{
  addOther(id,player);
  updateCount(others.size+1);
});
socket.on("move",p=>{
  const car=others.get(p.id);
  if(car){
    car.position.set(p.x,0,p.z);
    car.rotation.y=p.rot;
  }
});
socket.on("leave",id=>{
  const car=others.get(id);
  if(car){
    scene.remove(car);
    others.delete(id);
  }
  updateCount(others.size+1);
});
function updateCount(n){
  document.querySelector("#count").textContent=n+" oyuncu";
}

const keys={};
addEventListener("keydown",e=>keys[e.key.toLowerCase()]=true);
addEventListener("keyup",e=>keys[e.key.toLowerCase()]=false);

let speed=0,send=0;
const clock=new THREE.Clock();

function loop(){
  requestAnimationFrame(loop);
  const dt=Math.min(clock.getDelta(),0.04);

  if(keys.w||keys.arrowup) speed+=18*dt;
  else if(keys.s||keys.arrowdown) speed-=12*dt;
  else speed*=0.96;

  speed=THREE.MathUtils.clamp(speed,-8,23);

  const turn=(keys.a||keys.arrowleft?1:0)-
             (keys.d||keys.arrowright?1:0);

  if(Math.abs(speed)>0.2)
    mine.rotation.y+=turn*1.8*dt*Math.sign(speed);

  mine.position.x-=Math.sin(mine.rotation.y)*speed*dt;
  mine.position.z-=Math.cos(mine.rotation.y)*speed*dt;

  mine.position.x=THREE.MathUtils.clamp(mine.position.x,-30,30);
  mine.position.z=THREE.MathUtils.clamp(mine.position.z,-30,30);

  const behind=new THREE.Vector3(
    mine.position.x+Math.sin(mine.rotation.y)*9,
    7,
    mine.position.z+Math.cos(mine.rotation.y)*9
  );

  camera.position.lerp(behind,0.12);
  camera.lookAt(mine.position.x,0.7,mine.position.z);

  send+=dt;
  if(send>0.08 && socket.connected){
    socket.emit("move",{
      x:mine.position.x,
      z:mine.position.z,
      rot:mine.rotation.y
    });
    send=0;
  }

  renderer.render(scene,camera);
}
loop();

addEventListener("resize",()=>{
  camera.aspect=innerWidth/innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth,innerHeight);
});

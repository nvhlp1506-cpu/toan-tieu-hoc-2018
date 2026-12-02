import * as THREE from 'three';

// A jointed pose rig keeps the original artwork while giving the limbs distinct
// shoulder/elbow and hip/knee motion. Source images have only a front view.
const smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)};
const bell=(x,center,radius)=>Math.exp(-Math.pow((x-center)/radius,2));
const humanIds=new Set(['star','flame','galaxy','goku','vegeta','gohan','piccolo','trunks','frieza','broly','gogeta','beerus','conan','wukong','ben10','luna','lyra','mira','nova','soli','ha']);
const softRigIds=new Set(['luna','mira','soli','ha']);
const staffSide={star:'left',flame:'right',galaxy:'right',wukong:'right'};
const neutral=()=>({root:0,tilt:0,turn:0,head:0,limbs:[0,0,0,0,0,0,0,0]});
const blend=(a,b,t)=>({
  root:a.root+(b.root-a.root)*t,tilt:a.tilt+(b.tilt-a.tilt)*t,
  turn:a.turn+(b.turn-a.turn)*t,head:a.head+(b.head-a.head)*t,
  limbs:a.limbs.map((value,i)=>value+(b.limbs[i]-value)*t)
});
function sequence(elapsed,frames){
  if(elapsed<=frames[0][0])return frames[0][1];
  for(let i=1;i<frames.length;i++){
    if(elapsed<=frames[i][0]){
      const [start,a]=frames[i-1],[end,b]=frames[i];
      return blend(a,b,smooth(0,1,(elapsed-start)/(end-start)));
    }
  }
  return frames.at(-1)[1];
}
function poseFor(mode,elapsed,time,skill){
  const idle=neutral(),breath=Math.sin(time*2.4);
  idle.root=.008*breath;idle.head=.025*breath;
  if(mode==='idle')return idle;
  if(mode==='walk'){
    const stride=Math.sin(elapsed*10),lift=Math.max(0,stride),otherLift=Math.max(0,-stride);
    return {root:.035*Math.abs(stride),tilt:.018*stride,turn:.075*stride,head:-.035*stride,
      limbs:[-.65*stride,.18+otherLift*.45,.65*stride,-.18-lift*.45,
        .62*stride,-.65*lift,-.62*stride,.65*otherLift]};
  }
  if(mode==='jump')return sequence(elapsed,[
    [0,idle],[.13,{root:-.12,tilt:0,turn:0,head:.08,limbs:[.25,.5,-.25,-.5,-.42,.75,.42,-.75]}],
    [.34,{root:.28,tilt:-.04,turn:.08,head:-.1,limbs:[-1.05,-.4,1.05,.4,.35,-.9,-.35,.9]}],
    [.52,{root:.32,tilt:0,turn:0,head:0,limbs:[-.9,-.25,.9,.25,.1,-.65,-.1,.65]}],
    [.7,{root:-.06,tilt:.04,turn:0,head:.06,limbs:[-.15,.2,.15,-.2,-.3,.55,.3,-.55]}],
    [.85,idle]
  ]);
  if(mode==='cast'){
    const ultimate=skill==='ultimate',support=skill==='heal'||skill==='shield';
    const release=support
      ? {root:.1,tilt:0,turn:.08,head:-.08,limbs:[-.95,-.3,.95,.3,-.18,.25,.18,-.25]}
      : {root:ultimate ? .23 : .12,tilt:-.1,turn:.22,head:.07,limbs:[-.42,-.5,1.45,.35,-.33,.45,.5,-.4]};
    return sequence(elapsed,[
      [0,idle],[.18,{root:-.085,tilt:.08,turn:-.13,head:-.08,limbs:[.35,.75,-.45,-.85,-.26,.55,.22,-.45]}],
      [ultimate ? .52 : .42,release],
      [.68,{...release,root:release.root*.55,tilt:-.035}],
      [1.12,idle]
    ]);
  }
  if(mode==='hit')return sequence(elapsed,[
    [0,idle],[.13,{root:-.035,tilt:-.2,turn:-.15,head:.18,limbs:[.5,.6,-.5,-.6,-.15,.35,.15,-.35]}],
    [.35,{root:-.02,tilt:.08,turn:.07,head:-.08,limbs:[-.2,.25,.2,-.25,0,0,0,0]}],
    [.65,idle]
  ]);
  if(mode==='victory')return sequence(elapsed,[
    [0,idle],[.35,{root:.09,tilt:0,turn:0,head:-.08,limbs:[-1.25,-.2,1.25,.2,0,0,0,0]}]
  ]);
  return idle;
}
function rotate(point,pivot,angle){
  const dx=point[0]-pivot[0],dy=point[1]-pivot[1],s=Math.sin(angle),c=Math.cos(angle);
  return [pivot[0]+dx*c-dy*s,pivot[1]+dx*s+dy*c];
}

function artworkBounds(image){
  const canvas=document.createElement('canvas');canvas.width=image.naturalWidth;canvas.height=image.naturalHeight;
  const context=canvas.getContext('2d',{willReadFrequently:true});
  context.drawImage(image,0,0);
  const {data,width,height}=context.getImageData(0,0,canvas.width,canvas.height);
  let left=width,top=height,right=0,bottom=0;
  for(let y=0;y<height;y+=2)for(let x=0;x<width;x+=2){
    if(data[(y*width+x)*4+3]<25)continue;
    left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);
  }
  if(right<=left||bottom<=top)return {left:.08,top:.05,width:.84,height:.9};
  return {left:left/width,top:top/height,width:(right-left)/width,height:(bottom-top)/height};
}

class ArtworkMotion {
  constructor(host){
    this.host=host;
    this.stage=host.closest('[data-character-stage]');
    this.battle=host.closest('.arena-battlefield');
    this.wizardEl=host.closest('.arena-character.wizard');
    this.enemyEl=this.battle?.querySelector('.arena-character.enemy')||null;
    this.reducedMotionQuery=window.matchMedia('(prefers-reduced-motion: reduce)');
    this.deformed=false;
    this.human=humanIds.has(host.dataset.rigCharacter);
    this.softRig=softRigIds.has(host.dataset.rigCharacter);
    this.staff=staffSide[host.dataset.rigCharacter]||null;
    this.scene=new THREE.Scene();
    this.camera=new THREE.OrthographicCamera(-1.6,1.6,1.6,-1.6,.1,20);
    this.camera.position.z=5;
    this.group=new THREE.Group();this.scene.add(this.group);
    this.renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));
    this.renderer.outputColorSpace=THREE.SRGBColorSpace;
    this.renderer.setClearColor(0x000000,0);
    host.appendChild(this.renderer.domElement);
    this.resizeObserver=new ResizeObserver(()=>this.resize());
    this.resizeObserver.observe(host);this.resize();
    this.mode='idle';this.modeStart=performance.now();this.start=this.modeStart;
    const fallback=host.nextElementSibling;
    const path=fallback?.getAttribute('src');
    if(!path)throw new Error('Thiếu ảnh nhân vật');
    this.fallback=fallback;
    this.textureRequest=0;
    this.fallbackObserver=new MutationObserver(()=>{
      const next=fallback.getAttribute('src');
      if(next&&next!==this.imageSrc)this.loadArtwork(next);
    });
    this.fallbackObserver.observe(fallback,{attributes:true,attributeFilter:['src']});
    this.loadArtwork(path);
  }
  loadArtwork(path){
    this.imageSrc=path;
    const request=++this.textureRequest;
    const texture=new THREE.TextureLoader().load(path,loaded=>{
      if(this.disposed||request!==this.textureRequest){loaded.dispose();return;}
      loaded.colorSpace=THREE.SRGBColorSpace;
      const previous=this.texture;
      this.texture=loaded;
      this.bounds=artworkBounds(loaded.image);
      previous?.dispose();
      if(this.paper){
        this.material.map=loaded;
        this.material.needsUpdate=true;
        return;
      }
      this.geometry=new THREE.PlaneGeometry(3,3,32,32);
      this.base=this.geometry.attributes.position.array.slice();
      this.uv=this.geometry.attributes.uv.array;
      this.material=new THREE.MeshBasicMaterial({map:loaded,transparent:true,alphaTest:.012,side:THREE.DoubleSide,depthWrite:false});
      this.paper=new THREE.Mesh(this.geometry,this.material);
      this.group.add(this.paper);
      this.renderer.render(this.scene,this.camera);
      this.host.classList.add('rig-ready');
      this.frameId=requestAnimationFrame(now=>this.frame(now));
    },undefined,error=>console.warn('Không tải được ảnh nhân vật',error));
  }
  resize(){
    const width=this.host.clientWidth,height=this.host.clientHeight;
    if(!width||!height)return;
    this.renderer.setSize(width,height,false);
    const halfY=1.6,halfX=halfY*width/height;
    this.camera.left=-halfX;this.camera.right=halfX;
    this.camera.top=halfY;this.camera.bottom=-halfY;
    this.camera.updateProjectionMatrix();
    this.group.scale.setScalar(Math.min(1,width/height));
  }
  currentMode(){
    if(this.stage){
      if(this.stage.classList.contains('jumping'))return 'jump';
      if(this.stage.classList.contains('casting'))return 'cast';
      if(this.stage.classList.contains('walking'))return 'walk';
    }
    if(this.battle){
      if(this.battle.classList.contains('attacking'))return 'cast';
      if(this.wizardEl?.classList.contains('taking-hit'))return 'hit';
      if(this.enemyEl?.classList.contains('fallen'))return 'victory';
    }
    return 'idle';
  }
  frame(now){
    if(this.disposed||!this.host.isConnected)return;
    const mode=this.currentMode();
    if(mode!==this.mode){this.mode=mode;this.modeStart=now;}
    const elapsed=(now-this.modeStart)/1000,time=(now-this.start)/1000;
    const reduced=this.reducedMotionQuery.matches;
    const pose=reduced?neutral():poseFor(mode,elapsed,time,this.stage?.dataset.rigSkill||this.host.dataset.rigSkill);
    const evolved=Number(this.host.dataset.rigEvolution)>0;
    const strength=this.staff ? .72 : evolved ? .62 : this.softRig ? .68 : this.human ? 1 : .55;
    this.group.position.y=pose.root*strength;
    this.group.rotation.z=pose.tilt*strength;
    this.group.rotation.y=pose.turn*strength;
    const positions=this.geometry.attributes.position;
    // Long staffs and robes are part of one flat image. Bending their pixels
    // around an inferred elbow tears the artwork, so keep this artwork rigid.
    if(this.staff||reduced){
      if(this.deformed){
        positions.array.set(this.base);
        positions.needsUpdate=true;
        this.deformed=false;
      }
      this.renderer.render(this.scene,this.camera);
      this.frameId=requestAnimationFrame(next=>this.frame(next));
      return;
    }
    const b=this.bounds,base=this.base,uv=this.uv;
    const anchorX=value=>((b.left+value*b.width)-.5)*3;
    const anchorY=value=>(.5-(b.top+value*b.height))*3;
    const joints=[
      [[anchorX(.27),anchorY(.39)],[anchorX(.17),anchorY(.55)]],
      [[anchorX(.73),anchorY(.39)],[anchorX(.83),anchorY(.55)]],
      [[anchorX(.39),anchorY(.68)],[anchorX(.34),anchorY(.84)]],
      [[anchorX(.61),anchorY(.68)],[anchorX(.66),anchorY(.84)]]
    ];
    const limbAngles=pose.limbs.map(value=>value*strength*.42);
    for(let i=0;i<positions.count;i++){
      const originalX=base[i*3],originalY=base[i*3+1];
      const nx=(uv[i*2]-b.left)/b.width;
      const ny=(1-uv[i*2+1]-b.top)/b.height;
      const armBand=smooth(.29,.4,ny)*(1-smooth(.71,.83,ny));
      const legBand=smooth(.61,.72,ny);
      const weights=[bell(nx,.13,.19)*armBand,
        bell(nx,.87,.19)*armBand,
        bell(nx,.31,.21)*legBand,bell(nx,.69,.21)*legBand];
      const lower=[smooth(.48,.62,ny),smooth(.48,.62,ny),smooth(.78,.88,ny),smooth(.78,.88,ny)];
      const point=[originalX,originalY];
      let dx=0,dy=0,dz=0;
      for(let joint=0;joint<4;joint++){
        const weight=weights[joint];
        if(weight<.002)continue;
        const [upperPivot,lowerPivot]=joints[joint];
        const upperAngle=limbAngles[joint*2],lowerAngle=limbAngles[joint*2+1]*lower[joint];
        const bent=rotate(point,lowerPivot,lowerAngle);
        const moved=rotate(bent,upperPivot,upperAngle);
        dx+=weight*(moved[0]-originalX);
        dy+=weight*(moved[1]-originalY);
        dz+=weight*Math.sin(upperAngle)*(joint<2 ? .09 : .055);
      }
      const head=bell(nx,.5,.38)*(1-smooth(.27,.42,ny));
      const headMoved=rotate(point,[anchorX(.5),anchorY(.32)],pose.head*strength);
      dx+=head*(headMoved[0]-originalX);
      dy+=head*(headMoved[1]-originalY);
      positions.setXYZ(i,originalX+dx,originalY+dy,dz);
    }
    positions.needsUpdate=true;
    this.deformed=true;
    this.renderer.render(this.scene,this.camera);
    this.frameId=requestAnimationFrame(next=>this.frame(next));
  }
  dispose(){
    this.disposed=true;
    cancelAnimationFrame(this.frameId);
    this.resizeObserver.disconnect();
    this.fallbackObserver?.disconnect();
    this.geometry?.dispose();this.material?.dispose();this.texture?.dispose();
    this.renderer.dispose();this.renderer.domElement.remove();
  }
}

const views=new Map();let queued=false;
function mountAll(){
  if(queued)return;queued=true;
  requestAnimationFrame(()=>{
    queued=false;
    for(const [host,view] of views)if(!host.isConnected){view.dispose();views.delete(host)}
    document.querySelectorAll('.rig-3d[data-rig-character]').forEach(host=>{
      if(views.has(host))return;
      try{views.set(host,new ArtworkMotion(host))}
      catch(error){host.classList.remove('rig-ready');console.warn('Không thể mở chuyển động nhân vật',error)}
    });
  });
}
window.RiggedCharacters={mountAll};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mountAll);
else mountAll();
const main=document.getElementById('mainContent');
if(main)new MutationObserver(mountAll).observe(main,{childList:true});

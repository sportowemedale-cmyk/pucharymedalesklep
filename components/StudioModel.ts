import * as T from 'three'
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js'
export function render(el:HTMLElement,medal:boolean,silver:boolean){
 const r=new T.WebGLRenderer({antialias:true,alpha:true})
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(34,1,.1,80)
 const root=new T.Group(),pm=new T.PMREMGenerator(r),room=new RoomEnvironment(),texture=pm.fromScene(room,.03)
 scene.environment=texture.texture
 scene.environmentIntensity=1.5
 room.dispose();pm.dispose()
 scene.add(root)
 const metal=new T.MeshStandardMaterial({color:silver?0xe9ebee:0xffbc43,metalness:1,roughness:.19})
 const stone=new T.MeshStandardMaterial({color:0x16161a,metalness:.22,roughness:.24})
 function add(g:T.BufferGeometry,x=0,y=0,z=0,m=metal){
  const mesh=new T.Mesh(g,m);mesh.position.set(x,y,z);root.add(mesh);return mesh
 }
 const rim=(radius:number,y:number,tube=.028)=>add(new T.TorusGeometry(radius,tube,12,100),0,y).rotateX(Math.PI/2)
 if(!medal){
  const profile=[[0,-1.56],[.68,-1.56],[.7,-1.4],[.59,-1.33],[.57,-1.24],[.31,-1.1],[.18,-.93],[.14,-.7],[.22,-.61],[.23,-.52],[.18,-.45],[.42,-.33],[.69,-.21],[.9,.05],[1.02,.35],[1.08,.72],[1.13,1.32],[1.19,1.48],[1.13,1.48],[1.08,1.31],[.99,.43],[.81,.06],[.55,-.16],[0,-.31]]
  add(new T.LatheGeometry(profile.map(([x,y])=>new T.Vector2(x,y)),128))
  rim(1.18,1.48,.045);rim(1.13,1.28);rim(1.11,1.2,.013);rim(.235,-.56);rim(.59,-1.31)
  for(const d of [1,-1]){
   const curve=new T.CatmullRomCurve3([[1.1,1.22],[1.42,1.52],[1.71,1.37],[1.65,.99],[1.34,.66],[1.01,.36]].map(([x,y])=>new T.Vector3(x*d,y,0)))
   add(new T.TubeGeometry(curve,64,.082,14))
   add(new T.TorusGeometry(.14,.042,12,52),1.5*d,1.34)
  }
  for(let i=0;i<32;i++){
   const a=i*Math.PI/16
   const c=new T.CatmullRomCurve3([[.24,-.41],[.7,-.2],[.9,.06],[1.016,.36]].map(([x,y])=>new T.Vector3(x*Math.sin(a),y,x*Math.cos(a))))
   add(new T.TubeGeometry(c,20,.022,6))
  }
  add(new T.BoxGeometry(1.55,.47,1.55),0,-1.79,0,stone)
  add(new T.BoxGeometry(1.19,.28,.028),0,-1.79,.786)
  root.position.y=.2
 }else{
  add(new T.CylinderGeometry(1.46,1.46,.17,128)).rotateX(Math.PI/2)
  add(new T.TorusGeometry(.2,.054,12,52),0,1.6)
  for(const d of [-1,1]){
   add(new T.TorusGeometry(1.38,.05,12,100),0,0,d*.09)
   const canvas=document.createElement('canvas');canvas.width=canvas.height=512
   const ctx=canvas.getContext('2d')!
   ctx.fillStyle='white';ctx.textAlign='center';ctx.font='bold 235px Georgia';ctx.fillText(d===1?'1':'★',256,325)
   ctx.font='600 34px Arial';ctx.fillText(d===1?'MIEJSCE':'PUCHARY I MEDALE',256,380)
   const t=new T.CanvasTexture(canvas)
   const ink=new T.MeshStandardMaterial({map:t,color:0x50371a,transparent:true})
   add(new T.PlaneGeometry(2.15,2.15),0,0,d*.09,ink).rotateY(d===1?0:Math.PI)
  }
 }
 const light=new T.PointLight(0xfff1de,38);light.position.set(-2,3,3);scene.add(light)
 const c=r.domElement;c.tabIndex=0;c.setAttribute('aria-label','Obróć strzałkami w lewo i prawo');el.append(c)
 r.setPixelRatio(Math.min(1.7,devicePixelRatio))
 const draw=()=>r.render(scene,camera)
 const resize=new ResizeObserver(()=>{const w=el.clientWidth,h=el.clientHeight;if(!w||!h)return;r.setSize(w,h);camera.aspect=w/h;camera.position.z=7.6/Math.min(1,camera.aspect);camera.updateProjectionMatrix();draw()})
 resize.observe(el)
 root.rotation.set(.13,-.34,0)
 let drag=0,moving=!matchMedia('(prefers-reduced-motion: reduce)').matches,frame=0,last=0
 function animate(time:number){if(!moving||document.hidden)return;if(time-last>33){root.rotation.y+=medal?.021:.005;last=time;draw()}frame=requestAnimationFrame(animate)}
 const resume=()=>{cancelAnimationFrame(frame);animate(performance.now())}
 document.addEventListener('visibilitychange',resume);resume()
 c.onpointerdown=e=>{moving=false;c.setPointerCapture(e.pointerId);drag=e.clientX}
 c.onpointermove=e=>{light.position.x=(e.offsetX/c.clientWidth-.5)*8;if(c.hasPointerCapture(e.pointerId)){root.rotation.y+=(e.clientX-drag)*.014;drag=e.clientX}draw()}
 c.onkeydown=e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){moving=false;root.rotation.y+=e.key==='ArrowRight'?.24:-.24;draw()}}
 return ()=>{resize.disconnect();document.removeEventListener('visibilitychange',resume);cancelAnimationFrame(frame);root.traverse(m=>{if(m instanceof T.Mesh){m.geometry.dispose();m.material.map?.dispose();m.material.dispose()}});texture.dispose();r.dispose();c.remove()}
}

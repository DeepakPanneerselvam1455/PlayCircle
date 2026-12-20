/* Standalone browser helpers. Positions in CSS pixels relative to the resting token.
   Authoritative game code supplies face and route. No game state is mutated. */
window.PlayCircleMotion=(()=>{
const reduce=()=>matchMedia('(prefers-reduced-motion: reduce)').matches
const pending=new WeakMap()
function play(el,frames,ms,ease='linear'){
  pending.get(el)?.cancel()
  const last=frames[frames.length-1]
  el.style.transform=last.transform
  if(reduce()||!el.animate)return Promise.resolve(true)
  const a=el.animate(frames,{duration:ms,easing:ease})
  pending.set(el,a)
  return a.finished.then(()=>true,()=>false)
}
function jump(el,points,height=15,stepMs=155){
 if(points.length<2)throw Error('Provide a start and end')
 const frames=[]
 for(let i=1;i<points.length;i++){
  const [x,y]=points[i-1], [u,v]=points[i]
  for(let j=i===1?0:1;j<=12;j++){
   const t=j/12, lift=4*t*(1-t)
   frames.push({transform:'translate('+(x+(u-x)*t)+'px,'+(y+(v-y)*t-height*lift)+'px) scale('+(1+.09*lift)+')'})
  }
 }
 return play(el,frames,Math.min(1500,stepMs*(points.length-1)))
}
function glide(el,points,ms=900){
 return play(el,points.map(([x,y])=>({transform:'translate('+x+'px,'+y+'px) scale(1)'})),ms,'ease-in-out')
}
function roll(cube,face){
 if(!Number.isInteger(face)||face<1||face>6)throw Error('Expected 1–6')
 const [x,y]=[[0,0],[0,-90],[-90,0],[90,0],[0,90],[0,180]][face-1]
 const f=(x,y,h)=>'translateY('+h+'px) rotateX('+x+'deg) rotateY('+y+'deg)'
 const end=f(x,y,0)
 const frames=[{transform:cube.style.transform||f(0,0,0)},{transform:f(300,220,-22)},{transform:f(560,470,-6)},{transform:f(720+x,720+y,0)},{transform:f(720+x+6,720+y,-4)},{transform:f(720+x,720+y,0)}]
 const p=play(cube,frames,790,'cubic-bezier(.2,.5,.45,1)')
 cube.style.transform=end
 return p
}
function randomFace(){
 let b=new Uint8Array(1)
 do{crypto.getRandomValues(b)}while(b[0]>=252)
 return 1+b[0]%6
}
return {roll,jump,glide,randomFace,cancel:el=>pending.get(el)?.cancel()}
})()

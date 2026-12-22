import {essences} from './alchemy.js'

const tau = Math.PI*2
const rand = (a,b)=>a+Math.random()*(b-a)
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
const sprites = new Map()
function bloom(color) {
  if(sprites.has(color)) return sprites.get(color)
  const s=document.createElement('canvas')
  s.width=s.height=64
  const c=s.getContext('2d'), g=c.createRadialGradient(32,32,0,32,32,32)
  g.addColorStop(0,'#ffffff')
  g.addColorStop(.14,color)
  g.addColorStop(.33,color+'77')
  g.addColorStop(1,color+'00')
  c.fillStyle=g
  c.fillRect(0,0,64,64)
  sprites.set(color,s)
  return s
}

export class Motes {
  constructor(canvas) {
    this.canvas=canvas
    this.c=canvas.getContext('2d')
    this.sparks=[]
    this.dust=Array.from({length:65},()=>[Math.random(),Math.random(),rand(.2,1),rand(0,7)])
    this.tail=Array.from({length:40},()=>({phase:rand(0,tau),speed:rand(1.3,4),size:rand(.8,2.7)}))
    this.last=performance.now()
    requestAnimationFrame(t=>this.draw(t))
  }
  resize(w,h,dial) {
    const scale=Math.min(2,window.devicePixelRatio||1)
    this.canvas.width=Math.round(w*scale)
    this.canvas.height=Math.round(h*scale)
    this.c.setTransform(scale,0,0,scale,0,0)
    this.w=w; this.h=h; this.dial=dial
  }
  light(x,y,r,color,a=1,star=false) {
    if(!(r>0 && a>0)) return
    const c=this.c
    c.globalAlpha=Math.min(1,a)
    c.drawImage(bloom(color),x-r*4,y-r*4,r*8,r*8)
    if(star){
      c.fillStyle='#fff7db'
      c.beginPath()
      c.moveTo(x-r*2.4,y);c.lineTo(x-r*.38,y-r*.33);c.lineTo(x,y-r*3.5)
      c.lineTo(x+r*.38,y-r*.33);c.lineTo(x+r*2.4,y);c.lineTo(x+r*.38,y+r*.33)
      c.lineTo(x,y+r*3.5);c.lineTo(x-r*.38,y+r*.33);c.fill()
    }
  }
  burst(point,color,count=26) {
    if(reduced) return
    for(let i=0;i<count;i++){
      const angle=rand(0,tau),speed=rand(22,145)
      this.sparks.push({...point,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,
        r:rand(.9,3.6),age:0,life:rand(.35,1.4),color,star:i%5===0})
    }
  }
  grab(point) {
    for(const p of this.tail) Object.assign(p,point)
  }
  draw(now){
    requestAnimationFrame(t=>this.draw(t))
    if(this.canvas.parentElement.classList.contains('roaming') || document.hidden || document.querySelector('dialog[open]') || !this.dial || now-this.last < (reduced && !this.drag ? 120 : 14)) return
    const t=now/1000,dt=Math.min(.05,(now-this.last)/1000)
    this.last=now
    const c=this.c
    c.clearRect(0,0,this.w,this.h)
    c.globalCompositeOperation='lighter'
    const {x,y,r}=this.dial
    const effect=this.effect
    if(!reduced){
      for(const [u,v,z,a] of this.dust){
        const b=(1+Math.sin(a+t*z*1.25))*.5
        this.light(u*this.w+Math.sin(t*.34+a)*17,((v+1-t*z*.012)%1+1)%1*this.h,z*1.6,'#ffb954',b*.65)
      }
      // A quiet ring of moving motes makes the paths of the dial visible.
      for(let i=0;i<(this.spatial ? 0:32);i++){
        const f=i*2.49, angle=f+t*(.07+i%3*.04)
        const dist=r*(.54+.15*Math.sin(i*3+t*.6))
        const alpha=.45+.42*Math.sin(t*2+f)
        this.light(x+Math.cos(angle)*dist,y+Math.sin(angle)*dist,1.5+Math.cos(i)*.55,this.base,alpha,i%6===1)
      }
      if(this.candle) for(let i=0;i<10;i++){
        const f=(t*.48+i*.277)%1
        this.light(x+(Math.sin(i*31+t*2)*.1+Math.sin(i))*.1*r,y-(.41+f*.39)*r,1.6,'#ff9e2d',Math.sin(f*Math.PI)*.95)
      }
    }
    if(effect){
      const {x,y,r}=effect.center||this.dial
      const {power,name,color,id}=effect
      const scale=power/100,clock=reduced?0:t
      const palette=['#ff675e','#ffcd38','#b4ff66','#59eafa','#b782fe']
      for(let i=0;i<8+scale*25;i++){
        const f=(clock*.35+i*.227)%1, a=i*2.4+clock*.56
        const radius=r*(.38+.17*Math.cos(a*2.5-i))
        let dx=Math.cos(a)*radius, dy=Math.sin(a)*radius-r*.07
        if(['Steam','Incense','Lullaby'].includes(name)||(!name&&[1,5,6,7].includes(id))){
          dy=r*(.26-f*.96);dx=r*(Math.sin(i*3)*.36+Math.sin(9*f+i)*.08)
        }else if(name==='Orbit'){
          dx=Math.cos(a+clock)*r*.58;dy=Math.sin(a+clock)*r*.2+dx*.24
        }else if(!name && id===2) dy=r*(f-.5)*.9
        const mist=name==='Steam'||name==='Lullaby'
        this.light(x+dx,y+dy,(mist?7:1.8)*(.7+scale),name==='Prism'?palette[i%5]:color,
          Math.sin(f*Math.PI)*(mist?.22:.78),!mist && i%4===0)
      }
    }
    const drag=this.drag
    if(drag){
      const {point,charge,id}=drag, tone=essences[id].color
      const n=reduced?8:15+Math.round(charge*25)
      // A stream from the source keeps the selected essence visible around a thumb.
      if(!reduced){
        const dx=point.x-x,dy=point.y-y
        const length=Math.max(1,Math.hypot(dx,dy))
        const lift=Math.min(1,length/r)
        const bend=Math.min(r*.26,length*.25)
        const count=Math.round(22+charge*30)
        for(let i=0;i<count;i++){
          const phase=(i*.618+t*(.78+charge*.4))%1
          const spread=Math.sin(phase*Math.PI)
          const side=(bend+Math.sin(t*5+phase*9+i*.9)*10)*spread
          const px=x+dx*phase-side*dy/length
          const py=y+dy*phase+side*dx/length
          this.light(px,py,1.1+charge+Math.sin(i*7)*.56,tone,lift*(.45+.47*spread),i%13===1)
        }
      }
      let attract=point
      this.light(point.x,point.y,9+charge*6,tone,.8)
      for(let i=0;i<n;i++){
        const p=this.tail[i],a=t*p.speed+p.phase, s=1-Math.exp(-dt*(19+i*.22))
        p.x+=(attract.x-p.x)*s;p.y+=(attract.y-p.y)*s
        const spread=(reduced?4:12+8*Math.cos(p.phase))*(1-.45*charge)
        this.light(p.x+Math.cos(a)*spread,p.y+Math.sin(a)*spread,p.size*(1+charge*.36),tone,1-i/(n*1.42),i%7===2)
        if(i%3===0) attract=p
      }
    }
    for(const p of this.sparks){
      p.age+=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy-=dt*15
      this.light(p.x,p.y,p.r,p.color,1-p.age/p.life,p.star)
    }
    if(this.sparks.length) this.sparks=this.sparks.filter(p=>p.age<p.life)
  }
}

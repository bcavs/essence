import {artwork} from './platform.js'
import {essences,items} from './alchemy.js'

// Share the workshop's projections, interaction state and lift animation even
// when the device has no accelerated context.
export function illustrate(world,canvas){
  const c=canvas.getContext('2d')
  const [oak,dial,...icons]=['oak','dial',...items].map(key=>{
    const image=new Image()
    image.src=artwork(key.toLowerCase())
    return image
  })
  let w=0,h=0,ratio=1
  const tau=Math.PI*2
  function image(img,x,y,width,height){
    if(img.complete&&img.naturalWidth)c.drawImage(img,x,y,width,height)
  }
  function oval(x,y,rx,ry,fill){
    c.beginPath();c.ellipse(x,y,rx,ry,0,0,tau)
    c.fillStyle=fill;c.fill()
  }
  function blur(x,y,r,aspect,tone){
    c.save();c.translate(x,y);c.scale(1,aspect)
    const g=c.createRadialGradient(0,0,0,0,0,r)
    g.addColorStop(0,tone);g.addColorStop(1,'transparent')
    oval(0,0,r,r,g);c.restore()
  }
  function stripe(x1,x2,...colors){
    const g=c.createLinearGradient(x1,0,x2,0)
    colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v))
    return g
  }
  function reservoir(n,p){
    const content=world.state.tanks[n],tone=essences[content?.id]
    const {x,y,r,ry}=p
    c.save();c.translate(x,y);c.scale(r,ry)
    const gold=stripe(-1,1,'#51290e','#d89847','#ffe098','#ab6526','#582905','#d79e54')
    const brass=(y,rx,depth)=>{
      c.fillStyle=gold;c.fillRect(-rx,y-depth,rx*2,depth)
      oval(0,y,rx,.14,gold)
      oval(0,y-depth,rx,.125,'#ffdd94')
      oval(0,y-depth,rx*.91,.094,'#805029')
    }
    brass(.76,1,.12)
    c.fillStyle=stripe(-.85,.85,'#806037','#3a6872','#16414b','#12323d','#2b6067','#98703d')
    c.fillRect(-.85,-.64,1.7,1.28)
    oval(0,.64,.85,.105,'#35747c')
    if(tone){
      const level=.62-1.24*content.power/100
      const liquid=stripe(-.85,.85,tone.shade,tone.color,tone.shade)
      c.fillStyle=liquid;c.fillRect(-.85,level,1.7,.64-level)
      oval(0,.64,.85,.1,liquid)
      oval(0,level,.85,.104,tone.color)
      oval(-.22,level-.015,.48,.035,'#ffffff97')
    }
    for(const side of [-1,1]){
      c.fillStyle=gold;c.fillRect(side*.866-.044,-.66,.088,1.34)
    }
    c.fillStyle='#fffdda8a';c.fillRect(-.61,-.49,.105,.9)
    c.fillStyle='#fff5cb99'
    for(let k=-3;k<=3;k++)c.fillRect(.48,k*.15,k%2?.12:.225,.023)
    brass(-.59,.98,.125);brass(-.797,.56,.078)
    oval(0,-.876,.25,.106,tone?.color||'#69b0ae')
    if(n===3){
      c.fillStyle='#342660'
      c.beginPath()
      c.moveTo(0,-.81);c.lineTo(.28,-.61);c.lineTo(0,-.41);c.lineTo(-.28,-.61)
      c.fill()
      c.fillStyle='#ffe59d'
      c.beginPath()
      for(let i=0;i<8;i++){
        const r=i%2?.06:.18,a=i*tau/8
        c.lineTo(Math.sin(a)*r,-.61+Math.cos(a)*r*.8)
      }
      c.fill()
    }
    c.restore()
  }
  function render(){
    if(!(w&&h))return
    c.clearRect(0,0,w,h)
    const edge=.18*h,u=world.unit,d=1.52*u,drag=world.drag
    c.fillStyle='#60331b';c.fillRect(0,edge,w,h-edge)
    image(oak,0,edge,w,h-edge)
    c.fillStyle='#2c110952';c.fillRect(0,edge,w,h-edge)
    c.fillStyle='#3e210f';c.fillRect(0,edge-8,w,13)
    c.fillStyle='#c08443';c.fillRect(0,edge-5,w,2)
    const tanks=world.state.tanks.map((_,i)=>world.locateTank(i)),first=tanks[0],last=tanks.at(-1)
    const ledge=first.y+first.ry*.77
    c.fillStyle='#331607';c.fillRect(first.x-first.r*1.35,ledge,last.x-first.x+first.r*2.7,u*.17)
    c.fillStyle='#e6ae60';c.fillRect(first.x-first.r*1.35,ledge,last.x-first.x+first.r*2.7,2)
    tanks.forEach((p,n)=>reservoir(n,p))
    const x=w/2,y=h*.5
    blur(x,y+6,d*1.24,.68,'#1a0907')
    oval(x,y+d*.03,d*.98,d*.65,'#76451f')
    oval(x,y,d*.974,d*.647,'#123b3d')
    image(dial,x-d,y-d*.67,d*2,d*1.34)
    if(drag){
      c.beginPath();c.ellipse(x,y,d*.82,d*.54,0,-Math.PI/2,tau*drag.power-Math.PI/2)
      c.strokeStyle=essences[drag.id].color;c.lineWidth=Math.max(2,d*.031);c.stroke()
    }
    const visible=[]
    world.state.slots.forEach((slot,i)=>{
      if(slot<0)return
      const p=world.locate(i),obj=world.objects[i]
      const foot=world.point(obj.position.x,slot===1?.1:0,obj.position.z)
      c.globalAlpha=.95/(1+obj.lift*1.6)
      blur(foot.x,foot.y,p.r*1.23,.45,'#120804')
      c.globalAlpha=1
      visible.push({...p,i,foot})
    })
    visible.sort((a,b)=>a.foot.y-b.foot.y)
    for(const {x,y,r,i,foot} of visible){
      const k=i%5,rec=world.state.objects[i],obj=world.objects[i]
      const active=drag?.from===i||drag?.target===i
      const tint=essences[active?drag.id:rec.layers.at(-1)?.id]?.color
      if(tint)blur(x,y,r*1.65,1,tint+'ab')
      if(obj.lift>.1)blur(foot.x,foot.y,r,.42,'#82e8fa63')
      if(k===0&&rec.reserve[0])blur(x,y-r*.82,r,1,'#ffbc41cc')
      c.save();c.translate(x,y)
      c.rotate(obj.root.rotation.z+Math.sin(obj.rotation)*.12)
      if(k===2&&obj.pigment?.amount)c.filter='grayscale('+obj.pigment.amount+') brightness('+(1+obj.pigment.amount*.38)+')'
      if(k===0&&!rec.reserve[0]){c.beginPath();c.rect(-r,-.49*r,r*2,1.8*r);c.clip()}
      const radius=r*(k===0?1.14:1)
      image(icons[k],-radius,-radius,radius*2,radius*2)
      c.restore()
    }
  }
  return {
    setPixelRatio(value){ratio=value},
    setSize(width,height){
      w=width;h=height
      canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio)
      c.setTransform(ratio,0,0,ratio,0,0)
    },
    render
  }
}

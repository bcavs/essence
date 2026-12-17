import * as THREE from './vendor/three.module.js'

const {sin, cos, PI} = Math
const v = (x,y,z) => new THREE.Vector3(x,y,z)
const tint = (a,b,t) => new THREE.Color(a).lerp(new THREE.Color(b),t)

// Batch the individual petals, leaf veins and feather barbs by material.
function surface(parent,name,roughness=.62,metalness=0) {
  const positions=[], colors=[], indices=[]
  function grid(cols,rows,sample) {
    const start=positions.length/3
    for(let j=0;j<=rows;j++) for(let i=0;i<=cols;i++){
      const [p,c]=sample(i/cols,j/rows)
      positions.push(p.x,p.y,p.z)
      colors.push(c.r,c.g,c.b)
      if(i<cols && j<rows) {
        const n=start+i+j*(cols+1), next=n+cols+1
        indices.push(n,next,n+1,n+1,next,next+1)
      }
    }
  }
  function tube(curve,radius,colour,steps=12,segments=6) {
    grid(segments,steps,(s,t)=>{
      const tangent=curve(Math.min(1,t+.001)).sub(curve(Math.max(0,t-.001))).normalize()
      const n=v(0,1,0).cross(tangent).normalize()
      const b=tangent.clone().cross(n)
      const p=curve(t).addScaledVector(n,cos(2*PI*s)*radius(t)).addScaledVector(b,sin(2*PI*s)*radius(t))
      return [p,colour(t)]
    })
    if(radius(0)>.015 || radius(1)>.015) for (const t of [0,1]){
      const axis=curve(Math.min(1,t+.001)).sub(curve(Math.max(0,t-.001))).normalize()
      const n=v(0,1,0).cross(axis).normalize()
      const b=axis.clone().cross(n)
      grid(segments,1,(s,r)=>{
        const p=curve(t).addScaledVector(n,cos(2*PI*s)*radius(t)*r).addScaledVector(b,sin(2*PI*s)*radius(t)*r)
        return [p,colour(t)]
      })
    }
  }
  function build() {
    const geo=new THREE.BufferGeometry()
    geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3))
    geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3))
    geo.setIndex(indices)
    geo.computeVertexNormals()
    const mat=new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness,metalness})
    const mesh=new THREE.Mesh(geo,mat)
    mesh.name=mat.name=name
    mesh.castShadow=mesh.receiveShadow=true
    parent.add(mesh)
  }
  return {grid,tube,build}
}

function grounded(group) {
  const box=new THREE.Box3().setFromObject(group)
  const center=box.getCenter(v())
  for(const mesh of group.children) mesh.position.set(-center.x,-box.min.y,-center.z)
  return group
}

export function makeFlower(){
  const rose=new THREE.Group()
  const petals=surface(rose,'petals',.6)
  const leaves=surface(rose,'leaves',.5)
  const stems=surface(rose,'stems',.57)
  const heart=v(-.12,.455,-.115)
  const axis=v(0,.843,.538).normalize()
  const cross=v(0,-axis.z,axis.y)

  // Overlapping whorls. Each petal opens from a tightly wrapped base into
  // a soft rolled lip. The outer whorls recurve, inner ones stay cupped.
  const rings=[
    // petals, reach, lip height, tip curl, twist
    [6,.68,.045,.145,.24],
    [6,.564,.174,.119,.31],
    [5,.448,.265,.089,.36],
    [5,.32,.328,.052,.48],
    [4,.215,.359,.033,.62],
    [3,.118,.38,.018,.86],
    [2,.056,.385,.008,1.1]
  ]
  rings.forEach(([count,R,H,curl,twist],k)=>{
    for(let i=0;i<count;i++){
      const phase=i*7.734+k*13.71
      const theta=i*2*PI/count+k*1.68+.07*sin(phase)
      const span=(1.48+.08*cos(phase))*PI/count
      const base=tint(0x620930,0x9a193b,.5+.45*sin(phase))
      const mid=tint(0xb40831,0xff4059,.42+.22*cos(phase)+.24*(1-k/6))
      const edge=tint(0xff556b,0xffa38b,.42+.22*sin(phase)+.1*k/6)
      petals.grid(22,9,(u,t)=>{
        const x=u*2-1
        const tip=1-Math.pow(Math.abs(x),3.5)
        const roll=t*t*t
        const thetaHere=theta+twist*(1-t)+x*span*(.7+.37*sin(PI*t*.7))
        const radius=R*(.34+.66*t-.17*sin(PI*t))*(1-.15*x*x-.15*x+.035*sin(phase))
          +curl*roll*(.46*tip-.2*x*x+.052*cos(10*x+phase))
        const lip=.008*sin(phase+11*x)+.015*sin(x*6+phase*.6)-.019*Math.exp(-x*x*100)
        const h=-.17+(H+.17)*Math.pow(t,.72)+curl*3.3*t*t*(1-t)
          +roll*((.088-.009*k)*(tip-1)+.032*sin(phase)+lip-.026*x)
        const point=heart.clone().addScaledVector(axis,h).addScaledVector(cross,radius*cos(thetaHere))
        point.x+=radius*sin(thetaHere)
        const colour=base.clone().lerp(mid,t).lerp(edge,Math.pow(t,7))
          .multiplyScalar(.62+.32*tip+.035*sin(x*15+phase))
        return [point,colour]
      })
    }
  })

  const stalk=new THREE.CubicBezierCurve3(v(-.14,.31,-.14),v(-.05,.035,-.12),v(.49,-.035,.69),v(.79,.027,.76))
  stems.tube(t=>stalk.getPoint(t),t=>.034-.014*t,t=>tint(0x163527,0x77a84a,t),20,9)
  function leaf(base,tip,width, arch) {
    const delta=tip.clone().sub(base)
    const normal=v(-delta.z,0,delta.x).normalize()
    function point(t,side) {
      const reach=Math.pow(Math.max(0,sin(t*PI)),.81)
      const p=base.clone().addScaledVector(delta,t)
      p.addScaledVector(normal,width*reach*(side*(1+.038*sin(16*PI*t))+.11*t))
      p.y+=reach*(arch+width*(.42*Math.abs(side)-.27*side*side-.24*side))
      return p
    }
    leaves.grid(8,22,(u,t)=>{
      const x=2*u-1
      const col=tint(0x093126,0x29a66a,.13+.34*t+.17*cos(PI*x)+.12*sin(PI*t*2)+.16*u)
      return [point(t,x),col]
    })
    const vein=(f,w,n)=>stems.tube(t=>f(t).add(v(0,.003,0)),t=>w*(1-.88*t),t=>tint(0x97bf61,0x388e4c,t),n,4)
    vein(t=>point(t,0),.011,15)
    for(let u=0;u<4;u++) for(const side of [-1,1]){
      vein(t=>point(.12+.16*u+.28*t+.034*side,.9*t*side),.004,5)
    }
  }
  leaf(stalk.getPoint(.4),v(.91,.12,-.38),.235,.165)
  leaf(stalk.getPoint(.69),v(.9,.084,.16),.175,.067)
  leaf(stalk.getPoint(.55),v(-.26,.019,.83),.21,.014)
  leaf(stalk.getPoint(.37),v(-.87,.031,.42),.185,.004)
  petals.build()
  leaves.build()
  stems.build()
  return grounded(rose)
}

export function makeFeather() {
  const feather=new THREE.Group()
  const plumes=surface(feather,'vanes',.54)
  const spine=surface(feather,'quill',.29,.58)
  const rachis=new THREE.CubicBezierCurve3(v(-.814,.034,.76),v(-.43,.09,-.036),v(.53,.06,-.41),v(.796,.375,-.79))
  const point=t=>rachis.getPoint(t)
  const shaftRadius=t=>.003+.03*(1-t)**1.05
  spine.tube(point,shaftRadius,t=>tint(0xdd7c0f,0xffde97,t*t),42,9)

  // Narrow raised rings where the barbs meet the gilded shaft.
  for(const t of [.115,.139]){
    spine.tube(f=>point(t+.013*f),f=>shaftRadius(t)+.003+.007*sin(PI*f),
      f=>tint(0xc07523,0xffec9f,sin(f*PI)),6,10)
  }
  // Swept, ribbed vanes. Pairs of missing barbs open V-shaped splits.
  for(const side of [-1,1]){
    const cuts=side===1?[6,13,14,28,42,61,62,67]:[4,9,21,34,35,51,56,69]
    const curve=(s,u)=>{
      const t=.19+.81*s
      const width=(side<0?.395:.434)*Math.pow(Math.max(0,sin(PI*s**.82)),.69)
      const swept=t+.22*u**1.25*(1-t)**.72-.11*u*Math.exp(-s*17)
      const direction=rachis.getTangent(swept)
      const across=v(-direction.z,0,direction.x).normalize()
      const p=point(swept).addScaledVector(across,side*width*u)
      p.y+=width*(.32*sin(PI*u)+.14*u+.13*side*u+.1*sin(6*s+side)*u)
      return p
    }
    const n=80
    for(let i=0;i<n;i++) {
      const irregular=.014*sin(i*19.3)+.017*sin(i*3.45)
      const len=cuts.includes(i)?.45+.2*sin(i*67):1+irregular
      plumes.grid(3,8,(q,t)=>{
        const s=(i+q)/n
        const u=t*len
        const p=curve(s,u)
        p.y+=.0035*sin(q*PI)*sin(t*PI)
        const low=side===1?0x7779af:0x929dd3
        const bright=.10+.68*Math.sin(u*PI*.62)+.14*sin(q*PI)+.055*sin(s*19.4+side)
        const c=tint(low,0xfff6eb,bright).lerp(new THREE.Color(0xffecd4),.13*s)
        return [p,c]
      })
    }
    // Soft down curling away from the exposed end of the quill.
    for(let i=0;i<15;i++){
      const s=i/123
      const start=point(.158+.75*s)
      const end=curve(.023+s,.67+.26*cos(i*1.43))
      end.x-=.16*(1-i/14)
      end.z+=.12*cos(i*1.73)+.05
      end.y+=.036+.031*sin(i*1.32)
      const mid=start.clone().lerp(end,.58).add(v(.055,.044+.028*cos(i),-.06))
      const tuft=new THREE.QuadraticBezierCurve3(start,mid,end)
      plumes.grid(2,8,(q,t)=>{
        const p=tuft.getPoint(t)
        p.x+=(q-.5)*.032*sin(PI*t)
        return [p,tint(0xafaad6,0xfff8f0,t)]
      })
    }
  }
  plumes.build()
  spine.build()
  return grounded(feather)
}

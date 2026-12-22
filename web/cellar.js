import * as T from './vendor/three.module.js'

const {sin,cos,PI}=Math
const lathe=(profile,segments=20)=>new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r,h)),segments)

// A continuous copper swan neck runs into a water-cooled coil above the receiver.
function condenser(){
  const points=[[0,0,0],[0,.08,0],[.065,.16,0],[.17,.175,0],[.47,.065,0],[.68,.025,0]]
  const turns=4
  for(let i=0;i<=turns*12;i++){
    const angle=2*PI*i/12
    points.push([.905-.16*cos(angle),-.055-.105*i/12,.16*sin(angle)])
  }
  points.push([.775,-.55,0],[.875,-.605,0],[.905,-.655,0],[.905,-.74,0])
  const curve=new T.CatmullRomCurve3(points.map(v=>new T.Vector3(...v)))
  return new T.TubeGeometry(curve,108,.026,6,false)
}

const floor=-3
const oak='oak',iron='iron',brass='brass',wood='wood',dark='darkwood',stone='stone',copper='copper'
const ashlar='tile'

function vault(k){
  const {box}=k
  for(const side of [-1,1]){
    box(stone,0,floor+1.4,5.1*side,9.4,2.8,.2)
    box(stone,4.6*side,floor+1.4,0,.2,2.8,10)
  }

  // Segmental arches across the vault. Keep the stairwell entirely open.
  const span=4.38,rise=.88
  const radius=(span*span+rise*rise)/(2*rise)
  const angle=Math.asin(span/radius)
  for(const z of [-4.85,-2.61,4.86]){
    for(const side of [-1,1]){
      // The east side carries a projecting corbel only, above the walkway.
      const x=side>0?4.48:-4.35
      box(ashlar,x,floor+1.81,z,.38,.14,.36)
      if(side>0)continue
      box(stone,x,floor+.91,z,.29,1.82,.28)
      box(ashlar,x,floor+.13,z,.36,.26,.36)
    }
    const step=2*angle/21
    for(let i=-10;i<=10;i++){
      const a=step*i
      const y=floor+2.692-radius*(1-cos(a))
      box(ashlar,radius*sin(a),y,z,radius*step-.007,i===0?.28:.195,.24,0,0,-a)
    }
  }

  // Circular leaded window in the deep reveal above the ice store.
  const x=2.804,y=floor+1.778,z=-4.984
  const moon=new T.MeshBasicMaterial({color:0xace5ff})
  k.cyl(moon,x,y,z,.396,.396,.02,28,PI/2)
  k.ring(iron,x,y,z+.02,.409,.035)
  for(let i=0;i<14;i++){
    const a=i*PI/7
    box(ashlar,x+.492*sin(a),y+.492*cos(a),z+.015,.204,.15,.19,0,0,-a)
  }
  for(const i of [-1,0,1]){
    box(iron,x+i*.195,y,z+.041,.022,i===0?.812:.719,.028)
    box(iron,x,y+i*.195,z+.042,i===0?.812:.719,.022,.029)
  }
  k.glow(x,y,z+.14,1.95,0x62c7ff,.4)
}

function still(k){
  const {box,mesh,cyl,ring,ball,rod}=k
  const tableX=-2.33,z=-3.95,top=floor+.765
  k.shadow(tableX,floor,z,3.6,2.06)
  for(const x of [-3.57,-1.09]){
    for(const sign of [-1,1]){
      box(dark,x,floor+.36,z+sign*.455,.16,.72,.18)
      box(iron,x,floor+.155,z+sign*.455,.168,.082,.188)
    }
    box(wood,x,floor+.18,z,.12,.12,1.01)
  }
  box(wood,tableX,floor+.22,z,2.46,.18,.09)
  box(dark,tableX,top-.155,z+.45,2.62,.16,.11)
  for(const i of [-1,0,1])box(oak,tableX,top-.055,z+i*.413,2.97,.11,.411)
  for(const x of [-3.57,-1.09])box(iron,x,top-.053,z,.059,.118,1.24)

  const x=-2.68
  k.shadow(x,top,z,1.68,1.53)
  // Masonry firebox with a recessed opening and grate.
  box(stone,x,top+.196,z-.113,.91,.392,.67)
  box(0x291512,x,top+.19,z+.226,.53,.38,.019)
  for(const d of [-1,1])box(stone,x+d*.351,top+.198,z+.339,.208,.396,.245)
  box(iron,x,top+.027,z+.344,.5,.047,.235)
  box(iron,x,top+.385,z,.946,.06,.943)
  for(const i of [-2,-1,0,1,2]){
    const h=[.169,.237,.292,.19,.146][i+2]
    cyl('flame',x+i*.076,top+.055+h*.48,z+.352,.004,.083,h,7,0,.18*sin(i*4))
    box(iron,x+i*.095,top+.112,z+.469,.015,.15,.023)
  }
  box(iron,x,top+.152,z+.47,.54,.021,.022)
  k.glow(x,top+.16,z+.49,1.44,0xff7b19,.74)
  k.light(x,top+.36,z+.76,0xff9139,4.7,5.8)

  const vessel=[[0,.41],[.307,.41],[.373,.47],[.41,.568],[.414,.709],[.387,.805],
    [.33,.873],[.195,.936],[.156,.98],[.156,1.048],[.213,1.063],[.229,1.122],
    [.211,1.178],[.155,1.227],[.064,1.26],[.046,1.292],[.046,1.338],[0,1.338]]
  mesh(copper,lathe(vessel,32),x,top,z)
  for(const [h,r] of [[.456,.366],[.821,.383],[.992,.162],[1.055,.202],[1.313,.049]])
    ring(brass,x,top+h,z,r,.015,PI/2)
  for(const d of [-1,1])ring(brass,x+d*.346,top+.823,z,.081,.016)
  mesh(copper,condenser(),x,top+1.325,z)

  const receiver=x+.905
  cyl(iron,receiver,top+.033,z,.216,.235,.066,18)
  cyl(brass,receiver,top+.078,z,.183,.2,.027,18)
  const outline=[[0,.09],[.101,.09],[.153,.135],[.17,.197],[.16,.265],[.133,.296],
    [.057,.354],[.046,.392],[.046,.48],[.056,.49],[.056,.514],[.039,.514],[.039,.48]]
  const glass=new T.MeshPhongMaterial({color:0xb6e6ff,specular:0xffffff,shininess:60,
    transparent:true,opacity:.28,depthWrite:false})
  mesh(glass,lathe(outline),receiver,top,z)
  mesh(0x1385dc,lathe([[0,.091],[.094,.091],[.149,.137],[.161,.201],[.16,.23],[0,.23]]),receiver,top,z)
  ring(brass,receiver,top+.463,z,.049,.009,PI/2)
  ball('ice',receiver,top+.543,z,.012,.02,.012)
  k.glow(receiver,top+.211,z+.135,.48,0x489aff,.55)
  // Two uprights and a brace support the condenser.
  for(const dx of [-.25,.25]){
    cyl(brass,receiver+dx,top+.024,z-.08,.057,.075,.046)
    rod(iron,receiver+dx,top+.041,z-.08,receiver+dx,top+1.16,z-.08,.015)
  }
  box(brass,receiver,top+.87,z-.08,.524,.022,.025)
  k.candle(-3.506,top,z+.285,.314)
  k.bottle(-3.53,top,z-.225,.372,0x823a22)
  k.bottle(-1.216,top,z+.241,.272,0x347465)
  k.bottle(-1.105,top,z-.149,.388,0x6d453e)
}

function iceChest(k){
  const {box,mesh,ball}=k
  const x=1.365,z=-3.915
  k.shadow(x,floor,z,2.81,1.94)
  for(let i=0;i<5;i++)box(i%2?wood:oak,x,floor+.11+i*.17,z,1.98,.167,1.159)
  for(const d of [-1,1]){
    for(const h of [.108,.795])box(iron,x,floor+h,z+d*.583,2.03,.075,.029)
    box(dark,x+d*.947,floor+.47,z,.118,.91,1.208)
    box(iron,x+d*.988,floor+.477,z,.06,.914,1.203)
    for(const u of [.554,.917]){
      const a=x+d*u
      box(iron,a,floor+.466,z+.579,.081,.887,.064)
      for(const h of [.112,.469,.795])ball(brass,a,floor+h,z+.611,.021,.021,.01,6)
    }
  }
  box(iron,x,floor+.736,z+.593,.19,.244,.049)
  k.ring(brass,x,floor+.651,z+.655,.078,.018)

  // Carry the wooden lid and hardware through the same hinge rotation.
  const angle=-.283
  function lid(mat,dx,h,depth,w,height,t){
    const y=floor+.88+h*cos(angle)-depth*sin(angle)
    const back=z-.552+h*sin(angle)+depth*cos(angle)
    box(mat,x+dx,y,back,w,height,t,0,angle)
  }
  for(let i=0;i<6;i++)lid(i%2?dark:wood,0,(i+.5)*.185,0,1.95,.182,.098)
  for(const d of [-1,1]){
    lid(iron,d*.962,.556,0,.068,1.122,.139)
    lid(iron,d*.552,.392,.059,.084,.781,.034)
  }
  for(const h of [.038,1.081])lid(iron,0,h,0,2.016,.074,.159)
  lid(brass,0,1.12,.013,.19,.16,.078)

  box('ice',x,floor+.892,z,1.818,.067,1.028)
  for(const d of [-1,1])box(iron,x,floor+.904,z+d*.563,1.995,.063,.098)
  // Stagger the upper ridge over two courses of cut lake ice.
  for(let row=0;row<3;row++){
    for(let i=0;i<(row===2?4:5);i++){
      const dx=(i-(row===2?1.5:2))*.347,phase=i*49+row*8
      const depth=row===2?-.02:row?.236:-.273
      const h=(row===2?1.145:1.003)+.049*cos(phase)
      // Slabs shear across irregular planes. Distort shared corners identically
      // so the cuts remain watertight and catch highlights on their edges.
      const shard=new T.DodecahedronGeometry(1)
      const p=shard.attributes.position
      for(let j=0;j<p.count;j++){
        const a=p.getX(j),b=p.getY(j),c=p.getZ(j)
        const r=.252+.037*sin(phase+17*a+31*b+8*c)
        p.setXYZ(j,r*(a+.16*b),r*(b+.1*c)*(1+.29*sin(phase)),r*c)
      }
      shard.computeVertexNormals()
      mesh('ice',shard,x+dx,floor+h,z+depth,phase*.37,phase*.159,i*.53)
    }
  }
  k.light(x+.58,floor+1.735,z+.454,0x74caff,3.8,5.8)
  k.glow(x,floor+1.244,z+.51,1.93,0x80dfff,.45)
}

function storeRoom(k){
  const {box,cyl}=k
  function cask(x,z,h){
    const profile=[[.203,0],[.229,.21*h],[.241,h/2],[.229,.79*h],[.203,h],[0,h]]
    k.mesh(wood,lathe(profile,14),x,floor,z)
    for(const p of [.065,.304,.696,.935]){
      const r=p>.2&&p<.8?.238:.218
      cyl(iron,x,floor+p*h,z,r,r,.034,14)
    }
    cyl(oak,x,floor+h,z,.177,.177,.018,14)
    cyl(dark,x+.083,floor+h+.012,z,.027,.027,.021)
    k.shadow(x,floor,z,.82,.79)
  }
  for(const z of [-2.04,-1.46,-.87,2.96,3.52,4.12])cask(-4.25,z,.811+.071*sin(4*z))
  for(const x of [-3.56,-2.98,-2.41,.92,1.47,2.03])cask(x,4.74,.743+.059*cos(5*x))

  // Reserve shelves of sealed jars, giving each wall a readable silhouette.
  function rack(x,z,width,rotation,n){
    const sx=cos(rotation),sz=-sin(rotation)
    const X=t=>x+t*sx,Z=t=>z+t*sz
    box(dark,x-.163*sin(rotation),floor+1.06,z-.163*sx,width,2.12,.051,rotation)
    for(const sign of [-1,1]){
      const t=sign*(width-.064)*.5
      box(wood,X(t),floor+1.07,Z(t),.064,2.138,.374,rotation)
    }
    for(let j=0;j<=4;j++){
      const y=floor+.154+.499*j
      box(oak,x,y,z,width+.045,.058,j===4?.419:.388,rotation)
      if(j===4)break
      for(let i=0;i<n;i++){
        const t=width*((i+.5)/n-.5)*.9
        const p=(i*7+j*3)%5
        const tint=[0x376558,0x83503a,0x507387,0x8d683a,0xaa946d][p]
        const a=X(t),b=Z(t)
        if(i===0&&j===2)k.candle(a,y+.029,b,.283)
        else if(p===2||p===4)k.bottle(a,y+.029,b,.31+.018*p,tint)
        else{
          const h=.217+.027*p
          cyl(tint,a,y+.029+h*.5,b,.093,.088,h,9)
          cyl(brass,a,y+.043+h,b,.094,.096,.028,9)
          cyl(dark,a,y+.071+h,b,.043,.04,.029,8)
        }
      }
    }
  }
  rack(-.343,-4.784,1.112,0,4)
  rack(-4.266,.907,2.637,PI/2,7)
  rack(-.76,4.771,2.358,PI,6)

  // Enclosed wall lanterns on both dark ends of the room.
  function lantern(x,z,rotation){
    const y=floor+1.57
    const u=sin(rotation),v=cos(rotation)
    box(iron,x-u*.18,y+.103,z-v*.18,.13,.51,.048,rotation)
    box(iron,x-u*.1,y+.336,z-v*.1,.041,.044,.279,rotation)
    cyl(iron,x,y+.228,z,.043,.161,.116,6)
    cyl(brass,x,y+.288,z,.038,.037,.06,6)
    cyl(iron,x,y-.17,z,.16,.12,.074,6)
    for(let i=0;i<6;i++){
      const a=i*PI/3
      cyl(brass,x+.141*sin(a),y+.012,z+.141*cos(a),.009,.009,.324,5)
    }
    k.candle(x,y-.131,z,.163)
    k.glow(x+u*.167,y,z+v*.167,1.11,0xffac43,.57)
  }
  lantern(-4.288,3.214,PI/2)
  lantern(-2.98,4.788,PI)
  lantern(2.192,4.788,PI)
  lantern(-3.86,-4.788,0)
}

export function buildCellar(k){
  vault(k)
  still(k)
  iceChest(k)
  storeRoom(k)
}

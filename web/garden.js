import * as T from './vendor/three.module.js'

const {PI,sin,cos} = Math
const tau=PI*2
const soil=.52

// A single indexed surface per kind of foliage. Bake a gradient into each
// blade, from the shaded crown to the small bright edge catching the sun.
function foliage(){
  const position=[],color=[],indices=[]
  const seedlings=[]
  const ink=new T.Color()
  function vertex(x,y,z,tint,light){
    position.push(x,y,z)
    ink.set(tint).multiplyScalar(light)
    color.push(ink.r,ink.g,ink.b)
    return position.length/3-1
  }
  function leaf(x,y,z,angle,len,rise,width,arch,tint,light,steps=3){
    const dx=cos(angle),dz=sin(angle)
    let last
    for(let j=0;j<=steps;j++){
      const t=j/steps,f=t===0||t===1?0:sin(t*PI)
      const u=x+dx*len*t,v=y+rise*t+arch*f,w=z+dz*len*t
      const r=width*f**.7*(j%2 ? .94 : 1.06)
      const power=light*(.55+t*.55)
      const m=vertex(u,v,w,tint,power*1.22)
      if(r){
        vertex(u-dz*r,v-.31*r,w+dx*r,tint,power*.8)
        vertex(u+dz*r,v-.23*r,w-dx*r,tint,power)
      }
      if(j===1)indices.push(last,m+1,m,last,m,m+2)
      else if(j===steps)indices.push(last,last+1,m,last,m,last+2)
      else if(j>1)indices.push(last,last+1,m,m,last+1,m+1,last,m,last+2,m,m+2,last+2)
      last=m
    }
  }
  function spike(x,y,z,dx,dy,dz,r,tint,light){
    let start
    for(let row=0;row<2;row++){
      for(let i=0;i<3;i++){
        const a=tau*i/3
        const id=vertex(x+row*dx+cos(a)*r,y+row*dy,z+row*dz+sin(a)*r,tint,light*(.5+row*.5))
        if(!row&&!i)start=id
      }
    }
    for(let i=0;i<3;i++){
      const a=start+i,b=start+(i+1)%3
      indices.push(a,a+3,b,b,a+3,b+3)
    }
  }
  function mesh(root){
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(position,3))
    geo.setAttribute('color',new T.Float32BufferAttribute(color,3))
    geo.setIndex(indices)
    geo.computeVertexNormals()
    if(seedlings.length)geo.morphAttributes.position=[new T.Float32BufferAttribute(seedlings,3)]
    const obj=new T.Mesh(geo,new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true}))
    root.add(obj)
    return obj
  }
  // A second pose pulls the vertices of just this plant in towards its
  // own stem. The spacing of the seedlings and the number of draws stay fixed.
  function seedling(x,z){
    for(let i=seedlings.length;i<position.length;i+=3){
      seedlings.push(x+(position[i]-x)*.12,position[i+1]*.18,z+(position[i+2]-z)*.12)
    }
  }
  return {leaf,spike,mesh,seedling}
}

// Local origin at soil level. Seedlings can grow in place without rebuilding
// thousands of vertices or changing positions when the garden is revisited.
function herbBed(k,x,lavender,rand){
  const green=foliage(),bloom=lavender?foliage():null
  for(let row=0;row<6;row++)for(let col=0;col<3;col++){
    const u=(col-1)*.61+(rand()-.5)*.17
    const v=(row-2.5)*.63+(rand()-.5)*.15
    const size=.86+rand()*.24
    k.shadow(x+u,soil,-8.7+v,.75,.75)
    if(lavender){
      for(let i=0;i<50;i++){
        const a=i*2.4,r=.11+.34*rand()
        green.leaf(u,0,v,a,r,size*(.38-r*.39+rand()*.13),.035,.065,
          i%2?0x97ab69:0x597957,.72+rand()*.55,2)
      }
      for(let i=0;i<16;i++){
        const a=i*2.4+rand()*.3,r=.07+.32*rand()
        const dx=cos(a)*r,dz=sin(a)*r,h=size*(.53+.31*rand()-r*.23)
        bloom.spike(u,.035,v,dx,h,dz,.005,0x85964a,.85)
        const tint=[0xb291ea,0x9151c0,0x7641a7,0x603686][i%4]
        for(let j=0;j<6;j++){
          const t=.83+j*.043
          const radius=.022-.0016*j
          bloom.spike(u+t*dx,h*t,v+t*dz,dx*.045,.031,dz*.045,radius,tint,.73+.13*j)
        }
      }
    }else{
      // Mint sends up several shoots from each crown, with alternate
      // opposite leaf pairs narrowing towards the growing tip.
      for(let i=0;i<4;i++){
        const a=i*2.4+rand()*.5,r=rand()*.27
        const dx=cos(a)*r,dz=sin(a)*r,h=size*(.4+rand()*.26-r*.26)
        green.spike(u,0,v,dx,h,dz,.008,0x89a04e,.86)
        for(let j=0;j<5;j++){
          const t=.3+.165*j
          const reach=(.42-.21*t)*(.8+rand()*.3)
          for(const sign of [0,PI]){
            green.leaf(u+dx*t,h*t,v+dz*t,a+PI*j/2+sign,reach,t*.16-.095,
              reach*.39,reach*.23,j>2?0x92b745:0x54893c,.6+t*.56+rand()*.22,6)
          }
        }
      }
    }
    green.seedling(u,v)
    bloom?.seedling(u,v)
  }
  const leaves=green.mesh(k.root),flowers=bloom?.mesh(k.root)
  leaves.position.set(x,soil,-8.7)
  if(flowers)flowers.position.copy(leaves.position)
  return growth=>{
    leaves.visible=growth>0
    leaves.morphTargetInfluences[0]=1-growth
    if(flowers){
      flowers.visible=growth>.39
      flowers.scale.y=Math.min(1,.47+growth*.57)
      flowers.morphTargetInfluences[0]=1-growth
    }
  }
}

function masonry(k,rand){
  k.box('tile',3,-.08,-9.25,8,.16,8.5)
  // Fine compost with flecks of grit. Avoid the regular joints of the paving.
  const compost=new Uint8Array(128*256*4)
  for(let i=0;i<compost.length;i+=4){
    const t=34+rand()*44+rand()**10*84
    compost[i]=t
    compost[i+1]=t*.65
    compost[i+2]=t*.41
    compost[i+3]=255
  }
  const map=new T.DataTexture(compost,128,256)
  map.colorSpace=T.SRGBColorSpace
  map.generateMipmaps=true
  map.minFilter=T.LinearMipmapLinearFilter
  map.magFilter=T.LinearFilter
  map.needsUpdate=true
  const earth=new T.MeshLambertMaterial({map})
  for(const x of [1.125,4.875]){
    // A narrow lip of moss between the stone border and the paving.
    k.box('grass',x,.002,-8.7,2.44,.004,4.38)
    k.shadow(x,.006,-8.7,3.3,5.5)
    k.box('stone',x,.235,-8.7,2.22,.47,4.16)
    k.box(earth,x,soil-.033,-8.7,2.04,.066,3.98)
    k.box(0x634b31,x,.466,-8.7,2.23,.03,4.17)
    const coping=()=>[0xb19369,0xb09877,0xc3a779,0xa68460][Math.floor(rand()*4)]
    for(const s of [-1,1]){
      for(let i=0;i<10;i++)k.box(coping(),x+s*1.055,.51,-10.59+i*.42,.14,.106+rand()*.012,.416)
      for(let i=0;i<5;i++)k.box(coping(),x-.785+.392*i,.51,-8.7+s*2.03,.387,.11,.14)
    }
  }
  k.box('stone',3,1.8,-13.63,8.4,3.6,.26)
  k.box('stone',-1.12,1.8,-9.25,.24,3.6,8.5)
  k.box('stone',7.12,1.8,-9.25,.24,3.6,8.5)
  // Tiled eaves of the neighbouring house, beyond the north wall.
  k.box('plaster',1.4,2.62,-16,7.6,5.24,.28)
  for(const x of [-1.8,-.2,1.4,3,4.6])k.box('wood',x,4.46,-15.84,.16,1.54,.13)
  k.box('wood',1.4,5.08,-15.81,7.65,.2,.18)
  for(let i=0;i<8;i++){
    k.box(i%2?0x81442c:0x763b28,1.4,5.2+i*.23,-15.54-i*.28,8,.11,.407,0,.6)
  }
  k.box('stone',3.56,6.1,-16.64,.57,1.88,.57)
  k.box('stone',3.56,7.05,-16.64,.7,.16,.7)
  for(const [y,h,w,mat] of [[.13,.26,.12,'stone'],[3.46,.09,.14,0x81603a],[3.6,.18,.27,'stone']]){
    k.box(mat,3,y,-13.5,8.4,h,w)
    for(const x of [-1,7])k.box(mat,x,y,-9.25,w,h,8.5)
  }
  // The timbered wings of the shop look down into the courtyard.
  for(const x of [-1,7]){
    const dir=x<3?1:-1
    for(let i=0;i<=4;i++)k.box('darkwood',x+dir*.065,1.86,-5.25-i*1.99,.16,3.24,.19)
    k.box('wood',x+dir*.07,3.1,-9.25,.18,.2,8.47)
    for(const z of [-8.24,-12.22]){
      k.box('darkwood',x+dir*.09,1.95,z,.15,1.86,1.45)
      k.box(0x46605d,x+dir*.17,1.95,z,.028,1.62,1.24)
      for(let i=-3;i<=3;i++)k.box('iron',x+dir*.19,1.95,z+i*.18,.03,1.64,.018)
      for(let i=-4;i<=4;i++)k.box('iron',x+dir*.19,1.95+i*.18,z,.03,.015,1.25)
      k.box('wood',x+dir*.2,1.95,z,.07,.08,1.36)
      k.box('wood',x+dir*.2,1.95,z,.07,1.67,.08)
      k.box('wood',x+dir*.19,1.02,z,.38,.12,1.62)
    }
  }
}

function fountain(k){
  const stone=0xb69c76
  k.box('stone',3,1.07,-13.36,1.48,2.14,.29)
  for(const side of [-1,1]){
    k.box(stone,3+side*.694,1.08,-13.21,.15,2.16,.16)
    k.box(stone,3+side*.694,2.03,-13.2,.26,.1,.24)
  }
  k.cyl('stone',3,2.07,-13.36,.715,.715,.29,24,PI/2)
  for(const r of [.61,.75])k.mesh(stone,new T.TorusGeometry(r,.049,6,24,PI),3,2.09,-13.18)
  for(let i=0;i<11;i++){
    const a=i*PI/10
    k.rod(stone,3,2.06,-13.17,3+cos(a)*.56,2.06+sin(a)*.56,-13.17,.024,5)
  }
  // Fluted basin and a bronze sun mask above the spout.
  const z=-12.78
  const profile=[[.58,0],[.58,.1],[.53,.14],[.41,.44],[.58,.55],[.65,.58],
    [.65,.62],[.62,.64],[.56,.64],[.54,.51],[0,.51]]
  k.mesh('stone',new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r,h)),32),3,0,z)
  k.shadow(3,0,z,2.2,2.2)
  for(const [r,h] of [[.56,.11],[.63,.62]])k.ring(stone,3,h,z,r,.036,PI/2)
  k.cyl(0x326160,3,.586,z,.555,.555,.03,32)
  k.ring('brass',3,1.77,-13.12,.29,.043)
  k.ball('copper',3,1.77,-13.11,.255,.26,.135)
  for(let i=0;i<12;i++){
    const a=i*PI/6
    k.rod('brass',3+cos(a)*.31,1.77+sin(a)*.31,-13.12,3+cos(a)*.4,1.77+sin(a)*.4,-13.15,.019,6)
  }
  k.cyl('copper',3,1.75,-12.93,.065,.065,.39,12,PI/2)
  k.ring('brass',3,1.75,-12.73,.066,.017)
  k.cyl('iron',3,1.75,-12.72,.052,.052,.01,12,PI/2)
  const stream=new T.QuadraticBezierCurve3(new T.Vector3(3,1.75,-12.71),
    new T.Vector3(3,1.75,-12.56),new T.Vector3(3,.6,-12.56))
  k.mesh(0x98cecc,new T.TubeGeometry(stream,12,.013,5,false),0,0,0)
  for(const r of [.073,.18,.29])k.ring(0x84aaa2,3,.602,-12.56,r,.005,PI/2)
}

// A small potting shelf and watering can along the east wall.
function pottingShelf(k){
  k.box('wood',6.78,.85,-10.22,.42,.09,1.75)
  for(const z of [-9.56,-10.88])k.rod('darkwood',6.95,.39,z,6.64,.84,z,.05,6)
  for(const z of [-9.71,-10.09]){
    k.cyl(0xa9532f,6.76,1.01,z,.15,.1,.23)
    k.cyl(0xbf6742,6.76,1.11,z,.163,.163,.05)
    k.cyl('dirt',6.76,1.137,z,.144,.144,.006)
  }
  k.cyl('copper',6.76,1.08,-10.57,.156,.16,.36,16)
  k.ring('brass',6.76,1.26,-10.57,.16,.011,PI/2)
  k.ring('copper',6.76,1.29,-10.57,.15,.014,0,PI/2)
  k.rod('copper',6.76,.97,-10.69,6.76,1.31,-10.98,.025)
  k.ball('brass',6.76,1.31,-10.98,.056)
}

function orchard(k,rand){
  const wild=foliage()
  // Climbing roses send two runners up the wall and over the wellhead.
  for(const side of [-1,1]){
    for(let i=0;i<38;i++){
      const x=3+side*(1.1+.17*sin(i*.51)-Math.max(0,i-27)*.1)
      const y=Math.min(3.3,i*.12)+.09*cos(i)
      const z=-13.27+rand()*.13
      for(let j=0;j<7;j++){
        wild.leaf(x,y,z,j*2.4,.16+rand()*.18,rand()*.3-.18,.11,.06,
          j%3?0x457436:0x81a43d,.68+rand()*.36,2)
      }
      if(i%5===2){
        for(let j=0;j<8;j++)wild.leaf(x,y,z+.15,j*2.4,.108-j*.007,.04+j*.01,.056,.025,
          j%2?0xe8756f:0xb83349,1,2)
      }
    }
  }
  // Dwarf fruit trees, trained up the sides so the paths stay clear.
  for(const [x,z] of [[-.74,-6.45],[-.75,-12.95],[6.75,-6.46],[6.75,-12.92]]){
    const side=x<3?1:-1
    k.rod('darkwood',x,0,z,x,2.7,z+.13,.116)
    k.shadow(x,0,z,.85,.9)
    for(let i=0;i<6;i++){
      const a=(i/5-.5)*PI
      const bx=x+side*(.48+rand()*.95)*cos(a)
      const bz=z+sin(a)*(1+rand()*.5)
      const by=2.65+rand()*1.12
      k.rod('darkwood',x,1.87+i*.15,z+.1,bx,by,bz,.043,6)
      for(let j=0;j<4;j++){
        const ex=bx+rand()*.83-.29,ey=by+.45*rand(),ez=bz+.88*rand()-.44
        wild.spike(bx,by,bz,ex-bx,ey-by,ez-bz,.023,0x633f29,1)
        for(let n=0;n<15;n++){
          const tint=[0x738c2f,0x999330,0xb6b440,0x567634,0xc69531][n%5]
          wild.leaf(ex,ey,ez,n*2.4,.17+rand()*.36,.42*rand()-.3,.125,.072,tint,.64+rand()*.54,2)
        }
        if(!j)k.ball(i%2?0xb84629:0xd09735,ex,ey-.135,ez,.08,.086,.08,6)
      }
    }
  }
  wild.mesh(k.root)
}

export function buildGarden(k){
  let seed=57
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  masonry(k,rand)
  fountain(k)
  pottingShelf(k)
  orchard(k,rand)
  const lavender=herbBed(k,1.125,true,rand)
  const mint=herbBed(k,4.875,false,rand)
  return (lavenderGrowth,mintGrowth)=>{
    lavender(lavenderGrowth)
    mint(mintGrowth)
  }
}

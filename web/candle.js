import * as THREE from './vendor/three.module.js'

const {sin, cos, PI} = Math
const tau = PI*2

// A turned profile with a shared seam. Rows run up the outside, then in over
// the top. The profile and its patina can vary all the way round the object.
function turn(parent, material, segments, profile, light) {
  const positions=[], colors=[], faces=[], color=new THREE.Color()
  for(let i=0; i<segments; ++i) {
    const a=tau*i/segments
    const rings=profile(a), n=rings.length
    const shade=light ? light(a) : 1
    rings.forEach(([r,h,tint,dx=0,dz=0],j)=>{
      positions.push(dx+r*sin(a), h, dz+r*cos(a))
      color.set(tint).multiplyScalar(shade)
      colors.push(color.r,color.g,color.b)
      if(j) {
        const b=i*n+j, c=(i+1)%segments*n+j
        faces.push(b-1,c-1,b,b,c-1,c)
      }
    })
  }
  const geo=new THREE.BufferGeometry()
  geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3))
  geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3))
  geo.setIndex(faces)
  geo.computeVertexNormals()
  const mesh=new THREE.Mesh(geo,material)
  parent.add(mesh)
  return mesh
}

// A small radial texture shared by both halos. No external image or canvas.
function glowMap() {
  const size=64, pixels=new Uint8Array(size*size*4)
  for(let i=0;i<size*size;i++){
    const r=Math.hypot(i%size-31.5, Math.floor(i/size)-31.5)/32
    const w=Math.max(0,1-r)
    pixels.set([255,255,255,Math.round(255*w*w*w)],i*4)
  }
  const map=new THREE.DataTexture(pixels,size,size)
  map.magFilter=THREE.LinearFilter
  map.needsUpdate=true
  return map
}

export function makeCandle() {
  const candle=new THREE.Group()
  candle.name='Beeswax taper'
  const brass=new THREE.MeshStandardMaterial({
    vertexColors:true,metalness:.51,roughness:.29
  })
  const wax=new THREE.MeshStandardMaterial({
    vertexColors:true,roughness:.45,emissive:0x462005,emissiveIntensity:.12
  })
  const gold=0xffd684, edge=0xffedb1, bronze=0xb87029, dark=0x6c3516
  const brassLight=a=>.91+.05*cos(6*a)+.05*sin(14*a)+.035*cos(23*a)

  // Raised foot, dished tray, curled scalloped lip and engraved inner bevel.
  turn(candle,brass,72,a=>{
    const s=.009*cos(18*a)
    return [
      [0,.004,dark],[.36,.004,dark],[.384,.018,bronze],[.38,.04,gold],
      [.323,.055,dark],[.39,.069,bronze],[.49,.075,dark],
      [.575+s,.115,bronze],[.62+s,.145,0xde9d49],[.625+s,.162,gold],
      [.61+s,.18,edge],[.59+s,.179,gold],[.575+s,.16,bronze],
      [.559+s,.154,dark],[.544+s,.155,gold],[.52,.136,0xc48640],
      [.455,.113,bronze],[.41,.112,dark],[0,.112,bronze]
    ]
  },brassLight)

  // Embossed gold beads in the outer scallops, instanced in a single draw.
  const beads=new THREE.InstancedMesh(new THREE.SphereGeometry(1,6,4),
    new THREE.MeshStandardMaterial({color:0xffd888,roughness:.26,metalness:.46}),18)
  const matrix=new THREE.Matrix4()
  for(let i=0;i<18;i++){
    const a=tau*i/18
    matrix.makeScale(.014,.01,.014)
    matrix.setPosition(.56*sin(a),.159,.56*cos(a))
    beads.setMatrixAt(i,matrix)
  }
  candle.add(beads)

  // Melted puddle with a gently rolling, thick meniscus.
  turn(candle,wax,48,a=>{
    const r=.446+.035*sin(3*a)+.017*cos(6*a)+.016*sin(9*a+.8)
    return [
      [.33,.114,0x9d5518],[r-.016,.116,0xd69348],[r,.132,0xf0ae60],
      [r-.005,.152,0xffdf9d],[r-.029,.163,0xffe9b4],
      [.357,.158,0xd99042],[.32,.175,0xefbe78]
    ]
  })

  const radius=a=>.354+.005*sin(3*a+.8)+.003*cos(7*a)+.002*sin(13*a)
  const rim=a=>1.296+.022*sin(3*a)+.012*cos(5*a+1)-.036*cos(a)
  const waxLight=a=>.97+.026*sin(7*a)+.019*cos(12*a)+.011*sin(27*a)
  // Each stream has its own angular width, length and shoulder.
  const trails=[
    [-2.86,.23,.27],[-2.06,.37,.15],[-1.34,.16,.29],[-.88,.31,.17],
    [-.39,.51,.15],[.06,.13,.12],[.58,.36,.19],[1.2,.22,.16],
    [1.8,.57,.15],[2.4,.22,.14]
  ]
  const flow=(a,list)=>list.reduce((sum,[at,drop,width])=>{
    const t=2*sin((a-at)/2)/width
    return sum+drop/(1+t*t*t*t)
  },0)

  turn(candle,wax,88,a=>{
    const r=radius(a), h=rim(a), d=flow(a,trails)
    const bottom=1.105+.033*cos(6*a)-d
    const bulge=.008*Math.min(1,d*5)
    return [
      [r-.02,.123,0xa95d2a],[r+.009,.166,0xd89045],
      [r+.006,.202,0xffd590],[r+.003,.37,0xffe0a3],
      [r,bottom-.017,0xeeb46c],[r,bottom,0xc98341],
      [r+.016,bottom-.005,0xefb770],[r+.029+bulge,bottom+.011,0xffd694],
      [r+.032+bulge,bottom+.035,0xffefc6],
      [r+.025,bottom+.07,0xffeab4],[r+.02,h-.069,0xffe9ac],
      [r+.027,h-.023,0xfff2c8],[r+.02,h+.001,0xfff6d7],
      [r-.012,h+.009,0xffefb2],[r-.052,h-.006,0xffd678],
      [.255,1.21+(h-1.26)*.35,0xfba745],[.208,1.191,0xdf7b23],
      [.165,1.185,0xffcc61],[.05,1.186,0xffed9d],[0,1.185,0xba611f]
    ]
  },waxLight)

  // A second, fresher spill across the shoulder.
  const fresh=[[-1.06,.18,.16],[-.12,.088,.14],[.69,.224,.18],[2.11,.12,.14],[-2.78,.135,.19]]
  turn(candle,wax,72,a=>{
    const r=radius(a)+.021,h=rim(a), b=h-.075-flow(a,fresh)
    return [
      [r-.015,b,0xb87539],[r+.008,b-.01,0xffca7c],
      [r+.021,b+.004,0xffeab4],[r+.023,b+.021,0xfff2cb],
      [r+.013,h-.027,0xffebb6],[r+.008,h,0xfff2ce],
      [r-.019,h+.011,0xfff3ca],[r-.053,h+.004,0xffe295]
    ]
  },waxLight)

  // Free-hanging drops with round ends, merging back into the older wax.
  for(const [a,y,len,size] of [[-.39,.51,.16,.044],[.58,.65,.19,.037],
    [1.8,.42,.23,.046],[-2.06,.635,.155,.032],[-.78,.58,.054,.029]]){
    const r=radius(a)+.001
    turn(candle,wax,10,()=>[
      [0,0,0xc48238],[.68,.015,0xe7a253],[1,.042,0xffd99a],
      [.94,.062,0xffedbe],[.62,len*.64,0xffe5ac],[.58,len,0xffe2a4],[0,len+.025,0xffedc0]
    ].map(([w,h,c])=>[size*w,y+h,c,r*sin(a),r*cos(a)]))
  }

  // Bent, charred wick and amber ember.
  const wick=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.96})
  turn(candle,wick,10,()=>[
    [.018,1.18,0x2e1006],[.015,1.255,0x241008],[.014,1.31,0x1c0e09,-.013],
    [.012,1.349,0xcd3610,-.028],[0,1.356,0xff9331,-.028]
  ])

  const fire=new THREE.Group()
  fire.position.y=1.273
  candle.add(fire)
  const luminous=new THREE.MeshBasicMaterial({vertexColors:true,toneMapped:false})
  turn(fire,luminous,24,()=>[
    [0,0,0xd06cff],[.046,.008,0xff9941],[.09,.046,0xffca44],
    [.116,.1,0xffbf25],[.119,.165,0xffa614],[.1,.238,0xff8e0c,.009],
    [.065,.324,0xff7905,.03],[.041,.4,0xff9614,.042],
    [.018,.473,0xffae31,.038],[.007,.515,0xffc450,.021],[0,.55,0xff9e28,.001]
  ])
  // Lean the white core towards the observer to expose it within the flame.
  turn(fire,luminous,18,()=>[
    [0,.022,0xffcc56,0,.06],[.043,.053,0xfff68f,0,.081],
    [.078,.12,0xffffdb,0,.094],[.07,.18,0xfffff6,0,.094],
    [.045,.245,0xffffe2,.011,.087],[.023,.31,0xfffaab,.023,.07],
    [0,.39,0xffe043,.042,.047]
  ])
  const map=glowMap()
  function halo(color,width,height,y) {
    const sprite=new THREE.Sprite(new THREE.SpriteMaterial({
      map,color,blending:THREE.AdditiveBlending,transparent:true,depthWrite:false,toneMapped:false
    }))
    sprite.scale.set(width,height,1)
    sprite.position.set(0,y,.032)
    fire.add(sprite)
    return sprite
  }
  const aura=halo(0xff8919,1.55,1.59,.18)
  const heart=halo(0xffd657,.74,.96,.18)
  candle.userData.flameY=fire.position.y+.21
  candle.userData.update=(t,brightness=1)=>{
    const power=Math.max(0,Math.min(brightness,1))
    const flicker=.036*sin(8*t)+.025*sin(16*t+1.7)+.016*sin(24*t+.8)
    fire.visible=power>.001
    fire.scale.setScalar(Math.sqrt(power))
    fire.scale.y*=1+flicker
    fire.rotation.z=.067*sin(4*t)+.037*sin(11*t+1)
    fire.rotation.x=.024*cos(6*t)
    aura.material.opacity=(.65+flicker)*power
    heart.material.opacity=(.86+flicker)*power
    wax.emissiveIntensity=.1+power*(.53+flicker)
  }
  candle.userData.update(0)
  return candle
}

import * as T from './vendor/three.module.js'

const TAU = Math.PI * 2
const {sin, cos} = Math
const amber = new T.Color('#ffbe55')
const sea = new T.Color('#35e0d6')
const pale = new T.Color('#fff8db')
const lathe = (points, n=32) => new T.LatheGeometry(points.map(([r,y])=>new T.Vector2(r,y)), n)

// The profiles are turned as a single pair. Separate colours pick out each
// chamfer, oxidised groove and burnished lip even at a very small screen size.
function metalwork(){
  const vertex=[], tint=[], index=[]
  function section(radius, height, color, angle){
    vertex.push(radius*sin(angle),height,radius*cos(angle))
    const c=new T.Color(color)
    const wear=.89+.085*sin(17*angle+height)+.04*cos(35*angle)
    c.multiplyScalar(wear+.34*Math.pow(Math.max(0,cos(angle+.58)),14))
    tint.push(c.r,c.g,c.b)
  }
  function profile(points,segments=40,from=0,to=TAU){
    const first=vertex.length/3
    for(let row=0;row<points.length;row++){
      for(let i=0;i<=segments;i++){
        const k=first+row*(segments+1)+i
        section(...points[row],from+(to-from)*i/segments)
        if (row&&i) index.push(k-segments-2,k-segments-1,k, k-segments-2,k,k-1)
      }
    }
  }
  const patina=0x28635c,deep=0x462515,warm=0xc37b2c,gold=0xf9b94c,rim=0xffe798
  profile([
    [0,0,deep],[.442,0,deep],[.493,.018,deep],[.51,.042,gold],[.51,.057,rim],
    [.50,.078,warm],[.479,.087,deep],[.469,.092,patina],[.467,.144,patina],
    [.478,.156,deep],[.482,.166,rim],[.477,.188,gold],[.448,.20,warm],
    [.426,.213,deep],[.424,.234,gold],[.403,.24,rim],[.367,.237,warm],[0,.225,deep]
  ])
  profile([
    [0,1.213,deep],[.403,1.213,deep],[.42,1.22,warm],[.43,1.237,rim],
    [.428,1.252,warm],[.414,1.257,deep],[.412,1.289,patina],[.444,1.30,warm],
    [.45,1.323,gold],[.45,1.336,rim],[.435,1.346,gold],[.378,1.352,warm],
    [.363,1.355,deep],[.346,1.359,rim],[.311,1.366,warm],[.255,1.368,patina],
    [.226,1.37,deep],[.212,1.399,gold],[.197,1.407,rim],[.176,1.411,deep],
    [.176,1.425,gold],[.16,1.44,rim],[.14,1.44,warm],[0,1.418,deep]
  ])
  // Hammered studs and the two slender braces behind the vessel.
  for(let i=0;i<24;i++){
    const a=i*TAU/24
    profile([[.469,.09,warm],[.48,.121,gold],[.469,.147,warm]],2,a-.038,a+.038)
    profile([[.415,1.255,warm],[.424,1.276,rim],[.415,1.294,gold]],2,a-.03,a+.03)
  }
  for(let sign of [1,-1]){
    const a=sign*1.83
    profile([[.41,.208,warm],[.446,.268,rim],[.442,.31,warm],[.425,.365,gold],
      [.425,1.089,gold],[.44,1.158,rim],[.436,1.191,warm],[.416,1.232,rim]],4,a-.076,a+.076)
    profile([[.401,.214,warm],[.401,1.224,warm]],3,a+.076,a-.076)
  }
  // Graduations are gold leaf on the glass, at the front right so they don't
  // hide a small dose of essence. The alternating long ticks mark quarters.
  for(let i=0;i<9;i++){
    const y=.289+i*.098, half=i%2?.008:.012
    profile([[.411,y-half-.008,deep],[.415,y-half,gold],[.415,y+half,rim]],
      4,i%2?.54:.36,.82)
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(vertex,3))
  geometry.setAttribute('color',new T.Float32BufferAttribute(tint,3))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  return geometry
}

function makeParts(){
  return {
    brass:metalwork(),
    stopper:lathe([[0,1.424],[.117,1.425],[.151,1.457],[.155,1.502],[.094,1.568],[.078,1.58],[0,1.58]],10),
    glass:lathe([[.36,.202],[.384,.226],[.397,.255],[.405,.304],[.405,1.133],[.4,1.175],[.38,1.207],[.348,1.232]]),
    liquid:lathe([[0,0],[.33,0],[.363,.021],[.374,.078],[.374,.83],
      [.374,.984],[.364,1],[.325,.989],[.218,.983],[.099,.982],[0,.982]]),
    spark:new T.OctahedronGeometry(1),
    bands:lathe([[.486,.105],[.486,.132]]),
    upper:lathe([[.428,1.265],[.428,1.285]])
  }
}
let parts

// Hand-painted-looking specular strips sit on the curved glass itself.
// No environment map, refraction target or screen texture is needed.
const glassVertex=`
varying vec3 vN;
varying vec3 vEye;
varying float vHeight;
void main(){
  vec4 p=modelViewMatrix*vec4(position,1.);
  vEye=-p.xyz;
  vHeight=position.y;
  vN=normalMatrix*normal;
  gl_Position=projectionMatrix*p;
}`
const glassFragment=`
uniform vec3 tint;
uniform float hover;
varying vec3 vN;
varying vec3 vEye;
varying float vHeight;
void main(){
  vec3 n=normalize(vN);
  vec3 eye=normalize(vEye);
  float edge=pow(1.-abs(clamp(dot(n,eye),-1.,1.)),2.);
  float x=n.x+eye.x*.55;
  float y=vHeight;
  float beam=1.-smoothstep(.019,.11,abs(x+.55));
  float gleam=beam*(.20+.78*smoothstep(.4,.96,y))+
    .59*(1.-smoothstep(.013,.053,abs(x-.865)))+
    .27*(1.-smoothstep(.009,.034,abs(x+.367)));
  float ridge=smoothstep(.0,.07,abs(y-.73)-.382);
  vec3 aqua=mix(vec3(.115,.53,.65),tint,.16+hover*.26);
  float opacity=.129+edge*.79+ridge*.24+gleam*.71+hover*.08;
  vec3 light=mix(aqua,vec3(.81,.98,1.),clamp(gleam+edge*.68+ridge*.31,.0,1.));
  #ifdef FLIP_SIDED
    light=mix(vec3(.031,.163,.203),aqua,edge);
    opacity=.43+.25*edge;
  #endif
  gl_FragColor=vec4(light,min(1.,opacity));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`

const liquidVertex=`
uniform float time;
uniform float motion;
varying vec3 vP;
varying vec3 vN;
varying vec3 vEye;
void main(){
  vec3 p=position;
  float s=smoothstep(.79,1.,p.y);
  p.y+=s*motion*(sin(7.*p.x+time)*.021+cos(8.*p.z-time*1.27)*.013);
  vP=p;
  vN=normalMatrix*normal;
  vec4 eye=modelViewMatrix*vec4(p,1.);
  vEye=-eye.xyz;
  gl_Position=projectionMatrix*eye;
}`
const liquidFragment=`
uniform vec3 tint;
uniform float time;
uniform float hover;
varying vec3 vP;
varying vec3 vN;
varying vec3 vEye;
void main(){
  vec3 n=normalize(vN);
  float r=length(vP.xz);
  float y=vP.y;
  float edge=1.-abs(dot(n,normalize(vEye)));
  float a=atan(vP.z,vP.x+.00001);
  float wave=.5+.5*sin(9.*y+2.*a+time+sin(3.*a-time*.62));
  float curl=pow(wave,5.)*.21;
  float crown=smoothstep(.947,.985,y);
  float rim=(1.-smoothstep(.002,.043,abs(r-.35)))*crown;
  float shine=crown*(.18+.18*sin(28.*r+time*1.6))+.24*edge;
  vec3 glow=tint*(.48+.51*y+curl+.34*hover)+(.66*tint+.34)*shine;
  glow+=vec3(.86,.96,1.)*(.74*rim+.34*curl);
  gl_FragColor=vec4(glow,.84+.12*crown);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`

export function makeTank(){
  if(!parts) parts=makeParts()
  const group=new T.Group()
  const piece=(geometry,material,order=0)=>{
    const obj=new T.Mesh(geometry,material)
    obj.renderOrder=order
    group.add(obj)
    return obj
  }
  const body=piece(parts.brass,new T.MeshStandardMaterial({
    name:'Turned brass',vertexColors:true,metalness:.37,roughness:.36
  }))
  body.castShadow=body.receiveShadow=true
  const gem=piece(parts.stopper,new T.MeshStandardMaterial({
    name:'Faceted stopper',color:sea,flatShading:true,metalness:.2,roughness:.14
  }))
  gem.castShadow=true
  const band=new T.MeshBasicMaterial({name:'Inlaid enamel',color:sea})
  piece(parts.bands,band)
  piece(parts.upper,band)
  const uniforms={
    tint:{value:sea.clone()},time:{value:0},hover:{value:0},motion:{value:1}
  }
  for(const side of [T.BackSide,T.FrontSide]){
    piece(parts.glass,new T.ShaderMaterial({
      name:'Reservoir glass',uniforms,vertexShader:glassVertex,fragmentShader:glassFragment,
      side,transparent:true,depthWrite:false
    }),side===T.BackSide?1:4)
  }
  const liquid=piece(parts.liquid,new T.ShaderMaterial({
    name:'Swirling essence',uniforms,vertexShader:liquidVertex,fragmentShader:liquidFragment,
    transparent:true,depthWrite:false
  }),2)
  liquid.position.y=.225
  const motes=new T.InstancedMesh(parts.spark,new T.MeshBasicMaterial({
    name:'Trapped motes',transparent:true,depthWrite:false,blending:T.AdditiveBlending
  }),25)
  motes.renderOrder=3
  motes.instanceMatrix.setUsage(T.DynamicDrawUsage)
  motes.frustumCulled=false
  motes.boundingBox=new T.Box3(new T.Vector3(-.38,.225,-.38),new T.Vector3(.38,1.2,.38))
  motes.boundingSphere=motes.boundingBox.getBoundingSphere(new T.Sphere())
  group.add(motes)

  const pose=new T.Object3D(), hue=new T.Color()
  const update=(t,fraction,colorHexString,propertyID,highlighted)=>{
    const k=propertyID>=0?T.MathUtils.clamp(fraction,0,1):0
    const active=k>.0001
    const pulse=highlighted ? .84+.16*sin(6*t) : 0
    if(active || (colorHexString&&highlighted)) hue.set(colorHexString||sea)
    else hue.copy(sea)
    uniforms.tint.value.copy(hue)
    uniforms.hover.value=pulse
    uniforms.time.value=t*(propertyID===8?.94:1.96)+propertyID
    uniforms.motion.value=.73+.21*pulse
    gem.material.color.copy(hue)
    gem.material.emissive.copy(hue)
    gem.material.emissiveIntensity=(active?.55:.13)+pulse*.94
    body.material.emissive.copy(amber)
    body.material.emissiveIntensity=pulse*.59
    band.color.copy(hue).multiplyScalar(active?.77:.17).lerp(pale,pulse*.76)
    liquid.visible=motes.visible=active
    if(!active){motes.count=0;return}
    const h=.956*k
    liquid.scale.y=h
    motes.material.color.copy(hue).lerp(pale,.66)
    motes.count=8+Math.round(17*k)
    const descending=propertyID===2
    for(let j=0;j<motes.count;j++){
      const cycle=(j*.61803+t*(.183+.031*(j%4)))%1
      const f=descending?1-cycle:cycle
      const a=j*2.83+t*.76+5.8*f
      const r=.22+.11*cos(j*1.62+t*.96)
      const size=(.023+.009*sin(j*1.77))*sin(Math.PI*f)
      pose.rotation.set(a,t+j,j*.7)
      pose.position.set(r*cos(a),.225+h*(.045+.87*f),r*sin(a))
      pose.scale.set(size,Math.min(h*.13,size*1.55),size)
      pose.updateMatrix()
      motes.setMatrixAt(j,pose.matrix)
    }
    motes.instanceMatrix.needsUpdate=true
  }
  group.userData.update=update
  update(0,0,null,-1,false)
  return group
}

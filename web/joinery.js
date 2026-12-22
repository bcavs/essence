import * as T from './vendor/three.module.js'
import {artwork} from './platform.js'

const {PI}=Math

function softSpot(){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=64
  const c=canvas.getContext('2d'),g=c.createRadialGradient(32,32,0,32,32,32)
  g.addColorStop(0,'white')
  g.addColorStop(.25,'#ffffffae')
  g.addColorStop(.62,'#ffffff39')
  g.addColorStop(1,'#ffffff00')
  c.fillStyle=g
  c.fillRect(0,0,64,64)
  return new T.CanvasTexture(canvas)
}

export function finishes(){
  const textures=new Map(),loader=new T.TextureLoader()
  function texture(id){
    if(!textures.has(id)){
      const tex=loader.load(artwork(id))
      tex.anisotropy=3
      tex.wrapS=tex.wrapT=T.RepeatWrapping
      tex.colorSpace=T.SRGBColorSpace
      textures.set(id,tex)
    }
    return textures.get(id)
  }
  const surface=(id,color,specular=0x161310)=>new T.MeshPhongMaterial({map:texture(id),color,specular,shininess:24})
  const metal=(color,specular,shininess=45)=>new T.MeshPhongMaterial({color,specular,shininess})
  const spot=softSpot()
  const materials={
    color:new T.MeshLambertMaterial({vertexColors:true}),
    stone:surface('masonry',0xddcbbb),tile:surface('slate',0xece2d8),plaster:surface('plaster',0xe3cb9e),
    grass:surface('slate',0x688241),dirt:surface('slate',0x57351d),
    wood:surface('oak',0xa5816c),oak:surface('oak',0xe4b891),darkwood:surface('oak',0x6b4b3c),
    boards:surface('planks',0xffffff,0x57402c),brass:metal(0xc19149,0xffe5b2),
    copper:metal(0xbb6637,0xffce83,28),iron:metal(0x302726,0x897164),
    glass:metal(0x538281,0xd2f7ff,66),wax:new T.MeshLambertMaterial({color:0xffdfa0}),
    paper:new T.MeshLambertMaterial({color:0xffe5b7}),
    ice:new T.MeshPhongMaterial({map:texture('slate'),color:0xb4eaff,emissive:0x24485d,specular:0xffffff,shininess:42}),
    flame:new T.MeshBasicMaterial({color:0xfff4b4}),
    shade:new T.MeshBasicMaterial({map:spot,transparent:true,opacity:.76,color:0x100704,depthWrite:false})
  }
  return {texture,materials,spot}
}

// Batch by room and material. The timberwork and hundreds of small props need
// only one draw per finish. Preserve indexed normals and painted atlas UVs.
export function kit(root,{materials,spot,texture}){
  const batches=new Map(),tint=new T.Color(),matrix=new T.Matrix4(),normal=new T.Matrix3()
  const v=new T.Vector3(),n=new T.Vector3(),up=new T.Vector3(0,1,0)
  const glows=new Map()
  function mat(key){
    if(key?.isMaterial)return key
    if(materials[key])return materials[key]
    if(typeof key==='number'||key[0]==='#')return materials.color
    throw new Error('Unknown surface '+key)
  }
  function mesh(key,g,x,y,z,rx=0,ry=0,rz=0){
    const m=mat(key)
    if(!batches.has(m))batches.set(m,{pts:[],normals:[],uvs:[],colors:[],idx:[]})
    const {pts,normals,uvs,colors,idx}=batches.get(m)
    const base=pts.length/3
    const {position,uv,normal:ns}=g.attributes
    matrix.makeRotationFromEuler(new T.Euler(rx,ry,rz,'YXZ')).setPosition(x,y,z)
    normal.setFromMatrix4(matrix)
    if(m===materials.color)tint.set(key)
    const tiling=g.type==='BoxGeometry'&&m.map&&Object.hasOwn(materials,key)
    for(let i=0;i<position.count;i++){
      v.fromBufferAttribute(position,i).applyMatrix4(matrix)
      n.fromBufferAttribute(ns,i).applyMatrix3(normal)
      pts.push(v.x,v.y,v.z)
      normals.push(n.x,n.y,n.z)
      if(m===materials.color)colors.push(tint.r,tint.g,tint.b)
      if(tiling){
        const side=Math.abs(n.x)>.6
        uvs.push((side?v.z:v.x)*.5,(Math.abs(n.y)>.6?-v.z:v.y)*.5)
      }else if(uv)uvs.push(uv.getX(i),uv.getY(i))
      else uvs.push(0,0)
    }
    if(g.index)for(const i of g.index.array)idx.push(base+i)
    else for(let i=0;i<position.count;i++)idx.push(base+i)
  }
  function finish(){
    for(const [m,data] of batches){
      const g=new T.BufferGeometry()
      g.setAttribute('position',new T.Float32BufferAttribute(data.pts,3))
      g.setAttribute('normal',new T.Float32BufferAttribute(data.normals,3))
      g.setAttribute('uv',new T.Float32BufferAttribute(data.uvs,2))
      if(data.colors.length)g.setAttribute('color',new T.Float32BufferAttribute(data.colors,3))
      g.setIndex(data.idx)
      root.add(new T.Mesh(g,m))
    }
    batches.clear()
  }
  const box=(m,x,y,z,w,h,d,ry=0,rx=0,rz=0)=>mesh(m,new T.BoxGeometry(w,h,d),x,y,z,rx,ry,rz)
  const cyl=(m,x,y,z,r,b,h,s=12,rx=0,rz=0)=>mesh(m,new T.CylinderGeometry(r,b,h,s),x,y,z,rx,0,rz)
  const ball=(m,x,y,z,a,b=a,c=a,s=10)=>mesh(m,new T.SphereGeometry(1,s,Math.max(4,s>>1)).scale(a,b,c),x,y,z)
  const ring=(m,x,y,z,r,t,rx=0,ry=0)=>mesh(m,new T.TorusGeometry(r,t,5,20),x,y,z,rx,ry)
  function rod(m,x,y,z,X,Y,Z,r,s=8){
    const dir=new T.Vector3(X-x,Y-y,Z-z)
    const geom=new T.CylinderGeometry(r,r,dir.length(),s)
    geom.applyQuaternion(new T.Quaternion().setFromUnitVectors(up,dir.normalize()))
    mesh(m,geom,(x+X)/2,(y+Y)/2,(z+Z)/2)
  }
  function glow(x,y,z,size,color=0xffaa44,opacity=.5){
    const id=color+':'+opacity
    if(!glows.has(id))glows.set(id,new T.SpriteMaterial({map:spot,blending:T.AdditiveBlending,color,opacity,transparent:true,depthWrite:false}))
    const s=new T.Sprite(glows.get(id))
    s.position.set(x,y,z)
    s.scale.set(size,size,1)
    root.add(s)
  }
  function light(x,y,z,color,intensity,distance){
    const l=new T.PointLight(color,intensity,distance)
    l.position.set(x,y,z)
    root.add(l)
    return l
  }
  function candle(x,y,z,h=.22){
    cyl('wax',x,y+h/2,z,.037,.041,h,9)
    cyl('brass',x,y+.012,z,.077,.064,.023)
    ball('flame',x,y+h+.04,z,.019,.047,.019,6)
    glow(x,y+h+.053,z,.48,0xff8726,.74)
  }
  function bottle(x,y,z,h,color){
    cyl(color,x,y+h*.34,z,h*.185,h*.185,h*.68,8)
    cyl(color,x,y+h*.75,z,h*.078,h*.185,h*.14,8)
    cyl('brass',x,y+h*.91,z,h*.09,h*.09,h*.18,8)
  }
  const shadow=(x,y,z,w,d)=>mesh('shade',new T.PlaneGeometry(w,d),x,y+.006,z,-PI/2)
  return {root,texture,mat,mesh,box,cyl,ball,rod,ring,shadow,glow,light,candle,bottle,finish}
}

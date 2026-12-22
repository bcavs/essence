import * as T from './vendor/three.module.js'
import {artwork} from './platform.js'

const {PI,sin,cos}=Math

// One texture for the small painted details. The many drawers and volumes
// share faces, and each turned vessel uses a vertical strip of the atlas.
function paintedDetails(random){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=1024
  const c=canvas.getContext('2d')
  function rect(color,x,y,w,h){
    c.fillStyle=color
    c.fillRect(x,y,w,h)
  }
  function wash(x,y,w,h,colors,vertical=false){
    const g=c.createLinearGradient(x,y,x+(vertical?0:w),y+(vertical?h:0))
    colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color))
    rect(g,x,y,w,h)
  }
  function oval(color,x,y,w,h,angle=0){
    c.fillStyle=color
    c.beginPath()
    c.ellipse(x,y,w,h,angle,0,PI*2)
    c.fill()
  }
  const gold='#dfa44f',ink='#4c2719'
  rect('#241410',0,0,512,512)
  for(let i=0;i<12;i++){
    const x=i%3*170+2, y=Math.floor(i/3)*128+3
    wash(x,y,167,122,['#b67c48','#603720','#402111','#9b6030','#603419'])
    wash(x+5,y+5,157,110,['#633719','#92512c','#693a20'],true)
    for(let n=0;n<140;n++)rect(random()>.5?'#46190833':'#ffba7730',x+6+random()*80,y+6+random()*108,random()*75,1)
    rect('#482014',x+46,y+20,75,25)
    rect('#ce9b5f',x+48,y+21,71,22)
    c.fillStyle=ink
    c.font='bold 17px Georgia'
    c.textAlign='center'
    c.fillText(['I','II','III','IV','V','VI','VII','VIII','IX','X','XI','XII'][i],x+84,y+38)
    oval('#33180599',x+84,y+87,23,22)
    c.lineWidth=6
    c.strokeStyle=gold
    c.beginPath()
    c.arc(x+84,y+77,17,0,2*PI)
    c.stroke()
    oval('#85461d',x+84,y+58,10,10)
    oval('#ffe2a4',x+83,y+55,7,6)
  }

  // Botanical and astronomical plates in an illuminated herbal.
  for(let page=0;page<2;page++){
    const x=512+page*256
    wash(x,0,256,512,['#b48758','#f5dba1','#f3dea3','#ebca88','#b5824e'])
    c.strokeStyle='#985b2e'
    c.lineWidth=2
    c.strokeRect(x+17,25,222,462)
    c.fillStyle=ink
    c.font='bold 24px Georgia'
    c.fillText(page?'L V N A':'R O S A',x+128,67)
    if(page){
      for(let i=0;i<5;i++){
        c.beginPath()
        c.arc(x+128,183,86-i*15,0,2*PI)
        c.stroke()
      }
      for(let i=0;i<32;i++)oval(ink,x+128+77*sin(i*PI/16),183+77*cos(i*PI/16),3,3)
      oval('#486353',x+128,183,36,36)
      oval('#e2c387',x+141,178,29,29)
    }else{
      rect('#576531',x+127,143,4,134)
      for(let i=0;i<4;i++)for(const sign of [-1,1]){
        oval('#54613a',x+129+sign*31,179+i*25,35,11,sign*-.48)
      }
      for(let i=0;i<7;i++)oval('#ad4531',x+128+19*sin(i*.898),128+19*cos(i*.898),16,16)
      oval('#ecad55',x+128,128,10,10)
    }
    for(let y=302;y<465;y+=14)for(let u=28;u<194;u+=35)rect('#774731',x+u,y,16+random()*17,4)
  }
  // Leather spines, gilt raised bands, tiny impressed title blocks.
  rect('#271416',0,512,512,512)
  for(let i=0;i<8;i++){
    const x=i*64,y=515+random()*108
    const leather=['#914633','#494d36','#633c2d','#733026','#185359'][i%5]
    wash(x,y,62,1024-y,['#271817',leather,leather,'#351b15'])
    for(const h of [y+21,y+64,y+158,925,977]){
      rect('#35230e',x,h,62,10)
      rect(gold,x+2,h,58,5)
    }
    rect('#2c1916',x+6,y+79,50,64)
    for(let j=0;j<3;j++)rect(gold,x+11,y+96+j*12,39,3)
    oval(gold,x+31,y+216,7,18)
  }
  const glazes=[
    ['#23130f','#b86519','#ed9220','#714315','#482219'],
    ['#0b2421','#306559','#6fafa0','#124042','#081d20'],
    ['#25466b','#f6e5bd','#fff3d5','#f8dfa8','#467180'],
    ['#22141a','#772b3a','#c65042','#6d2032','#39131d']
  ]
  glazes.forEach((colors,i)=>{
    const x=512+i*128
    wash(x,512,128,512,colors)
    for(const u of [10,47,52,89,110])rect('#fffae350',x+u,563,u===47?4:1,395)
    if(i===2){
      for(let n=0;n<8;n++){
        for(let j=0;j<5;j++)oval('#244c87',x+7+n*16+4*sin(j*1.257),760+30*cos(j*1.257),2,19)
      }
    }else{
      rect('#582d12',x+46,719,36,122)
      rect('#e2bd7e',x+47,725,34,110)
      oval('#9c4025',x+64,761,4,18)
      for(let j=0;j<3;j++)rect(ink,x+53,791+j*10,22,5)
    }
    for(const y of [562,643,912,963]){
      rect(i===2?'#2b5682':'#70431d',x,y,128,17)
      rect(i===2?'#284f83':gold,x,y,128,7)
    }
    wash(x,512,128,47,['#6a3918','#d78f41','#f4d192','#83501f'])
    wash(x,978,128,46,['#00000000','#160f0d99'],true)
  })
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=4
  return new T.MeshPhongMaterial({map,shininess:32,specular:0x382b1f})
}

export function buildFittings(k){
  let seed=81
  function random(){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    return seed/4294967296
  }
  const painted=paintedDetails(random)
  const walnut='wood',trim='darkwood',edge='oak',gold='brass'
  function crop(g,x,y,w,h){
    const uv=g.attributes.uv
    for(let i=0;i<uv.count;i++)uv.setXY(i,(x+uv.getX(i)*w)/1024,1-(y+(1-uv.getY(i))*h)/1024)
    return g
  }
  // Coordinates on each cabinet run left to right, with +z out into the room.
  function joinery(cx,cz,angle){
    const u=cos(angle),v=sin(angle)
    const X=(x,z)=>cx+x*u+z*v,Z=(x,z)=>cz+z*u-x*v
    const box=(m,x,y,z,w,h,d)=>k.box(m,X(x,z),y,Z(x,z),w,h,d,angle)
    const face=(g,x,y,z)=>k.mesh(painted,g,X(x,z),y,Z(x,z),0,angle)
    function bank(x,y,z,w,h){
      box(walnut,x,y,z-.052,w,h,.10)
      face(crop(new T.PlaneGeometry(w,h),1,1,509,510),x,y,z)
    }
    function volumes(x,y,z,w,h){
      box(trim,x,y+h/2,z-.1,w,h,.192)
      face(crop(new T.PlaneGeometry(w,h),1,513,510,510),x,y+h/2,z)
    }
    function jar(x,y,z,r,h,glaze,detail=8){
      // Shoulders, collar and stopper all share one continuous turned profile.
      const lip=glaze===2?.76:.37
      const profile=[[.89,0],[1,.09],[1,.62],[lip,.76],[lip,.88],[lip*1.2,.9],[lip,1],[0,1]]
      const g=new T.LatheGeometry(profile.map(([a,b])=>new T.Vector2(a*r,b*h)),detail,-PI)
      const uv=g.attributes.uv
      for(let i=0;i<uv.count;i++)uv.setY(i,profile[i%profile.length][1])
      face(crop(g,514+128*glaze,513,124,510),x,y,z)
    }
    return {box,bank,volumes,jar,X,Z}
  }

  // Tall built-in cases. The central pair leaves room for the workbench.
  let bay=0
  function shelves(cx,cz,angle,width,count,desk=false){
    const {box,bank,jar,volumes,X,Z}=joinery(cx,cz,angle)
    box(0x371d13,0,1.87,.022,width,3.74,.044)
    for(const [y,h,d] of [[.08,.16,.4],[.2,.08,.38],[3.73,.14,.37],[3.84,.09,.41],[3.905,.04,.43]]){
      box(y===3.84?edge:trim,0,y,d/2,width,h,d)
    }
    const span=width/count
    for(let i=0;i<=count;i++){
      const x=span*(i-count/2)+(i===0?.05:i===count?-.05:0)
      box(walnut,x,1.94,.19,.1,3.55,.34)
      box(edge,x,1.94,.374,.051,3.49,.031)
      for(const y of [.31,3.54])box(trim,x,y,.215,.14,.19,.40)
    }
    for(let i=0;i<count;i++,bay++){
      const x=span*(i+.5-count/2),w=span-.14
      if(!desk)bank(x,.7,.37,w,.93)
      else bank(x,1.41,.165,w,.83)
      for(let row=desk?1:0;row<4;row++){
        const y=1.24+row*.62
        box(walnut,x,y-.046,.187,w+.08,.09,.36)
        box(edge,x,y-.025,.372,w+.075,.026,.022)
        const pattern=(bay*3+row*7)%11
        if(pattern===3||pattern===9){
          bank(x,y+.268,.337,w,.538)
        }else if(pattern===0||pattern===5){
          volumes(x-w*.19,y,.325,w*.62,.49)
          jar(x+w*.31,y,.20,.126,.407,2)
        }else{
          const n=pattern%3===1?4:3
          for(let j=0;j<n;j++){
            const p=x+(.5+j-n/2)*w/n
            const r=(.10+random()*.044)*(n===4?.89:1)
            const h=.27+random()*.24
            const depth=.197+random()*.035
            if(bay%4===1&&row===1&&j===1)k.candle(X(p,depth),y,Z(p,depth),.24)
            else jar(p,y,depth,r,h,pattern===4?2:(bay+j+row*2)%4)
          }
        }
      }
    }
  }
  shelves(-4.5,-3.43,PI/2,3.14,2)
  shelves(-4.5,-.12,PI/2,3.48,2,true)
  shelves(-4.5,3.31,PI/2,3.38,2)
  shelves(4.5,-3.25,-PI/2,3.5,2)
  shelves(-.875,5,PI,6.25,4)

  function folio(x,y,z,angle,w){
    const h=w*.69
    k.shadow(x,y,z,1.4*w,1.35*h)
    k.box(0x632c20,x,y+.013,z,w+.026,.026,h+.026,angle)
    for(const side of [-1,1]){
      const u=side*w*.25
      const px=x+u*cos(angle),pz=z-u*sin(angle)
      k.box('paper',px,y+.051,pz,w*.49,.05,h,angle,0,side*.045)
      const g=crop(new T.PlaneGeometry(w*.49,h),side<0?514:770,2,252,508)
      g.rotateX(-PI/2).rotateZ(side*.045).rotateY(angle)
      k.mesh(painted,g,px,y+.077,pz)
    }
  }
  function turned(material,x,y,z,profile,segments=12){
    const g=new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r,h)),segments)
    k.mesh(material,g,x,y,z)
  }
  function taper(x,y,z,h){
    k.shadow(x,y,z,.25,.25)
    turned(gold,x,y,z,[[.087,0],[.082,.022],[.034,.048],[.019,.123],[.057,.141],[.052,.156],[0,.156]],10)
    k.candle(x,y+.155,z,h)
  }

  function counter(){
    const cx=-.44,cz=-3.35
    const {box,jar}=joinery(cx,cz,0)
    k.shadow(cx,0,cz,4.65,1.47)
    box(trim,0,.486,0,3.46,.968,.711)
    for(const [y,w,h,d,m] of [[.078,3.6,.156,.817,trim],[.174,3.56,.056,.79,edge],[.85,3.57,.055,.79,edge],
      [.921,3.61,.09,.82,walnut],[.978,3.65,.026,.857,gold],[1.023,3.72,.072,.90,walnut]]){
      box(m,0,y,0,w,h,d)
    }
    for(const x of [-1.64,-.62,.62,1.64]){
      box(walnut,x,.512,.372,.142,.644,.081)
      box(edge,x,.512,.415,.067,.573,.018)
      for(const y of [.224,.795])box(trim,x,y,.392,.174,.084,.095)
    }
    for(const x of [-1.13,0,1.13]){
      const w=x===0?1.01:.797
      box(walnut,x,.513,.357,w,.54,.045)
      for(const side of [-1,1]){
        box(edge,x,.513+.222*side,.386,w-.081,.036,.036)
        box(edge,x+side*(w/2-.062),.513,.386,.04,.419,.036)
      }
      box(trim,x,.513,.381,w-.209,.368,.039)
      box(walnut,x,.513,.397,w-.245,.329,.034)
      k.box(gold,cx+x,.513,cz+.42,.078,.078,.017,0,0,PI/4)
    }
    const y=1.059
    const bellX=cx+.02,bellZ=cz+.151
    k.shadow(bellX,y,bellZ,.51,.51)
    k.cyl(trim,bellX,y+.02,bellZ,.146,.15,.04,24)
    turned(gold,bellX,y+.032,bellZ,[[.151,0],[.151,.016],[.119,.026],[.115,.076],[.092,.117],[.06,.14],[.015,.15],[.015,.192],[.036,.198],[.03,.218],[0,.224]],20)
    folio(cx+.87,y,cz+.058,-.13,.62)
    for(const [x,z,count] of [[.343,.252,1],[.423,.188,3],[.497,.242,1],[.332,.145,2]]){
      for(let i=0;i<count;i++)k.cyl(gold,cx+x+.003*i,y+.006+.012*i,cz+z,.036,.036,.012,10)
    }
    for(const [x,z,r,h,i] of [[-1.16,-.114,.104,.359,1],[-1.37,.139,.113,.256,2],[-.97,.128,.073,.192,0],[1.27,-.166,.094,.23,0]]){
      k.shadow(cx+x,y,cz+z,r*3.1,r*3.1)
      jar(x,y,z,r,h,i,14)
    }
    for(const side of [-1,1]){
      taper(cx+side*1.56,y,cz-.146,.346)
      taper(cx+side*1.68,y,cz+.021,.183)
    }
  }

  function balance(x,y,z){
    k.shadow(x,y,z,.53,.37)
    turned(gold,x,y,z,[[.146,0],[.13,.036],[.049,.058],[.03,.121],[.014,.144],[.014,.66],[.034,.678],[.018,.712],[0,.735]],12)
    k.rod(gold,x,y+.637,z-.34,x,y+.637,z+.34,.012)
    for(const side of [-1,1]){
      const p=z+side*.321
      turned(gold,x,y+.22,p,[[0,0],[.071,0],[.118,.043],[.129,.064],[.114,.064],[.066,.02],[0,.02]],12)
      for(let i=0;i<3;i++){
        const a=i*PI*2/3
        k.rod(gold,x,y+.64,p,x+.12*cos(a),y+.283,p+.12*sin(a),.004,4)
      }
    }
  }

  function bench(){
    const {box,bank,jar}=joinery(-4.05,-.12,PI/2)
    k.shadow(-3.59,0,-.12,1.8,4.23)
    for(const x of [-1.313,1.313]){
      box(trim,x,.423,.47,.727,.835,.88)
      box(walnut,x,.082,.479,.758,.149,.917)
      bank(x,.491,.934,.636,.656)
      for(const side of [-1,1]){
        const z=-.12-x+side*.351
        turned(trim,-3.148,0,z,[[.061,0],[.067,.072],[.043,.126],[.056,.169],[.032,.277],[.055,.467],[.066,.522],[.036,.592],[.067,.672],[.067,.841]],10)
        k.cyl(gold,-3.148,.654,z,.063,.059,.026,10)
      }
    }
    box(walnut,0,.738,.456,2.06,.173,.89)
    for(const x of [-.575,0,.575]){
      box(edge,x,.736,.922,.549,.144,.041)
      k.rod(gold,-3.12,.736,-.12-x,-3.065,.736,-.12-x,.027,10)
    }
    box(trim,0,.843,.441,3.40,.065,1.06)
    box(gold,0,.875,.441,3.42,.012,1.073)
    box(walnut,0,.922,.44,3.48,.084,1.14)
    const y=.964
    const dx=-3.427,dz=.311
    k.shadow(dx,y,dz,.967,.967)
    k.cyl(gold,dx,y+.023,dz,.325,.34,.046,44)
    const inlay=new T.TextureLoader().load(artwork('dial'))
    inlay.colorSpace=T.SRGBColorSpace
    inlay.anisotropy=4
    const mat=new T.MeshLambertMaterial({map:inlay,alphaTest:.25})
    k.mesh(mat,new T.CircleGeometry(.321,44),dx,y+.047,dz,-PI/2)
    k.cyl(gold,dx,y+.055,dz,.027,.04,.021,12)
    folio(-3.427,y,-.531,PI/2-.09,.722)
    balance(-3.75,y,-1.381)
    for(let i=0;i<3;i++){
      const z=.628-i*.284
      k.shadow(-3.906,y,z,.36,.36)
      jar(-.12-z,y,.144,.127,.471,[3,1,0][i],16)
    }
    taper(-3.778,y,1.241,.346)
    taper(-3.572,y,1.34,.223)
    k.light(-3.53,1.533,1.123,0xffae58,1.14,2.38)
    for(const [x,z,r,h,i] of [[-3.791,-.525,.063,.198,2],[-3.916,-.716,.076,.303,1],[-3.419,.989,.073,.21,0]]){
      k.shadow(x,y,z,r*3.2,r*3.2)
      jar(-.12-z,y,4.05+x,r,h,i,12)
    }
    const mx=-3.29,mz=-1.303
    k.shadow(mx,y,mz,.43,.43)
    turned('copper',mx,y,mz,[[.092,0],[.076,.05],[.104,.073],[.143,.186],[.144,.203],[.123,.20],[.072,.081],[0,.064]],16)
    k.rod('stone',mx,y+.097,mz,mx-.107,y+.314,mz-.137,.03,10)
  }
  counter()
  bench()
}

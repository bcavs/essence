import * as T from './vendor/three.module.js'
import {Workshop,loadMaps} from './workshop.js'
import {play} from './atelier.js'
import {illustrate} from './illustrated.js'
import {isApp,signal} from './platform.js'

function openBench(){
  let canvas=document.getElementById('world')
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
  let renderer
  try{
    const context=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power'})
    if(context){
      renderer=new T.WebGLRenderer({canvas,context,alpha:true,antialias:true})
      renderer.setClearColor(0,0)
      renderer.shadowMap.enabled=true
      renderer.shadowMap.type=T.PCFSoftShadowMap
    }
  }catch(err){
    console.warn('Using the illustrated bench',err)
    const replacement=canvas.cloneNode(false)
    canvas.replaceWith(replacement)
    canvas=replacement
    renderer=null
  }
  const maps=renderer?loadMaps():[new T.Texture(),new T.Texture()]
  const world=new Workshop(maps,reduced)
  play(world,renderer||illustrate(world,canvas))
  signal('ready')
}

try{openBench()}catch(err){
  console.error('Unable to start workbench',err)
  if(isApp())signal('failed')
  else location.replace('./classic.html')
}

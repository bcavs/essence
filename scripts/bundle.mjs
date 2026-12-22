import {build} from 'esbuild'
import {readFile,writeFile,mkdir,copyFile,readdir} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'

process.chdir(fileURLToPath(new URL('..',import.meta.url)))
const dest='Essence/Game'
await mkdir(dest+'/Notices',{recursive:true})
const text=name=>readFile('web/'+name,'utf8')
const dataURL=async(path,type)=>'data:'+type+';base64,'+await readFile('web/'+path,'base64')
const assets={}
for(const file of (await readdir('web/art')).sort()){
  if(file.endsWith('.webp')&&file!=='desk.webp'){
    assets[file.slice(0,-5)]=await dataURL('art/'+file,'image/webp')
  }
}

// CSS and Three.js share the same artwork. Only include a given image once.
let css=(await Promise.all(['style.css','atelier.css','storage.css','shop.css','explore.css'].map(text))).join('\n')
css=css.replaceAll('url(art/desk.webp)','none')
for(const match of css.matchAll(/url\(fonts\/([\w-]+\.woff2)\)/g)){
  css=css.replace(match[0],'url('+await dataURL('fonts/'+match[1],'font/woff2')+')')
}
css=css.replace(/url\(art\/([\w-]+)\.webp\)/g,(_,id)=>{
  if(!assets[id])throw new Error('Missing image '+id)
  return 'var(--art-'+id+')'
})
const vars=[...new Set(css.match(/--art-[\w-]+/g))].map(v=>v.slice(6))
const banner='const ESSENCE_ASSETS='+JSON.stringify(assets)+';\n'+
  JSON.stringify(vars)+'.forEach(id=>document.documentElement.style.setProperty("--art-"+id,"url("+ESSENCE_ASSETS[id]+")"));'
const result=await build({entryPoints:['web/start.js'],bundle:true,format:'iife',
  target:'safari16',minify:true,write:false,banner:{js:banner}})
const script=result.outputFiles[0].text.replace(/<\/script/gi,'<\\/script')
const csp="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; font-src data:; base-uri 'none'; form-action 'none'"
const html=(await text('index.html'))
  .replace(/<link [^>]*>\s*/g,'')
  .replace(/<script type="module".*?<\/script>/,()=>`<meta http-equiv="Content-Security-Policy" content="${csp}">\n<style>${css}</style>`)
  .replace('</body>',()=>`<script>${script}</script>\n</body>`)
await writeFile(dest+'/index.html',html)
for(const file of ['vendor/THREE-LICENSE.txt','fonts/cinzel-LICENSE.txt','fonts/eb-garamond-LICENSE.txt']){
  await copyFile('web/'+file,dest+'/Notices/'+file.split('/').pop())
}
console.log('Bundled offline game ('+Buffer.byteLength(html)+' bytes).')

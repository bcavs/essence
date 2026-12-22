import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile,readdir} from 'node:fs/promises'
import {Script} from 'node:vm'
import {SAVE, fresh, transfer, TANK, validate, place} from '../web/stock.js'
import {signal,readProgress,writeProgress,isApp} from '../web/platform.js'

test('one native save restores all copies, tanks and the journal without browser storage',t=>{
  const messages=[]
  globalThis.webkit={messageHandlers:{essence:{postMessage:m=>messages.push(m)}}}
  t.after(()=>{delete globalThis.webkit;delete globalThis.essenceRestore})
  assert.equal(isApp(),true)
  assert.equal(readProgress(),null)
  const workshop=fresh(),journal={found:{Orbit:35},muted:true}
  transfer(workshop,1,TANK,2,100)
  transfer(workshop,TANK,3,2,35)
  place(workshop,6)
  writeProgress(SAVE,workshop,journal)
  assert.equal(messages.length,1)
  assert.equal(messages[0].event,'save')
  globalThis.essenceRestore=Buffer.from(messages[0].json).toString('base64')
  assert.deepEqual(readProgress(),{workshop,journal})
  assert.ok(validate(readProgress().workshop))
  for(const event of ['ready','drawer','transfer','discovery']){
    signal(event)
    assert.deepEqual(messages.at(-1),{event})
  }
})

test('offline document embeds its script, CSS, fonts and textures',async()=>{
  const html=await readFile(new URL('../Essence/Game/index.html',import.meta.url),'utf8')
  assert.match(html,/default-src 'none'/)
  const art=(await readdir(new URL('../web/art/',import.meta.url))).filter(n=>n.endsWith('.webp')&&n!=='desk.webp')
  assert.equal((html.match(/data:image\/webp;base64,/g)||[]).length,art.length)
  assert.equal((html.match(/data:font\/woff2;base64,/g)||[]).length,3)
  assert.doesNotMatch(html,/<link\b|<script[^>]*\bsrc=/i)
  const script=html.match(/<script>([\s\S]+?)<\/script>/)[1]
  new Script(script)
  assert.ok(html.indexOf('<script>') > html.lastIndexOf('</dialog>'))
})

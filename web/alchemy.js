// Each pair is native to the corresponding object in the tray.
export const items = ['Candle','Stone','Flower','Feather','Ice']
export const essences = [
  ['Light','#ffdc70','#c48015','<circle cx="16" cy="16" r="6" fill="#fff8ce"/><path d="M16 2v4m0 20v4M2 16h4m20 0h4M6 6l3 3m14 14 3 3M6 26l3-3M23 9l3-3" stroke-width="2.1"/>'],
  ['Heat','#ff8642','#ba310f','<path fill="#ff8b3c" d="M12 3c5 12-8 10-6 20C1 15 14 12 12 3Zm0 0c2 8-8 13-5 21 4 10 22 5 18-7-.2-2-1-4-3-6 1 5-2 6-2 6 1-8-4-12-8-14Z"/><path fill="#ffe5a3" stroke="none" d="M16 15q-1 4-4 7-4 7 4 7c7 0 5-7 3-8q0 2-1 2 1-5-2-8"/>'],
  ['Weight','#e5b074','#955426','<circle cx="16" cy="7" r="4"/><path d="M9 11h14l6 16H3ZM16 14v9m-4-4 4 4 4-4"/>'],
  ['Hardness','#c5d6ff','#616f89','<path d="M3 12l6-7h14l6 7-13 16ZM3 12h26m-18 0 5-7 5 7-5 16Z"/>'],
  ['Colour','#ff8e9d','#bd2454','<path d="M16 3S6 15 6 19a10 10 0 0 0 20 0C26 15 16 3 16 3ZM10 19q0 5 5 6"/><path d="M23 6q4 1 5 6"/>'],
  ['Fragrance','#e7aaff','#86279e','<path d="M5 27Q24 22 12 17T13 5M13 29Q33 20 21 13T23 3M4 20q4-2 0-6"/>'],
  ['Lightness','#89ffe4','#158975','<path d="M3 14h17a5 5 0 1 0-5-5M5 19h19a4 4 0 1 1-4 4m-17 0h8a3 3 0 1 1-3 3"/>'],
  ['Softness','#ffcaf2','#ac558b','<path d="M8 24a6 6 0 0 1-1-12 8 8 0 0 1 16-1 7 7 0 0 1 0 13h-3m-12 0q13 2 9-7-3-5-6 0"/>'],
  ['Cold','#84deff','#177dd2','<path d="M16 2v28M4 9l24 14M4 23 28 9M12 5l4 4 4-4m-8 22 4-4 4 4M4 14l6-1-2-6m16 18-2-6 6-1M4 18l6 1-2 6M24 7l-2 6 6 1"/>'],
  ['Clarity','#b6fff9','#439cbb','<path d="M2 16Q16-3 30 16 16 35 2 16Z"/><circle cx="16" cy="16" r="6"/><path d="m16 12 1 3 3 1-3 1-1 3-1-3-3-1 3-1Z" fill="currentColor"/>']
].map(([name,color,shade,icon],id)=>({name,color,shade,icon,id}))

// A discovery requires the newest transfer, and either a native or previously infused partner.
export const recipes = [
  [0,8,'Moonlight','#a3d8ff','Cold light cast in silver.','Try drawing light into something frozen.'],
  [1,8,'Steam','#dbffff','A warm mist curls into the air.','Bring summer to the heart of winter.'],
  [2,6,'Orbit','#ceaaff','Weight and lift find a delicate balance.','What if the heaviest thing could float?'],
  [1,3,'Magma','#ff7133','Molten gold glows beneath the surface.','Heat can soften even the hardest stone.'],
  [0,4,'Prism','#ffb3ed','Light splits into a shower of colours.','What gives a rainbow its glow?'],
  [5,7,'Lullaby','#f8bce3','A soft, sleepy perfume settles over the bench.','A pillow with the scent of a garden.'],
  [4,8,'Frostbloom','#a2f9ff','Tiny petals of ice catch the light.','Give frost the colour of a petal.'],
  [0,6,'Wisp','#aaffe3','A weightless spark dances in the air.','A little sunlight wants to fly.'],
  [3,9,'Diamond','#e4fcff','A clear, unbreakable gleam.','Find something both clear and hard.'],
  [5,1,'Incense','#ffa379','Flecks of scented smoke drift upward.','Warm a fragrant blossom.']
].map(([a,b,name,color,description,hint])=>({a,b,name,color,description,hint}))

export function reaction(target, layers) {
  if (!layers.length) return null
  const latest = layers.at(-1).id
  const partner = id => target === Math.floor(id / 2) || layers.some(layer=>layer.id===id)
  return recipes.find(r=>(r.a===latest && partner(r.b)) || (r.b===latest && partner(r.a)))
}

export function infuse(target, layers, id, power) {
  const next = [...layers.filter(layer=>layer.id!==id), {id,power}].slice(-2)
  return {layers:next, discovery:reaction(target,next)}
}

// Credit actual travel around the disc. Crossing the centre or taking the
// shortest path to the shelf cannot charge a draw. Both directions work.
export function trace(state, x, y, radius) {
  const d = Math.hypot(x,y) / radius
  if (d < .22 || d > 1.16) {
    state.angle = null
    state.path = null
    state.travel = 0
    return
  }
  // On a 3D bench, straight diagonal pulls can sweep a wide angle across
  // the dial. Compare travelled length to the chord to distinguish a curve.
  if (!state.path) state.path={startX:x,startY:y,x,y,length:0}
  const path=state.path
  path.length+=Math.hypot(x-path.x,y-path.y)
  path.x=x;path.y=y
  const curved=path.length>Math.hypot(x-path.startX,y-path.startY)*1.075
  const angle = Math.atan2(y,x)
  if (state.angle !== null) {
    const delta = angle - state.angle
    const change = Math.atan2(Math.sin(delta),Math.cos(delta))
    if (Math.abs(change) < 1.5) {
      state.travel += change
      const turn = Math.abs(state.travel)
      // A third-turn lead-in filters out straight pulls from the side handles.
      const charge = Math.min(1,Math.max(0,(turn - Math.PI * .67)/(Math.PI * 2.2)))
      if (curved) state.charge = Math.max(state.charge,state.initial + (1-state.initial)*charge)
    }
  }
  state.angle = angle
}

export const strength = charge => Math.round(35 + 65 * charge)

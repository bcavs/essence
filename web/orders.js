import {normalizeGarden} from './cultivation.js'
import {kind,placed,focus,units,fresh} from './stock.js'

export const patrons=[
  ['Mara','Ferry keeper'],
  ['Pip','Hill courier'],
  ['Sorrel','Gardener'],
  ['Ivo','Glassblower']
]

// Each requirement is a closed interval [essence, minimum, maximum].
// A customer pays for the imprint in their wax, so the original stays intact.
const atLeast=(id,min=35)=>[id,min,100]
const atMost=(id,max)=>[id,0,max]
const requests=[
  [
    ['Night crossing',4,[atLeast(0),atLeast(8)],8,[0,70],
      'My ferry runs after dark. Could you make a piece of ice shine without melting it?',
      'Tap a candle, then Light. Tap the ice to give it 35 Light. Leave its Cold intact.',
      'The little lights go all the way down the river now.'],
    ['Steady quill',3,[atLeast(2),atLeast(6)],8,[2,70],
      'The wind steals my quills on the ridge. I need a feather with some weight to it.',
      'Draw Weight from a stone into a feather. It needs some Lightness left too.',
      'I can finally write on horseback!'],
    ['Pillow bloom',2,[atLeast(7),atLeast(5)],8,[7,70],
      'My nephew won’t sleep. I want a flower as soft as down, with its scent still strong.',
      'Put Softness from a feather into a fragrant flower.',
      'He nodded off before the end of the first verse.'],
    ['Pocket furnace',1,[atLeast(1,60),atLeast(3)],10,[1,90],
      'The forge takes hours to light. Can a hard stone hold enough heat to start it?',
      'Circle the dial while drawing Heat from a candle, or transfer Heat twice to the same stone.',
      'The apprentices can sleep an extra hour.']
  ],[
    ['Buoyant anchor',1,[atMost(2,15),atLeast(3,70)],11,[2,0,'low'],
      'That light you made is still shining. Now I need a hard anchor stone I can lift with one finger.',
      'Drain Weight from a stone into a tank, leaving its Hardness. A full draw makes it float.',
      'I hauled it aboard with my little finger.'],
    ['Foxfire',0,[atLeast(6,60),atMost(1,30)],11,[6,90],
      'I need a candle that floats beside me without setting my satchel alight.',
      'Pull most of the Heat out of a candle. Infuse it with Lightness from a feather.',
      'Both hands free for the reins at last.'],
    ['Winter rose',4,[atLeast(4,60),atLeast(8,60)],11,[4,95],
      'The frost took my roses. Could you press their colour into ice for my winter beds?',
      'Infuse a cold block of ice with two quick pulls of Colour from a flower.',
      'A garden that blooms in snow. Who would have thought?'],
    ['Clear as a bell',1,[atLeast(9,70),atLeast(3,80)],12,[9,100],
      'I’m cutting a lens for the lighthouse. Find me a stone as clear as ice, still hard enough to polish.',
      'Keep the stone hard. Pour Clarity from ice into it.',
      'The keeper spotted his own cottage across the bay.']
  ],[
    ['Harbour mist',3,[atLeast(8,50),atLeast(1,50)],15,[1,85],
      'For the solstice I want a feather that spills mist when I wave it. I hear hot and cold will do it.',
      'Give the same feather Cold from ice and Heat from a candle. Draw out old infusions if needed.',
      'We sailed through our own cloud at sunrise.'],
    ['Quiet letters',3,[[2,25,45],atLeast(5,50)],15,[5,85],
      'My sweetheart would know the scent of home. Put it in a quill with just a little heft.',
      'One quick pull of Weight and two of Fragrance on a fresh feather will do it.',
      'She knew who sent it before she read a word.'],
    ['The glass garden',2,[atLeast(9,60),atLeast(0,60),atMost(4,30)],17,[4,0,'low'],
      'I’ve planted a moon garden. I need a pale flower, clear as glass, that glows after sunset.',
      'Drain the Colour, then give the same flower Clarity from ice and Light from a candle.',
      'The moths are already finding their way.'],
    ['A gentler flame',0,[[1,20,40],atLeast(5,70),atLeast(7,35)],17,[5,100],
      'I need a barely warm candle that smells of flowers and feels like velvet. It’s a wedding gift.',
      'Draw Heat out twice to leave 30. Add Fragrance and Softness to that candle.',
      'They’ve asked me to make a pair. I told them who to visit.']
  ]
]
export const prices={valve:8,tank:26}
export const newShop=()=>({day:1,served:[],visitor:0,coins:0,valve:false,dose:0,seen:false})
export function shopState(data){
  const d=newShop()
  if(!data||!Number.isSafeInteger(data.day)||data.day<1||
     !Number.isSafeInteger(data.coins)||data.coins<0)return d
  const client=i=>Number.isInteger(i)&&i>=0&&i<patrons.length
  if(!client(data.visitor)||!Array.isArray(data.served)||!data.served.every(client)||
      new Set(data.served).size!==data.served.length||data.served.includes(data.visitor))return d
  const valve=data.valve===true
  return {day:data.day,served:[...data.served],visitor:data.visitor,coins:data.coins,
          valve,dose:valve&&[10,35].includes(data.dose)?data.dose:0,seen:data.seen===true}
}

export function order(s){
  const {day,visitor}=s.shop
  const [title,kind,base,pay,bonus,story,hint,thanks]=requests[(day-1)%requests.length][visitor]
  // Repeat visitors ask for stronger versions after the first twelve charms.
  const extra=Math.min(20,Math.floor((day-1)/requests.length)*10)
  const needs=base.map(([id,min,max])=>[id,max===100?Math.min(100,min+extra):min,max])
  return {key:day+'-'+visitor,visitor,title,kind,needs,reward:pay+extra/5,bonus,story,hint,thanks,extra}
}
export function visit(s,direction=1){
  const shop=s.shop
  do{
    shop.visitor=(shop.visitor+(direction<0?3:1))%4
  }while(shop.served.includes(shop.visitor))
  return order(s)
}

export function assess(s){
  const {kind:target,needs,bonus}=order(s)
  const options=placed(s).filter(i=>kind(i)===target).map(item=>{
    const levels=needs.map(([id])=>units(s,item,id))
    const passed=needs.map(([,min,max],i)=>levels[i]>=min&&levels[i]<=max)
    const ready=passed.every(Boolean)
    const [id,wanted,low]=bonus,actual=units(s,item,id)
    const tip=ready&&(low?actual<=wanted:actual>=wanted)?3:0
    const distance=needs.reduce((n,[,min,max],i)=>n+Math.max(min-levels[i],levels[i]-max,0),0)
    return {item,ready,levels,passed,tip,distance}
  })
  // Never mix properties from different copies. Prefer the best matching
  // example, breaking ties in favour of the one on the dial.
  options.sort((a,b)=>b.tip-a.tip||a.distance-b.distance||
    Number(b.item===focus(s))-Number(a.item===focus(s)))
  return options[0]||{ready:false,item:-1,levels:[],passed:[],tip:0}
}

export function serve(s,key){
  const request=order(s),match=assess(s),shop=s.shop
  if(request.key!==key||!match.ready)return null
  const earned=request.reward+match.tip
  shop.coins+=earned
  shop.served.push(shop.visitor)
  const endOfDay=shop.served.length===patrons.length
  if(endOfDay){
    shop.day++
    shop.served=[]
    shop.visitor=0
  }else visit(s)
  return {...request,item:match.item,tip:match.tip,earned,endOfDay}
}

export function buy(s,id){
  const cost=prices[id],shop=s.shop
  if(!Object.hasOwn(prices,id)||shop.coins<cost)return false
  if(id==='valve'&&!shop.valve)shop.valve=true
  else if(id==='tank'&&s.tanks.length===3)s.tanks.push(null)
  else return false
  shop.coins-=cost
  return true
}
export const pourLimit=s=>s.shop?.valve&&[10,35].includes(s.shop.dose)?s.shop.dose:100

export function restock(s){
  const stock=fresh()
  stock.shop=shopState(s.shop)
  if(s.garden)stock.garden=normalizeGarden(s.garden)
  if(s.walker)stock.walker=s.walker
  if(s.tanks.length===4)stock.tanks.push(null)
  return stock
}

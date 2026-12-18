import test from 'node:test'
import assert from 'node:assert/strict'
import {newShop, shopState, order, assess, serve, visit, buy, pourLimit, restock} from '../web/orders.js'
import {fresh, place, stow, transfer, units, validate, TANK} from '../web/stock.js'

const openShop = () => ({...fresh(), shop:newShop()})
const roundTrip = s => JSON.parse(JSON.stringify(s))

function move(s, from, to, id, amount) {
  const result = transfer(s, from, to, id, amount)
  assert.equal(result.amount, amount, result.error)
  assert.ok(validate(roundTrip(s)))
}

function refuse(s, key = order(s).key) {
  const before = structuredClone(s)
  assert.equal(serve(s, key), null)
  assert.deepEqual(s, before)
}

test('a saved 0.3 workshop can open the shop with its existing infusions', () => {
  const old = fresh()
  delete old.shop
  assert.equal(old.version, 3)
  move(old, 0, 4, 0, 35)
  const s = roundTrip(old)
  s.shop = shopState(s.shop)
  assert.deepEqual(s.shop, newShop())
  assert.equal(s.shop.day, 1)
  assert.equal(s.shop.coins, 0)
  assert.deepEqual(s.shop.served, [])
  assert.equal(order(s).visitor, 0)
  assert.equal(assess(s).item, 4)
  assert.equal(serve(s, order(s).key).earned, 8)
  assert.equal(s.shop.coins, 8)
  assert.deepEqual(s.shop.served, [0])
  assert.equal(order(s).visitor, 1)
  assert.ok(validate(roundTrip(s)))
})

test('Light and Cold must both reach 35 on the same Ice at delivery', () => {
  const s = openShop()
  move(s, 0, 1, 0, 35)
  move(s, 4, 1, 8, 35) // Moonlight on Stone
  assert.equal(assess(s).ready, false)
  refuse(s)
  move(s, 0, 4, 0, 34)
  refuse(s)
  move(s, 0, 4, 0, 1)
  assert.equal(assess(s).ready, true)
  move(s, 4, TANK, 8, 31)
  refuse(s)
  move(s, TANK, 4, 8, 1)
  assert.equal(assess(s).tip, 0)
  assert.equal(serve(s, order(s).key).earned, 8)
})

test('the best eligible copy wins the tip even off the dial, never from storage', () => {
  const s = openShop()
  move(s, 0, 4, 0, 35)
  place(s, 9) // Ice II
  stow(s, 2)
  place(s, 5) // Candle II
  move(s, 5, 9, 0, 69)
  assert.equal(assess(s).tip, 0)
  move(s, 5, 9, 0, 1)
  assert.equal(assess(s).item, 9)
  assert.equal(assess(s).tip, 3)
  stow(s, 9)
  assert.equal(assess(s).item, 4)
  assert.equal(assess(s).tip, 0)
  stow(s, 4)
  assert.equal(assess(s).ready, false)
  assert.equal(assess(s).item, -1)
  refuse(s)
  place(s, 9)
  assert.equal(serve(s, order(s).key).earned, 11)
  assert.equal(s.shop.coins, 11)
})

test('bounded orders reject split ingredients and accept both ends of the range', () => {
  const s = openShop()
  s.shop.day = 3
  visit(s, 1) // Quiet letters requires 25–45 Weight and at least 50 Fragrance.
  stow(s, 0)
  place(s, 8)
  move(s, 1, 3, 2, 25)
  move(s, 2, 8, 5, 50)
  refuse(s)
  move(s, 3, 8, 2, 25)
  assert.equal(assess(s).ready, true)
  move(s, 1, 8, 2, 20)
  assert.equal(assess(s).ready, true)
  move(s, 1, 8, 2, 1)
  refuse(s)
})

test('switching customers invalidates a pending delivery and skips paid orders', () => {
  const s = openShop(), first = order(s).key
  move(s, 0, 4, 0, 35)
  move(s, 1, 3, 2, 35)
  refuse(s, 'unknown')
  visit(s, 1)
  assert.equal(order(s).visitor, 1)
  assert.equal(assess(s).ready, true)
  refuse(s, first)
  for (const i of [2, 3, 0]) {
    visit(s, 1)
    assert.equal(order(s).visitor, i)
  }
  assert.equal(serve(s, first).earned, 8)
  refuse(s, first)
  for (const i of [2, 3, 1]) {
    visit(s, 1)
    assert.equal(order(s).visitor, i)
  }
  assert.equal(s.shop.coins, 8)
})

test('old or corrupt shop data cannot grant a valve or trap a visitor in a served queue', () => {
  for (const change of [
    {coins:-1}, {day:0}, {visitor:4}, {served:[1,1]}, {served:[0,1,2,3]}
  ]) {
    assert.deepEqual(shopState({...newShop(), valve:true, ...change}), newShop())
  }
  assert.equal(shopState({...newShop(), dose:35}).dose, 0)
  assert.equal(shopState({...newShop(), valve:true, dose:55}).dose, 0)
})

test('upgrades require enough coins and can only be purchased once', () => {
  const s = openShop()
  assert.equal(pourLimit(s), 100)
  assert.equal(buy(s, 'unknown'), false)
  for (const [upgrade, cost] of [['valve', 8], ['tank', 26]]) {
    s.shop.coins = cost - 1
    const before = structuredClone(s)
    assert.equal(buy(s, upgrade), false)
    assert.deepEqual(s, before)
    s.shop.coins = cost * 2
    assert.equal(buy(s, upgrade), true)
    assert.equal(s.shop.coins, cost)
    assert.equal(buy(s, upgrade), false)
    assert.equal(s.shop.coins, cost)
  }
  assert.equal(s.shop.valve, true)
  assert.equal(s.tanks.length, 4)
  for (const dose of [10, 35, 0]) {
    s.shop.dose = dose
    assert.equal(pourLimit(s), dose || 100)
  }
})

test('the fourth tank persists, transfers and empties on restocking without losing shop progress', () => {
  const s = openShop()
  move(s, 0, 4, 0, 35)
  serve(s, order(s).key)
  assert.equal(buy(s, 'valve'), true)
  s.shop.coins = 29
  assert.equal(buy(s, 'tank'), true)
  s.shop.dose = 10
  move(s, 1, TANK + 3, 2, 70)
  const loaded = roundTrip(s)
  assert.equal(units(loaded, TANK + 3, 2), 70)
  move(loaded, TANK + 3, 3, 2, pourLimit(loaded))
  assert.equal(units(loaded, TANK + 3, 2), 60)
  assert.ok(transfer(loaded, 1, TANK + 4, 3, 10).error)
  const next = restock(loaded)
  assert.notEqual(next, loaded)
  assert.deepEqual(next.tanks, [null, null, null, null])
  assert.deepEqual(next.shop, s.shop)
  assert.deepEqual(next.objects, fresh().objects)
  assert.ok(validate(roundTrip(next)))
})

test('all twelve orders are payable in sequence without restocking or buying upgrades', () => {
  const s = openShop()
  const [candle, stone, flower, feather, ice, spare] = [0, 1, 2, 3, 4, 8]
  const first = order(s).key
  let count = 0, coins = 0
  function deliver(title, expected) {
    const request = order(s)
    assert.equal(request.title, title)
    assert.equal(request.visitor, count % 4)
    assert.equal(assess(s).ready, true, title)
    const result = serve(s, request.key)
    count++
    coins += expected
    assert.equal(result.earned, expected, title)
    assert.equal(result.endOfDay, count % 4 === 0)
    assert.equal(s.shop.coins, coins)
    assert.equal(s.shop.day, 1 + Math.floor(count / 4))
    assert.deepEqual(shopState(roundTrip(s.shop)), s.shop)
    refuse(s, request.key)
  }

  move(s, candle, ice, 0, 35)
  deliver('Night crossing', 8)
  move(s, stone, feather, 2, 35)
  deliver('Steady quill', 8)
  move(s, feather, flower, 7, 35)
  deliver('Pillow bloom', 8)
  move(s, candle, stone, 1, 70)
  deliver('Pocket furnace', 10)

  move(s, stone, TANK, 2, 65)
  deliver('Buoyant anchor', 14)
  move(s, feather, candle, 6, 70)
  deliver('Foxfire', 11)
  move(s, flower, ice, 4, 70)
  deliver('Winter rose', 11)
  move(s, ice, stone, 9, 70)
  deliver('Clear as a bell', 12)

  stow(s, feather)
  place(s, spare)
  move(s, ice, spare, 8, 70)
  move(s, stone, spare, 1, 70)
  deliver('Harbour mist', 15)
  stow(s, spare)
  place(s, feather)
  move(s, flower, feather, 5, 70)
  deliver('Quiet letters', 15)
  move(s, flower, feather, 7, 35)
  move(s, stone, flower, 9, 70)
  move(s, candle, flower, 0, 65)
  deliver('The glass garden', 17)
  move(s, candle, feather, 6, 70)
  move(s, feather, candle, 5, 70)
  move(s, feather, candle, 7, 35)
  deliver('A gentler flame', 17)

  assert.equal(s.shop.day, 4)
  assert.deepEqual(order(s).needs, [[0,45,100],[8,45,100]])
  move(s, flower, ice, 0, 35)
  place(s, spare)
  move(s, spare, ice, 8, 35)
  assert.equal(assess(s).ready, true)
  refuse(s, first)
})

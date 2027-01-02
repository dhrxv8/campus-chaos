// Roof colours read from aerial photography: one per plain block, and roofs that are known by their colour keep it.
import test from 'node:test'
import assert from 'node:assert/strict'
import { geo } from '../client/geo/tempe.js'
import '../client/geo/additions.js'
import { roofColours, upperRoofColours } from '../client/geo/roof-colours.js'
import { massing } from '../client/geo/massing.js'

const ids = new Set(geo.buildings.map((b) => b[0]))
const rgb = (hex) => [hex >> 16, (hex >> 8) & 255, hex & 255]

test('every roof colour belongs to a building in the map and is not a shadow', () => {
  const rows = Object.entries(roofColours)
  assert.ok(rows.length > 1500, rows.length + ' rows')
  for (const [id, hex] of rows) {
    assert.ok(ids.has(Number(id)), 'no building ' + id)
    assert.ok(Math.max(...rgb(hex)) >= 60, id + ' is nearly black')
  }
})

test('a tile roof reads warm and a pale flat roof reads pale', () => {
  const [r, g, b] = rgb(roofColours[543228709]) // Community Christian Church, red tiles
  assert.ok(r > g * 1.15 && r > b * 1.4, `${r},${g},${b}`)
  assert.ok(Math.min(...rgb(roofColours[157628521])) > 170)
})

test('every upper roof with its own colour is a tier that exists', () => {
  for (const [id, own] of Object.entries(upperRoofColours)) {
    const i = geo.buildings.findIndex((b) => b[0] === Number(id))
    for (const tier of Object.keys(own)) assert.ok(massing[i]?.[1]?.[tier], `${id} has no tier ${tier}`)
  }
})

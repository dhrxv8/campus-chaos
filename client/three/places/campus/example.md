# How to add a building

One entry in the area file. All sizes are metres; `M` turns metres into world units (1 unit = 1.6 m).

```js
{
  ids: [28821988], name: 'Business Administration', match: 'matched',
  refs: ['https://commons.wikimedia.org/wiki/File:...'],
  build(k, rows) {
    for (const row of rows[28821988]) k.tower(row, (e, level) => faces(e) === 'S'
      ? [{ h: 4.5, type: 'arcade', in: 3, col: { every: 6, w: 0.6 }, back: { col: 1.5, lines: [0.7] } }, { type: 'open', mat: 'brick', hex: 0xb5694c, bay: 3, win: { w: 1.2, h: 2, sill: 0.8, in: 0.35, cols: 2 } }]
      : [{ mat: 'brick', hex: 0xb5694c }], { storey: 3.9, parapet: { h: 0.9, hex: 0xe6dccb } })
    const s = place('BA'), f = s && k.facing([28821988], s.x, s.y)
    if (f) k.entrance(...f, { name: nameOf('BA'), wide: 5 })
  },
}
```

See the comments in `kit.js`, and Palo Verde and Tooker House in `../halls-north.js`.

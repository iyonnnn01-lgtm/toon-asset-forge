> Motion, effects, overlays, SFX and the 60 fps spec are documented in `motion-effects.md` (it takes precedence).

# storyboard.json

```json
{
 "script": "text (or use --audio and let whisper time it)",
 "set": "yard|park|room|compound|studio",
 "sky": "#93cbe8",
 "night": [[12.0, 15.5]],
 "actors": [ {actor}, ... ],
 "camera": [ {"at": 0, "pos": [x,y,z], "look": [x,y,z], "fov": 38, "move": 1.1}, ... ],
 "overlays": [ {"type":"title","at":"phrase","dur":1.5,"text":"DRONE?","sub":"optional"} ]
}
```
Units are metres, y is up, the hero is 1.75 m tall. `at` = seconds or a spoken phrase (`"a box"`, `"box#2"`). Camera key 0 is the establishing shot; each later key flies there in `move` seconds (default 1.1; 0 = hard cut).

## Actor
`{"type": T, "pos":[x,y,z], "rot": radians, "scale": 1, "hidden": true, "anim": "idle", "keys":[{"at":..,"to":[x,y,z],"rot":..,"scale":..,"anim":"walk","dur":1.0,"show":true}]}`
Types: `person` (shirt, pants, hair, skin, shoe, cap, helmet, plaid, long, backpack), `animal` (kind tiger|dog|cat, cub, color, size), `bench`, `trash`, `basket`, `rug`, `desk`, `hill`, `cascade` (rock waterfall with flowing streaks and foam), `tree`, `bush`, `house`, `building` (sign), `fence`, `table`, `crate` (text, xray, w,h,d), `sofa`, `lamp`, `bars` (cage), `pool`, `rock`, `sign` (text), `arrow` (r, ccw, color - spins), `cross`, `cloud`, `custom` (`parts:[{shape:"box|cyl|sphere|cone|torus|capsule", size:[...], pos, rot, color, tex:"planks|bricks|grass|tiles|stripes|paint"}]`).
Anims: idle, walk, run, wave, cheer, panic, think, point, hold, sit (animals: idle, walk, run, jump, swim, float, yawn, lie, sit, roll).

## Overlays (`at`, `dur`)
`title` (text, sub, y%, size) · `ff` · `pill` (text) · `label` (text) · `badge` (icon, crossed, x%, y%).

## Modular `.js` Assets (`assets`)
Add `"assets": ["prop-atm-cutaway-v1.js", "world-cutaway-room-v1.js"]` at the top level of `storyboard.json` to load `.js` modules from `<storyboard_dir>/assets/` or `runtime/assets/`.
- `kind: "prop"` modules register automatically under `actors[].type` (e.g. `"type": "prop-atm-cutaway-v1"`).
- `kind: "set"` modules register automatically under `"set"` (e.g. `"set": "world-cutaway-room-v1"`, optional `"setOptions": { "wallpaper": "stripes" }`).

Built-in modular `.js` IDs:
- Props: `prop-wood-drone-v1`, `prop-shipping-container-v1`, `prop-atm-cutaway-v1`, `prop-barrel-grill-v1`, `prop-pickup-truck-v1`, `prop-giant-green-hand-v1`, `prop-alien-v1`
- Sets: `world-cutaway-room-v1`, `world-backyard-set-v1`, `world-parking-lot-v1`

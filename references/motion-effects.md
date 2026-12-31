# Motion, effects and output spec (measured from 11 reference Shorts, 2026-12)

## Output spec
| Item | Reference | Engine default |
|---|---|---|
| Frame | 1080x1920 | same |
| Frame rate | 60 fps, every frame unique (nothing animated "on twos") | 60 |
| Video | VP9 in WebM/MKV | H.264 MP4 (uploads everywhere) |
| Audio | 48 kHz stereo, about -19 to -23 LUFS, narration + short SFX, no music bed | AAC 48 kHz stereo, -20 LUFS |
| Caption | 1-2 words, centre y about 68.5 %, x-height about 46 px, pops from ~80 % in ~4 frames | 82 px Poppins 600 |
| Keyword label | Poppins **900**, mostly 60-145 px (small part tags 35-60), ink stroke, soft low shadow, anchored in the world | `tag` / `title`, sizes `s` 55, `m` 100, `l` 140 |

## Camera language (measured on all 11 videos, full length)
- **The camera almost never parks**: it is moving about 78 % of the time. Travels are long (median 1.8 s, some 4-5 s),
  eased, roughly one every 4-5 s, plus a continuous slow push and arc in between. Hard cuts are rare (median 1 per video).
- The engine does this by default: `move` is 80 % of the time to the next key (0.7-2.8 s) and a slow arc alternates
  left / right. Set `move`, `orbit:0` or `move:0` only when you want something else.
- Fewer, longer shots: about one travel every 4-5 s. `qa.py` warns when a new shot starts more often than every 2.6 s.
- Set storyboard `"hero": "actorId"` so the camera turns enough to keep the main character whole.
- Light and colour (median of the references): luma 0.53, saturation 0.41, contrast 0.15, only ~3 % very dark pixels.
  Keep night scenes light (`night` strength 0.3-0.45).
- Go close on the thing being named: a foot, a face, a part. Then pull back for the next problem.
- Camera keys: `{at, pos, look, fov=38, move=auto, ease="sine", push=0.03, orbit=deg_per_s, follow="actorId", blur=0..1}`.
  With `follow`, `pos` and `look` are offsets from that actor. `blur` defocuses what is far from the look point.
  `move:0` is a hard cut. Use `move:0.45` for an urgent whip.
- Portrait framing: at 6 m the frame is only about 2.3 m wide. Keep hero + character within that.

## Actor motion
`actors[]`: `{id, type, pos, rot, scale, anim, face, keys:[...]}`. Key fields:
`at, dur=0.6, ease (sine|cubic|linear|out|in|back|bounce), to, rot, scale, anim, face, show`,
`jump` (arc height in metres, with automatic stretch and landing squash), `spin` (full turns),
`xray` (0..1 opacity: see inside things), `tint` (colour flash for `dur`).
- Person anims: `idle walk run talk point think panic cheer crossArms handsHead lookUp lie crouch reach phone work shiver slap scratch scrub faceCover handsHips footItch confused sit`.
  Pose changes cross-fade over 0.25 s.
- Faces: `neutral happy sad angry shocked sleep`.
- Give every beat a reaction: pose + face + a small move or jump. A character standing still for more than 3 s looks broken.

## Holding, carrying, placing
Put these keys on the **object** actor, not on the person. The person's arms are solved onto the object automatically
(they lean for low tables and crouch for things on the floor) and keep holding while the person walks or turns.
```json
{"id":"lid","type":"prop-pan-lid-v1","pos":[-1.55,0.9,-2.0],"keys":[
  {"at":"turn off","hold":"budi"},
  {"at":"cover the pan","place":[0.25,1.05,-2.2],"dur":0.6,"arc":0.16}]}
```
- `hold`: hands reach (0.3 s), then the object lifts to the carry point (`dur`, default 0.4) and follows the holder.
  Options: `hand` ("right" | "left" for one hand), `carry` [x,y,z] in the holder's local space.
- `place`: the object moves to that world position, the hands let go when it arrives. To pick it up again use a new `hold`.
- The holder must stand within about 0.5 m of the object at `hold` and at `place`, facing it (`rot`).
  Walk them there first; check a side view, because hands cannot reach across a whole room.
- Grip width and height come from the object's size; override with `"grip": {"half": 0.27, "y": 0.05}` on the object.
- Phrases that occur twice in the script need `#2` (`"then#2"`).

## 3D effects: `fx[]` = `{type, at, dur, pos | on:"actorId", offset:[x,y,z], ...}`
| type | use | options |
|---|---|---|
| `fire` `smoke` | burning, exhaust, steam | `size`, smoke: `height color prewarm n` |
| `burst` | explosion / impact | `size`, `shard` colour |
| `dust` | landing, skid | `size n` |
| `sparkle` | success, clean, magic | `radius size color` |
| `rain` `debris` | weather, wind | `n area wind color` |
| `spinArrow` | rotation direction | `radius dir(1/-1) speed tilt color` |
| `forceArrow` | push, pull, airflow | `dir:[x,y,z] length color` |
| `blurDisc` | fast propeller / fan / wheel | `radius speed dir tilt color` |
| `ripple` `beam` | water, spotlight / abduction | `radius color height` |
| `shake` | camera impact | `amp` |
Flat rings (`spinArrow`, `blurDisc`) look like a line from eye level: view from above or set `tilt:0.9`.

Use `until` instead of `dur` whenever something must last until a spoken moment (`"until": "close the lid+0.6"`):
real voiceovers never run at the estimated speed, so fixed seconds drift. This works on `fx`, `overlays` and actor keys.

## 2D overlays: `overlays[]` = `{type, at, dur, ...}`
Position with `x,y` (percent) or anchor to the world with `on:"actorId"` / `world:[x,y,z]` + `offset`.
- `title` / `tag` keyword labels: see **Labels** below.
- `inset {pos, look, fov, w, h, y, title, on}` rounded picture-in-picture close-up of the same world.
- `badge {icon, crossed}`, `icon {icon, size}`, `bubble {icon|text}` thought bubble. Icons:
  `question exclaim heart check cross no star clock sun moon cloud drop bolt house phone food money zzz`.
- `counter {value}` age/day cake, `pill`, `label` (e.g. SLOW MOTION), `ff`, `rec` (viewfinder), `flash`.
- Mood: `night: [[t0, t1]]`.

## Dressing the world
Empty walls read as unfinished: give every set clutter at several heights. `set:"room"` takes
`setOptions:{"window":false}` when you dress the back wall yourself; `prop-kitchen-wall-v1` (tiles, shelf, clock,
utensils, picture) goes at `z=-3.29`.

## Labels (measured from about 40 labels in the reference videos)
```json
{"type":"tag","at":"burrow","dur":1.6,"text":"Burrow","color":"yellow","size":"m","on":"mound","offset":[0,0.8,0]}
```
- **Name the thing being spoken about**: a part, place, device or number. Not slogans or exclamations.
- **Anchor it** to the object (`on` + `offset`, or `world`). It then follows the object and grows as the camera
  approaches. Use unanchored `x,y` only when there is no object to point at. Never centre a big banner by habit.
- **Sparse**: about one label every 6-15 s, on screen 1-2 s, never two at once.
- Size: `s` (55) small part names, `m` (100) normal, `l` (140) the hook or the key term. Width is capped at 860 px.
- Case follows meaning: `UPPERCASE` key terms (`ID TAG`), `lowercase` places and things (`bedroom`, `treadmill`),
  `Title case` proper devices (`Chiller`).
- Colour follows meaning: `yellow` terms, `blue`/`sky` places and devices, `orange`/`red`/`coral` danger, heat or
  process, `cream` neutral.
- Numbers get a conversion line: `{"text":"3+ ft","sub":"1 m"}`.
- Tilt is applied automatically (about 3 degrees); override with `tilt`.

## Flying things, night, story shape
- `"buzz": {"r":0.16,"speed":1.3,"seed":2}` on an actor gives erratic insect flight around its position; keys still move it.
- `night: [[0, "outside", 0.45]]`: start, end (seconds or phrase), strength.
- Worked 35 s example with two areas, a problem-fix-new problem chain and carried objects: `examples/demo_nyamuk.json`.
- Retention shape seen in the references: problem, fix, the fix causes a new problem, repeat, then the real cause.
  Change something every 1-3 s and move the camera to a second area at least once.

## Check before the final render
- `qa.py` also prints `cue order` / `cue overlap`: list each actor's keys in story order; a faster or slower voice
  must not make a later step start before an earlier one.
- Time against the real voice, not the estimate: `python3 scripts/tts_words.py board.json -o vo.wav` (on a copy)
  writes word timings into the board, then run `qa.py` on it.
- `qa.py` lists `dead time` (more than 3 s with nothing new). It only counts authored events, so also look for a
  character who just stands there.
- Move the camera **before** a jump or a fast walk, and remove objects only after the camera has left them.

## Acting (characters perform every sentence)
| line says | pose | add |
|---|---|---|
| hates it, ashamed, scared | `faceCover` | `emote` `anger` |
| itches, hurts, stepped on | `footItch` | camera close on the foot |
| proud, ready, fixed | `handsHips` | face `happy` |
| confused, does not understand | `confused` | `emote` `question` |
| waits, rests, refuses to leave | `sit` (place on a seat) | |
`{"type":"emote","on":"id","icon":"anger|question|exclaim|drop|heart|zzz","at":...,"dur":1.2}` floats above the head.

## Build-up explainers (something is assembled step by step)
- Make ONE asset with named parts and drive it with actor key `state`: `{"at":"legs","state":{"legs":1},"dur":1.2}`.
  The asset implements `root.userData.state = (values, t) => {...}`; parts pop in as their value rises.
  Full example: `runtime/assets/prop-drum-grill-v2.js` + `examples/demo_drum.json` (104 s, real voiceover).
- Camera key `"fit": ["grill","cook"]` pans and pulls back until everything listed is inside the frame
  (`margin`, default 1.08). Use it on group shots; leave it off close-ups.
- Alternate near / far and left / right between neighbouring shots, otherwise travel is too small to feel.
- Person key `"hands": [x,y,z]` puts both hands on a world point (a lid edge); `"hands": null` lets go.
- Work poses with a visible tool: `drill weld saw`, and `push`. Effect `sparks`.
- Clothing: person options `apron`, `cap`, `belt`, `collar`.

## World design (sampled across all 11 videos)
- One compact stage per video, seen from above at three quarters (about 20-35 degrees down), never at eye level.
- Layers behind it: fence or wall, houses, rounded hills, a big flat sun with halo, flat cartoon clouds.
- Textured ground with tufts, pebbles and leaves; a workbench / table / plants so no area is empty.
- A second spot the action moves to (shade, another room) gives the camera a long travel.
- `runtime/assets/world-grill-yard-v1.js` is a worked backyard.

## Transitions and effects (measured)
- Very few hard cuts (about 2 per minute), short darkening for mood, an occasional white flash at the loop point,
  `ff` / rewind icons for time jumps. Travel the camera instead of cutting.
- No music bed. A distinct chime on naming labels is rare (4 % of labels), so labels use a soft pop.

## Character motion (studied at 60 fps)
The engine now does these by itself; write keys as before.
- Pose changes take 0.42 s with a small wind-up and overshoot, and the head follows a beat later.
- A held pose never freezes: breathing, weight shift, small glances.
- A `jump` crouches first, tucks in the air, lands in a deep squat and rises slowly (0.55 s).
- Moving in any pose takes steps (no sliding); longer moves face the way of travel, then turn to the key's `rot`.
- A face changing to `shocked` or `happy` gives a little hop.
- Actions in the references last 0.4-1.2 s and come about 17 times a minute even while the camera rests, so give
  every sentence a move, a reach or a reaction.
- Overlay `fade` (white, 0.6 s) joins places or closes the loop; prefer camera travel inside one world.

## Sound
SFX are added automatically for camera moves, overlays, effects and jumps. Override per item with `"sfx": "name"`
or `"sfx": "none"`, or add `"sfx": [{"at": 2.1, "name": "ding", "gain": 0.8}]`.
Names: `whoosh pop ding sparkle buzz thud boom click rise rain`.
espeak TTS is a robotic placeholder. For publishable videos supply a real `vo.mp3` / `vo.wav`.

## Pacing recipe (per 10 s of narration)
3-4 camera shots, 2-4 overlay/effect events synced to spoken words, at least one actor reaction,
one visual "explain" device (arrow, x-ray, inset, tag) when the script explains how something works.

## Originality
These notes describe technique and format. Build original characters, props, scripts and branding;
do not copy another creator's characters, watermark, scripts or footage.

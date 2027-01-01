# Editing style of the reference videos (11 Shorts, about 17 minutes) and how the engine reproduces it

Numbers are measurements; "observed" means judged by eye from sampled frames.

## 1. Background and world
- Observed: one compact stage per video with layers behind it (fence or wall, houses, rounded hills, big flat sun, flat
  clouds). Indoor videos use cutaway dioramas with a thick floor edge; some use a patterned plain wall.
- Ground has small directional blade strokes or plank / tile lines, never large blobs; pebbles and small clutter.
- Engine: `world-grill-yard-v1`, `set` assets, `tex.grass` (blade strokes). Copy that layering for new worlds.

## 2. Lighting
- One warm key light, hard-edged long cast shadows, very flat shading.
- Measured: cast shadow is about 0.80 of the lit value and about 1.16x more saturated. Never grey or near black.
- Faces stay clean: no hat or hair shadow across them.
- Engine: hemisphere 1.85 + sun 1.55, toon ramp 168/222/255, saturation lifted in shade, heads do not receive shadows.
- Grade: luma about 0.53, saturation 0.41; dark (night) beats are short and gentle.

## 3. Characters
- Observed: adult about 7 heads tall, slim with long legs, small oval eyes, visible ears and nose, one-piece hair,
  flat-coloured clothes, short sleeves, mitten-like hands with fingers, dark shoes.
- Ink line about 3 px at 1080 wide.
- Engine: `person` with `shirt pants apron cap belt collar shoe`; dress each role differently.

## 4. Camera angle
- Observed: mostly high three-quarter (about 20-35 degrees down); eye level for acting beats; near top-down to show a
  layout or the inside of something; low close-ups of the part being named (wheels, feet).
- The named thing is centred and fills about a third to two thirds of the height.
- Engine: camera `pos/look`, `fit:[ids]` for groups; vary height between neighbouring shots.

## 5. Object and character movement
- Measured: camera moving about 78 % of the time, travels of about 1.8 s with sine easing; something in the world moves
  almost all the time; character or prop actions of 0.4-1.2 s, about 17 per minute even while the camera rests.
- Observed: anticipation, action, settle; deep squat on landing; held poses keep breathing; parts fly or drop into place.
- Engine: motion layer (automatic), actor `to / jump / spin`, build-up `state`, `hold / place / hands`.

## 6. Transitions
- Measured: about 2 hard cuts per minute. Places are joined by camera travel; short darkening for mood; an occasional
  white fade near the loop point; `>>` and rewind icons for time jumps.
- Engine: one world with two spots, overlay `fade`, `flash`, `ff`, `night`.

## 7. Visual effects
- Observed: flat outlined smoke and dust puffs, fire cones, sparks, 4-point sparkles, curved and straight arrows,
  propeller blur discs, x-ray see-through, rounded picture-in-picture close-ups, emotion marks, red cross / green check,
  occasional background blur on a close shot.
- Engine: `fx[]` and `overlays[]` (see motion-effects.md), camera `blur`, actor `xray`.

## 8. Animation detail
- Observed: every sentence is acted out; small emotion symbols by the head; labels pop letter by letter and are pinned
  to the object; captions pop from 80 % in about 4 frames; liquids, doors and lids animate gradually.
- Engine: poses + faces + `emote`, world-anchored `tag`, `state`.

## 9. Editing smoothness and rhythm
- 60 fps with no duplicated frames. Motion is eased, but with quick accents: the references jolt about 19 times a minute
  (pops, snaps, short zooms). Pure glides feel soft.
- Engine: camera punch on each label (`punch` on the overlay, 0.055 by default, `false` to disable).
- No music bed; narration with short soft effects.

## Checklist before rendering
Layered background? Ground textured? Shadows light and coloured, faces clean? Camera high three-quarter with at least
one close-up and one top view? An action in every sentence? At most a couple of cuts? An effect or accent every few seconds?

# Project state (compact handoff; read this first in a new chat)

## Goal
Make 1080x1920, 60 fps toon explainer Shorts like the reference videos, with original characters and scripts.
The references are another creator's work: study technique only; never commit them or their wording.

## Where things are
- Engine: `runtime/` (stage.js camera/actors/overlays, kit.js rig, fx.js effects, assets/).
- Authoring guides: `CLAUDE.md`, then `references/style-guide.md`, `script-writing.md`, `motion-effects.md`.
- Tools: `scripts/words_from_vo.py` (time a real voiceover), `qa.py`, `lint_script.py`, `check_spec.py`, `gh_forge.sh`.
- Worked examples: `examples/demo_drum.json` (104 s, real voiceover, build-up), `demo_nyamuk.json`, `demo_kitchen.json`.
- Skill package: `skill-releases/bruhtester_v2.skill` (rebuild after changes; release with the Release workflow).

## Delivered so far
60 fps output and -20 LUFS audio; measured text sizes and Poppins 900 world-anchored labels; script formula;
camera that keeps travelling with group framing; 3D effects and overlays; holding, carrying, hand targets;
build-up assets driven by `state`; own-voiceover timing; parallel cloud render; character motion layer.

## Honest gaps
- Camera moves about 57 % of the time on the 104 s example; references 78 %.
- Characters and worlds are simpler than the references (hands, clothing folds, prop density).
- Sound-effect types in the references could not be identified (no way to listen).
- Some detail shots still cut the character at the frame edge: check `qa.py` sheets before the final render.

## Working notes
- Cue by spoken phrase; repeated phrases need `#2`. `qa.py` flags cue order and overlap.
- Check timing against the real voice, not the estimate.
- A cloud render of 104 s takes about 15 minutes (22 parallel chunks).
- Use a GitHub token limited to this repository (Contents and Actions: read and write) and revoke it after use.

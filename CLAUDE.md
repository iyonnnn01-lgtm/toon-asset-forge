---
name: bruhtester
description: Make vertical (1080x1920) explainer shorts in the "continuous 3D toon world" look of the codebruh-style reference videos - one persistent cel-shaded 3D world with ink outlines, a roaming camera, realistic-proportion cartoon characters, modular .js props/worlds from the shared toon-asset-forge GitHub kit, bold yellow hook title, tiny 1-2 word white captions and red-X / fast-forward / badge callouts. Use this skill whenever the user gives a narration, voice-over or script and wants a short video, reel, TikTok or "fakta unik" clip in this style, says "bruhtester", "gaya codebruh", "dunia 3D kartun", or asks to create consistent .js 3D assets/worlds or render a storyboard.json.
---

# bruhtester v2 (Integrated with Toon Asset Forge `.js` Kit)

Self-contained Three.js + Playwright + FFmpeg renderer upgraded with a **modular `.js` asset plugin loader** (`runtime/assets/`) and **GitHub Actions cloud render/QA bridge** (`scripts/gh_forge.sh`, modeled after `render-release`). Works across **20 parallel Claude accounts** using only a transient `GH_TOKEN` (no Anthropic API key, no manual branches or folders). Reply in the user's language (often Indonesian).

## Visual style: `references/style-guide.md`
Background, lighting, characters, camera, movement, transitions, effects, animation detail and rhythm, measured from the
references. Run its checklist before rendering.

## Read first: `references/script-writing.md`, then `references/motion-effects.md`
Write and lint the script before building the world (`scripts/lint_script.py`).
It holds the measured output spec (1080x1920 at 60 fps, text sizes, camera timing, loudness) and every actor pose, 3D effect, overlay and SFX name. Read it before writing any `storyboard.json`. `examples/demo_kitchen.json` is a worked example; `examples/fx_gallery.json` shows the effects.

## Using the person's own voiceover
Their recording replaces TTS. Put the spoken words, exactly and in order, in `script` (transcribe if needed), then
`python3 scripts/words_from_vo.py storyboard.json vo.wav` writes word timings into the board. Cue everything by
phrase (`"Itulah tutupnya"`, `"then#2"`), ship the file as `vo.wav` / `vo.mp3` next to the storyboard, and run
`qa.py`, which flags cues that are out of order. The render then uses their voice.

## Look (Calibrated Across the Reference Videos)
- **One persistent 3D world per video**, never slides. Real perspective camera (fov ~38) that flies between subjects with long sine-eased travels and never fully stops. Open with a high establishing shot that swoops down in the first second.
- **Toon shading + Ink outlines**: 3-step `MeshToonMaterial` ramp (`kit.mat`), warm key light + hard cast shadows, built-in Depth+Normal ink outlines & subtle paper grain. NEVER use PBR materials (`MeshStandardMaterial`, `MeshPhysicalMaterial`).
- **12-Video Texture Palette (`kit.tex`)**: `grass`, `planks`, `woodPlanks`, `bricks`, `tiles`, `tileFloor`, `stripes`, `paint`, `plaid`, `tiger*`, plus `wallpaper` (`diamond`, `stripes`, `leaves`, `dots`, `pegboard`), `asphalt`, `gingham`, `hatch` (mechanical cutaways), `copper`, `container`, `cardboard`, `sign`.
- **Text**: 1–2 word white captions with ink stroke at 68.5 % height; sparse Poppins 900 keyword labels (mostly 60-145 px) anchored to the object they name; read **Labels** in `references/motion-effects.md` before adding one.
- **Explain visually**: react with pose + face, and use `fx` (fire, burst, rain, arrows, blur discs...), actor `xray`, and overlays (`inset`, `tag`, `badge`, `bubble`) on the spoken word.
- **Mood**: `night: [[t0, t1]]` shifts to cool blue night + vignette.

## Built-In Modular `.js` Kit (`runtime/assets/`)
Load any module by listing it in `storyboard.json` under `"assets": ["prop-atm-cutaway-v1.js", ...]`, then use its ID as `set` or actor `type`:
- **Props & Cutaways**: `prop-wood-drone-v1`, `prop-shipping-container-v1`, `prop-atm-cutaway-v1`, `prop-barrel-grill-v1`, `prop-pickup-truck-v1`, `prop-giant-green-hand-v1`, `prop-alien-v1`.
- **Worlds (`kind: 'set'`)**: `world-cutaway-room-v1` (dollhouse bedroom), `world-backyard-set-v1` (recurring backyard with gingham table & string lights), `world-parking-lot-v1` (asphalt lot + storefront).
- **Classic built-ins in `kit.js`**: `person`, `animal` (`tiger|dog|cat`), `yard`, `park`, `room`, `compound`, `studio`, `house`, `building`, `fence`, `table`, `bench`, `sofa`, `pool`, `bars`, `crate`, `cascade`, `arrow`, `sign`.

## Rule: Never Draw Ugly Crude Boxes in `custom` for Hero Props!
Whenever a video needs a bespoke hero prop, machine cutaway, vehicle, or custom room not already in `runtime/assets/`:
1. **Check the shared GitHub Kit first** (if user gave `REPO` and `GH_TOKEN`):
   ```bash
   GH_TOKEN="$TOKEN" bash scripts/gh_forge.sh catalog <owner/repo>
   ```
   If the asset already exists in `kit-assets`, pull it straight into `./proyek/assets/`:
   ```bash
   GH_TOKEN="$TOKEN" bash scripts/gh_forge.sh pull <owner/repo> <asset-id> ./proyek/assets
   ```
2. **Forge a new zero-import `.js` asset module** if missing:
   - Scaffold: `bash scripts/gh_forge.sh scaffold ./tmp-asset <slug> <prop|set>`
   - Author clean multi-part Ligne Claire geometry inside `./tmp-asset/asset.js` using ONLY the injected `kit` parameter (`export const ASSET_META = {...}; export function createAsset(kit, o = {}) { ... }`) — zero `import` statements, zero PBR materials.
   - Offline check in sandbox: `python3 scripts/selftest_asset.py ./tmp-asset/asset.js`
   - Cloud 4-view QA on GitHub Actions (auto-creates clean branch `proj-<slug>`):
     ```bash
     GH_TOKEN="$TOKEN" bash scripts/gh_forge.sh qa-asset <owner/repo> <slug> ./tmp-asset
     ```
   - Open `./tmp-asset/out/<slug>.4views.png` and `./tmp-asset/out/<slug>.qa.json`. Fix any floating parts, clipping, or crude proportions and re-run until `verdict: "PASS"`.
   - Publish to shared `kit-assets` so all 20 Claude accounts can reuse it (also auto-deletes `proj-<slug>`):
     ```bash
     GH_TOKEN="$TOKEN" bash scripts/gh_forge.sh publish-asset <owner/repo> <slug>
     ```
   - Copy `./tmp-asset/asset.js` to `./proyek/assets/<slug>.js` and reference `"assets": ["<slug>.js"]` in `storyboard.json`.

## Video Production Workflow (Local OR Cloud GitHub Actions)
1. Prepare `./proyek/storyboard.json` (plus optional `./proyek/assets/*.js` and `./proyek/vo.mp3` or `vo.wav`).
   - Cloud TTS (no `vo` file) reads with the espeak-ng voice in the storyboard field `"voice"` (default `en-us+f3`; use `"id"` for Indonesian).
2. **If running locally with Chromium**:
   - Stills & QA: `python3 scripts/qa.py ./proyek/storyboard.json --out qa_out` -> review `qa_out/sheet.jpg` using `agents/qa-reviewer.md` (max 3 rounds until PASS).
   - Final MP4: `python3 scripts/render.py ./proyek/storyboard.json -o out/final.mp4 [--audio vo.mp3] --jobs 4`, then `python3 scripts/check_spec.py out/final.mp4`. Rendering is 60 fps (about 1 s per frame per core without a GPU), so prefer the cloud route for anything longer than a few seconds.
3. **If running in Claude Web (no Chromium in sandbox — Cloud Render via GitHub Actions)**:
   - Cloud QA sheet: `GH_TOKEN="$TOKEN" bash scripts/gh_forge.sh qa-video <owner/repo> <video-slug> ./proyek` -> open `./proyek/out/<video-slug>-sheet.jpg` & review with `agents/qa-reviewer.md`. Fix and re-run until PASS.
   - Final Cloud MP4: `GH_TOKEN="$TOKEN" bash scripts/gh_forge.sh render-video <owner/repo> <video-slug> ./proyek true` -> give the user the direct download URL from pre-release `videos` (`https://github.com/<owner/repo>/releases/download/videos/<video-slug>.mp4`). Never download huge MP4s into chat. The cloud render splits the video into 5 s chunks on parallel runners.

## Originality
The reference videos define format and technique only. Make original characters, props, scripts and branding; do not copy another creator's characters, watermark, script or footage, and do not upload their videos to the repo.

## Token Hygiene
Never write `GH_TOKEN` to any file, storyboard, `.js` asset, or git remote URL. Always pass it only via command environment (`GH_TOKEN=...`).

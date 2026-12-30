# toon-asset-forge v3.1 — Companion `.js` Asset Factory & Cloud Render Server for `bruhtester_v2`

Repository induk bergaya `basedmaxs/render-release` yang menyatukan **pabrik aset 3D Ligne Claire format `.js`** dan **server render video `bruhtester_v2` (1080×1920)** di GitHub Actions—dirancang khusus agar **20 akun Claude Web** dapat bekerja paralel **tanpa `ANTHROPIC_API_KEY`**, **tanpa membuat branch/folder kosong manual**, dan **100% satu tema visual**.

## Isi Repository
| Lokasi | Fungsi |
| :--- | :--- |
| `skill-releases/bruhtester_v2.skill` | File `.skill` gabungan terbaru siap pasang ke 20 akun Claude |
| `runtime/kit.js` & `runtime/stage.js` | Engine `bruhtester` + 10 tekstur 12-video baru + *dynamic `.js` plugin loader* (`video.assets`) |
| `runtime/assets/` | 10 modul `.js` siap pakai (`prop-atm-cutaway-v1`, `prop-wood-drone-v1`, `prop-shipping-container-v1`, `prop-barrel-grill-v1`, `prop-pickup-truck-v1`, `prop-giant-green-hand-v1`, `prop-alien-v1`, `world-cutaway-room-v1`, `world-backyard-set-v1`, `world-parking-lot-v1`) |
| `runtime/asset-preview.html` | Studio 4-sudut menggunakan shader & lighting persis `bruhtester` |
| `scripts/qa_asset.py` & `selftest_asset.py` | QA 4-sudut + cek piksel/outline/grounding otomatis untuk setiap file `.js` baru |
| `scripts/gh_forge.sh` | Jembatan otomatis `GH_TOKEN` (auto-branch `proj-<slug>`, QA cloud, terbit ke `kit-assets`, render MP4 ke `videos`) |
| `.github/workflows/` | 6 workflow: `release.yml`, `support-asset.yml`, `publish-kit.yml`, `support-video.yml`, `render-video.yml`, `qa-lineup.yml` |

## Setup Cepat (3 Langkah)
1. Upload seluruh isi folder repo ini ke repository GitHub-mu (pastikan folder `.github/` dan `.claude/` ikut terunggah).
2. Di GitHub **Settings → Actions → General**, pilih **Read and write permissions** lalu klik **Save**.
3. Pasang **`skill-releases/bruhtester_v2.skill`** ke ke-20 akun Claude, lalu buat 1 Fine-Grained `GH_TOKEN` khusus repo ini (`Contents: Read and write`, `Actions: Read and write`).

Lihat **`SETUP_20_AKUN.txt`** untuk panduan lengkap pemakaian harian di ke-20 akun Claude.

## Output & motion
1080x1920, 60 fps, H.264 + 48 kHz stereo at about -20 LUFS. See [`references/motion-effects.md`](references/motion-effects.md) for the camera, pose, effect, overlay and SFX reference, and `examples/demo_kitchen.json` for a worked storyboard. Cloud renders run 5 s chunks in parallel. Verify a file with `python3 scripts/check_spec.py video.mp4`.

## Writing the script
Start with [`references/script-writing.md`](references/script-writing.md) (structure and pacing measured from the references) and check it with `python3 scripts/lint_script.py board.json`.

## Your own voiceover
`python3 scripts/words_from_vo.py board.json vo.wav` times each word of the board's `script` against your recording. `examples/demo_drum.json` is a 104 s build-up explainer timed this way.

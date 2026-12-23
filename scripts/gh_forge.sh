#!/usr/bin/env bash
# Unified GitHub Actions render-release bridge for bruhtester_v2 + toon-asset-forge.
# - ZERO Anthropic API keys needed; uses transient GH_TOKEN (never written to disk/git config).
# - Auto-creates clean temporary branches (`proj-<slug>` or `proj-vid-<slug>`) keeping ONLY `.github/` + `project/`.
# - 20 Claude accounts can forge assets & render MP4s in parallel with ZERO merge conflicts.
set -euo pipefail

CMD="${1:-help}"
REPO="${2:-}"
ARG3="${3:-}"
ARG4="${4:-}"
ARG5="${5:-}"

require_token() {
  if [ -z "${GH_TOKEN:-}" ]; then
    echo "ERROR: GH_TOKEN environment variable is required." >&2
    exit 1
  fi
}

api() {
  local method="$1"
  local endpoint="$2"
  shift 2
  curl -fsSL -X "$method" \
    -H "Authorization: Bearer ${GH_TOKEN}" \
    -H "Accept: application/vnd.github+json" \
    -H "X-GitHub-Api-Version: 2022-11-28" \
    "https://api.github.com${endpoint}" "$@"
}

push_clean_branch() {
  local branch="$1"
  local src_dir="$2"
  local msg="$3"
  local work_tmp
  work_tmp=$(mktemp -d)
  local auth_b64
  auth_b64=$(printf "x-access-token:%s" "$GH_TOKEN" | base64 | tr -d '\n')

  git -c "http.extraHeader=AUTHORIZATION: basic ${auth_b64}" \
    clone --depth 1 --branch main "https://github.com/${REPO}.git" "$work_tmp/repo" >/dev/null 2>&1

  (
    cd "$work_tmp/repo"
    git config user.name "claude-forge-bot"
    git config user.email "claude-forge-bot@users.noreply.github.com"
    git checkout --orphan "$branch" >/dev/null 2>&1
    git rm -rf . >/dev/null 2>&1 || true
    git checkout main -- .github >/dev/null 2>&1
    mkdir -p project
    cp -R "${src_dir}/." project/
    git add -A
    git commit -m "$msg" >/dev/null 2>&1
    git -c "http.extraHeader=AUTHORIZATION: basic ${auth_b64}" \
      push --force origin "$branch" >/dev/null 2>&1
  )
  rm -rf "$work_tmp"
  echo "Pushed clean isolated branch: ${branch}"
}

last_run_id() {
  api GET "/repos/${REPO}/actions/workflows/$1/runs?per_page=1" |
    python3 -c "import sys,json; r=json.load(sys.stdin).get('workflow_runs',[]); print(r[0]['id'] if r else 0)"
}

# Waits for the run titled "<workflow> <branch>" newer than $3. Returns non-zero unless it succeeded.
wait_workflow() {
  local wf_file="$1" title="${1%.yml} $2" after_id="$3"
  for _ in $(seq 1 ${WAIT_TRIES:-180}); do
    sleep 10
    local info
    info=$(api GET "/repos/${REPO}/actions/workflows/${wf_file}/runs?per_page=50" | TITLE="$title" AFTER="$after_id" python3 -c "
import sys, json, os
for r in json.load(sys.stdin).get('workflow_runs', []):
    if r['id'] > int(os.environ['AFTER']) and r.get('display_title') == os.environ['TITLE']:
        print(r['id'], r['status'], r.get('conclusion') or '-')
        break
")
    if [ -n "$info" ]; then
      local rid st conc
      read -r rid st conc <<<"$info"
      echo "  workflow=${wf_file} run=${rid} status=${st} conclusion=${conc}"
      if [ "$st" = "completed" ]; then
        if [ "$conc" = "success" ]; then return 0; fi
        echo "ERROR: run failed -> https://github.com/${REPO}/actions/runs/${rid}" >&2
        return 1
      fi
    fi
  done
  echo "ERROR: timed out waiting for ${wf_file}; check the Actions tab." >&2
  return 1
}

download_release_file() {
  local tag="$1"
  local fname="$2"
  local dest="$3"
  local rel_json
  rel_json=$(api GET "/repos/${REPO}/releases/tags/${tag}" 2>/dev/null || echo "")
  if [ -z "$rel_json" ]; then return 1; fi
  local url
  url=$(echo "$rel_json" | python3 -c "import sys,json; d=json.load(sys.stdin); print(next((a['url'] for a in d.get('assets',[]) if a['name']=='${fname}'), ''))")
  if [ -n "$url" ]; then
    mkdir -p "$(dirname "$dest")"
    curl -fsSL -H "Authorization: Bearer ${GH_TOKEN}" -H "Accept: application/octet-stream" -L "$url" -o "$dest"
    echo "Downloaded -> ${dest}"
    return 0
  fi
  return 1
}

if [ "$CMD" = "help" ] || [ -z "$REPO" ]; then
  cat <<'USAGE'
Bruhtester + Toon Asset Forge — GitHub Render-Release Bridge

Usage:
  bash gh_forge.sh scaffold              <dest-dir> <slug> [prop|set]
  GH_TOKEN=... bash gh_forge.sh catalog       <owner/repo>
  GH_TOKEN=... bash gh_forge.sh pull          <owner/repo> <asset-id> [dest-assets-dir]
  GH_TOKEN=... bash gh_forge.sh qa-asset      <owner/repo> <slug> <project-dir>
  GH_TOKEN=... bash gh_forge.sh publish-asset <owner/repo> <slug>
  GH_TOKEN=... bash gh_forge.sh qa-video      <owner/repo> <slug> <project-dir>
  GH_TOKEN=... bash gh_forge.sh render-video  <owner/repo> <slug> <project-dir> [use_tts=true|false]
USAGE
  exit 0
fi

if [ "$CMD" = "scaffold" ]; then
  DEST="$REPO"
  SLUG="${ARG3:-prop-custom-v1}"
  KIND="${ARG4:-prop}"
  mkdir -p "$DEST"
  cat > "${DEST}/asset.js" <<EOF
export const ASSET_META = {
  id: '${SLUG}',
  kind: '${KIND}',
  label: '${SLUG}',
  anchors: { bottom_center: [0, 0, 0], top_center: [0, 0.8, 0] },
  animatedParts: []
};

export function createAsset(kit, o = {}) {
  const { mat, tex, add, box, G, normalize } = kit;
  const g = G();
  const mainM = mat('#d9a773', tex.woodPlanks('#d9a773', 4, true));
  const trimM = mat('#d96b27');
  add(g, box(1.0, 0.72, 0.72), mainM, 0, 0.36, 0);
  add(g, box(1.06, 0.08, 0.78), trimM, 0, 0.76, 0);
  return '${KIND}' === 'set' ? g : normalize(g, { targetWidth: 1.2 });
}
EOF
  echo "Scaffolded zero-import .js asset at ${DEST}/asset.js (${SLUG}, kind=${KIND})"
  exit 0
fi

require_token

case "$CMD" in
  catalog)
    REL_JSON=$(api GET "/repos/${REPO}/releases/tags/kit-assets" 2>/dev/null || echo "")
    if [ -z "$REL_JSON" ]; then
      echo '{"assets":{},"note":"kit-assets pre-release not initialized yet."}'
      exit 0
    fi
    URL=$(echo "$REL_JSON" | python3 -c "import sys,json; d=json.load(sys.stdin); print(next((a['url'] for a in d.get('assets',[]) if a['name']=='kit-catalog.json'), ''))")
    if [ -z "$URL" ]; then
      echo '{"assets":{}}'
    else
      curl -fsSL -H "Authorization: Bearer ${GH_TOKEN}" -H "Accept: application/octet-stream" -L "$URL"
    fi
    ;;

  pull)
    ASSET_ID="$ARG3"
    DEST_DIR="${ARG4:-./assets}"
    mkdir -p "$DEST_DIR"
    download_release_file "kit-assets" "${ASSET_ID}.js" "${DEST_DIR}/${ASSET_ID}.js"
    download_release_file "kit-assets" "${ASSET_ID}.meta.json" "${DEST_DIR}/${ASSET_ID}.meta.json" || true
    ;;

  qa-asset)
    SLUG="$ARG3"
    PROJ_DIR=$(cd "$ARG4" && pwd)
    BRANCH="proj-${SLUG}"
    push_clean_branch "$BRANCH" "$PROJ_DIR" "proj(${SLUG}): update .js asset"
    LAST=$(last_run_id "support-asset.yml")
    api POST "/repos/${REPO}/actions/workflows/support-asset.yml/dispatches" \
      -d "{\"ref\":\"main\",\"inputs\":{\"branch\":\"${BRANCH}\",\"slug\":\"${SLUG}\"}}" >/dev/null
    echo "Triggered support-asset.yml for ${BRANCH}..."
    RC=0
    wait_workflow "support-asset.yml" "$BRANCH" "$LAST" || RC=1
    download_release_file "support-out" "${SLUG}.4views.png" "${PROJ_DIR}/out/${SLUG}.4views.png" || true
    download_release_file "support-out" "${SLUG}.qa.json" "${PROJ_DIR}/out/${SLUG}.qa.json" || true
    exit $RC
    ;;

  publish-asset)
    SLUG="$ARG3"
    BRANCH="proj-${SLUG}"
    LAST=$(last_run_id "publish-kit.yml")
    api POST "/repos/${REPO}/actions/workflows/publish-kit.yml/dispatches" \
      -d "{\"ref\":\"main\",\"inputs\":{\"branch\":\"${BRANCH}\",\"slug\":\"${SLUG}\",\"cleanup_branch\":\"true\"}}" >/dev/null
    echo "Triggered publish-kit.yml for ${BRANCH}..."
    wait_workflow "publish-kit.yml" "$BRANCH" "$LAST"
    echo "Published ${SLUG}.js to shared pre-release 'kit-assets'!"
    ;;

  qa-video)
    SLUG="$ARG3"
    PROJ_DIR=$(cd "$ARG4" && pwd)
    BRANCH="proj-vid-${SLUG}"
    push_clean_branch "$BRANCH" "$PROJ_DIR" "video(${SLUG}): storyboard QA"
    LAST=$(last_run_id "support-video.yml")
    api POST "/repos/${REPO}/actions/workflows/support-video.yml/dispatches" \
      -d "{\"ref\":\"main\",\"inputs\":{\"branch\":\"${BRANCH}\",\"slug\":\"${SLUG}\"}}" >/dev/null
    echo "Triggered support-video.yml for ${BRANCH}..."
    RC=0
    wait_workflow "support-video.yml" "$BRANCH" "$LAST" || RC=1
    download_release_file "support-out" "${SLUG}-sheet.jpg" "${PROJ_DIR}/out/${SLUG}-sheet.jpg" || true
    download_release_file "support-out" "${SLUG}-qa_report.json" "${PROJ_DIR}/out/${SLUG}-qa_report.json" || true
    exit $RC
    ;;

  render-video)
    SLUG="$ARG3"
    PROJ_DIR=$(cd "$ARG4" && pwd)
    USE_TTS="${ARG5:-true}"
    BRANCH="proj-vid-${SLUG}"
    push_clean_branch "$BRANCH" "$PROJ_DIR" "video(${SLUG}): final render"
    LAST=$(last_run_id "render-video.yml")
    api POST "/repos/${REPO}/actions/workflows/render-video.yml/dispatches" \
      -d "{\"ref\":\"main\",\"inputs\":{\"branch\":\"${BRANCH}\",\"slug\":\"${SLUG}\",\"use_tts\":\"${USE_TTS}\",\"cleanup_branch\":\"true\"}}" >/dev/null
    echo "Triggered render-video.yml for ${BRANCH}..."
    wait_workflow "render-video.yml" "$BRANCH" "$LAST"
    echo "Direct MP4 download: https://github.com/${REPO}/releases/download/videos/${SLUG}.mp4"
    ;;

  *)
    echo "Unknown command: $CMD" >&2
    exit 1
    ;;
esac

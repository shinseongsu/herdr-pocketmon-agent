#!/bin/sh
# Installs the Codemon mod into Herdr.
#   ./install.sh            copy the mod into ~/.config/herdr-app/mods/codemon
#   ./install.sh --layout   also write layouts/codemon.json: your main layout with the spaces list
#                           swapped for Codemon (your main layout is not changed)
#   ./install.sh --switch   --layout, then show that layout (ctrl-shift-l switches back)
set -eu

HERE="$(cd "$(dirname "$0")" && pwd)"
APP="${HERDR_APP_HOME:-$HOME/.config/herdr-app}"
[ -d "$APP" ] || { echo "Herdr home not found: $APP" >&2; exit 1; }

cd "$HERE"
pnpm run check
mkdir -p "$APP/mods/codemon"
rsync -a --delay-updates --delete-after --exclude .DS_Store --exclude gpui-kit.d.ts --exclude jsconfig.json "$HERE/dist/codemon/" "$APP/mods/codemon/"
echo "mod: $APP/mods/codemon"

case "${1:-}" in
  --layout|--switch)
    python3 - "$APP" <<'PY'
import json, sys, pathlib
app = pathlib.Path(sys.argv[1])
layout = json.loads((app / "layouts" / "main.json").read_text())

def swap(node):
    if node.get("id") == "spaces" and node.get("type") == "block":
        node["content"] = {"mod": "codemon"}
        node["size"] = {"weight": 2}
        node["min"] = 120
        return True
    return any(swap(c) for c in node.get("children", []))

if not swap(layout):
    sys.exit("no block with id \"spaces\" in layouts/main.json: add {\"mod\": \"codemon\"} to your layout by hand")
layout["title"] = "Codemon"
layout.pop("preview", None)
layout.pop("cloned_from", None)
out = app / "layouts" / "codemon.json"
out.write_text(json.dumps(layout, indent=2, ensure_ascii=False) + "\n")
print("layout:", out)
PY
    ;;
esac

if command -v herdr-app >/dev/null 2>&1; then
  herdr-app check "$APP/mods/codemon"
  if [ "${1:-}" = "--switch" ]; then herdr-app do layout.switch --name codemon; fi
fi

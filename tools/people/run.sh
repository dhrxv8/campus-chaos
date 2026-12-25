# sh tools/people/run.sh <spec name...>  Needs ART pointing at the folder holding venv, bl and packs.
: "${ART:?Set ART to the directory containing venv, bl and packs}"
HERE=$(cd "$(dirname "$0")" && pwd) || exit 1
cd "$ART" || exit 1
for n in "$@"; do
  BLENDER_USER_RESOURCES=$PWD/bl sh "$HERE/turn.sh" venv/bin/python "$HERE/human.py" "$HERE/specs/$n.json" work/$n > work/$n.log 2>&1; echo "$n built $?"
done

# sh turn.sh <command...>  Waits for the machine-wide turn, runs the command, gives the turn back.
L=/tmp/campus-chaos-browser.lock
until mkdir $L 2>/dev/null; do
  [ -d $L ] && [ $(( $(date +%s) - $(stat -f %m $L 2>/dev/null || date +%s) )) -gt 900 ] && rmdir $L 2>/dev/null
  sleep 2
done
trap 'rmdir $L 2>/dev/null' EXIT; trap 'exit 1' INT TERM HUP
"$@"

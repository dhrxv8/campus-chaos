#!/bin/zsh
set -euo pipefail
cd "${0:A:h}/.."
# The first group is shared with the in-game arrival. Preserve grouping to reproduce acting seeds.
node cinematic/src/record.mjs morning campus swoop oldmain welcome promenade descent board fresh errand handoff strike new speed late whiskers grid fpv
if [[ ! -f test-results/premiere/rushes/disaster.mp4 || -n "${REDO:-}" ]]; then
  REDO=1 node cinematic/src/record.mjs handoff strike crash president disaster glide mu books read sports cross stadium water gammage downtown neon party frat gym study scoot club moon explore race friends flop chase jump
else
  node cinematic/src/record.mjs crash president disaster glide mu books read sports cross stadium water gammage downtown neon party frat gym study scoot club moon explore race friends flop chase jump
fi
node cinematic/src/record.mjs lookout panic silence

#!/bin/sh
set -eu
mkdir -p test-results/premiere
node cinematic/src/student.mjs
clang++ -O2 -std=c++17 -framework CoreGraphics -framework CoreText -framework CoreFoundation cinematic/title/overlay.mm -o test-results/premiere/overlay

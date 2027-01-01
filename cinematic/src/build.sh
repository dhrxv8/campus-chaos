#!/bin/sh
set -eu
mkdir -p test-results/premiere
clang++ -fblocks -bundle -undefined dynamic_lookup -std=c++20 -O3 -ffast-math -mcpu=native -I/opt/homebrew/include/node -I/opt/homebrew/include -L/opt/homebrew/lib cinematic/src/render.cc -lcairo -lwebp -lturbojpeg -framework CoreFoundation -framework CoreGraphics -framework CoreText -o test-results/premiere/camera.node

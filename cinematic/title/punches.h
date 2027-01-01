#pragma once

#include <algorithm>
#include <cmath>
#include <cstdint>
#include <cstring>
#include <vector>

// Apply only to the trailer, before the letterbox and type are drawn.
// Coordinates are normalized in the uncaptioned image.
static void punchCut(unsigned char* bgra, int w, int h, int frame) {
  double cx, cy, zoom;
  if (frame >= 429 && frame < 444) {           // Hoodie reaction
    cx = .515; cy = .36;
    zoom = 1.36 + .04 * std::min(1., (frame - 429) / 8.);
  } else if (frame >= 558 && frame < 576) {     // Dean's stare
    cx = .495; cy = .39;
    zoom = 1.78 + .06 * std::min(1., (frame - 558) / 9.);
  } else if (frame >= 2123 && frame < 2155) {   // Polytechnic reaction
    cx = .335; cy = .53;
    zoom = 1.78 + .08 * std::min(1., (frame - 2123) / 7.);
  } else {
    return;
  }
  if (!bgra || w < 2 || h < 2) return;

  // Bilinear sampling, with the horizontal coordinates shared by every row.
  struct Sample { int index, fraction; };
  static std::vector<Sample> xs;
  static std::vector<unsigned char> output;
  xs.resize(w);
  output.resize(static_cast<size_t>(w) * h * 4);
  for (int x = 0; x < w; ++x) {
    double u = (cx + ((x + .5) / w - .5) / zoom) * w - .5;
    u = std::max(0., std::min(u, static_cast<double>(w - 1)));
    int i = std::min(static_cast<int>(u), w - 2);
    xs[x] = {i * 4, static_cast<int>((u - i) * 256 + .5)};
  }
  for (int y = 0; y < h; ++y) {
    double v = (cy + ((y + .5) / h - .5) / zoom) * h - .5;
    v = std::max(0., std::min(v, static_cast<double>(h - 1)));
    int j = std::min(static_cast<int>(v), h - 2);
    int fy = static_cast<int>((v - j) * 256 + .5);
    const unsigned char* top = bgra + static_cast<size_t>(j) * w * 4;
    const unsigned char* bottom = top + static_cast<size_t>(w) * 4;
    unsigned char* dst = output.data() + static_cast<size_t>(y) * w * 4;
    for (int x = 0; x < w; ++x) {
      const Sample s = xs[x];
      const unsigned char* a = top + s.index;
      const unsigned char* b = bottom + s.index;
      for (int c = 0; c < 4; ++c) {
        int upper = a[c] * (256 - s.fraction) + a[c + 4] * s.fraction;
        int lower = b[c] * (256 - s.fraction) + b[c + 4] * s.fraction;
        dst[x * 4 + c] = static_cast<unsigned char>(
          (upper * (256 - fy) + lower * fy + 32768) >> 16);
      }
    }
  }
  std::memcpy(bgra, output.data(), output.size());
}

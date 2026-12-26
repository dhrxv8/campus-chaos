"""Find painted parking bays in the public-domain NAIP aerial (June 2025).

python3 tools/find_bays.py AERIAL.npy LOTS.json OUT.json   aerial: 2 pixels to a unit; lots: {lots, b} ring lists.
A row of bays is a run of thin pale marks at one even step of 2.4 to 3 m. Each lot is sampled in turned
frames, the strength of that rhythm is measured along every strip, and the strongest strips are kept first.
OUT is client/geo/bays.js. Each row: x, z of the first mark's near end, heading of the row in degrees, bays, step.
"""
import sys, json, math, numpy as np
from scipy.ndimage import gaussian_filter, map_coordinates, uniform_filter1d, binary_erosion
from skimage.draw import polygon as fill
A = np.load(sys.argv[1], mmap_mode='r'); D = json.load(open(sys.argv[2]))
rgb = np.asarray(A[..., :3]).astype('float32'); lum = rgb.mean(2); H, W = lum.shape
hp = np.clip(lum - gaussian_filter(lum, 2.2), -30, 30); soft = gaussian_filter(rgb, (1.5, 1.5, 0))
warm = soft[..., 0]-soft[..., 2]; green = soft[..., 1]-(soft[..., 0]+soft[..., 2])/2; blue = -warm
plain = (warm < 42) & (green < 6) & (blue < 24) & (soft.mean(2) > 52) & (soft.mean(2) < 178)
def draw(mask, rings):
    for i, r in enumerate(rings):
        r = np.array(r); y, x = fill(r[:, 1]*2, r[:, 0]*2, (H, W)); mask[y, x] = i == 0
roof = np.zeros((H, W), bool); taken = np.zeros((H, W), bool); tarmac = np.zeros((H, W), bool)
for r in D['b']: draw(roof, r)
Q, DEEP = .25, 2.9
steps = np.arange(1.5, 1.95, .03); rows = []
for rings in D['lots']:
    r = np.array(rings[0]); x0, z0 = r.min(0); x1, z1 = r.max(0)
    if (x1-x0)*(z1-z0) < 60: continue
    tarmac[:] = False; draw(tarmac, rings); tarmac &= ~roof & plain
    cx, cz = (x0+x1)/2, (z0+z1)/2; R = math.hypot(x1-x0, z1-z0)/2+1; n = int(2*R/Q); s = (np.arange(n)-n/2)*Q; found = []
    for deg in range(0, 180, 3):
        a = math.radians(deg); t = (math.cos(a), math.sin(a)); w = (-t[1], t[0])
        U, V = np.meshgrid(s, s); X = (cx+U*t[0]+V*w[0])*2+.5; Z = (cz+U*t[1]+V*w[1])*2-.5
        ok = tarmac[np.clip(np.round(Z).astype(int), 0, H-1), np.clip(np.round(X).astype(int), 0, W-1)].astype('float32')
        g = map_coordinates(hp, [Z, X], order=1, mode='nearest')*ok
        k = int(DEEP/Q); m = uniform_filter1d(g, k, axis=0)[::2]; full = uniform_filter1d(ok, k, axis=0)[::2] > .7
        m = np.where(full, m, 0); L = int(8.5/Q); power = uniform_filter1d(m*m, L, axis=1)+1.2; share = uniform_filter1d(full.astype('float32'), L, axis=1)
        best = np.zeros_like(m); at = np.zeros(m.shape, int)
        for i, p in enumerate(steps):
            e = np.exp(-2j*np.pi*s/p); c = uniform_filter1d((m*e).real, L, axis=1)+1j*uniform_filter1d((m*e).imag, L, axis=1)
            q = 2*np.abs(c)**2/power; b = q > best; best[b] = q[b]; at[b] = i
        # Share of the light and dark along the strip that is this one rhythm.
        good = (best > .36) & (share > .65) & (power > 2.6)
        for v in np.where(good.sum(1) > 4)[0]:
            on = np.flatnonzero(np.diff(np.r_[0, good[v], 0]))
            for lo, hi in zip(on[::2], on[1::2]):
                if hi-lo < 3: continue
                mid = lo+int(np.argmax(best[v, lo:hi])); p = steps[at[v, mid]]
                a0, a1 = max(0, lo-L//2), min(n-1, hi+L//2); seg = m[v, a0:a1]; u = s[a0:a1]
                # Refine the step over the whole run, then drop marks that are not there.
                ps = np.arange(p-.05, p+.05, .004); cs = [np.sum(seg*np.exp(-2j*np.pi*u/q)) for q in ps]; j = int(np.argmax(np.abs(cs))); p = ps[j]; ph = -np.angle(cs[j])/(2*np.pi)*p
                marks = np.arange(math.ceil((u[0]-ph)/p), math.floor((u[-1]-ph)/p)+1)*p+ph
                val = np.interp(marks, u, seg)-np.interp(marks+p/2, u, seg, left=0, right=0)
                yes = np.convolve(val > 1.1, [1, 1, 1], 'same') >= 2; idx = np.flatnonzero(yes)
                if len(idx) < 5: continue
                marks = marks[idx[0]:idx[-1]+1]; val = val[idx[0]:idx[-1]+1]
                if np.mean(val > 1.1) < .7: continue
                found.append((float(np.clip(val, -4, 12).sum()), deg, marks[0], s[::2][v], len(marks)-1, p))
    found.sort(reverse=True)
    for sc, deg, u, v, N, p in found:
        a = math.radians(deg); t = (math.cos(a), math.sin(a)); w = (-t[1], t[0]); d = DEEP+.3
        c = [(cx+(u+i)*t[0]+(v+q)*w[0], cz+(u+i)*t[1]+(v+q)*w[1]) for i, q in ((0, -d/2), (N*p, -d/2), (N*p, d/2), (0, d/2))]
        y, x = fill([q[1]*2 for q in c], [q[0]*2 for q in c], (H, W))
        if not len(y) or taken[y, x].mean() > .15: continue
        if (np.abs(hp[y, x]) > 20).mean() > .07: continue  # parked cars, not paint
        taken[y, x] = True; rows.append([round(c[0][0], 2), round(c[0][1], 2), deg, N, round(float(p), 3), round(sc)])
print(len(rows), 'rows', sum(r[3] for r in rows), 'bays')
open(sys.argv[3], 'w').write('// Painted parking bays, found in the June 2025 NAIP aerial by tools/find_bays.py.\n// Each row: x, z of the first line, heading in degrees, number of bays, width of a bay. Lines are 3.2 long.\nexport const bays = '+json.dumps([r[:5] for r in rows], separators=(',', ':'))+'\n')

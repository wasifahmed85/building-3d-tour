/**
 * Rectangle helpers. Rects are [x0, z0, x1, z1].
 * subtract() decomposes (outer − holes) into non-overlapping rects using a
 * coordinate grid, then merges cells row by row.
 */
export function subtract(outers, holes) {
  const xs = new Set();
  const zs = new Set();
  for (const r of [...outers, ...holes]) { xs.add(r[0]); xs.add(r[2]); zs.add(r[1]); zs.add(r[3]); }
  const X = [...xs].sort((a, b) => a - b);
  const Z = [...zs].sort((a, b) => a - b);
  const inside = (r, x, z) => x > r[0] && x < r[2] && z > r[1] && z < r[3];
  const out = [];
  for (let j = 0; j < Z.length - 1; j++) {
    let run = null;
    for (let i = 0; i < X.length - 1; i++) {
      const cx = (X[i] + X[i + 1]) / 2;
      const cz = (Z[j] + Z[j + 1]) / 2;
      const keep = outers.some((r) => inside(r, cx, cz)) && !holes.some((r) => inside(r, cx, cz));
      if (keep) {
        if (run) run[2] = X[i + 1];
        else run = [X[i], Z[j], X[i + 1], Z[j + 1]];
      } else if (run) { out.push(run); run = null; }
    }
    if (run) out.push(run);
  }
  // merge vertically identical spans
  const merged = [];
  for (const r of out) {
    const m = merged.find((q) => q[0] === r[0] && q[2] === r[2] && Math.abs(q[3] - r[1]) < 1e-9);
    if (m) m[3] = r[3];
    else merged.push([...r]);
  }
  return merged;
}

export const contains = (r, x, z, pad = 0) => x >= r[0] - pad && x <= r[2] + pad && z >= r[1] - pad && z <= r[3] + pad;

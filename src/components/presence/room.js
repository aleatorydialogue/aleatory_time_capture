// An invented room, sampled directly in 3D. Units are metres.
export function makeRoom(point, random) {
  const r = random,
    pi = Math.PI,
    sin = Math.sin,
    cos = Math.cos,
    exp = Math.exp;
  const color = (c, k = 1) => c.map((v) => v * k);
  const wood = [147, 90, 55],
    brass = [239, 186, 102],
    coal = [42, 39, 40],
    gold = [255, 206, 123],
    trim = [231, 202, 159],
    blue = [64, 125, 131];
  function plane(w, h, s, fn) {
    for (let j = 0; j < h; j += s)
      for (let i = 0; i < w; i += s)
        fn(i + r() * s, j + r() * s, s * (0.7 + 0.56 * r()));
  }
  function dot(x, y, z, c, s) {
    const lamp = exp(
      -1.8 * ((x - 1.75) ** 2 + (z + 1.28) ** 2 + (y - 1.64) ** 2),
    );
    const sun =
      exp(-1.2 * (z + 0.48 * x - 0.03) ** 2) * Math.max(0, 1 - y) * 0.58;
    const l = 0.78 + r() * 0.35;
    point(
      x,
      y,
      z,
      [
        c[0] * (l + lamp * 0.9 + sun),
        c[1] * (l + lamp * 0.48 + sun * 0.68),
        c[2] * (l + lamp * 0.1 + sun * 0.33),
      ],
      s,
    );
  }
  function beam(x, y, z, dx, dy, dz, s, c) {
    const n = Math.ceil((Math.hypot(dx, dy, dz) / s) * 1.7);
    for (let i = 0; i < n; i++)
      dot(x + (dx * i) / n, y + (dy * i) / n, z + (dz * i) / n, c, s);
  }
  function box(x, y, z, w, h, d, c, s = 0.034) {
    plane(w, h, s, (a, b, t) => dot(x + a - w / 2, y + b, z + d / 2, c, t));
    plane(w, d, s, (a, b, t) =>
      dot(x + a - w / 2, y + h, z + b - d / 2, color(c, 1.26), t),
    );
    for (let side of [-1, 1])
      plane(d, h, s, (a, b, t) =>
        dot(x + (w / 2) * side, y + b, z + a - d / 2, color(c, 0.68), t),
      );
  }
  function ell(x, y, z, w, h, d, c, n, sz) {
    for (let i = 0; i < n; i++) {
      const a = r() * 2 * pi,
        b = 2 * r() - 1,
        p = Math.sqrt(1 - b * b);
      dot(
        x + w * cos(a) * p,
        y + h * b,
        z + d * sin(a) * p,
        color(c, 0.85 + b * 0.28 + 0.14 * cos(a)),
        sz * (0.7 + r() * 0.48),
      );
    }
  }
  // Oak floor, a shaft of evening light and a woven rug.
  plane(5.7, 4.35, 0.036, (u, v, s) => {
    const x = u - 2.85,
      z = v - 2.18,
      fade = Math.min(1, (2.85 - Math.abs(x)) * 3.6, (2.18 - z) * 3.3);
    if (r() > fade) return;
    const g = v * 5.7,
      strip = Math.floor(g);
    let light =
      (0.81 + 0.12 * sin(strip * 17) + 0.09 * sin(g * 16 + x * 2.5)) *
      (g % 1 < 0.08 ? 0.56 : 1);
    if ((u + sin(strip) * 2 + 4) % 2.1 < 0.035) light *= 0.58;
    light *= 1 - 0.59 * exp(-1.4 * ((x + 0.1) ** 2 + (z + 1.35) ** 2));
    dot(x, 0, z, color(wood, light), s * 0.98);
  });
  plane(3.3, 2.04, 0.028, (a, b, s) => {
    const x = a - 1.65,
      z = b - 0.85,
      m = Math.min(a, b, 3.3 - a, 2.04 - b);
    const pattern = Math.abs(sin(x * 10)) + Math.abs(sin(z * 10));
    const edge = (m < 0.17 && m > 0.12) || m < 0.04;
    const c = edge ? trim : pattern < 0.65 ? [172, 124, 90] : [103, 64, 53];
    dot(x, 0.018, z, color(c, 0.92 - 0.49 * exp(-2 * (x * x + z * z))), s);
  });
  // Back wall, wainscoting, framed prints and a low sofa.
  plane(5.7, 3, 0.043, (u, y, s) => {
    const x = u - 2.85;
    if (r() > 0.85 * Math.min(1, (3 - y) * 2.5, (2.85 - x) * 3)) return;
    const c = y < 0.82 ? [51, 59, 61] : [82, 87, 91];
    dot(x, y, -2.18, color(c, 1.16 - (0.3 * y) / 3 + 0.37 * cos(x * 2.8)), s);
  });
  for (const y of [0.09, 0.84]) beam(-2.8, y, -2.13, 5.44, 0, 0, 0.027, wood);
  for (let j = 0; j < 11; j++)
    beam(-2.8 + 0.5 * j, 0, -2.14, 0, 0.83, 0, 0.015, [78, 72, 65]);
  for (const [x, y, w, h] of [
    [-0.78, 1.91, 0.74, 0.92],
    [0.1, 1.94, 0.74, 0.72],
    [0.79, 1.88, 0.4, 0.54],
  ]) {
    box(x, y - h / 2, -2.09, w, h, 0.045, brass, 0.023);
    plane(w - 0.06, h - 0.06, 0.017, (a, b, s) => {
      const u = a / w,
        v = b / h;
      const c =
        v < 0.33 + 0.12 * cos(u * 7 + x)
          ? [66, 91, 85]
          : v < 0.5 + 0.07 * sin(u * 9)
            ? [142, 120, 96]
            : Math.hypot(u - 0.58, v - 0.66) < 0.14
              ? [231, 120, 62]
              : trim;
      dot(x - w / 2 + 0.03 + a, y - h / 2 + 0.03 + b, -2.042, c, s);
    });
  }
  for (const x of [-1.2, 0.78]) box(x, 0.01, -1.24, 0.1, 0.24, 0.09, wood);
  box(-0.2, 0.17, -1.57, 2.25, 0.22, 0.77, color(blue, 0.68));
  for (let j = -1; j < 2; j++) {
    const x = -0.2 + j * 0.67;
    box(x, 0.35, -1.53, 0.65, 0.15, 0.65, blue, 0.026);
    box(x, 0.48, -1.85, 0.65, 0.49, 0.19, color(blue, 0.91), 0.026);
    beam(x - 0.31, 0.49, -1.19, 0.62, 0, 0, 0.012, [138, 176, 164]);
  }
  for (const j of [-1, 1]) {
    box(-0.2 + 1.07 * j, 0.33, -1.56, 0.165, 0.38, 0.77, blue, 0.022);
    ell(
      -0.2 + 0.77 * j,
      0.678,
      -1.54,
      0.2,
      0.22,
      0.13,
      j < 0 ? brass : [185, 108, 74],
      560,
      0.022,
    );
  }
  // Side window and light curtains.
  plane(3.96, 2.9, 0.041, (u, y, s) => {
    const z = u - 2.18;
    if (r() > Math.min(1, (2.9 - y) * 2, (1.78 - z) * 2.25)) return;
    if (z > -1.35 && z < 0.95 && y > 0.68 && y < 2.54) {
      const q = 0.85 + 0.1 * sin(z * 11) + r() * 0.16;
      dot(
        -2.8,
        y,
        z,
        color(
          y < 1.44 + 0.12 * sin(z * 6)
            ? [151, 139, 92]
            : y > 2.08
              ? [150, 181, 196]
              : [249, 215, 166],
          q,
        ),
        s,
      );
    } else dot(-2.81, y, z, [95, 88, 78], s);
  });
  for (let i = 0; i <= 4; i++)
    beam(-2.76, 0.66, -1.35 + i * 0.575, 0, 1.9, 0, 0.029, coal);
  for (const y of [0.67, 1.72, 2.55])
    beam(-2.76, y, -1.39, 0, 0, 2.41, 0.028, coal);
  for (const m of [-1, 1])
    plane(0.43, 2.54, 0.032, (u, y, s) => {
      dot(
        -2.61 + 0.05 * sin(40 * u),
        y + 0.11,
        -0.2 + m * (1.04 + u + 0.09 * sin(y * 1.82)),
        color(trim, 0.91 + 0.17 * sin(40 * u)),
        s,
      );
    });
  // Lit reading lamp.
  beam(1.75, 0, -1.28, 0, 1.72, 0, 0.024, brass);
  ell(1.75, 0.05, -1.28, 0.25, 0.05, 0.25, brass, 260, 0.023);
  plane(pi * 2, 0.41, 0.028, (u, y, s) => {
    const radius = 0.343 - 0.38 * y;
    dot(
      1.75 + cos(u) * radius,
      y + 1.4,
      -1.28 + sin(u) * radius,
      color(gold, 0.97 + 0.08 * sin(45 * u) - y * 0.28),
      s * 0.7,
    );
  });
  // A walnut console, books and a spreading plant.
  box(-2.13, 0, -1.37, 0.88, 0.76, 0.42, wood);
  for (let j = 0; j < 9; j++) {
    const c = [trim, brass, [87, 99, 113], [155, 66, 49]][j % 4];
    box(
      -2.49 + j * 0.076,
      0.76,
      -1.33,
      0.07,
      0.24 + r() * 0.12,
      0.16,
      c,
      0.018,
    );
  }
  const px = -2.15,
    pz = 0.83;
  ell(px, 0.23, pz, 0.23, 0.295, 0.23, [172, 88, 50], 600, 0.024);
  for (let i = 0; i < 23; i++) {
    const angle = i * 2.4,
      dx = 0.18 + 0.29 * r(),
      yy = 0.53 + r() * 0.85;
    const x = cos(angle) * dx,
      z = sin(angle) * dx;
    beam(px, 0.37, pz, x, yy - 0.37, z, 0.009, [107, 124, 72]);
    plane(0.31, 0.17, 0.019, (u, v, s) => {
      const t = u / 0.31,
        stretch = 0.55 + t,
        off = (v - 0.085) * sin(pi * t);
      dot(
        px + x * stretch + sin(angle) * off,
        yy + 0.105 * sin(t * pi) - t * 0.09,
        pz + z * stretch - cos(angle) * off,
        color([91, 148, 85], 0.58 + 0.51 * r() + 0.2 * sin(angle)),
        s,
      );
    });
  }
}

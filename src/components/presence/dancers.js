// An original pair of articulated figures. All dimensions are in metres.
// Each splat receives a displacement in addition to its rest position.
export function makeDancers(point, random) {
  const { cos, sin, sqrt, abs, max, min, PI, hypot } = Math,
    tau = 2 * PI;
  const clamp = (t) => max(0, min(1, t)),
    noise = () => random() - 0.5;
  const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  const mul = (a, s) => [s * a[0], s * a[1], s * a[2]];
  const mix = (a, b, t) => add(mul(a, 1 - t), mul(b, t));
  const cross = ([x, y, z], [u, v, w]) => [
    y * w - z * v,
    z * u - x * w,
    x * v - y * u,
  ];
  const unit = (p) => mul(p, 1 / (hypot(...p) || 1));
  const X = [1, 0, 0],
    Y = [0, 1, 0],
    Z = [0, 0, 1];
  const gold = [251, 186, 84],
    ink = [41, 30, 31];
  const shirt = [63, 141, 198],
    dress = [238, 112, 54],
    slacks = [47, 59, 82];

  // Rotate the dance floor to place both profiles in view on first load.
  const a = 0.45,
    c = cos(a),
    s = sin(a);
  function emit([x, y, z], normal, color, r, flutter = 0) {
    const [nx, ny, nz] = normal;
    const light = -0.45 * nx + 0.79 * ny + 0.42 * nz;
    const key = 0.735 + 0.38 * max(0, light) + 0.12 * ny + 0.14 * noise();
    const rim = max(0, 0.5 * nx + 0.54 * ny - 0.65 * nz);
    const rgb = color.map((v, k) =>
      min(255, max(0, v * key + [18, 36, 56][k] * rim)),
    );
    const sway = clamp((y - 0.04) / 1.28),
      lift = max(0, 1 - hypot(x, z - 0.37) * 2.55);
    const dx = 0.072 * sway - 0.12 * z * sway + flutter;
    const dz = 0.103 * x * sway + 0.016 * sway + 0.042 * lift;
    const dy = 0.012 * sway + 0.068 * lift * clamp(y - 0.45);
    point(
      c * x + s * z,
      y,
      c * z - s * x,
      rgb,
      r,
      c * dx + s * dz,
      dy,
      c * dz - s * dx,
    );
  }
  // Fibonacci surface samples give even coverage at the poles.
  function oval(center, radii, color, count, r, axes = [X, Y, Z]) {
    const [u, v, w] = axes;
    function basis(x, y, z) {
      return add(add(mul(u, x), mul(v, y)), mul(w, z));
    }
    for (let i = 0; i < count; i++) {
      const y = 1 - ((i + 0.5) * 2) / count,
        h = sqrt(1 - y * y),
        angle = i * 2.39996;
      const x = cos(angle) * h,
        z = sin(angle) * h;
      const [rx, ry, rz] = radii;
      const n = unit(basis(x / rx, y / ry, z / rz));
      emit(add(center, basis(rx * x, ry * y, rz * z)), n, color, r);
    }
  }
  // Sweep a tapered cylinder along a limb. Radii are sampled at equal distances.
  function limb(p, q, radii, color, steps, cols, r) {
    const axis = unit(add(q, mul(p, -1)));
    const u = unit(cross(axis, abs(axis[2]) > 0.88 ? Y : Z)),
      v = cross(u, axis);
    for (let j = 0; j < steps; j++) {
      for (let i = 0; i < cols; i++) {
        const t = clamp((j + 0.5 + 0.56 * noise()) / steps);
        const a = (tau * (i + 0.5 * (j % 2) + 0.42 * noise())) / cols;
        const n = add(mul(u, cos(a)), mul(v, sin(a)));
        const f = t * (radii.length - 1),
          k = min(f | 0, radii.length - 2);
        const radius = radii[k] + (radii[k + 1] - radii[k]) * (f - k);
        const spot = add(mix(p, q, t), mul(n, radius * (1 + 0.025 * noise())));
        emit(spot, n, color, r);
      }
    }
  }
  function line(p, q, width, color, n) {
    for (let j = 0; j <= n; j++) emit(mix(p, q, j / n), Y, color, width);
  }

  for (const woman of [false, true]) {
    const side = woman ? -1 : 1;
    const skin = woman ? [220, 149, 106] : [199, 131, 94];
    const blush = mix(skin, [251, 117, 89], 0.42);
    const cloth = woman ? dress : shirt;
    const hair = woman ? [89, 44, 29] : [48, 35, 35];
    const near = [-side * 0.275, 0, 0.96145],
      front = [side * 0.96145, 0, 0.275];
    const body = [near, Y, front];
    const center = [-side * 0.393, 0, -side * 0.025];
    const local = (x, y, z) =>
      add(center, add(mul(near, x), [front[0] * z, y, front[2] * z]));
    const shoulder = woman ? 1.412 : 1.535;
    const waist = woman ? 1.044 : 1.033;
    const shoe = woman ? [151, 57, 34] : [81, 51, 43];

    // Opposite feet lead. A bent knee and the narrow gap between the
    // trailing heel and ground keep the pose from reading as a march.
    for (const d of [-1, 1]) {
      const lead = d === side;
      const fx = d * (lead ? 0.126 : 0.16);
      const fz = lead ? 0.126 : -0.213;
      const hip = local(0.089 * d, 0.913, 0);
      const knee = local(0.099 * d, 0.514, lead ? 0.115 : -0.04);
      const ankle = local(fx, 0.102, fz);
      if (!woman) {
        limb(
          hip,
          knee,
          [0.102, 0.103, 0.094, 0.081, 0.074, 0.078],
          slacks,
          20,
          24,
          0.016,
        );
        limb(
          knee,
          ankle,
          [0.078, 0.075, 0.078, 0.07, 0.065, 0.063, 0.067, 0.063],
          slacks,
          20,
          21,
          0.016,
        );
        oval(knee, [0.077, 0.06, 0.077], slacks, 86, 0.014);
        limb(
          mix(knee, ankle, 0.935),
          ankle,
          [0.066, 0.067],
          [60, 72, 92],
          3,
          24,
          0.011,
        );
      } else {
        limb(hip, knee, [0.089, 0.099, 0.077, 0.059], skin, 5, 7, 0.026);
        limb(
          knee,
          ankle,
          [0.057, 0.062, 0.065, 0.054, 0.039, 0.032, 0.035],
          skin,
          22,
          19,
          0.013,
        );
      }
      const length = woman ? 0.117 : 0.142;
      const sole = woman ? 0.021 : 0.018;
      oval(
        local(fx, 0.062, fz + 0.038),
        [woman ? 0.04 : 0.056, 0.053, 0.092],
        shoe,
        135,
        0.0105,
        body,
      );
      oval(
        local(fx, 0.043, fz + 0.061),
        [woman ? 0.046 : 0.061, 0.034, length],
        shoe,
        170,
        0.0105,
        body,
      );
      oval(
        local(fx, sole, fz + 0.061),
        [woman ? 0.047 : 0.062, 0.014, length],
        mul(shoe, 0.6),
        140,
        0.0105,
        body,
      );
      if (woman)
        limb(mix(knee, ankle, 0.95), ankle, [0.037, 0.037], shoe, 2, 25, 0.008);
    }
    // The skirt and the bodice join at the belt. Flutes become wider
    // at the hem and lag a little behind each turn.
    if (woman) {
      for (let j = 0; j <= 36; j++)
        for (let i = 0; i < 89; i++) {
          const t = clamp((j + 0.52 * noise()) / 36),
            a = (tau * (i + 0.4 * noise() + 0.5 * (j % 2))) / 89;
          const wave = 11 * a + 2 * t + 0.6 * sin(3 * a);
          const fold = 0.062 * cos(wave) + 0.036 * cos(19 * a - 2 * t);
          const width = 0.117 + 0.094 * sin(t * 2.3) + 0.17 * t * t;
          const x = cos(a) * (width + fold * t * t);
          const z = sin(a) * (width - 0.025 + fold * t * t) - 0.067 * t * t;
          const edge = 0.026 * cos(5 * a) + 0.049 * sin(a) + 0.025 * cos(a);
          const y = waist - t * (0.688 + edge);
          const col =
            j === 35
              ? gold
              : mul(mix(dress, [201, 61, 48], t), 1 + 0.17 * cos(wave));
          emit(
            local(x, y, z),
            add(mul(near, cos(a)), mul(front, sin(a))),
            col,
            0.012 + 0.009 * t,
            -0.075 * t * t,
          );
        }
    } else {
      oval(local(0, 0.936, 0), [0.181, 0.151, 0.127], slacks, 390, 0.014, body);
    }

    const neck = local(0, shoulder + 0.06, 0.041);
    limb(
      local(0, shoulder - 0.021, 0.02),
      add(neck, [0, 0.057, 0]),
      [0.076, 0.064, 0.058],
      skin,
      12,
      27,
      0.0095,
    );
    // Fitted silhouette, open neck, cuffs and a folded collar.
    const silhouette = woman
      ? [
          [0.119, 0.096],
          [0.128, 0.099],
          [0.143, 0.112],
          [0.154, 0.126],
          [0.16, 0.132],
          [0.166, 0.127],
          [0.182, 0.099],
          [0.176, 0.08],
          [0.067, 0.06],
        ]
      : [
          [0.168, 0.127],
          [0.168, 0.126],
          [0.153, 0.114],
          [0.171, 0.118],
          [0.187, 0.121],
          [0.197, 0.125],
          [0.213, 0.119],
          [0.225, 0.095],
          [0.081, 0.067],
        ];
    for (let j = 0; j <= 27; j++)
      for (let i = 0; i < 47; i++) {
        const t = clamp((j + 0.55 * noise()) / 27),
          y = waist + t * (shoulder + 0.036 - waist);
        const a = (tau * (i + 0.5 * (j % 2) + 0.48 * noise())) / 47;
        const f = t * 8,
          k = min(f | 0, 7);
        const radius = (dim) =>
          silhouette[k][dim] * (1 + k - f) + silhouette[k + 1][dim] * (f - k);
        const dx = cos(a),
          dz = sin(a);
        const x = radius(0) * dx,
          z = radius(1) * dz + 0.031 * t;
        let col = mul(cloth, 0.975 + 0.05 * sin(16 * a + 6 * t));
        if (woman) {
          if (t > 0.693 + 0.245 * abs(dx) && dz > 0) col = skin;
          if (j < 3) col = j === 2 ? gold : [189, 70, 42];
        } else {
          if (t > 0.78 + 0.41 * abs(dx) && dz > 0) col = skin;
          if (j < 2) col = [82, 48, 37];
          if (abs(dx) < 0.047 && dz > 0 && t < 0.79)
            col = j % 5 === 0 ? [218, 219, 201] : [76, 160, 205];
        }
        emit(
          local(x, y, z),
          unit(
            add(add(mul(near, dx), mul(front, dz)), [0, t > 0.88 ? 0.9 : 0, 0]),
          ),
          col,
          0.015,
        );
      }
    if (!woman) {
      for (const d of [-1, 1]) {
        const tip = local(0.075 * d, shoulder - 0.066, 0.16);
        for (let i = 0; i < 11; i++) {
          const top = local(
            d * (0.034 + i * 0.007),
            shoulder + 0.046,
            0.101 - 0.002 * i,
          );
          line(tip, top, 0.009, [78, 145, 194], 12);
        }
      }
    }

    // A ballroom hold, higher in front. Knuckles and fingers overlap at
    // both contacts. The same displacement field keeps both hands together.
    for (const d of [-1, 1]) {
      const high = d === 1;
      const arm = local(d * (woman ? 0.166 : 0.203), shoulder - 0.031, 0.012);
      const elbow = high
        ? woman
          ? [0.324, 1.171, 0.315]
          : [-0.35, 1.226, 0.32]
        : woman
          ? [0.307, 1.124, -0.218]
          : [-0.25, 1.195, -0.305];
      const wrist = high
        ? [-side * 0.088, 1.364 - side * 0.009, 0.38 + side * 0.017]
        : [-side * 0.084, 1.006 - side * 0.007, -0.18 + side * 0.014];
      const shoulderCap = woman ? 0.054 : 0.076;
      const mid = woman ? 0.046 : 0.064;
      const r = woman ? 0.043 : 0.051;
      oval(
        arm,
        [shoulderCap, 0.071, shoulderCap],
        woman ? skin : shirt,
        190,
        0.01,
      );
      limb(
        arm,
        elbow,
        [shoulderCap, shoulderCap * 1.04, mid * 1.08, mid, r],
        woman ? skin : shirt,
        20,
        18,
        0.0135,
      );
      oval(elbow, [r, r, r], woman ? skin : shirt, 100, 0.011);
      if (!woman) {
        const sleeve = mix(elbow, wrist, 0.19);
        limb(
          elbow,
          sleeve,
          [0.052, 0.054, 0.061],
          [70, 142, 193],
          5,
          23,
          0.011,
        );
        limb(
          mix(elbow, wrist, 0.13),
          sleeve,
          [0.064, 0.063],
          [117, 185, 222],
          3,
          26,
          0.009,
        );
      }
      limb(
        mix(elbow, wrist, woman ? 0 : 0.19),
        wrist,
        [r * 0.955, r * 1.04, 0.035, 0.027],
        skin,
        16,
        19,
        0.011,
      );
      if (woman && high) {
        limb(
          mix(elbow, wrist, 0.84),
          mix(elbow, wrist, 0.9),
          [0.035, 0.034],
          gold,
          2,
          22,
          0.0075,
        );
      }
      const hand = high
        ? [-side * 0.034, 1.397 - side * 0.012, 0.379 + side * 0.017]
        : [-side * 0.031, 0.992 - side * 0.014, -0.185 + side * 0.012];
      const lean = high ? 0.54 : -0.23;
      const across = unit([side, lean, 0]),
        up = unit([-side * lean, 1, 0]);
      oval(hand, [0.064, 0.04, 0.019], skin, 124, 0.0095, [across, up, Z]);
      for (let f = 0; f < 4; f++) {
        const base = add(
          add(hand, mul(up, (f - 1.5) * 0.016)),
          mul(across, 0.032),
        );
        const knuckle = add(base, [
          side * (0.033 + f * 0.004),
          high ? 0.03 : -0.007,
          -side * 0.007,
        ]);
        const tip = add(knuckle, [side * 0.017, -0.009, -side * 0.03]);
        line(base, knuckle, 0.009, skin, 7);
        line(knuckle, tip, 0.008, blush, 5);
      }
      line(
        add(hand, mul(up, 0.034)),
        add(hand, [side * 0.05, 0.042, -side * 0.026]),
        0.012,
        skin,
        9,
      );
    }

    // Each head has a slight inclination toward the other dancer.
    const nod = woman ? 0.167 : -0.137;
    const yaw = woman ? 0.19 : 0.114;
    const lateral = [-side * sin(yaw), 0, cos(yaw)];
    const forward = [side * cos(yaw) * cos(nod), sin(nod), sin(yaw) * cos(nod)];
    const vertical = [
      -side * cos(yaw) * sin(nod),
      cos(nod),
      -sin(yaw) * sin(nod),
    ];
    const axes = [lateral, vertical, forward];
    const pivot = local(0, shoulder + 0.159, 0.046);
    const scale = woman ? 0.93 : 1;
    const head = (x, y, z) =>
      add(
        pivot,
        mul(
          add(mul(lateral, x), add(mul(vertical, y), mul(forward, z))),
          scale,
        ),
      );
    const headNormal = (x, y, z) =>
      unit(add(mul(lateral, x), add(mul(vertical, y), mul(forward, z))));
    // Rings from chin to crown, each described by height, width and depth.
    const profile = [
      [-0.113, 0.023, 0.033, 0.044],
      [-0.103, 0.042, 0.05, 0.033],
      [-0.086, 0.057, 0.068, 0.015],
      [-0.061, 0.068, 0.081, 0.003],
      [-0.039, 0.076, 0.089, -0.003],
      [-0.024, 0.079, 0.092, -0.005],
      [0.001, 0.079, 0.09, -0.008],
      [0.02, 0.081, 0.094, -0.009],
      [0.056, 0.084, 0.095, -0.014],
      [0.081, 0.077, 0.085, -0.014],
      [0.101, 0.059, 0.069, -0.015],
      [0.117, 0.026, 0.033, -0.011],
    ];
    for (let j = 0; j < 36; j++)
      for (let i = 0; i < 58; i++) {
        const f = clamp((j + 0.5 + 0.5 * noise()) / 36) * 11,
          k = min(10, f | 0);
        const at = (dim) =>
          profile[k][dim] * (1 + k - f) + profile[k + 1][dim] * (f - k);
        const a = (tau * (i + 0.5 * (j % 2) + 0.35 * noise())) / 58;
        const y = at(0),
          dx = cos(a),
          dz = sin(a);
        const x = at(1) * dx;
        // Slightly flatter at the eye sockets, with fuller cheeks.
        const z = at(3) + at(2) * dz + 0.015 * dz * dx * dx;
        let col = skin;
        if (y < -0.072 + 0.032 * abs(dx) && !woman) col = mix(skin, hair, 0.47);
        if (y > -0.052 && y < -0.024 && abs(dx) > 0.27 && dz > 0)
          col = mix(col, blush, 0.68);
        if (dz < -0.47 || y > 0.078 - 0.04 * abs(dx)) col = hair;
        emit(head(x, y, z), headNormal(dx, y * 4, dz), col, 0.007);
      }
    for (const d of [-1, 1]) {
      oval(
        head(d * 0.077, -0.015, -0.004),
        [0.015, 0.028, 0.018],
        blush,
        84,
        0.005,
        axes,
      );
      oval(
        head(d * 0.088, -0.014, -0.003),
        [0.004, 0.012, 0.008],
        mul(blush, 0.72),
        25,
        0.004,
        axes,
      );
      if (woman) {
        line(
          head(d * 0.081, -0.035, 0),
          head(d * 0.082, -0.057, 0),
          0.0035,
          gold,
          7,
        );
        oval(
          head(d * 0.082, -0.055, 0),
          [0.006, 0.007, 0.006],
          [255, 236, 181],
          18,
          0.004,
        );
      }
      // Small dark lashes follow the brow and the upper cheek.
      oval(
        head(d * 0.031, -0.005, 0.078),
        [0.012, 0.004, 0.003],
        [237, 205, 178],
        20,
        0.003,
        axes,
      );
      oval(
        head(d * 0.029, -0.004, 0.082),
        [0.0045, 0.004, 0.003],
        ink,
        12,
        0.003,
        axes,
      );
      for (let j = 0; j < 12; j++) {
        const t = j / 11,
          x = d * (0.018 + 0.03 * t);
        emit(
          head(x, -0.004 + 0.004 * sin(t * PI), 0.083 - 0.01 * t * t),
          forward,
          ink,
          0.0027,
        );
        emit(
          head(x, 0.009 + 0.005 * sin(t * PI), 0.086 - 0.009 * t * t),
          forward,
          hair,
          0.0035,
        );
      }
    }
    limb(
      head(0, 0.009, 0.082),
      head(0, -0.036, 0.099),
      [0.008, 0.009, 0.013],
      skin,
      11,
      11,
      0.0045,
    );
    oval(
      head(0, -0.038, 0.098),
      [0.015, 0.008, 0.012],
      mix(skin, blush, 0.48),
      50,
      0.004,
      axes,
    );
    for (let i = -12; i <= 12; i++) {
      const t = i / 12;
      const lip = woman ? [158, 51, 43] : [122, 65, 54];
      emit(
        head(t * 0.024, -0.063 + 0.007 * t * t, 0.089 - 0.006 * t * t),
        forward,
        lip,
        0.004,
      );
      emit(
        head(t * 0.021, -0.068 + 0.007 * t * t, 0.088 - 0.006 * t * t),
        forward,
        mix(blush, lip, 0.57),
        0.0033,
      );
    }
    // A swept wave and tapered temples, or a pinned-up halo of curls.
    oval(
      head(0, 0.066, -0.028),
      [0.092, 0.073, 0.1],
      hair,
      woman ? 290 : 420,
      0.011,
      axes,
    );
    oval(
      head(0, 0.029, -0.075),
      [0.083, 0.09, 0.057],
      hair,
      woman ? 220 : 295,
      0.011,
      axes,
    );
    if (!woman) {
      for (const d of [-1, 1])
        oval(
          head(d * 0.073, 0.04, -0.012),
          [0.017, 0.044, 0.064],
          hair,
          165,
          0.007,
          axes,
        );
      for (let j = 0; j < 24; j++) {
        const t = j / 23,
          x = 0.081 * (2 * t - 1);
        const strand = mul(hair, 0.77 + random() * 0.74);
        for (let k = 0; k < 28; k++) {
          const a = (k / 27) * 1.97;
          const shape = 1 - 0.42 * (2 * t - 1) ** 2;
          emit(
            head(
              x - 0.025 * sin(a),
              0.064 + 0.087 * sin(a) * shape,
              0.092 * cos(a) * shape,
            ),
            headNormal(x / 0.16, sin(a), cos(a)),
            strand,
            0.0078,
          );
        }
      }
    } else {
      oval(head(0, 0.08, -0.131), [0.073, 0.086, 0.07], hair, 370, 0.01, axes);
      for (let i = 0; i < 82; i++) {
        const phi = tau * random(),
          theta = random() * (1.62 - 0.55 * cos(phi));
        const x = 0.094 * sin(theta) * sin(phi),
          y = 0.123 * cos(theta),
          z = 0.127 * sin(theta) * cos(phi);
        const p =
          i < 56
            ? head(x, 0.027 + y, z - 0.017)
            : head(x * 0.78, 0.08 + y * 0.72, z * 0.56 - 0.138);
        const col = mix(hair, [162, 83, 42], random() * 0.8);
        oval(p, [0.021, 0.023, 0.021], col, 20, 0.0095, axes);
      }
      for (const d of [-1, 1])
        for (let i = 0; i < 4; i++) {
          const depth = 0.032 + noise() * 0.028;
          for (let k = 0; k < 31; k++) {
            const t = k / 30,
              twist = t * 11 + i * 0.48;
            const p = head(
              d * (0.075 + 0.01 * cos(twist)),
              0.054 - 0.147 * t,
              depth + 0.01 * sin(twist),
            );
            emit(
              p,
              headNormal(cos(twist), 0, sin(twist)),
              hair,
              0.006 - 0.003 * t,
            );
          }
        }
    }
  }
}

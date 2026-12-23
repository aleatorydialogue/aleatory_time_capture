import { makeRoom } from "./room.js";
import { makeDancers } from "./dancers.js";
// A small illustrative point renderer. All positions are authored, with no capture data.
export function sceneRenderer(canvas, overlay) {
  let seed = 294731;
  const random = () =>
    (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  const points = [];
  function point(x, y, z, c, size, dx = 0, dy = 0, dz = 0) {
    points.push(
      x,
      y,
      z,
      size,
      c[0] / 255,
      c[1] / 255,
      c[2] / 255,
      random(),
      dx,
      dy,
      dz,
    );
  }
  makeRoom(point, random);
  const split = points.length / 11;
  makeDancers(point, random);
  const data = new Float32Array(points),
    count = data.length / 11;
  points.length = 0;
  const ink = overlay.getContext("2d");
  const gl = canvas.getContext("webgl", {
    alpha: true,
    antialias: false,
    premultipliedAlpha: true,
  });
  let program;
  function init() {
    const vertex = `attribute vec4 pos, paint;
    attribute vec3 shift;
    uniform vec4 frame,eye;
    uniform vec4 mode;
    uniform vec4 turn;
    varying vec4 tint;
    void main(){
      vec3 p=pos.xyz+shift*mode.x;
      p.xz=mat2(turn.x,-turn.y,turn.y,turn.x)*p.xz;
      float noise=paint.w;
      float amount=1.-smoothstep(noise*.74,noise*.74+.26,mode.y);
      p+=vec3(sin(noise*832.),cos(noise*326.),sin(noise*217.))*amount*.65;
      p.y-=frame.w;
      float x=dot(p.xz,eye.xy);
      float depth=dot(p.xz,vec2(-eye.y,eye.x));
      float y=eye.z*p.y-eye.w*depth;
      float d=frame.z-eye.z*depth-eye.w*p.y;
      gl_Position=vec4(x*frame.x,y*frame.y,d*.12-.9,d);
      gl_PointSize=clamp(pos.w*turn.z/d,1.,52.);
      float scan=exp(-28.*abs(p.x-mode.w));
      vec3 color=paint.rgb*(1.-amount*.55);
      color=mix(color,vec3(.38,.8,1.),mode.z*.7);
      color+=vec3(.17,.8,.56)*scan;
      tint=vec4(color*turn.w,(1.-amount)*(.95+noise*.21)*step(0.,d)*(turn.w>1.?2.65:1.));
    }`;
    const pixel = `precision mediump float;
    varying vec4 tint;
    void main(){
      vec2 delta=gl_PointCoord-.5;
      float a=min(.99,tint.a*exp(-11.*dot(delta,delta)));
      if(a<.105)discard;
      gl_FragColor=vec4(tint.rgb*a,a);
    }`;
    function shader(type, code) {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, code);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS))
        throw Error(gl.getShaderInfoLog(sh));
      return sh;
    }
    program = gl.createProgram();
    gl.attachShader(program, shader(gl.VERTEX_SHADER, vertex));
    gl.attachShader(program, shader(gl.FRAGMENT_SHADER, pixel));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS))
      throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    for (const [name, n, o] of [
      ["pos", 4, 0],
      ["paint", 4, 4],
      ["shift", 3, 8],
    ]) {
      const loc = gl.getAttribLocation(program, name);
      gl.vertexAttribPointer(loc, n, gl.FLOAT, false, 44, 4 * o);
      gl.enableVertexAttribArray(loc);
    }
    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    for (const name of ["frame", "eye", "turn", "mode"])
      uniforms[name] = gl.getUniformLocation(program, name);
  }
  const uniforms = {};
  if (gl) {
    init();
    canvas.addEventListener("webglcontextlost", (e) => e.preventDefault());
    canvas.addEventListener("webglcontextrestored", init);
  }
  const ctx = gl ? null : canvas.getContext("2d");
  let w, h, ratio;
  function size() {
    w = overlay.clientWidth;
    h = overlay.clientHeight;
    ratio = Math.min(devicePixelRatio || 1, 2, 1680 / Math.max(w, h, 1));
    for (const c of [canvas, overlay]) {
      c.width = w * ratio;
      c.height = h * ratio;
    }
    ink.setTransform(ratio, 0, 0, ratio, 0, 0);
    if (ctx) ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  }
  const { sin, cos, PI } = Math;
  // Camera in world space, shared with the diagram annotations.
  function draw(s) {
    if (!(w * h)) return;
    const {
      yaw,
      pitch,
      distance: d,
      level,
      clock: t,
      chapter: k,
      room,
      people,
      time,
      expanded,
    } = s;
    const c = cos(yaw),
      u = sin(yaw),
      a = cos(pitch),
      b = sin(pitch);
    const f = Math.min(w / 1.42, h) * 1.75,
      angle = 0.3 * sin(t * 0.63),
      v = sin(t * 1.5);
    const ca = cos(angle),
      sa = sin(angle);
    const project = (x, y, z) => {
      const e = x * u + z * c,
        scale = f / (d - e * a - (y - level) * b);
      return [
        w / 2 + (c * x - u * z) * scale,
        h / 2 - ((y - level) * a - e * b) * scale,
        scale,
      ];
    };
    if (gl) {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniform4f(uniforms.frame, (2 * f) / w, (2 * f) / h, d, level);
      gl.uniform4f(uniforms.eye, c, -u, a, b);
      if (room > 0.003) {
        gl.uniform4f(
          uniforms.turn,
          1,
          0,
          3.05 * f * ratio,
          k === 3 ? 1 : k === 6 ? 0.55 : 0.78,
        );
        gl.uniform4f(
          uniforms.mode,
          0,
          room,
          s.mapping,
          k === 3 ? ((time * 0.8) % 7) - 3.5 : -6,
        );
        gl.drawArrays(gl.POINTS, 0, split);
      }
      if (people > 0.003) {
        gl.uniform4f(uniforms.turn, ca, sa, 3.7 * f * ratio, 1.17);
        gl.uniform4f(
          uniforms.mode,
          v,
          people,
          s.mapping * 0.68,
          k === 4 ? 2.2 * sin(time * 1.25) : -6,
        );
        gl.drawArrays(gl.POINTS, split, count - split);
      }
    } else {
      // Portable software fallback, also preserves orbit and layer controls.
      ctx.clearRect(0, 0, w, h);
      const stride = 33,
        stream = [];
      for (let i = 0; i < data.length; i += stride) {
        const human = i >= split * 11;
        if (data[i + 7] > (human ? people : room)) continue;
        const x = data[i] + data[i + 8] * v,
          y = data[i + 1] + data[i + 9] * v,
          z = data[i + 2] + data[i + 10] * v;
        const [px, py, scale] = human
          ? project(x * ca + z * sa, y, z * ca - x * sa)
          : project(x, y, z);
        stream.push([px, py, scale, i]);
      }
      stream.sort((x, y) => x[2] - y[2]);
      for (const [x, y, scale, i] of stream) {
        const rad = data[i + 3] * scale * 1.16;
        ctx.fillStyle =
          "rgba(" +
          Math.floor(data[i + 4] * 240) +
          "," +
          Math.floor(data[i + 5] * 240) +
          "," +
          Math.floor(data[i + 6] * 240) +
          ",.83)";
        ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
      }
    }
    ink.clearRect(0, 0, w, h);
    if (k > 2) return;
    const blue = "#47B9F8",
      green = "#39E879",
      amber = "#F2EC51";
    const g = ink,
      sz = expanded && w > 480 ? 1 : 0.75;
    function path(coords, stroke, alpha, weight = 1, dash = [], fill) {
      g.globalAlpha = alpha;
      g.lineWidth = weight;
      g.strokeStyle = stroke;
      g.setLineDash(dash);
      g.beginPath();
      coords.forEach(([x, y]) => g.lineTo(x, y));
      g.stroke();
      if (fill) {
        g.fillStyle = fill;
        g.fill();
      }
      g.globalAlpha = 1;
      g.setLineDash([]);
    }
    function circle(x, y, r, color) {
      g.fillStyle = color;
      g.beginPath();
      g.arc(x, y, r, 0, PI * 2);
      g.fill();
    }
    function device(p, phone, bright) {
      const [x, y] = p,
        color = phone ? green : blue;
      g.save();
      g.translate(x, y);
      g.scale(sz, sz);
      g.globalAlpha = bright ? 1 : 0.78;
      g.lineWidth = 1.7;
      g.strokeStyle = color;
      g.fillStyle = "#0B0D12";
      g.shadowBlur = bright ? 13 : 3;
      g.shadowColor = color;
      g.beginPath();
      if (phone) g.roundRect(-8, -15, 16, 30, 3);
      else g.roundRect(-13, -9, 26, 18, 4);
      g.fill();
      g.stroke();
      g.shadowBlur = 0;
      if (phone) {
        circle(-3, -9, 2, color);
        path(
          [
            [-3, 10],
            [3, 10],
          ],
          green,
          1,
          1.5,
        );
      } else {
        circle(4, 0, 5.6, color);
        circle(4, 0, 3.9, "#0B0D12");
        circle(5, -1, 1.5, "white");
        circle(-7, -3, 1.6, bright ? green : blue);
        path(
          [
            [-3, 10],
            [-8, 17],
          ],
          color,
          0.85,
          1.4,
        );
        path(
          [
            [2, 10],
            [7, 17],
          ],
          color,
          0.85,
          1.4,
        );
      }
      g.restore();
    }
    const cams = [
      [-2.39, 1.44, -0.93],
      [-2.26, 1.38, 1.06],
      [-1.24, 1.26, 2.1],
      [1.24, 1.26, 2.1],
      [2.31, 1.38, 0.85],
      [2.31, 1.44, -1.16],
    ];
    const focus = project(0, 1.15, 0);
    const devices = cams.map((p) => project(...p));
    const picked = Math.floor(time * 0.85) % 6;
    devices.forEach(([x, y], i) => {
      const bright = k === 2 || (k === 0 && i === picked);
      const target = k === 2 ? project(0, 1.25, 0.2) : focus;
      path(
        [[x, y], target],
        k === 2 ? amber : blue,
        bright ? 0.9 : 0.56,
        bright ? 1.5 : 1,
        [3, 4],
      );
      if (bright && k === 0) {
        const spread = Math.atan2(target[1] - y, target[0] - x),
          len = Math.hypot(target[0] - x, target[1] - y);
        const pts = [-0.28, 0.28].map((a) => [
          x + len * cos(spread + a),
          y + len * sin(spread + a),
        ]);
        path([[x, y], ...pts, [x, y]], blue, 0.15, 1, [], blue);
      }
    });
    devices.forEach((p, i) =>
      device(p, false, (k === 0 && i === picked) || k === 2),
    );
    if (k === 1) {
      const route = [];
      for (let i = 0; i <= 100; i++) {
        const q = -0.58 + i * 0.036;
        route.push(project(1.86 * cos(q), 1.19 + 0.2 * sin(q), 1.71 * sin(q)));
      }
      const n = 1 + Math.floor((0.5 - 0.5 * cos(time * 0.68)) * 99);
      path(route, green, 0.66, 1.5, [3, 4]);
      path(route.slice(0, n + 1), green, 0.98, 2);
      path([route[n], focus], green, 0.8, 1, [3, 4]);
      device(route[n], true, true);
    }
    if (k === 2) {
      const [x, y] = project(0, 1.25, 0.2);
      circle(x, y, 4, amber);
      g.strokeStyle = amber;
      g.beginPath();
      g.arc(x, y, 9 + 4 * sin(time * 3), 0, PI * 2);
      g.stroke();
    }
  }
  size();
  return { draw, size, software: !gl };
}

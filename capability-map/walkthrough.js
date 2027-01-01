'use strict';
const domains = [
  {
    name: 'Cloud, Network & Modern Workplace',
    description:
      'Connect your people and systems with dependable cloud foundations, networking and modern workplace tools.',
    tags: ['Cloud infrastructure', 'Microsoft 365', 'Networking', 'Licensing'],
    url: 'https://www.skunkworks.africa/cloud-assessment/',
    action: 'Explore cloud assessment ↗',
  },
  {
    name: 'AI & Automation',
    description:
      'Turn ideas into practical improvements with AI, connected workflows and automation that supports your people.',
    tags: ['AI solutions', 'Workflow automation', 'Integration'],
    url: 'https://store.skunkworks.africa/collections/ai-and-automation-solutions',
    action: 'Explore AI solutions ↗',
  },
  {
    name: 'Cybersecurity',
    description:
      'Strengthen your security posture and protect the people, systems and information your organisation relies on.',
    tags: ['Identity', 'Security assessments', 'Resilience'],
    url: 'https://store.skunkworks.africa/collections/cybersecurity-solutions',
    action: 'Explore cybersecurity ↗',
  },
  {
    name: 'Managed IT Services',
    description:
      'Keep essential technology running with ongoing operational support, monitoring and maintenance.',
    tags: ['Managed operations', 'Monitoring', 'Support'],
    url: 'https://www.skunkworks.africa/#contact',
    action: 'Discuss managed services ↗',
  },
  {
    name: 'Training & Certification',
    description:
      'Build lasting skills through practical learning, certification pathways and hands-on experience.',
    tags: ['Training', 'Certification', 'Practical labs'],
    url: 'https://www.skunkworksacademy.com/',
    action: 'Explore the Academy ↗',
  },
];
// Metres, Y up. Each bay faces the visitor along +Z.
const spacing = 7.6,
  duration = 34;
const stone = 0x69696a,
  iron = 0x262931,
  dark = 0x101318,
  alloy = 0x92969a,
  chrome = 0xd7d5cb,
  white = 0xe9e8e0,
  oak = 0xa0704a,
  copper = 0xf79131,
  cool = 0xbceaff,
  warm = 0xffdcaf;
function gallery() {
  const data = [];
  let origin = 0;
  function vertex(p, n, col, uv, kind) {
    data.push(
      p[0] + origin,
      p[1],
      p[2],
      ...n,
      (col >> 16) / 255,
      ((col >> 8) & 255) / 255,
      (col & 255) / 255,
      uv[0],
      uv[1],
      kind,
    );
  }
  function quad(a, b, c, d, n, color, kind = 0, tile = [0, 0, 0, 0]) {
    const [u, v, w, h] = tile;
    const uv = [
      [u, v + h],
      [u + w, v + h],
      [u + w, v],
      [u, v],
    ].map(([x, y]) => [x / 4096, y / 2048]);
    const p = [a, b, c, d];
    for (const j of [0, 1, 2, 0, 2, 3]) vertex(p[j], n, color, uv[j], kind);
  }
  function box(x, y, z, w, h, d, color, kind = 0, roll = 0, yaw = 0) {
    const cr = Math.cos(roll),
      sr = Math.sin(roll),
      co = Math.cos(yaw),
      si = Math.sin(yaw);
    function v(i, j, k) {
      const px = i * cr - j * sr;
      return [px * co + k * si, i * sr + j * cr, k * co - px * si];
    }
    function p(i, j, k) {
      const a = v((i * w) / 2, (j * h) / 2, (k * d) / 2);
      return [a[0] + x, a[1] + y, a[2] + z];
    }
    const a = p(-1, -1, 1),
      b = p(1, -1, 1),
      c = p(1, 1, 1),
      d1 = p(-1, 1, 1),
      e = p(-1, -1, -1),
      f = p(1, -1, -1),
      g = p(1, 1, -1),
      h1 = p(-1, 1, -1);
    quad(a, b, c, d1, v(0, 0, 1), color, kind);
    quad(f, e, h1, g, v(0, 0, -1), color, kind);
    quad(e, a, d1, h1, v(-1, 0, 0), color, kind);
    quad(b, f, g, c, v(1, 0, 0), color, kind);
    quad(d1, c, g, h1, v(0, 1, 0), color, kind);
    quad(e, f, b, a, v(0, -1, 0), color, kind);
  }
  function screen(x, y, z, w, h, tile, yaw = 0, kind = 3) {
    const s = Math.sin(yaw),
      c = Math.cos(yaw),
      p = (i, j) => [x + (i * c * w) / 2, y + (j * h) / 2, z - (i * s * w) / 2];
    quad(p(-1, -1), p(1, -1), p(1, 1), p(-1, 1), [s, 0, c], white, kind, tile);
  }
  function drum(x, y, z, r, length, color, axis = 'y', kind = 1, count = 40) {
    const map = (a, b, c) => (axis === 'z' ? [a, b, c] : axis === 'x' ? [c, a, b] : [a, c, b]);
    const point = (a, b, c) => {
      let p = map(a, b, c);
      return [x + p[0], y + p[1], z + p[2]];
    };
    for (let i = 0; i < count; i++) {
      const a = (i * 2 * Math.PI) / count,
        b = ((i + 1) * 2 * Math.PI) / count;
      let side = (angle, k) => point(Math.cos(angle) * r, Math.sin(angle) * r, (k * length) / 2);
      const p = [side(a, -1), side(b, -1), side(b, 1), side(a, 1)];
      const n = (t) => map(Math.cos(t), Math.sin(t), 0);
      for (let j of [0, 1, 2, 0, 2, 3]) vertex(p[j], n(j === 1 || j === 2 ? b : a), color, [0, 0], kind);
      for (let k of [-1, 1])
        for (let q of [side(a, k), side(b, k), point(0, 0, (k * length) / 2)])
          vertex(q, map(0, 0, k), color, [0, 0], kind);
    }
  }
  function blade(x, y, z, w, h, angle) {
    const a = Math.cos(angle),
      b = Math.sin(angle);
    const point = (u, v, t) => [x + a * u - b * v, y + t, z + b * u + a * v];
    const tip = point(h * 0.39, 0, h * 0.85);
    for (let s of [-1, 1]) {
      quad(
        point(0, 0, 0),
        point(h * 0.08, w * s, h * 0.44),
        tip,
        point(h * 0.18, 0, h * 0.56),
        [a * 0.65, 0.55, b * 0.65],
        s < 0 ? 0x446142 : 0x688450,
        0,
      );
    }
  }
  function planter(x, z) {
    drum(x, 0.27, z, 0.31, 0.54, iron);
    drum(x, 0.525, z, 0.319, 0.026, chrome);
    drum(x, 0.55, z, 0.285, 0.022, dark);
    for (let i = 0; i < 29; i++) blade(x, 0.551, z, 0.08, 1 + 0.47 * Math.sin(32 * i), i * 2.4);
  }
  function robot() {
    box(1.22, 0.234, -0.82, 2.36, 0.464, 0.98, iron, 1);
    box(1.22, 0.463, -0.82, 2.38, 0.037, 0.99, alloy, 1);
    box(1.22, 0.322, -0.319, 2.32, 0.021, 0.022, warm, 2);
    drum(0, 0.2, -0.5, 0.93, 0.4, iron);
    drum(0, 0.415, -0.5, 0.9, 0.035, alloy);
    drum(0, 0.468, -0.5, 0.59, 0.073, dark);
    drum(0, 0.609, -0.5, 0.47, 0.23, copper);
    function arm(x, y, X, Y, w, z, color) {
      const a = Math.atan2(Y - y, X - x);
      box((x + X) / 2, (y + Y) / 2, z, Math.hypot(X - x, Y - y), w, 0.35, color, 1, a);
      box((x + X) / 2, (y + Y) / 2, z + 0.187, Math.hypot(X - x, Y - y) * 0.61, w * 0.27, 0.025, iron, 1, a);
    }
    function hinge(x, y, z, r) {
      drum(x, y, z, r, 0.51, copper, 'z');
      drum(x, y, z + 0.27, r * 0.78, 0.065, iron, 'z');
      drum(x, y, z + 0.31, r * 0.43, 0.035, alloy, 'z');
      for (let i = 0; i < 8; i++)
        drum(
          x + r * 0.61 * Math.cos((i * Math.PI) / 4),
          y + r * 0.61 * Math.sin((i * Math.PI) / 4),
          z + 0.314,
          0.014,
          0.03,
          chrome,
          'z',
          1,
          6,
        );
    }
    arm(0, 0.87, -0.59, 2.12, 0.38, -0.49, copper);
    arm(-0.59, 2.12, 0.8, 2.41, 0.33, -0.45, copper);
    arm(0.8, 2.41, 1.22, 1.9, 0.22, -0.49, chrome);
    hinge(0, 0.87, -0.47, 0.31);
    hinge(-0.59, 2.12, -0.43, 0.28);
    hinge(0.8, 2.41, -0.46, 0.21);
    drum(1.22, 1.89, -0.49, 0.14, 0.25, iron);
    drum(1.22, 1.74, -0.49, 0.15, 0.051, alloy);
    for (let s of [-1, 1]) {
      box(1.22 + s * 0.12, 1.59, -0.49, 0.055, 0.28, 0.105, iron, 7, -s * 0.2);
      box(1.22 + s * 0.12, 1.4, -0.49, 0.05, 0.16, 0.09, alloy, 7, s * 0.25);
      for (let i = 0; i < 14; i++) {
        drum(1.22 + s * 0.84, 0.497 + i * 0.035, -0.82, 0.23, 0.03, alloy, 'y', 1, 20);
      }
    }
    for (let i = 0; i < 22; i++) {
      let a = (i / 21) * Math.PI;
      box(
        0.13 - 0.82 * Math.cos(a),
        2.24 + 0.65 * Math.sin(a),
        -0.55,
        0.146,
        0.065,
        0.075,
        dark,
        0,
        Math.PI / 2 - a,
      );
    }
  }
  function vault() {
    const y = 1.45;
    box(0, y, -0.9, 3.18, 2.9, 0.63, iron, 1);
    for (let [z, r, c] of [
      [-0.54, 1.42, alloy],
      [-0.45, 1.36, dark],
      [-0.39, 1.29, chrome],
      [-0.32, 1.25, stone],
      [-0.25, 1.18, iron],
      [-0.16, 1.09, alloy],
      [-0.09, 1.025, iron],
    ])
      drum(0, y, z, r, 0.12, c, 'z', 1, 88);
    for (let i = 0; i < 24; i++) {
      const a = (Math.PI * i) / 12,
        x = Math.cos(a),
        j = Math.sin(a);
      drum(1.22 * x, y + 1.22 * j, -0.232, 0.037, 0.11, chrome, 'z', 1, 6);
      if (i % 3) continue;
      box(0.75 * x, y + 0.75 * j, 0.018, 0.57, 0.09, 0.1, alloy, 1, a);
      box(0.88 * x, y + 0.88 * j, 0.058, 0.17, 0.2, 0.081, chrome, 1, a);
      box(0.336 * x, y + 0.336 * j, 0.185, 0.56, 0.048, 0.062, chrome, 8, a);
    }
    for (let i = 0; i < 64; i++) {
      const a = (i * Math.PI) / 32;
      box(0.587 * Math.cos(a), y + 0.587 * Math.sin(a), 0.182, 0.061, 0.056, 0.053, alloy, 8, a);
    }
    drum(0, y, 0.081, 0.355, 0.154, stone, 'z');
    drum(0, y, 0.221, 0.157, 0.125, chrome, 'z');
    drum(0, y, 0.31, 0.094, 0.067, iron, 'z');
    for (let s of [-1, 1]) {
      box(-1.39, y + s * 0.72, -0.201, 0.24, 0.41, 0.83, alloy, 1);
      drum(-1.39, y + s * 0.72, 0.209, 0.092, 0.52, chrome);
    }
  }
  function seat(x, z) {
    drum(x, 0.24, z, 0.044, 0.45, alloy, 'y', 1, 10);
    drum(x, 0.041, z, 0.23, 0.076, iron, 'y', 1, 16);
    box(x, 0.482, z, 0.57, 0.09, 0.5, iron);
    box(x, 0.766, z + 0.205, 0.56, 0.522, 0.082, 0x4b5257);
    box(x, 0.73, z + 0.252, 0.084, 0.504, 0.03, iron);
  }
  function stations(academy) {
    if (academy) {
      box(0, 1.987, -1.743, 3.61, 2.07, 0.11, dark);
      screen(0, 1.987, -1.674, 3.55, 2.01, [810, 1084, 1225, 948]);
      for (let r = 0; r < 2; r++) {
        const z = -0.899 + r * 1.12;
        for (let s of [-1, 1]) {
          box(s * 1.33, 0.745, z, 2.19, 0.07, 0.52, oak);
          for (let k of [-1, 1]) {
            const x = s * 1.33 + k * 0.52;
            box(s * 1.33 + k * 0.97, 0.365, z, 0.064, 0.729, 0.408, iron);
            seat(x, z + 0.49);
            box(x, 0.799, z, 0.423, 0.03, 0.269, iron);
            box(x, 0.943, z - 0.125, 0.42, 0.274, 0.026, alloy, 1);
          }
        }
      }
    } else {
      for (let i = 0; i < 6; i++) {
        const x = ((i % 3) - 1) * 1.54,
          y = 1.74 + Math.floor(i / 3) * 0.791;
        box(x, y, -1.697, 1.52, 0.777, 0.1, iron);
        screen(x, y, -1.642, 1.48, 0.73, [
          2051 + (i % 2) * 1024,
          1419 + (Math.floor(i / 2) % 2) * 316,
          1018,
          310,
        ]);
      }
      box(0, 0.805, -0.28, 4.71, 0.085, 0.88, alloy);
      for (let s of [-1, 1]) {
        box(2.26 * s, 0.4, -0.28, 0.14, 0.802, 0.8, iron);
        seat(s * 1.2, 0.57);
        for (let k = 0; k < 2; k++) {
          const x = s * (0.749 + k * 0.83);
          box(x, 1.054, -0.44, 0.065, 0.377, 0.05, iron);
          box(x, 1.276, -0.44, 0.811, 0.472, 0.062, iron);
          screen(x, 1.276, -0.405, 0.774, 0.427, [
            2051 + k * 1024,
            1419 + (s === 1 ? 1 : 0) * 316,
            1018,
            310,
          ]);
          box(x, 0.875, -0.04, 0.463, 0.04, 0.17, dark);
        }
      }
    }
  }
  for (let j = 0; j < 6; j++) {
    origin = j * spacing;
    box(0, 2.31, -2.12, 7.6, 4.62, 0.2, iron);
    box(0, 2.3, 8.28, 7.6, 4.6, 0.28, iron);
    box(0, 4.77, 3, 7.6, 0.21, 10.76, dark);
    for (let i = -10; i <= 10; i++) {
      box(i * 0.35, 4.54, 3, 0.075, 0.265, 10.23, 0x383532, 4);
      box(i * 0.354, 2.28, 8.05, 0.084, 4.56, 0.14, i % 2 === 0 ? oak : stone, 4);
    }
    for (let i = -1; i <= 1; i++) {
      box(0, 4.405, 3 + i * 3.8, 7.59, 0.188, 0.228, iron);
      box(0, 4.305, 3 + i * 3.8, 7.54, 0.024, 0.1, i === -1 ? warm : white, 2);
    }
    for (let i = -31; i <= 31; i++)
      box(i * 0.106, 1.67, -1.936, 0.057, 3.34, 0.119, j === 0 || j === 5 ? oak : stone, 4);
    box(0, 3.65, -1.75, 6.27, 0.775, 0.265, dark);
    screen(0, 3.64, -1.611, 6.17, 0.715, [2050, j * 236 + 2, 2044, 232]);
    box(0, 3.258, -1.76, 6.24, 0.025, 0.13, warm, 2);
    box(0, 0.106, -1.81, 6.505, 0.056, 0.041, warm, 2);
    box(0, 0.065, 7.94, 7.5, 0.049, 0.04, warm, 2);
    for (const s of [-1, 1]) {
      box(3.384 * s, 2.3, -0.87, 0.402, 4.6, 2.33, stone, 4);
      box(3.142 * s, 2.16, -0.854, 0.053, 4.32, 1.94, alloy, 1);
      box(3.117 * s, 2.15, -0.003, 0.05, 4.3, 0.066, warm, 2);
      box(3.467 * s, 2.22, 0.308, 0.038, 4.44, 0.046, chrome, 1);
      box(3.298 * s, 4.33, 3.9, 0.227, 0.192, 8.11, iron);
      box(3.289 * s, 2.18, 7.784, 0.227, 4.36, 0.492, iron);
      box(3.289 * s, 2.18, 7.524, 0.06, 4.29, 0.03, warm, 2);
    }
    box(0, 2.414, 7.861, 3.96, 2.31, 0.146, dark);
    screen(0, 2.414, 7.775, 3.82, 2.16, j === 0 ? [0, 0, 1920, 1080] : [812, 1084, 1220, 942], Math.PI);
    for (let s of [-1, 1]) planter(s * 2.51, 7.48);
    if (j === 0) {
      box(0, 1.989, -0.953, 3.825, 2.195, 0.127, dark);
      screen(0, 1.989, -0.882, 3.744, 2.106, [1, 1, 1918, 1078]);
      box(0, 0.484, 0.208, 4.247, 0.968, 0.889, iron);
      box(0, 0.97, 0.195, 4.424, 0.122, 1.031, chrome, 1);
      box(0, 0.891, 0.657, 4.208, 0.035, 0.028, warm, 2);
      box(0, 0.099, 0.659, 4.233, 0.084, 0.027, alloy, 1);
      for (let s of [-1, 1]) planter(s * 2.622, -0.182);
    } else if (j === 1) {
      for (let i = -2; i <= 2; i++) {
        const x = i * 1.008;
        box(x, 1.389, -0.54, 1, 2.778, 1.178, iron);
        box(x, 1.404, 0.067, 0.949, 2.729, 0.041, alloy, 1);
        screen(x, 1.396, 0.098, 0.893, 2.652, [2, 1082, 793, 930], 0, 5);
        for (let k = 0; k < 6; k++)
          box(
            x - 0.367 + 0.11 * (k % 2),
            0.326 + 0.413 * k,
            0.111,
            0.051,
            0.017,
            0.015,
            k % 4 === 1 ? warm : cool,
            6,
          );
      }
    } else if (j === 2) robot();
    else if (j === 3) vault();
    else stations(j === 5);
  }
  origin = 0;
  for (let side of [-1, 1]) {
    let x = 19 + side * 22.86;
    box(x, 2.33, 3, 0.181, 4.66, 10.27, iron);
    for (let i = -3; i <= 3; i++) box(x - side * 0.106, 2.313, 3 + i * 1.45, 0.061, 4.626, 0.075, alloy, 1);
    box(x - side * 0.142, 1.68, 3, 0.079, 3.36, 3.279, stone, 4);
    box(x - side * 0.2, 1.61, 3, 0.083, 3.22, 3.001, dark);
    box(x - side * 0.26, 1.61, 3, 0.042, 3.22, 0.036, warm, 2);
    for (let k of [-1, 1]) box(x - side * 0.263, 3.316, 3 + k * 0.816, 0.065, 0.04, 1.624, warm, 2);
  }
  const floorStart = data.length / 12;
  quad([-4, 0, 8.4], [42, 0, 8.4], [42, 0, -2.2], [-4, 0, -2.2], [0, 1, 0], stone, 9);
  return { data: new Float32Array(data), floorStart };
}
// Guided track and camera orientation are shared between WebGL and the film.
function shot(t) {
  const smooth = (v) => v * v * (3 - 2 * v);
  const clamp = (x) => Math.max(0, Math.min(1, x));
  const k = Math.min(5, Math.floor(t / 5.75));
  const p = t - k * 5.75;
  const sweep = k === 5 ? 0 : smooth(clamp((p - 2.05) / 3.7));
  const anticipation = k === 5 ? 0 : smooth(clamp((p - 1.53) / 3.57));
  const drift = Math.sin((p / 5.75 - 0.3) * Math.PI * 2);
  const x = (k + sweep) * spacing + 0.68 * drift - 0.36;
  const z = 4.55 + 0.55 * Math.cos(((p + 0.48) * Math.PI * 2) / 5.75);
  const y = 1.58 + 0.05 * Math.cos(t * 1.7);
  const target = (k + anticipation) * spacing;
  const yaw = Math.atan2(target - x, z + 0.55);
  return [x, y, z, yaw, 0.043 + 0.017 * Math.sin(t * 1.09)];
}

const vertexSource = `
layout(location=0) in vec3 position;
layout(location=1) in vec3 normal;
layout(location=2) in vec3 colour;
layout(location=3) in vec2 uv;
layout(location=4) in float kind;
uniform vec3 eye;
uniform vec4 lens;
uniform float mirror;
uniform float clockTime;
out vec3 P,N,C;
out vec2 UV;
flat out int material;
void main(){
  P=position;
  C=colour;
  UV=uv;
  material=int(kind+0.5);
  N=normal;
  if(material==7){
    P.x+=sign(P.x-16.42)*.03*(1.+sin(clockTime*2.8));
    material=1;
  }
  if(material==8){
    float a=.65*sin(clockTime*1.35);
    mat2 rotation=mat2(cos(a),sin(a),-sin(a),cos(a));
    vec2 pivot=vec2(22.8,1.45);
    P.xy=rotation*(P.xy-pivot)+pivot;
    N.xy=rotation*N.xy;
    material=1;
  }
  vec3 q=P*vec3(1.,mirror,1.)-eye;
  float c=cos(lens.x),s=sin(lens.x),p=cos(lens.y),r=sin(lens.y);
  float d=s*q.x-c*q.z;
  float depth=p*d+r*q.y;
  gl_Position=vec4((c*q.x+s*q.z)*lens.z/lens.w,(q.y*p-r*d)*lens.z,1.001*depth-.08004,depth);
}`;
const fragmentSource = `
in vec3 P,N,C;
in vec2 UV;
flat in int material;
uniform vec3 eye;
uniform float mirror,clockTime;
uniform sampler2D atlas,reflection;
uniform vec2 resolution;
out vec4 frag;
float sat(float f){return clamp(f,0.,1.);}
float rand(vec2 p){
  vec3 v=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));
  v+=dot(v,v.yzx+33.33);
  return fract((v.x+v.y)*v.z);
}
float noise(vec2 p){
 vec2 i=floor(p),u=fract(p);
 u=u*u*(3.-2.*u);
 return mix(mix(rand(i),rand(i+vec2(1,0)),u.x),mix(rand(i+vec2(0,1)),rand(i+1.),u.x),u.y);
}
float stripe(float x,float width){
 float aa=clamp(fwidth(x),.0004,.16);
 return 1.-smoothstep(width-aa,width+aa,abs(fract(x+.5)-.5));
}
vec3 floorColour(vec3 v,float x){
  vec2 st=P.xz;
  vec2 screen=gl_FragCoord.xy/resolution;
  float speck=rand(floor(st*260.));
  float rough=noise(st*6.)+.36*noise(st*44.);
  float sun=exp(-.3*pow(abs(P.z-1.8),2.))*.12;
  float beam=exp(-2.75*abs(abs(x)-3.28));
  float ao=.44+.56*smoothstep(-.55,1.03,P.z);
  ao*=.65+.35*smoothstep(0.,1.4,8.-P.z);
  float seam=max(stripe(st.x/1.9,.0019),stripe(st.y/1.9,.0019));
  vec3 base=vec3(.232,.239,.25)*(.81+rough*.131+.06*speck+sun+beam*.23)*ao;
  float grazing=pow(1.-sat(v.y),3.);
  vec2 d=vec2(rough-.6,speck-.5)*vec2(.0022,.006);
  vec3 ref=textureLod(reflection,screen+d,.86+.94*rough).rgb;
  vec3 result=mix(base,ref,.32+.38*grazing)+vec3(.10,.085,.065)*beam;
  float bay=floor((P.x+3.8)/7.6);
  float endZ=bay<.5?.7:bay<1.5?.1:bay<2.5?.27:bay<3.5?-.52:.91;
  float ex=bay<.5?2.2:bay<1.5?2.56:bay<2.5?.95:bay<3.5?1.62:2.36;
  float shadow=length(max(vec2(abs(x)-ex,P.z-endZ),vec2(0.)));
  result*=1.-.54*exp(-3.8*shadow);
  result+=vec3(.8,.66,.44)*stripe((P.z-1.45)/7.,.0016)*.65;
  result+=vec3(.38)*stripe((P.z-6.66)/9.,.002);
  return result*(1.-.44*seam);
}
void main(){
  vec3 view=eye*vec3(1.,mirror,1.)-P;
  float distanceToEye=length(view);
  vec3 v=view/distanceToEye;
  vec3 n=normalize(N);
  float x=mod(P.x+3.8,7.6)-3.8;
  vec3 c=C;
  if(material==9){
   c=floorColour(v,x);
  }else if(material==3||material==5){
    vec3 a=texture(atlas,UV).rgb;
    c=a*(material==5?.93:1.04);
    if(material==5)c+=vec3(.1,.18,.24)*max(0.,sin(P.y*5.-clockTime*2.+x*2.))*.2;
  }else if(material==2||material==6){
    c=C*(material==6?(.83+.25*sin(clockTime*5.+P.x*54.+P.y*11.)):1.11);
  }else{
    vec3 light=vec3(-x,4.26-P.y,-.76-P.z);
    float key=max(dot(n,normalize(light)),0.);
    float rim=max(dot(n,normalize(vec3(-.8,.55,.5))),0.);
    float strip=exp(-abs(abs(x)-3.13)*3.-abs(P.z)*1.7);
    float awash=exp(-abs(P.y-3.22)*1.48-abs(P.z+1.91)*2.);
    float up=exp(-abs(P.y-.15)*3.-abs(P.z+1.87)*2.4);
    float ao=.59+.41*smoothstep(0.,.48,P.y);
    float wall=.65+.35*smoothstep(-2.,-1.12,P.z);
    vec3 intensity=vec3(.51,.55,.61)+key*vec3(.66,.62,.56)+rim*vec3(.32,.32,.38);
    intensity+=vec3(1.2,.94,.63)*(strip+.52*awash+.67*up);
    vec3 r=reflect(-v,n);
    float fresnel=pow(1.-abs(dot(n,v)),4.);
    vec3 h=normalize(v+normalize(light));
    float hotspot=pow(max(dot(n,h),0.),32.);
    vec2 grainUV=vec2(P.x+P.z,P.y+.25*P.z);
    float grain=(rand(floor(grainUV*170.))-.5);
    c=C*intensity*ao*wall;
    if(material==1){
      float roll=pow(.5+.5*sin(r.y*9.+r.x*3.),5.);
      float spec=pow(max(dot(n,h),0.),62.);
      c=c*.72+(.22+.32*fresnel)*C*(.2+roll)+vec3(.7,.75,.8)*(.19*fresnel+.51*spec);
      c+=grain*.036;
    }else{
      c+=vec3(.05)*hotspot+.020*grain;
    }
    if(material==4){
      float patina=noise(grainUV*vec2(52.,1.7))-.5;
      c+=C*(patina*.17+grain*.051);
    }
    if(P.z<-.45 && P.z>-2.1 && P.y<3.23){
      float dist=length(vec2(x*.5,P.y-1.57));
      c*=.8+.2*smoothstep(.66,1.73,dist);
    }
    c+=vec3(.152,.113,.075)*(strip+awash*.45+up*.6);
  }
  float haze=1.-exp(-.011*max(0.,distanceToEye-4.));
  c=mix(c,vec3(.48,.51,.55),haze);
  vec2 vignette=gl_FragCoord.xy/resolution-.5;
  if(mirror>0.)c*=1.04-.37*dot(vignette,vignette);
  frag=vec4(c,1.);
}`;

function startRenderer(canvas, image) {
  const gl = canvas.getContext('webgl2', {
    alpha: false,
    antialias: true,
    powerPreference: 'high-performance',
  });
  if (!gl) throw Error('WebGL 2 unavailable');
  const compile = (kind, source) => {
    const s = gl.createShader(kind);
    gl.shaderSource(s, '#version 300 es\nprecision highp float;\nprecision highp int;\n' + source);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s));
    return s;
  };
  const program = gl.createProgram();
  gl.attachShader(program, compile(gl.VERTEX_SHADER, vertexSource));
  gl.attachShader(program, compile(gl.FRAGMENT_SHADER, fragmentSource));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  const uniform = (name) => gl.getUniformLocation(program, name);
  const vars = Object.fromEntries(
    ['resolution', 'eye', 'lens', 'clockTime', 'mirror'].map((n) => [n, uniform(n)]),
  );
  const mesh = gallery();
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, mesh.data, gl.STATIC_DRAW);
  let offset = 0;
  [3, 3, 3, 2, 1].forEach((count, i) => {
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i, count, gl.FLOAT, false, 48, offset);
    offset += count * 4;
  });
  const atlas = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, atlas);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.uniform1i(uniform('atlas'), 0);
  gl.uniform1i(uniform('reflection'), 1);
  const texture = gl.createTexture();
  const mirrorBuffer = gl.createFramebuffer();
  const depth = gl.createRenderbuffer();
  gl.enable(gl.DEPTH_TEST);
  gl.clearColor(0.12, 0.12, 0.12, 1);
  let w = 0,
    h = 0,
    rw,
    rh;
  function resize() {
    const scale = Math.min(
      1.65,
      window.devicePixelRatio || 1,
      Math.sqrt(2100000 / (innerWidth * innerHeight)),
    );
    w = canvas.width = Math.max(1, Math.round(innerWidth * scale));
    h = canvas.height = Math.max(1, Math.round(innerHeight * scale));
    rw = Math.max(1, w >> 1);
    rh = Math.max(1, h >> 1);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, rw, rh, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.bindRenderbuffer(gl.RENDERBUFFER, depth);
    gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, rw, rh);
    gl.bindFramebuffer(gl.FRAMEBUFFER, mirrorBuffer);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE)
      throw Error('Reflection buffer');
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
  function pass(buffer, width, height, sign, count) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, buffer);
    gl.viewport(0, 0, width, height);
    gl.uniform1f(vars.mirror, sign);
    gl.uniform2f(vars.resolution, width, height);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLES, 0, count);
  }
  return function draw(pose, t) {
    if (!w || canvas.clientWidth !== screenW || canvas.clientHeight !== screenH) {
      resize();
      screenW = canvas.clientWidth;
      screenH = canvas.clientHeight;
    }
    const [x, y, z, yaw, pitch] = pose;
    const fov = Math.max(58, Math.min(96, (2 * Math.atan((0.66 * h) / w) * 180) / Math.PI));
    gl.uniform3f(vars.eye, x, y, z);
    gl.uniform4f(vars.lens, yaw, pitch, 1 / Math.tan((fov * Math.PI) / 360), w / h);
    gl.uniform1f(vars.clockTime, t);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, atlas);
    pass(mirrorBuffer, rw, rh, -1, mesh.floorStart);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.generateMipmap(gl.TEXTURE_2D);
    pass(null, w, h, 1, mesh.floorStart + 6);
  };
}
let screenW = 0,
  screenH = 0;

const get = (id) => document.getElementById(id);
const canvas = get('world'),
  modal = get('details'),
  nav = get('chapters'),
  timeline = get('timeline');
const shortNames = [
  'Reception',
  'Cloud & Network',
  'AI & Automation',
  'Cybersecurity',
  'Managed IT',
  'Training',
];
const exhibits = [
  {
    name: 'Welcome to Skunkworks',
    description:
      'Explore the five domains on foot or play the guided tour. Select any stop to go straight there.',
    tags: [],
    action: 'Visit Skunkworks',
    url: 'https://www.skunkworks.africa/',
  },
  ...domains,
];
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const held = new Set();
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
let playing = false,
  travelling = false,
  ready = false,
  camera = shot(0),
  elapsed = 0,
  tour = 0,
  stop = -1;
let stickX = 0,
  stickY = 0,
  look = null,
  motion = null,
  dirty = true,
  draw,
  lastTime = 0;
function locked() {
  return document.pointerLockElement === canvas;
}
function unlock() {
  if (locked()) document.exitPointerLock();
}
function clearMovement() {
  held.clear();
  stickX = 0;
  stickY = 0;
  look = null;
  get('knob').style.transform = '';
}
function stage(index) {
  if (stop === index) return;
  stop = index;
  Array.from(nav.children).forEach((b, i) => b.setAttribute('aria-current', String(i === index)));
  get('info').textContent = index === 0 ? 'Welcome ↗' : 'Details ↗';
  get('info').setAttribute('aria-label', 'Explore ' + exhibits[index].name);
}
function scrub(t) {
  tour = clamp(t, 0, duration);
  timeline.value = tour;
  get('readout').textContent = '0:' + String(Math.floor(tour)).padStart(2, '0') + ' / 0:34';
  dirty = true;
}
function stopPlaying() {
  playing = false;
  motion = null;
  get('toggle').textContent = tour >= duration ? '↻ Replay' : '▶ Play tour';
}
function target(i) {
  const pose = shot(0.78 + i * 5.75);
  if (innerWidth < innerHeight) pose[2] = 6.67;
  return pose;
}
function go(i) {
  clearMovement();
  stopPlaying();
  unlock();
  travelling = false;
  const dest = target(i);
  if (reduced.matches || Math.abs(camera[0] - dest[0]) > spacing * 1.6) camera = dest;
  else {
    const yaw = camera[3] - dest[3];
    const start = camera.slice();
    start[3] = dest[3] + Math.atan2(Math.sin(yaw), Math.cos(yaw));
    motion = { start, dest, t: 0 };
  }
  scrub(i === 0 ? 0 : i * 5.75 + 0.78);
  stage(i);
  if (!ready) details();
}
function details(help = false) {
  stopPlaying();
  unlock();
  clearMovement();
  const item = exhibits[stop];
  get('label').textContent = help ? 'Controls' : stop ? 'Domain 0' + stop + ' / 05' : 'Reception';
  get('heading').textContent = help ? 'Explore the gallery' : item.name;
  get('summary').textContent = help
    ? 'Play the tour or choose a stop. Walking or looking around gives you control of the camera.'
    : item.description;
  const list = help
    ? [
        'Move with W A S D or the arrow keys. Hold Shift to walk faster.',
        'Drag to look, or use Mouse look and press Escape to release the pointer.',
        'On touchscreens, use the left joystick and swipe to look.',
        'Press E for the nearest exhibit, Space for playback or 0–5 to jump to a stop.',
      ]
    : item.tags;
  get('topics').replaceChildren(
    ...list.map((t) => {
      let li = document.createElement('li');
      li.textContent = t;
      return li;
    }),
  );
  get('action').hidden = help;
  get('action').href = item.url;
  get('action').textContent = item.action;
  if (!modal.open) modal.showModal();
}
shortNames.forEach((name, i) => {
  const b = document.createElement('button'),
    small = document.createElement('small');
  small.textContent = i ? '0' + i : '⌂';
  b.append(small, name);
  b.title = exhibits[i].name;
  b.setAttribute('aria-label', 'Visit ' + exhibits[i].name);
  b.onclick = () => go(i);
  nav.append(b);
});
stage(0);
function poseAt(t) {
  const pose = shot(t);
  if (innerWidth < innerHeight) pose[2] = Math.min(7, pose[2] + 2.05);
  return pose;
}
camera = poseAt(0);
function setTour(t) {
  scrub(t);
  camera = poseAt(tour);
  elapsed = tour;
  stage(clamp(Math.round(camera[0] / spacing), 0, 5));
}
function toggle() {
  if (playing) {
    stopPlaying();
    return;
  }
  clearMovement();
  motion = null;
  unlock();
  travelling = false;
  setTour(tour >= duration ? 0 : tour);
  playing = true;
  get('toggle').textContent = 'Ⅱ Pause';
}
get('toggle').onclick = toggle;
get('close').onclick = () => modal.close();
get('help').onclick = () => details(true);
get('info').onclick = () => details();
get('reset').onclick = () => go(0);
timeline.oninput = () => {
  stopPlaying();
  travelling = false;
  setTour(Number(timeline.value));
};
get('full').hidden = !document.fullscreenEnabled;
get('full').onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {
    get('full').hidden = true;
  }
};
document.addEventListener('fullscreenchange', () => {
  get('full').textContent = document.fullscreenElement ? 'Exit full screen' : 'Full screen';
});
get('mouse').hidden = !canvas.requestPointerLock;
get('mouse').onclick = async () => {
  stopPlaying();
  canvas.focus();
  try {
    await canvas.requestPointerLock();
  } catch {
    get('mouse').hidden = true;
  }
};
document.addEventListener('pointerlockerror', () => {
  get('mouse').hidden = true;
});
document.addEventListener('pointerlockchange', () => {
  get('focus').hidden = !locked();
  clearMovement();
});
function manual() {
  stopPlaying();
  travelling = true;
  dirty = true;
}
function turn(dx, dy) {
  manual();
  camera[3] += dx * 0.004;
  camera[4] = clamp(camera[4] - dy * 0.004, -1.2, 1.2);
}
document.addEventListener('mousemove', (e) => {
  if (locked()) turn(e.movementX, e.movementY);
});
canvas.addEventListener('pointerdown', (e) => {
  if (!ready || locked() || e.button !== 0 || look) return;
  canvas.setPointerCapture(e.pointerId);
  look = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: 0 };
});
canvas.addEventListener('pointermove', (e) => {
  if (!look || look.id !== e.pointerId || locked()) return;
  const dx = e.clientX - look.x,
    dy = e.clientY - look.y;
  look.moved += Math.hypot(dx, dy);
  look.x = e.clientX;
  look.y = e.clientY;
  if (look.moved > 3) turn(-dx, -dy);
});
function selectAt(u, v) {
  const yaw = camera[3],
    pitch = camera[4],
    aspect = canvas.clientWidth / canvas.clientHeight;
  const slope = Math.tan(
    (Math.max(58, Math.min(96, (2 * Math.atan(0.66 / aspect) * 180) / Math.PI)) * Math.PI) / 360,
  );
  const vertical = v * slope,
    across = u * slope * aspect;
  const forward = Math.cos(pitch) - vertical * Math.sin(pitch);
  const dx = forward * Math.sin(yaw) + across * Math.cos(yaw);
  const dz = -forward * Math.cos(yaw) + across * Math.sin(yaw);
  if (dz > -0.1) return;
  const distance = (-0.55 - camera[2]) / dz;
  const y = camera[1] + distance * (Math.sin(pitch) + vertical * Math.cos(pitch));
  const x = camera[0] + dx * distance;
  const bay = Math.round(x / spacing);
  if (y < 0 || y > 4.14 || bay < 0 || bay > 5 || Math.abs(x - bay * spacing) > 3.21) return;
  if (stop === bay) details();
  else go(bay);
}
canvas.onpointerup = (e) => {
  if (locked()) {
    selectAt(0, 0);
    return;
  }
  if (!look || look.id !== e.pointerId) return;
  const tap = look.moved < 5;
  look = null;
  if (tap) selectAt((e.clientX / canvas.clientWidth) * 2 - 1, 1 - (e.clientY / canvas.clientHeight) * 2);
};
canvas.onlostpointercapture = () => {
  look = null;
};
const stick = get('stick');
function stickInput(e) {
  if (!stick.hasPointerCapture(e.pointerId)) return;
  const b = stick.getBoundingClientRect(),
    r = b.width * 0.34;
  const x = (e.clientX - b.left - b.width / 2) / r,
    y = (e.clientY - b.top - b.height / 2) / r;
  const m = Math.max(1, Math.hypot(x, y));
  stickX = x / m;
  stickY = y / m;
  get('knob').style.transform = 'translate(' + stickX * r + 'px,' + stickY * r + 'px)';
}
stick.onpointerdown = (e) => {
  manual();
  stick.setPointerCapture(e.pointerId);
  stickInput(e);
};
stick.onpointermove = stickInput;
stick.onlostpointercapture = () => {
  stickX = stickY = 0;
  get('knob').style.transform = '';
};
const walkKeys = [
  'KeyW',
  'KeyA',
  'KeyS',
  'KeyD',
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'ShiftLeft',
  'ShiftRight',
];
window.addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey || modal.open) return;
  if (e.code === 'KeyE' && !e.repeat) {
    details();
    return;
  }
  if (!ready) return;
  if (e.target === timeline && e.code.startsWith('Arrow')) return;
  if (walkKeys.includes(e.code)) {
    e.preventDefault();
    held.add(e.code);
    manual();
    return;
  }
  if (e.repeat) return;
  if (e.code === 'Escape') {
    stopPlaying();
    clearMovement();
    return;
  }
  if (e.code === 'Space' && e.target.tagName !== 'BUTTON') {
    e.preventDefault();
    toggle();
  }
  if (/^Digit[0-5]$/.test(e.code)) go(Number(e.code.slice(-1)));
});
window.addEventListener('keyup', (e) => held.delete(e.code));
window.addEventListener('blur', clearMovement);
window.addEventListener('resize', () => {
  dirty = true;
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    clearMovement();
    stopPlaying();
  }
  lastTime = 0;
  dirty = true;
});
function walk(dt) {
  const key = (a, b) => Number(held.has(a) || held.has(b));
  const x = key('KeyD', 'ArrowRight') - key('KeyA', 'ArrowLeft') + stickX;
  const z = key('KeyW', 'ArrowUp') - key('KeyS', 'ArrowDown') - stickY;
  const speed = ((key('ShiftLeft', 'ShiftRight') ? 4.5 : 2.65) * dt) / Math.max(1, Math.hypot(x, z));
  const co = Math.cos(camera[3]),
    si = Math.sin(camera[3]);
  camera[0] = clamp(camera[0] + (x * co + z * si) * speed, -3.18, 41.18);
  camera[2] = clamp(camera[2] + (x * si - z * co) * speed, 1.48, 6.86);
  const i = clamp(Math.round(camera[0] / spacing), 0, 5);
  stage(i);
  scrub(clamp(camera[0] / spacing, 0, 5) * 5.75 + 0.78);
}
function frame(ms) {
  const dt = lastTime ? Math.min((ms - lastTime) * 0.001, 0.08) : 0;
  lastTime = ms;
  if (document.hidden || modal.open || !ready) return;
  if (playing) {
    setTour(Math.min(tour + dt, duration));
    if (tour === duration) stopPlaying();
  } else if (motion) {
    motion.t = Math.min(1, motion.t + dt / 1.15);
    const p = motion.t ** 2 * (3 - 2 * motion.t);
    camera = motion.dest.map((n, i) => motion.start[i] + (n - motion.start[i]) * p);
    if (motion.t === 1) motion = null;
    dirty = true;
  } else if (travelling) {
    if (held.size || stickX || stickY) walk(dt);
    if (!reduced.matches) {
      elapsed += dt;
      dirty = true;
    }
  }
  if (dirty) {
    draw(camera, elapsed);
    dirty = false;
  }
}
function loop(ms) {
  frame(ms);
  requestAnimationFrame(loop);
}
function fallback() {
  ready = false;
  stopPlaying();
  canvas.hidden = true;
  get('poster').src = './receptionist.svg';
  get('watch').hidden = false;
  for (const id of ['timeline', 'readout', 'toggle', 'mouse', 'hint', 'stick']) get(id).hidden = true;
  get('status').hidden = false;
  get('status').textContent = 'Select a domain or watch the video tour.';
}
canvas.addEventListener('webglcontextlost', (e) => {
  e.preventDefault();
  fallback();
});
canvas.addEventListener('webglcontextrestored', () => location.reload());
const atlasImage = new Image();
atlasImage.onload = () => {
  try {
    draw = startRenderer(canvas, atlasImage);
    draw(camera, 0);
    ready = true;
    get('status').hidden = true;
    requestAnimationFrame(loop);
  } catch (error) {
    console.error(error);
    fallback();
  }
};
atlasImage.onerror = fallback;
atlasImage.src = './exhibits.jpg';

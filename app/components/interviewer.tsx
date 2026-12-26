"use client";
import { useEffect, useRef } from "react";
import { SHAPES, readTrack, type Track } from "@/lib/lip-sync";

// Ash is an animated character, made with AI. Everything below moves that picture;
// all positions are on a 1536 by 1024 grid. The pictures hold more detail than that, for sharp screens.
const WIDTH = 1536, HEIGHT = 1024;
const CROP = { x: 620, y: 458, w: 300, h: 250 }; // what each picture in lips.jpg shows
const EYES = { x: 632, y: 314, w: 272, h: 88 }; // what lids.jpg shows

// Where the lips are in each picture. Lip edges are measured at five points, left to right.
type Lips = { left: [number, number]; right: [number, number]; xs: number[]; top: number[]; inTop: number[]; inBottom: number[]; bottom: number[]; chin: number };
const LIPS: Record<(typeof SHAPES)[number], Lips> = {
  smile: { left: [699.6, 509.6], right: [843.4, 506.2], xs: [724.0, 747.8, 771.5, 795.2, 819.0], top: [510.6, 511.3, 514.4, 510.7, 509.1], inTop: [515.5, 520.7, 523.8, 520.1, 513.7], inBottom: [515.9, 521.4, 524.6, 520.4, 513.8], bottom: [528.4, 539.6, 542.9, 538.9, 526.9], chin: 641.1 },
  closed: { left: [711.5, 520.6], right: [833.0, 519.4], xs: [732.1, 752.2, 772.2, 792.2, 812.3], top: [515.0, 511.7, 513.9, 511.8, 515.0], inTop: [521.1, 521.7, 523.4, 521.6, 520.4], inBottom: [521.2, 522.0, 523.9, 521.8, 520.4], bottom: [531.6, 538.6, 540.6, 538.0, 531.0], chin: 635.9 },
  small: { left: [711.8, 525.5], right: [832.5, 523.8], xs: [732.3, 752.2, 772.1, 792.0, 811.9], top: [514.4, 508.6, 510.6, 508.7, 514.1], inTop: [523.7, 522.5, 523.5, 522.2, 522.7], inBottom: [527.3, 529.0, 530.9, 528.4, 526.1], bottom: [543.1, 551.7, 554.1, 550.9, 541.8], chin: 637.4 },
  ah: { left: [707.0, 528.3], right: [837.0, 525.0], xs: [729.1, 750.5, 772.0, 793.5, 814.9], top: [512.6, 506.1, 508.0, 506.1, 511.8], inTop: [522.6, 518.4, 518.9, 517.9, 520.7], inBottom: [544.5, 556.8, 561.8, 556.0, 542.9], bottom: [566.0, 580.7, 585.7, 580.1, 564.9], chin: 666.6 },
  ee: { left: [700.4, 517.6], right: [842.1, 514.4], xs: [724.5, 747.9, 771.2, 794.6, 818.0], top: [510.4, 507.1, 509.2, 506.5, 508.9], inTop: [517.5, 517.7, 519.6, 517.2, 515.6], inBottom: [530.0, 540.1, 543.9, 539.4, 528.6], bottom: [548.3, 562.5, 566.3, 561.7, 547.3], chin: 643.2 },
  oo: { left: [718.6, 527.3], right: [828.4, 523.1], xs: [737.3, 755.4, 773.5, 791.6, 809.7], top: [517.8, 512.3, 514.1, 511.3, 515.7], inTop: [527.2, 527.3, 528.8, 526.5, 524.7], inBottom: [530.1, 532.7, 535.5, 531.9, 527.6], bottom: [548.6, 559.3, 562.7, 558.7, 547.3], chin: 647.0 },
  fv: { left: [712.5, 521.7], right: [831.2, 520.5], xs: [732.7, 752.3, 771.9, 791.4, 811.0], top: [513.9, 509.7, 512.0, 510.1, 514.1], inTop: [521.1, 521.0, 522.5, 521.2, 520.7], inBottom: [522.3, 523.1, 525.1, 522.9, 521.5], bottom: [534.6, 541.8, 543.9, 541.3, 533.8], chin: 642.5 },
  oh: { left: [715.5, 527.1], right: [827.0, 525.4], xs: [734.5, 752.9, 771.2, 789.6, 808.0], top: [515.0, 508.8, 510.7, 508.4, 514.2], inTop: [525.3, 524.1, 525.3, 523.9, 524.3], inBottom: [532.8, 538.0, 541.5, 537.6, 531.8], bottom: [553.5, 565.3, 569.2, 564.8, 552.7], chin: 653.4 },
};

const COLS = 11, ROWS = 8;
const JAW_X = [628, 662, 700, 727, 749, 772, 795, 817, 844, 880, 912];
const JAW_Y = [525, 574, 611, 630, 637, 641, 637, 631, 610, 571, 515];
const JAW_DROP = [0, 0.45, 0.72, 0.87, 0.96, 1, 0.96, 0.87, 0.72, 0.45, 0];

// A net of points over the lower face. The same point sits on the same spot of the face in every picture,
// so blending the nets moves the lips and jaw instead of fading between pictures.
function net(l: Lips): Float32Array {
  const points = new Float32Array(COLS * ROWS * 2);
  const drop = l.chin - 641;
  for (let c = 0; c < COLS; c++) {
    const inner = c - 3;
    const lip = inner >= 0 && inner < 5;
    const corner = c < 3 ? l.left : l.right;
    const x = lip ? l.xs[inner] : c === 2 ? l.left[0] : c === 8 ? l.right[0] : c === 1 ? (628 + l.left[0]) / 2 : c === 9 ? (912 + l.right[0]) / 2 : c === 0 ? 628 : 912;
    const edge = c === 0 || c === 10;
    const flat = edge ? 525 : c === 1 || c === 9 ? (525 + corner[1]) / 2 : corner[1];
    const jaw = JAW_Y[c] + drop * JAW_DROP[c];
    const top = lip ? l.top[inner] : flat - 5;
    const bottom = lip ? l.bottom[inner] : flat + 7;
    const jawX = JAW_X[c];
    const rows: [number, number][] = [
      [JAW_X[c], 466],
      [x, top],
      [x, lip ? l.inTop[inner] : flat],
      [x, lip ? l.inBottom[inner] : flat],
      [x, bottom],
      [(x + jawX) / 2, (bottom + jaw) / 2],
      [jawX, jaw],
      [JAW_X[c], 702],
    ];
    rows.forEach(([px, py], r) => points.set([px, py], (r * COLS + c) * 2));
  }
  return points;
}

const FACE_VERTEX = `
attribute vec2 at; attribute vec4 a; attribute vec4 b; attribute vec4 c; attribute vec4 d; attribute vec2 zone; attribute vec4 behind;
varying vec2 p; varying vec4 va; varying vec4 vb; varying vec4 vc; varying vec4 vd; varying vec2 area; varying vec3 teeth; varying float depth;
void main(){ p = at; va = a; vb = b; vc = c; vd = d; area = zone; teeth = behind.xyz; depth = behind.w; gl_Position = vec4(at / vec2(${WIDTH}., ${HEIGHT}.) * 2. - 1., 0., 1.); }`;

const FACE_FRAGMENT = `
precision highp float;
varying vec2 p; varying vec4 va; varying vec4 vb; varying vec4 vc; varying vec4 vd; varying vec2 area; varying vec3 teeth; varying float depth;
uniform int part; uniform sampler2D portrait; uniform sampler2D mouths; uniform sampler2D lids;
uniform float w[8]; uniform float round; uniform float blink;
vec3 mouth(vec2 at, float i){
  vec2 cell = vec2(mod(i, 4.), floor(i / 4. + .01));
  vec2 local = clamp((at - vec2(${CROP.x}., ${CROP.y}.)) / vec2(${CROP.w}., ${CROP.h}.), .004, .996);
  return texture2D(mouths, (cell + local) / vec2(4., 2.)).rgb;
}
void main(){
  if (part == 0) { gl_FragColor = texture2D(portrait, p / vec2(${WIDTH}., ${HEIGHT}.)); return; }
  if (part == 1) {
    vec2 uv = (p - vec2(${EYES.x}., ${EYES.y}.)) / vec2(${EYES.w}., ${EYES.h}.);
    vec2 edge = smoothstep(vec2(0.), vec2(.1, .22), uv) * smoothstep(vec2(0.), vec2(.1, .22), 1. - uv);
    // The lid slides down over each eye, with the lashes along its edge.
    float left = step(p.x, 768.);
    vec2 middle = mix(vec2(841., 353.), vec2(695., 356.), left);
    float across = (p.x - middle.x) / 38.;
    float lid = middle.y + mix(-19., 13., blink) + across * across * mix(15., 2., blink);
    float near = smoothstep(1.35, 1., abs(across));
    float shown = smoothstep(2., -2., p.y - lid);
    float lash = exp(-pow((p.y - lid) / 2.6, 2.)) * smoothstep(1.02, .85, abs(across)) * smoothstep(1., .8, blink) * smoothstep(0., .15, blink);
    vec3 skin = mix(texture2D(lids, uv).rgb, vec3(.1, .06, .05), lash * .85);
    float cover = mix(blink, max(max(shown, lash), smoothstep(.85, 1., blink)), near);
    gl_FragColor = vec4(skin, edge.x * edge.y * cover * smoothstep(0., .08, blink)); return;
  }
  // Skin and beard always come from the same picture, stretched to follow the mouth. Only the lips change picture.
  vec3 color = mouth(va.zw, 1.);
  float lips = smoothstep(.7, .97, area.y);
  if (lips > 0.) {
    vec3 change = mouth(va.xy, 0.) * w[0] + mouth(va.zw, 1.) * w[1] + mouth(vb.xy, 2.) * w[2] + mouth(vb.zw, 3.) * w[3]
                + mouth(vc.xy, 4.) * w[4] + mouth(vc.zw, 5.) * w[5] + mouth(vd.xy, 6.) * w[6] + mouth(vd.zw, 7.) * w[7];
    // The teeth belong to the head: they stay where they are while the lips open and close in front of them.
    vec3 deep = vec3(.16, .05, .05);
    vec3 inside = mouth(teeth.xy, 3.);
    // The upper lip throws a shadow.
    inside = mix(deep, inside, .45 + .55 * smoothstep(0., 4., depth));
    inside = mix(deep * 1.8, inside, smoothstep(1.5, 5., teeth.z));
    // Rounded lips meet at the sides and leave a small hole, which their own pictures show best.
    vec3 hole = (mouth(vc.zw, 5.) * w[5] + mouth(vd.zw, 7.) * w[7]) / max(w[5] + w[7], .001);
    inside = mix(inside, hole, round);
    change = mix(change, inside, smoothstep(.96, 1., area.x));
    color = mix(color, change, lips);
  }
  float edge = smoothstep(628., 664., p.x) * smoothstep(912., 876., p.x) * smoothstep(466., 484., p.y) * smoothstep(702., 682., p.y);
  gl_FragColor = vec4(color, edge);
}`;

const ROOM_VERTEX = `attribute vec2 at; varying vec2 p; void main(){ p = vec2(at.x, 1. - at.y) * vec2(${WIDTH}., ${HEIGHT}.); gl_Position = vec4(at * 2. - 1., 0., 1.); }`;

// Turns, tilts and lifts the head, with the movement fading out before it reaches the room behind.
const ROOM_FRAGMENT = `
precision highp float;
varying vec2 p; uniform sampler2D face; uniform sampler2D plate; uniform sampler2D outline; uniform vec4 head; uniform vec4 small;
float spot(vec2 c, vec2 r){ vec2 d = (p - c) / r; return exp(-dot(d, d)); }
void main(){
  vec2 pivot = vec2(768., 700.);
  float hold = 1. - smoothstep(.95, 1.75, length((p - vec2(768., 335.)) / vec2(212., 310.)));
  float s = sin(head.z), c = cos(head.z);
  vec2 r = p - pivot;
  vec2 turned = vec2(c * r.x - s * r.y, s * r.x + c * r.y) - r;
  vec2 move = (turned + head.xy) * hold;
  move += vec2(head.x * 1.1, head.y * .9) * spot(vec2(770., 410.), vec2(120., 170.));
  move.y -= small.x * (spot(vec2(678., 312.), vec2(62., 24.)) + spot(vec2(854., 308.), vec2(62., 24.)));
  move += small.yz * (spot(vec2(693., 355.), vec2(21., 16.)) + spot(vec2(846., 351.), vec2(21., 16.)));
  // Shoulders follow a little of what the head does.
  move += vec2(head.x * .28, small.w + head.y * .1) * smoothstep(520., 860., p.y);
  vec2 size = vec2(${WIDTH}., ${HEIGHT}.);
  vec2 from = (p - move) / size;
  vec3 man = texture2D(face, from).rgb;
  // Moving a picture softens it slightly, so bring the edges back.
  vec2 d = vec2(.7) / size;
  vec3 around = texture2D(face, from + d).rgb + texture2D(face, from - d).rgb
              + texture2D(face, from + vec2(d.x, -d.y)).rgb + texture2D(face, from + vec2(-d.x, d.y)).rgb;
  man = clamp(man + (man - around * .25) * .6, 0., 1.);
  // The room behind him stays perfectly still.
  gl_FragColor = vec4(mix(texture2D(plate, p / size).rgb, man, texture2D(outline, from).r), 1.);
}`;

function program(gl: WebGLRenderingContext, vertex: string, fragment: string) {
  const made = gl.createProgram()!;
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader) ?? "shader");
    gl.attachShader(made, shader);
  }
  gl.linkProgram(made);
  if (!gl.getProgramParameter(made, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(made) ?? "program");
  return made;
}

function picture(url: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(url));
    image.src = url;
  });
}

function texture(gl: WebGLRenderingContext, source: HTMLImageElement | null) {
  const made = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, made);
  if (source) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, source);
  else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.canvas.width, gl.canvas.height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  for (const [key, value] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) {
    gl.texParameteri(gl.TEXTURE_2D, key, value);
  }
  return made;
}

type Pose = { mouth: number[]; blink: number; x: number; y: number; tilt: number; brows: number; eyeX: number; eyeY: number; breath: number };

function createPainter(gl: WebGLRenderingContext, [portrait, mouths, lids, plate, outline]: HTMLImageElement[]) {
  const face = program(gl, FACE_VERTEX, FACE_FRAGMENT);
  const room = program(gl, ROOM_VERTEX, ROOM_FRAGMENT);
  const textures = [texture(gl, portrait), texture(gl, mouths), texture(gl, lids)];
  const scenery = [texture(gl, plate), texture(gl, outline)];
  const painted = texture(gl, null);
  const frame = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, painted, 0);

  const nets = SHAPES.map((shape) => net(LIPS[shape]));
  const points = new Float32Array(COLS * ROWS * 2);
  const pairs = [0, 2, 4, 6].map((n) => {
    const data = new Float32Array(COLS * ROWS * 4);
    for (let i = 0; i < COLS * ROWS; i++) data.set([nets[n][i * 2], nets[n][i * 2 + 1], nets[n + 1][i * 2], nets[n + 1][i * 2 + 1]], i * 4);
    return data;
  });
  const order: number[] = [];
  for (let r = 0; r < ROWS - 1; r++) for (let c = 0; c < COLS - 1; c++) {
    const i = r * COLS + c;
    order.push(i, i + 1, i + COLS, i + 1, i + COLS + 1, i + COLS);
  }
  const buffer = (data: BufferSource, kind: number = gl.ARRAY_BUFFER, use: number = gl.STATIC_DRAW) => {
    const made = gl.createBuffer();
    gl.bindBuffer(kind, made);
    gl.bufferData(kind, data, use);
    return made;
  };
  const box = (x: number, y: number, w: number, h: number) => buffer(new Float32Array([x, y, x + w, y, x, y + h, x + w, y + h]));
  const whole = box(0, 0, WIDTH, HEIGHT), eyes = box(EYES.x, EYES.y, EYES.w, EYES.h), unit = box(0, 0, 1, 1);
  const moving = buffer(points, gl.ARRAY_BUFFER, gl.DYNAMIC_DRAW);
  const pairBuffers = pairs.map((data) => buffer(data));
  // First number: 1 on the inner edges of both lips. Second: 1 anywhere on the lips.
  const zones = new Float32Array(COLS * ROWS * 2);
  for (let r = 1; r < 5; r++) for (let c = 2; c < 9; c++) zones.set([r === 2 || r === 3 ? 1 : 0, 1], (r * COLS + c) * 2);
  const zone = buffer(zones);
  // Where to look in the wide open picture for what is behind the lips, and how far apart the lips are.
  const behind = new Float32Array(COLS * ROWS * 4);
  const behindBuffer = buffer(behind, gl.ARRAY_BUFFER, gl.DYNAMIC_DRAW);
  const open = nets[SHAPES.indexOf("ah")], fv = SHAPES.indexOf("fv"), oo = SHAPES.indexOf("oo"), oh = SHAPES.indexOf("oh");
  const indices = buffer(new Uint16Array(order), gl.ELEMENT_ARRAY_BUFFER);

  const faceAt = gl.getAttribLocation(face, "at");
  const faceSpots = ["a", "b", "c", "d"].map((name) => gl.getAttribLocation(face, name));
  const zoneAt = gl.getAttribLocation(face, "zone");
  const behindAt = gl.getAttribLocation(face, "behind");
  const roomAt = gl.getAttribLocation(room, "at");
  const faceSet = (name: string) => gl.getUniformLocation(face, name);
  const roomSet = (name: string) => gl.getUniformLocation(room, name);
  const u = { part: faceSet("part"), w: faceSet("w"), round: faceSet("round"), blink: faceSet("blink"), head: roomSet("head"), small: roomSet("small") };
  gl.useProgram(face);
  ["portrait", "mouths", "lids"].forEach((name, i) => gl.uniform1i(faceSet(name), i));
  gl.useProgram(room);
  ["face", "plate", "outline"].forEach((name, i) => gl.uniform1i(roomSet(name), i));
  gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE);

  const feed = (at: number, data: WebGLBuffer | null, size: number) => {
    gl.bindBuffer(gl.ARRAY_BUFFER, data);
    gl.enableVertexAttribArray(at);
    gl.vertexAttribPointer(at, size, gl.FLOAT, false, 0, 0);
  };

  return (pose: Pose) => {
    gl.viewport(0, 0, gl.canvas.width, gl.canvas.height);
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
    gl.useProgram(face);
    textures.forEach((t, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); });
    [...faceSpots, zoneAt, behindAt].forEach((spot) => gl.disableVertexAttribArray(spot));

    gl.disable(gl.BLEND);
    gl.uniform1i(u.part, 0);
    feed(faceAt, whole, 2);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

    gl.enable(gl.BLEND);
    if (pose.blink > 0.01) {
      gl.uniform1i(u.part, 1);
      gl.uniform1f(u.blink, pose.blink);
      feed(faceAt, eyes, 2);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }

    points.fill(0);
    nets.forEach((shape, n) => { for (let i = 0; i < points.length; i++) points[i] += shape[i] * pose.mouth[n]; });
    gl.uniform1i(u.part, 2);
    // The lips move through every in-between position, but one picture supplies most of the detail.
    // An even mix of several would look blurred.
    const sharp = pose.mouth.map((weight) => weight ** 2.5);
    const all = sharp.reduce((a, b) => a + b, 0);
    gl.uniform1fv(u.w, sharp.map((weight) => weight / all));
    const rounded = Math.min(1, Math.max(0, (pose.mouth[oo] + pose.mouth[oh] - 0.34) / 0.14));
    gl.uniform1f(u.round, rounded * rounded * (3 - 2 * rounded));
    // Only the lower part of the teeth shows, except on "f" and "v", where they rest on the lower lip.
    const tuck = 3.5 * (1 - Math.min(1, pose.mouth[fv] * 1.6));
    for (let c = 0; c < COLS; c++) {
      const upper = (2 * COLS + c) * 2 + 1, gap = points[upper + COLS * 2] - points[upper];
      for (let r = 0; r < ROWS; r++) {
        const i = r * COLS + c;
        behind.set([open[(2 * COLS + c) * 2], open[upper] + tuck + points[i * 2 + 1] - points[upper], gap, points[i * 2 + 1] - points[upper]], i * 4);
      }
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, behindBuffer);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, behind);
    gl.bindBuffer(gl.ARRAY_BUFFER, moving);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, points);
    feed(faceAt, moving, 2);
    faceSpots.forEach((spot, i) => feed(spot, pairBuffers[i], 4));
    feed(zoneAt, zone, 2);
    feed(behindAt, behindBuffer, 4);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indices);
    gl.drawElements(gl.TRIANGLES, order.length, gl.UNSIGNED_SHORT, 0);

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.disable(gl.BLEND);
    [...faceSpots, zoneAt, behindAt].forEach((spot) => gl.disableVertexAttribArray(spot));
    gl.useProgram(room);
    [painted, ...scenery].forEach((t, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); });
    gl.uniform4f(u.head, pose.x, pose.y, pose.tilt, 0);
    gl.uniform4f(u.small, pose.brows, pose.eyeX, pose.eyeY, pose.breath);
    feed(roomAt, unit, 2);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };
}

// Smooth wandering between -1 and 1, so the head never repeats the same loop.
function wander(t: number, seed: number) {
  return (Math.sin(t * 0.61 + seed) + Math.sin(t * 1.07 + seed * 2.3) + Math.sin(t * 0.29 + seed * 4.1)) / 3;
}

const SMILE = [1, 0, 0, 0, 0, 0, 0, 0];
// Listening: mostly relaxed, with a trace of the smile.
const ATTENTIVE = [0.7, 0.3, 0, 0, 0, 0, 0, 0];
// Lips are in place slightly before the sound comes out.
const LEAD = 0.05;

/** The interviewer. His mouth follows the words; blinking, nodding and breathing run on their own. */
export default function Interviewer({ audio, track, listening, poster = "/interviewer/face.jpg", onReady }: {
  audio: HTMLAudioElement | null;
  track: Track | null;
  listening: boolean;
  /** The still picture shown until he moves. */
  poster?: string;
  /** Called once he is moving, or as soon as it is clear that he will stay still. */
  onReady?: () => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const live = useRef({ audio, track, listening, onReady });
  live.current = { audio, track, listening, onReady };

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { live.current.onReady?.(); return; }
    let frame = 0;
    let gone = false;

    async function run() {
      const pictures = await Promise.all(["face", "lips", "lids", "backdrop", "outline"].map((name) => picture(`/interviewer/${name}.jpg`)));
      const canvas = canvasRef.current;
      if (gone || !canvas) return;
      // Small screens can't show the extra detail, and phones run cooler without it.
      const detail = window.matchMedia("(max-width: 640px)").matches ? 1 : 1.5;
      canvas.width = WIDTH * detail;
      canvas.height = HEIGHT * detail;
      const gl = canvas.getContext("webgl", { alpha: true, antialias: false });
      if (!gl) { live.current.onReady?.(); return; }
      const paint = createPainter(gl, pictures);

      const mouth = [...SMILE], spoken = [...SMILE];
      let speaking = 0, loudness = 0, average = 0, beat = 0, quiet = 9, wasQuiet = true;
      let nextBlink = 1.5, blinkAt = -1;
      let nextNod = 6, nodAt = -9, nodSize = 1;
      let gaze = { x: 0, y: 0 }, look = { x: 0, y: 0 }, nextLook = 2;
      // Where the head is heading. A new pose now and then, reached with a soft spring.
      const head = { x: 0, y: 0, tilt: 0 }, speed = { x: 0, y: 0, tilt: 0 };
      let pose = { x: 0, y: 0, tilt: 0 }, nextPose = 1;
      const begin = performance.now() / 1000;
      let last = 0;

      const draw = (ms: number) => {
        frame = requestAnimationFrame(draw);
        const t = Math.max(0, ms / 1000 - begin);
        const dt = Math.min(0.05, Math.max(0.001, t - last));
        last = t;
        const { audio: voice, track: words, listening: hears } = live.current;
        const ease = (rate: number) => 1 - Math.exp(-rate * dt);
        const talking = !!words && !!voice && !voice.paused;

        speaking += ((talking ? 1 : 0) - speaking) * ease(talking ? 18 : 5);
        const loud = talking ? readTrack(words, voice.currentTime + LEAD, spoken) : 0;
        const calm = hears ? ATTENTIVE : SMILE;
        for (let i = 0; i < mouth.length; i++) {
          // The track is already smooth, so it is followed exactly. Only starting and stopping are eased.
          mouth[i] = talking || speaking > 0.01 ? calm[i] * (1 - speaking) + spoken[i] * speaking : mouth[i] + (calm[i] - mouth[i]) * ease(3);
        }

        // The stressed part of a word: louder than the last moment or two.
        loudness += (loud - loudness) * ease(14);
        average += (loud - average) * ease(2.5);
        beat += (Math.max(0, loudness - average) - beat) * ease(9);
        quiet = loud > 0.08 ? 0 : quiet + dt;
        const pausing = quiet > 0.18;

        // People tend to blink when a phrase ends.
        if (talking && pausing && !wasQuiet && Math.random() < 0.7) nextBlink = Math.min(nextBlink, t + 0.05);
        wasQuiet = pausing;
        if (t > nextBlink) {
          blinkAt = t;
          nextBlink = t + (Math.random() < 0.12 ? 0.4 : 2.2 + Math.random() * 3.5);
        }
        // Lids drop fast and open more slowly.
        const b = t - blinkAt;
        const blink = b < 0 || b > 0.27 ? 0 : b < 0.08 ? b / 0.08 : b < 0.11 ? 1 : ((0.27 - b) / 0.16) ** 1.4;

        if (t > nextPose) {
          const range = talking ? 1 : 0.55;
          pose = { x: (Math.random() - 0.5) * 18 * range, y: (Math.random() - 0.5) * 3 * range, tilt: (Math.random() - 0.5) * 0.035 * range + (hears ? 0.012 : 0) };
          nextPose = t + (talking ? 1.6 + Math.random() * 2.4 : 3 + Math.random() * 4);
        }
        for (const key of ["x", "y", "tilt"] as const) {
          speed[key] += ((pose[key] - head[key]) * 9 - speed[key] * 6) * dt;
          head[key] += speed[key] * dt;
        }

        // Mostly looks at you, with short glances away. The eyes jump, they don't glide.
        if (t > nextLook) {
          const away = look.x === 0 && Math.random() < (hears ? 0.25 : 0.45);
          look = away ? { x: (Math.random() < 0.5 ? -1 : 1) * (2 + Math.random() * 2.5), y: (Math.random() - 0.4) * 2.5 } : { x: 0, y: 0 };
          nextLook = t + (away ? 0.35 + Math.random() * 0.6 : 1.4 + Math.random() * 2.6);
        }
        gaze = { x: gaze.x + (look.x - gaze.x) * ease(35), y: gaze.y + (look.y - gaze.y) * ease(35) };

        // A small nod now and then while you answer. More often than this looks like a tic.
        if (hears && t > nextNod) {
          nodAt = t;
          nodSize = 0.6 + Math.random() * 0.7;
          nextNod = t + 9 + Math.random() * 9;
        }
        const n = (t - nodAt) / 1.1;
        const nod = n >= 0 && n < 1 ? Math.sin(n * Math.PI * 2) ** 2 * (1 - n * 0.55) * nodSize : 0;

        const rest = 0.16 + mouth[0] * 0.05 - beat * 0.3;
        paint({
          mouth,
          // Relaxed lids: a little lower than wide open, and lower still with a smile.
          blink: rest + (1 - rest) * blink,
          x: head.x + wander(t * 1.3, 1) * 1.5,
          y: head.y + nod * 4 + beat * 4 - Math.sin(t * 1.5) * 0.4,
          tilt: head.tilt + wander(t, 9) * 0.003,
          brows: beat * 9 + nod * 1.5 + (hears ? 0.8 : 0),
          // The eyes stay on you while the head turns.
          eyeX: gaze.x - head.x * 0.1,
          eyeY: gaze.y - head.y * 0.08,
          breath: Math.sin(t * 1.5) * -2.5,
        });
        canvas.style.opacity = "1";
      };
      frame = requestAnimationFrame(draw);
      live.current.onReady?.();
    }
    // Without the moving version, the still portrait underneath stays on screen.
    run().catch((err) => {
      console.warn("interviewer: showing a still picture", err);
      live.current.onReady?.();
    });
    return () => { gone = true; cancelAnimationFrame(frame); };
  }, []);

  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={poster} alt="Ash, an animated AI interviewer" className="absolute inset-0 w-full h-full object-cover object-[50%_4%]" />
      <canvas ref={canvasRef} aria-hidden="true" style={{ opacity: 0 }} className="absolute inset-0 w-full h-full object-cover object-[50%_4%]" />
    </>
  );
}

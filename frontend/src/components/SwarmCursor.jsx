import { useEffect, useRef } from 'react';
import './SwarmCursor.css';

const MAX_PARTICLES = 2000;
const HIDDEN = 'swarm-cursor-hidden';
const CELL = 16;
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

const VERTEX = `#version 300 es
layout(location = 0) in vec2 aCorner;
layout(location = 1) in vec4 aAgent;
layout(location = 2) in vec4 aLook;
layout(location = 3) in vec2 aExtra;
uniform vec2 uView;
out vec2 vLocal;
out vec2 vHalf;
out float vAlpha;
out float vTint;
out float vSoft;
out float vShape;
void main() {
  vec2 dir = aAgent.zw;
  vec2 side = vec2(-dir.y, dir.x);
  vec2 extent = aLook.xy * 0.5;
  vec2 local = aCorner * (extent + 1.0 + aExtra.x * 1.5);
  vec2 center = aAgent.xy - dir * (extent.x - extent.y);
  vec2 pos = center + dir * local.x + side * local.y;
  vLocal = local; vHalf = extent; vAlpha = aLook.z; vTint = aLook.w;
  vSoft = aExtra.x; vShape = aExtra.y;
  vec2 clip = pos / uView * 2.0 - 1.0;
  gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);
}`;

const FRAGMENT = `#version 300 es
precision highp float;
uniform vec3 uColor; uniform vec3 uAccent; uniform float uRatio;
in vec2 vLocal; in vec2 vHalf; in float vAlpha; in float vTint; in float vSoft; in float vShape;
out vec4 outColor;
void main() {
  vec2 q = vLocal; q.x = max(abs(q.x) - (vHalf.x - vHalf.y), 0.0);
  float d = length(q) - vHalf.y;
  float edge = 0.6 / uRatio + vSoft;
  float cover = 1.0 - smoothstep(-edge, edge, d);
  float alpha = cover * vAlpha;
  outColor = vec4(mix(uColor, uAccent, vTint) * alpha, alpha);
}`;

function compile(gl, type, source) {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return shader;
  gl.deleteShader(shader);
  return null;
}

function createProgram(gl) {
  const vertex = compile(gl, gl.VERTEX_SHADER, VERTEX);
  const fragment = compile(gl, gl.FRAGMENT_SHADER, FRAGMENT);
  if (!vertex || !fragment) return null;
  const program = gl.createProgram();
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);
  gl.deleteShader(vertex);
  gl.deleteShader(fragment);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return null;
  }
  return program;
}

export default function SwarmCursor({
  children,
  count = 240,
  size = 2,
  color = '#7cefe0',
  accentColor = '#d2fff8',
  spread = 74,
  speed = 1,
  swirl = 0.6,
  idle = 'roam',
  enabled = true,
  className = '',
  style,
}) {
  const containerRef = useRef(null);
  const canvasRef = useRef(null);
  const wakeRef = useRef(null);
  const settingsRef = useRef({ count, size, color, accentColor, spread, speed, swirl, idle, enabled });
  settingsRef.current = { count, size, color, accentColor, spread, speed, swirl, idle, enabled };

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    const gl = canvas?.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false });
    if (!container || !canvas || !gl) return undefined;
    const program = createProgram(gl);
    if (!program) return undefined;
    const uniform = (name) => gl.getUniformLocation(program, name);
    const uView = uniform('uView');
    const uColor = uniform('uColor');
    const uAccent = uniform('uAccent');
    const uRatio = uniform('uRatio');
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const corner = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, corner);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const agentData = new Float32Array(MAX_PARTICLES * 4);
    const lookData = new Float32Array(MAX_PARTICLES * 4);
    const extraData = new Float32Array(MAX_PARTICLES * 2);
    const makeBuffer = (location, width, data) => {
      const buffer = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, data.byteLength, gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(location);
      gl.vertexAttribPointer(location, width, gl.FLOAT, false, 0, 0);
      gl.vertexAttribDivisor(location, 1);
      return buffer;
    };
    const agentBuffer = makeBuffer(1, 4, agentData);
    const lookBuffer = makeBuffer(2, 4, lookData);
    const extraBuffer = makeBuffer(3, 2, extraData);
    gl.bindVertexArray(null);

    const particles = Array.from({ length: MAX_PARTICLES }, (_, index) => ({
      x: Math.random(), y: Math.random(), vx: 0, vy: 0, phase: index * 2.399,
      drift: 0.4 + Math.random() * 0.8,
    }));
    const view = { width: 1, height: 1, ratio: 1 };
    const pointer = { x: 0.5, y: 0.5, inside: false };
    const anchor = { x: 0.5, y: 0.5 };
    let raf = 0;
    let last = 0;
    let elapsed = 0;
    let visible = true;
    let isDisposed = false;

    const parseColor = (value) => {
      const match = /^#?([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i.exec(value);
      return match ? [1, 2, 3].map((part) => parseInt(match[part], 16) / 255) : [0.49, 0.94, 0.88];
    };
    const resize = () => {
      view.width = Math.max(1, container.clientWidth);
      view.height = Math.max(1, container.clientHeight);
      view.ratio = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(view.width * view.ratio);
      canvas.height = Math.round(view.height * view.ratio);
      draw();
      wake();
    };
    const draw = () => {
      const settings = settingsRef.current;
      const total = clamp(Math.round(settings.count), 1, MAX_PARTICLES);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      if (!settings.enabled) return;
      gl.useProgram(program);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.bindVertexArray(vao);
      const centerX = pointer.inside ? pointer.x : (idle === 'gather' ? 0.5 : 0.5 + Math.sin(elapsed * 0.19) * 0.17);
      const centerY = pointer.inside ? pointer.y : (idle === 'gather' ? 0.5 : 0.5 + Math.cos(elapsed * 0.23) * 0.12);
      anchor.x += (centerX - anchor.x) * 0.055;
      anchor.y += (centerY - anchor.y) * 0.055;
      const radius = settings.spread;
      for (let i = 0; i < total; i += 1) {
        const p = particles[i];
        const angle = p.phase + elapsed * settings.speed * p.drift * 0.42;
        const orbit = radius * (0.2 + (i % 97) / 115);
        const tx = anchor.x * view.width + Math.cos(angle) * orbit;
        const ty = anchor.y * view.height + Math.sin(angle * 1.31) * orbit * 0.68;
        p.vx += (tx - p.x * view.width) * 0.0017;
        p.vy += (ty - p.y * view.height) * 0.0017;
        const curl = settings.swirl * 0.018;
        p.vx += -p.vy * curl;
        p.vy += p.vx * curl;
        p.vx *= 0.95;
        p.vy *= 0.95;
        p.x = clamp(p.x + p.vx / view.width, 0, 1);
        p.y = clamp(p.y + p.vy / view.height, 0, 1);
        const offset = i * 4;
        const a = Math.min(1, Math.hypot(p.vx, p.vy) / 50);
        agentData[offset] = p.x * view.width;
        agentData[offset + 1] = p.y * view.height;
        agentData[offset + 2] = p.vx ? p.vx / Math.hypot(p.vx, p.vy) : 1;
        agentData[offset + 3] = p.vy ? p.vy / Math.hypot(p.vx, p.vy) : 0;
        lookData[offset] = settings.size * (1 + a * 1.8);
        lookData[offset + 1] = settings.size;
        lookData[offset + 2] = 0.26 + a * 0.56;
        lookData[offset + 3] = a;
        extraData[i * 2] = 0;
        extraData[i * 2 + 1] = 0;
      }
      gl.bindBuffer(gl.ARRAY_BUFFER, agentBuffer);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, agentData.subarray(0, total * 4));
      gl.bindBuffer(gl.ARRAY_BUFFER, lookBuffer);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, lookData.subarray(0, total * 4));
      gl.bindBuffer(gl.ARRAY_BUFFER, extraBuffer);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, extraData.subarray(0, total * 2));
      gl.uniform2f(uView, view.width, view.height);
      gl.uniform3fv(uColor, parseColor(settings.color));
      gl.uniform3fv(uAccent, parseColor(settings.accentColor));
      gl.uniform1f(uRatio, view.ratio);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, total);
      gl.bindVertexArray(null);
    };
    function frame(now) {
      raf = 0;
      if (!visible || document.hidden || isDisposed) return;
      const dt = last ? clamp((now - last) / 1000, 0.001, 1 / 30) : 1 / 60;
      last = now;
      elapsed += dt;
      draw();
      raf = requestAnimationFrame(frame);
    }
    function wake() {
      if (!raf && visible && !document.hidden) raf = requestAnimationFrame(frame);
    }
    const locate = (event) => {
      const rect = container.getBoundingClientRect();
      pointer.x = event.clientX - rect.left;
      pointer.y = event.clientY - rect.top;
      pointer.inside = pointer.x >= 0 && pointer.y >= 0 && pointer.x <= rect.width && pointer.y <= rect.height;
    };
    const onLeave = () => { pointer.inside = false; };
    const onVisibility = () => { last = 0; wake(); };
    const observer = new ResizeObserver(resize);
    observer.observe(container);
    const intersection = new IntersectionObserver((entries) => {
      visible = entries.some((entry) => entry.isIntersecting);
      if (visible) { last = 0; wake(); }
    });
    intersection.observe(container);
    window.addEventListener('pointermove', locate, { passive: true });
    container.addEventListener('pointerleave', onLeave, { passive: true });
    document.addEventListener('visibilitychange', onVisibility);
    resize();
    wakeRef.current = wake;
    return () => {
      isDisposed = true;
      cancelAnimationFrame(raf);
      observer.disconnect();
      intersection.disconnect();
      window.removeEventListener('pointermove', locate);
      container.removeEventListener('pointerleave', onLeave);
      document.removeEventListener('visibilitychange', onVisibility);
      gl.deleteBuffer(corner);
      gl.deleteBuffer(agentBuffer);
      gl.deleteBuffer(lookBuffer);
      gl.deleteBuffer(extraBuffer);
      gl.deleteVertexArray(vao);
      gl.deleteProgram(program);
    };
  }, []);

  useEffect(() => { wakeRef.current?.(); });

  return (
    <div ref={containerRef} className={`swarm-cursor${className ? ` ${className}` : ''}`} style={style}>
      <canvas ref={canvasRef} className="swarm-cursor-canvas" aria-hidden="true" />
      {children ? <div className="swarm-cursor-content">{children}</div> : null}
    </div>
  );
}

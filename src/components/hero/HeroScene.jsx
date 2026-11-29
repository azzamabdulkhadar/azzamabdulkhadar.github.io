import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { buildShape, SHAPES } from './shapes';

/* ── Shaders ────────────────────────────────────────────────────────────
   Each particle interpolates from aFrom to aTo as uMorph goes 0 → 1.
   - Per-particle stagger (aRandom) so the swarm peels off gradually.
   - Mid-morph the particles burst outward along aDir, then settle.
   - A small noise wobble keeps the settled shape alive.
   - The cursor pushes nearby points away; scrolling scatters everything.
   Ashima Arts 3D simplex noise, MIT licensed. */
const NOISE = /* glsl */ `
vec3 mod289(vec3 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 mod289(vec4 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 permute(vec4 x){return mod289(((x*34.0)+1.0)*x);}
vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-0.85373472095314*r;}
float snoise(vec3 v){
  const vec2 C=vec2(1.0/6.0,1.0/3.0);
  const vec4 D=vec4(0.0,0.5,1.0,2.0);
  vec3 i=floor(v+dot(v,C.yyy));
  vec3 x0=v-i+dot(i,C.xxx);
  vec3 g=step(x0.yzx,x0.xyz);
  vec3 l=1.0-g;
  vec3 i1=min(g.xyz,l.zxy);
  vec3 i2=max(g.xyz,l.zxy);
  vec3 x1=x0-i1+C.xxx;
  vec3 x2=x0-i2+C.yyy;
  vec3 x3=x0-D.yyy;
  i=mod289(i);
  vec4 p=permute(permute(permute(i.z+vec4(0.0,i1.z,i2.z,1.0))+i.y+vec4(0.0,i1.y,i2.y,1.0))+i.x+vec4(0.0,i1.x,i2.x,1.0));
  float n_=0.142857142857;
  vec3 ns=n_*D.wyz-D.xzx;
  vec4 j=p-49.0*floor(p*ns.z*ns.z);
  vec4 x_=floor(j*ns.z);
  vec4 y_=floor(j-7.0*x_);
  vec4 x=x_*ns.x+ns.yyyy;
  vec4 y=y_*ns.x+ns.yyyy;
  vec4 h=1.0-abs(x)-abs(y);
  vec4 b0=vec4(x.xy,y.xy);
  vec4 b1=vec4(x.zw,y.zw);
  vec4 s0=floor(b0)*2.0+1.0;
  vec4 s1=floor(b1)*2.0+1.0;
  vec4 sh=-step(h,vec4(0.0));
  vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy;
  vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
  vec3 p0=vec3(a0.xy,h.x);
  vec3 p1=vec3(a0.zw,h.y);
  vec3 p2=vec3(a1.xy,h.z);
  vec3 p3=vec3(a1.zw,h.w);
  vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));
  p0*=norm.x;p1*=norm.y;p2*=norm.z;p3*=norm.w;
  vec4 m=max(0.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.0);
  m=m*m;
  return 42.0*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
}`;

const vertexShader = /* glsl */ `
uniform float uTime;
uniform float uMorph;
uniform float uScroll;
uniform float uSize;
uniform float uPixelRatio;
uniform vec3 uMouse;
uniform float uMouseStrength;
attribute vec3 aFrom;
attribute vec3 aTo;
attribute vec3 aDir;
attribute float aRandom;
varying float vGrad;
varying float vFade;
varying float vBurst;
${NOISE}
void main() {
  float m = clamp((uMorph - aRandom * 0.3) / 0.7, 0.0, 1.0);
  float e = m * m * (3.0 - 2.0 * m);
  vec3 p = mix(aFrom, aTo, e);

  float burst = sin(m * 3.14159265);
  p += aDir * burst * (0.25 + aRandom * 0.75);
  p += aDir * 0.03 * snoise(aTo * 2.2 + vec3(uTime * 0.35));
  p += aDir * uScroll * (1.4 + aRandom * 3.5);

  vec4 world = modelMatrix * vec4(p, 1.0);
  vec3 away = world.xyz - uMouse;
  float d = length(away);
  world.xyz += normalize(away + 1e-4) * smoothstep(0.9, 0.0, d) * 0.45 * uMouseStrength;

  vec4 mv = viewMatrix * world;
  gl_Position = projectionMatrix * mv;
  gl_PointSize = uSize * (0.55 + aRandom * 0.7) * (1.0 + burst * 0.4) * uPixelRatio / -mv.z;

  vGrad = smoothstep(-1.8, 1.8, aTo.x - aTo.y * 0.6);
  vFade = 1.0 - clamp(uScroll * 0.9, 0.0, 1.0);
  vBurst = burst;
}`;

const fragmentShader = /* glsl */ `
uniform vec3 uColorA;
uniform vec3 uColorB;
uniform vec3 uColorC;
uniform vec3 uColorD;
uniform float uOpacity;
varying float vGrad;
varying float vFade;
varying float vBurst;
void main() {
  float d = length(gl_PointCoord - 0.5);
  if (d > 0.5) discard;
  float a = smoothstep(0.5, 0.1, d);
  // Four-stop gradient across the figure: A -> C -> D -> B
  float g = vGrad * 3.0;
  vec3 col = mix(uColorA, uColorC, clamp(g, 0.0, 1.0));
  col = mix(col, uColorD, clamp(g - 1.0, 0.0, 1.0));
  col = mix(col, uColorB, clamp(g - 2.0, 0.0, 1.0));
  gl_FragColor = vec4(col, a * uOpacity * vFade * (1.0 - vBurst * 0.35));
}`;

const PALETTES = {
  // a -> c -> d -> b across the figure
  dark: { a: '#c6f432', c: '#2dd4bf', d: '#8b7bff', b: '#ff6b3d', opacity: 0.95, blending: THREE.AdditiveBlending },
  light: { a: '#8a1c5c', c: '#e0a100', d: '#ff5b2e', b: '#0f9d7a', opacity: 0.9, blending: THREE.NormalBlending },
};

const MORPH_SECONDS = 1.5;

function randomDirs(count) {
  const arr = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const u = Math.random() * 2 - 1, a = Math.random() * Math.PI * 2, r = Math.sqrt(1 - u * u);
    arr[i * 3] = Math.cos(a) * r;
    arr[i * 3 + 1] = Math.sin(a) * r;
    arr[i * 3 + 2] = u;
  }
  return arr;
}

function makeBuffers(count, firstShape) {
  const rnd = new Float32Array(count);
  for (let i = 0; i < count; i++) rnd[i] = Math.random();
  // Start scattered in a loose cloud so the first shape assembles on load
  const dir = randomDirs(count);
  const from = new Float32Array(count * 3);
  for (let i = 0; i < count * 3; i++) from[i] = dir[i] * (1.6 + Math.random() * 2.4);
  return { from, to: firstShape.slice(), dir, rnd };
}

/* Freezes the current in-between positions as the new start, points the
   target at the next shape and restarts the morph. */
function retarget(geometry, uniforms, next) {
  const from = geometry.attributes.aFrom.array;
  const to = geometry.attributes.aTo.array;
  const rnd = geometry.attributes.aRandom.array;
  const mv = uniforms.uMorph.value;
  for (let i = 0; i < rnd.length; i++) {
    const m = Math.min(1, Math.max(0, (mv - rnd[i] * 0.3) / 0.7));
    const e = m * m * (3 - 2 * m);
    for (let k = 0; k < 3; k++) {
      const idx = i * 3 + k;
      from[idx] = from[idx] + (to[idx] - from[idx]) * e;
    }
  }
  to.set(next);
  geometry.attributes.aFrom.needsUpdate = true;
  geometry.attributes.aTo.needsUpdate = true;
  uniforms.uMorph.value = 0;
}

function Particles({ theme, count, shape, pointer, scrollRef, wide }) {
  const ref = useRef();
  const geoRef = useRef();
  const morph = useRef({ shown: 0 });
  const { camera, viewport } = useThree();
  const palette = PALETTES[theme] ?? PALETTES.dark;

  // Place the figure in the right half on desktop; centre it on tablets
  const vp = viewport.getCurrentViewport(camera, [0, 0, 0]);
  const scale = wide ? Math.min(0.66, Math.max(0.5, vp.width / 11.5)) : Math.min(0.5, vp.width / 11.5);
  const offset = wide ? [vp.width * 0.295, 0.5, 0] : [vp.width * 0.29, 0.62, 0];

  const targets = useMemo(
    () => SHAPES.map((_, i) => buildShape(i, count, 1)),
    [count],
  );
  const buffers = useMemo(() => makeBuffers(count, targets[0]), [count, targets]);

  const uniforms = useMemo(() => ({
    uTime: { value: 0 },
    uMorph: { value: 0 },
    uScroll: { value: 0 },
    uSize: { value: wide ? 21 : 18 },
    uPixelRatio: { value: Math.min(window.devicePixelRatio, 1.75) },
    uMouse: { value: new THREE.Vector3(99, 99, 0) },
    uMouseStrength: { value: 0 },
    uColorA: { value: new THREE.Color(palette.a) },
    uColorB: { value: new THREE.Color(palette.b) },
    uColorC: { value: new THREE.Color(palette.c) },
    uColorD: { value: new THREE.Color(palette.d) },
    uOpacity: { value: palette.opacity },
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }), []);

  // Theme change: swap colours without rebuilding geometry.
  // (uniforms are mutated through the material ref, never the memo value)
  useEffect(() => {
    const mat = ref.current?.material;
    if (!mat) return;
    mat.uniforms.uColorA.value.set(palette.a);
    mat.uniforms.uColorB.value.set(palette.b);
    mat.uniforms.uColorC.value.set(palette.c);
    mat.uniforms.uColorD.value.set(palette.d);
    mat.uniforms.uOpacity.value = palette.opacity;
    mat.blending = palette.blending;
    mat.needsUpdate = true;
  }, [palette]);

  // New shape requested: the frame loop picks it up and retargets the swarm
  useEffect(() => { morph.current.wanted = shape; }, [shape]);

  const tmp = useMemo(() => ({ v: new THREE.Vector3(), dir: new THREE.Vector3() }), []);

  useFrame((state, delta) => {
    const m = ref.current;
    if (!m) return;
    const u = m.material.uniforms;
    const mc = morph.current;
    if (mc.wanted !== undefined && mc.wanted !== mc.shown && geoRef.current) {
      retarget(geoRef.current, u, targets[mc.wanted % targets.length]);
      mc.shown = mc.wanted;
    }
    const dt = Math.min(delta, 0.05);
    u.uTime.value += dt;
    u.uMorph.value = Math.min(1, u.uMorph.value + dt / MORPH_SECONDS);
    u.uScroll.value += (scrollRef.current - u.uScroll.value) * 0.08;

    // Project the pointer onto the z=0 plane in world space
    const p = pointer.current;
    tmp.v.set(p.x, p.y, 0.5).unproject(camera);
    tmp.dir.copy(tmp.v).sub(camera.position).normalize();
    const dist = -camera.position.z / tmp.dir.z;
    const target = tmp.v.copy(camera.position).add(tmp.dir.multiplyScalar(dist));
    u.uMouse.value.lerp(target, 0.15);
    u.uMouseStrength.value += ((p.active ? 1 : 0) - u.uMouseStrength.value) * 0.06;

    // Gentle tilt toward the cursor plus a slow idle sway
    const t = u.uTime.value;
    m.rotation.y += ((p.x * 0.35 + Math.sin(t * 0.4) * 0.08) - m.rotation.y) * 0.05;
    m.rotation.x += ((-p.y * 0.2 + Math.cos(t * 0.3) * 0.04) - m.rotation.x) * 0.05;
    m.position.y = offset[1] + Math.sin(t * 0.8) * 0.04;
  });

  return (
    <points ref={ref} position={offset} scale={scale} frustumCulled={false}>
      <bufferGeometry ref={geoRef}>
        {/* position is required by three for bounds; real positions come from aFrom/aTo */}
        <bufferAttribute attach="attributes-position" args={[buffers.to, 3]} />
        <bufferAttribute attach="attributes-aFrom" args={[buffers.from, 3]} />
        <bufferAttribute attach="attributes-aTo" args={[buffers.to, 3]} />
        <bufferAttribute attach="attributes-aDir" args={[buffers.dir, 3]} />
        <bufferAttribute attach="attributes-aRandom" args={[buffers.rnd, 1]} />
      </bufferGeometry>
      <shaderMaterial
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        blending={palette.blending}
      />
    </points>
  );
}

/**
 * Full-bleed WebGL background for the hero. The particles assemble into the
 * thing named by the rotating "I design & build ___" line (see shapes.js).
 * Pointer and scroll are tracked on window so the overlaid text stays
 * interactive. Rendering pauses while the hero is off screen.
 */
export default function HeroScene({ theme, hostRef, shape = 0 }) {
  const pointer = useRef({ x: 0, y: 0, active: false });
  const scrollRef = useRef(0);
  const wrapRef = useRef(null);
  const visible = useRef(true);
  const wide = typeof window !== 'undefined' && window.innerWidth >= 1100;
  const count = wide ? 6500 : 4500;

  useEffect(() => {
    const host = hostRef?.current;
    const onMove = (e) => {
      const r = wrapRef.current?.getBoundingClientRect();
      if (!r) return;
      pointer.current.x = ((e.clientX - r.left) / r.width) * 2 - 1;
      pointer.current.y = -((e.clientY - r.top) / r.height) * 2 + 1;
      pointer.current.active = e.clientY >= r.top && e.clientY <= r.bottom;
    };
    const onScroll = () => {
      const h = host?.offsetHeight || window.innerHeight;
      scrollRef.current = Math.min(1.2, Math.max(0, window.scrollY / h));
    };
    const onLeave = () => { pointer.current.active = false; };
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    document.addEventListener('pointerleave', onLeave);
    onScroll();

    const io = new IntersectionObserver(([e]) => { visible.current = e.isIntersecting; });
    if (wrapRef.current) io.observe(wrapRef.current);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('scroll', onScroll);
      document.removeEventListener('pointerleave', onLeave);
      io.disconnect();
    };
  }, [hostRef]);

  return (
    <div ref={wrapRef} aria-hidden="true" style={{ position: 'absolute', inset: 0 }}>
      <Canvas
        dpr={[1, 1.75]}
        camera={{ position: [0, 0, 5.2], fov: 45 }}
        gl={{ antialias: false, alpha: true, powerPreference: 'high-performance' }}
        onCreated={({ gl }) => gl.setClearColor(0x000000, 0)}
        style={{ pointerEvents: 'none' }}
      >
        <VisibilityGate visible={visible} />
        <Particles theme={theme} count={count} shape={shape} pointer={pointer} scrollRef={scrollRef} wide={wide} />
      </Canvas>
    </div>
  );
}

/* Switches the render loop off while the hero is scrolled out of view */
function VisibilityGate({ visible }) {
  const { set } = useThree();
  useFrame(() => {
    if (!visible.current) set({ frameloop: 'demand' });
  });
  useEffect(() => {
    const id = setInterval(() => { if (visible.current) set({ frameloop: 'always' }); }, 250);
    return () => clearInterval(id);
  }, [set, visible]);
  return null;
}

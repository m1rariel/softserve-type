import { Mesh, PerspectiveCamera, Scene, ShaderMaterial, WebGLRenderer } from 'three'
import { inflate } from './inflate'

// Reflections of a broad key, two strip lights and a dark studio floor.
// The shader returns display-space colors directly.
const vertexShader = `
varying vec3 vNormal;
varying vec3 vView;
varying vec3 vLocal;
void main(){
  vec4 p = modelViewMatrix * vec4(position,1.);
  vLocal = position;
  vNormal = normalMatrix * normal;
  vView = -p.xyz;
  gl_Position = projectionMatrix * p;
}`
const fragmentShader = `
varying vec3 vNormal;
varying vec3 vView;
varying vec3 vLocal;
float softbox(vec3 r, vec3 center, vec2 dimensions, float roll){
  vec3 z = normalize(center);
  vec3 x = normalize(cross(z,vec3(sin(roll),cos(roll),0.)));
  vec3 y = cross(z,x);
  vec2 q = abs(vec2(dot(r,x),dot(r,y))) / dimensions;
  float d = length(max(q-.72,0.));
  return (1.-smoothstep(.06,.38,d))*smoothstep(.0,.35,dot(z,r));
}
void main(){
  vec3 n = normalize(vNormal);
  vec3 eye = normalize(vView);
  float edge = 1.-clamp(dot(n,eye),0.,1.);
  vec3 r = reflect(-eye,n);
  float light = dot(n,normalize(vec3(-.48,.78,.42)));
  float value = smoothstep(-.65,.78,light);
  vec3 body = mix(vec3(.045,.14,.004),vec3(.64,1.,.005),pow(value,.72));
  body += vec3(.15,.03,.06)*smoothstep(.55,1.,light);
  body *= .68+.32*smoothstep(-.55,.06,r.y);
  body += vec3(.48,.72,.01)*exp(-pow(abs(r.y+.79)*5.,2.));
  body = mix(body,vec3(.66,1.,.01),pow(edge,2.));
  float white = .64*softbox(r,vec3(-.65,1.,.42),vec2(.67,.18),-.5)
    + .5*softbox(r,vec3(.95,.36,-.48),vec2(.12,.77),.25)
    + .58*softbox(r,vec3(-1.,-.1,-.65),vec2(.08,.64),-.32)
    + .32*softbox(r,vec3(.3,-.86,-.65),vec2(.65,.075),.25)
    + .26*pow(max(0.,dot(r,normalize(vec3(-.8,1.,.45)))),9.);
  vec3 color = mix(body,vec3(1.),white);
  float grain = fract(sin(dot(floor(vLocal.xy*12.),vec2(12.9898,78.233))) * 43758.5453);
  gl_FragColor=vec4(color + .026*(grain-.5),1.);
}`

export function createScene(
  canvas: HTMLCanvasElement,
  chars: string[],
  index: number,
  motion: MediaQueryList,
) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true })
  const scene = new Scene()
  const camera = new PerspectiveCamera(34, 1, 10, 1200)
  const material = new ShaderMaterial({ vertexShader, fragmentShader })
  const meshes = new Map<number, Mesh>()
  function get(i: number) {
    let mesh = meshes.get(i)
    if (!mesh) {
      mesh = new Mesh(inflate(chars[i]), material)
      meshes.set(i, mesh)
      scene.add(mesh)
    }
    return mesh
  }
  let target = index,
    start = 0
  // Preserve positions on quick scroll reversals instead of restarting a swap.
  const shifts: number[] = chars.map((_, i) => (i === index ? 0 : -1))
  const from = shifts.slice()
  const to = shifts.slice()
  let x = 0,
    y = 0,
    tx = 0,
    ty = 0,
    frame = 0,
    last = 0,
    visible = true
  function request() {
    if (visible && !frame) frame = requestAnimationFrame(render)
  }
  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    if (!w || !h) return
    renderer.setPixelRatio(Math.min(1.75, devicePixelRatio))
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.position.z = 426 / Math.min(1, camera.aspect)
    camera.updateProjectionMatrix()
    request()
  }
  function render(now: number) {
    frame = 0
    const dt = Math.min(0.05, (now - last) / 1000)
    last = now
    const still = motion.matches
    x += (tx - x) * (1 - Math.exp(-7 * dt))
    y += (ty - y) * (1 - Math.exp(-7 * dt))
    const time = still ? 0 : now * 0.001
    const p = still ? 1 : Math.min(1, Math.max(0, (now - start) / 630))
    const ease = p * p * (3 - 2 * p)
    for (const [i, mesh] of meshes) {
      const shift = (shifts[i] = from[i] + (to[i] - from[i]) * ease)
      const size = 1 - Math.abs(shift)
      mesh.visible = size > 0.001
      if (!mesh.visible) continue
      mesh.scale.setScalar(size * (i === 0 ? 1.04 : chars[i] === 'g' ? 0.89 : 0.97))
      mesh.rotation.set(
        0.16 + Math.sin(time * 0.75) * 0.055 + (still ? 0 : y * 0.5),
        -0.32 + Math.sin(time * 0.63) * 0.11 + shift * 2.6 + (still ? 0 : x * 0.78),
        0.24 + Math.cos(time * 0.59) * 0.045 - shift * 0.7,
      )
      mesh.position.set(-130 * shift, Math.sin(time * 1.25) * 4 + 42 * shift, -75 * Math.abs(shift))
    }
    renderer.render(scene, camera)
    if (!still) request()
  }
  const resizeObserver = new ResizeObserver(resize)
  resizeObserver.observe(canvas)
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    if (visible) request()
    else {
      cancelAnimationFrame(frame)
      frame = 0
    }
  })
  observer.observe(canvas)
  get(index)
  resize()
  canvas.addEventListener('webglcontextrestored', request)
  motion.addEventListener('change', request)
  return {
    change(i: number) {
      if (target === i) return
      get(i)
      const direction = (i - target + chars.length) % chars.length <= chars.length / 2 ? 1 : -1
      for (const j of meshes.keys()) {
        from[j] = shifts[j]
        if (j === i) {
          if (Math.abs(from[j]) >= 0.999) from[j] = -direction
          to[j] = 0
        } else {
          to[j] = Math.abs(from[j]) < 0.25 ? direction : Math.sign(from[j])
        }
      }
      target = i
      start = performance.now()
      request()
    },
    point(a: number, b: number) {
      tx = a
      ty = b
    },
    destroy() {
      canvas.removeEventListener('webglcontextrestored', request)
      motion.removeEventListener('change', request)
      cancelAnimationFrame(frame)
      observer.disconnect()
      resizeObserver.disconnect()
      meshes.forEach((mesh) => mesh.geometry.dispose())
      material.dispose()
      renderer.dispose()
    },
  }
}

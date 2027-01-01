<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'

const chars = ['&', 'a', 'S', 'g', '8', '?']
const chapters = [
  ['parade', 'Character parade'],
  ['tester', 'Type tester'],
  ['glyphs', 'Glyph set'],
  ['studio', 'Foundry'],
  ['download', 'Download'],
]
const menu = ref<HTMLDialogElement>()
const parade = ref<HTMLElement>()
const canvas = ref<HTMLCanvasElement>()
const ready = ref(false)
const active = ref(0)
const motion = matchMedia('(prefers-reduced-motion: reduce)')
let scene: ReturnType<typeof import('./scene').createScene> | undefined
let disposed = false
let swipeOwner: { id: number; x: number } | null = null
function startSwipe(e: PointerEvent) {
  if (e.pointerType !== 'touch' || swipeOwner || !e.isPrimary) return
  swipeOwner = { id: e.pointerId, x: e.clientX }
}
function swipe(e: PointerEvent) {
  if (swipeOwner?.id !== e.pointerId) return
  const distance = e.clientX - swipeOwner.x
  swipeOwner = null
  if (Math.abs(distance) > 55) select(active.value - Math.sign(distance))
}
function cancelSwipe(e: PointerEvent) {
  if (swipeOwner?.id !== e.pointerId) return
  swipeOwner = null
  scene?.point(0, 0)
}
function resetTilt(e: PointerEvent) {
  if (!swipeOwner && e.isPrimary) scene?.point(0, 0)
}
let lastScrollIndex = 0
const ribbon = ref<HTMLElement>()
function layout() {
  if (!customSize.value) size.value = defaultSize()
  track()
}
function track() {
  const el = parade.value!
  const range = el.offsetHeight - el.firstElementChild!.clientHeight
  const i = Math.max(
    0,
    Math.min(
      chars.length - 1,
      Math.floor((-el.getBoundingClientRect().top / range) * chars.length),
    ),
  )
  if (i !== lastScrollIndex) active.value = i
  lastScrollIndex = i
  const strip = ribbon.value!
  const { top, height } = strip.getBoundingClientRect()
  if (!motion.matches && top <= innerHeight && top >= -height) {
    const progress = (innerHeight - top) / (innerHeight + height)
    strip.style.setProperty('--shift', -progress * 45 + 'vw')
    strip.style.setProperty('--weight', String(100 + 800 * progress))
  }
}
function select(i: number) {
  active.value = (i + chars.length) % chars.length
}
function move(e: PointerEvent) {
  if (!e.isPrimary || (swipeOwner && swipeOwner.id !== e.pointerId)) return
  const bounds = canvas.value!.getBoundingClientRect()
  scene?.point(
    Math.max(-1, Math.min(1, ((e.clientX - bounds.left) / bounds.width) * 2 - 1)),
    Math.max(-1, Math.min(1, ((e.clientY - bounds.top) / bounds.height) * 2 - 1)),
  )
}
watch(active, (i) => scene?.change(i))
function openChapter(id: string) {
  menu.value?.close()
  document.getElementById(id)?.focus({ preventScroll: true })
}
onMounted(async () => {
  addEventListener('scroll', track, { passive: true })
  addEventListener('resize', layout)
  track()
  const surface = canvas.value!
  try {
    if (!surface.getContext('webgl2', { alpha: true, antialias: true })) return
    const [{ createScene }] = await Promise.all([
      import('./scene'),
      document.fonts.load('900 200px Parade', chars.join('')),
    ])
    if (disposed) return
    scene = createScene(surface, chars, active.value, motion)
    ready.value = true
  } catch (error) {
    console.warn('Using flat specimen', error)
  }
})
onBeforeUnmount(() => {
  disposed = true
  removeEventListener('scroll', track)
  removeEventListener('resize', layout)
  scene?.destroy()
})

const initial = 'Soft edges,\nloud voices.'
const sample = ref(initial)
const axes = [
  ['Weight', 'wght', 100, 900, 800],
  ['Softness', 'SOFT', 0, 100, 100],
  ['Optical size', 'opsz', 9, 144, 72],
  ['Wonk', 'WONK', 0, 1, 1],
] as const
const defaultSize = () => Math.round(Math.min(innerWidth * 0.135, 200))
const customSize = ref(false)
const settings = ref<number[]>(axes.map((axis) => axis[4]))
const size = ref(defaultSize())
const variation = computed(() =>
  axes.map((axis, i) => '"' + axis[1] + '" ' + settings.value[i]).join(','),
)
function reset() {
  settings.value = axes.map((axis) => axis[4])
  customSize.value = false
  size.value = defaultSize()
  sample.value = initial
}
const groups = [
  ['Uppercase', 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'],
  ['Lowercase', 'abcdefghijklmnopqrstuvwxyz'],
  ['Figures & marks', '0123456789&?!#$%*+@©®()[]'],
]
const group = ref(0)
const selected = ref('S')
const code = computed(() =>
  selected.value.charCodeAt(0).toString(16).padStart(4, '0').toUpperCase(),
)
function switchGroup(i: number) {
  group.value = i
  selected.value = groups[i][1][0]
}
</script>

<template>
  <svg class="symbols" aria-hidden="true">
    <symbol id="arrow" viewBox="0 0 24 24">
      <path d="M2 12H21M12 3L21 12L12 21" fill="none" stroke="currentColor" stroke-width="1.7" />
    </symbol>
  </svg>
  <a class="skip" href="#tester">Skip parade</a>
  <main>
    <section tabindex="-1" id="parade" ref="parade" aria-label="Character parade">
      <div
        class="pin"
        @pointermove="move"
        @pointerleave="resetTilt"
        @pointerup="resetTilt"
      >
        <header>
          <a class="brand" href="#parade"><img src="/mark.svg" alt="" />Softserve<sup>™</sup></a>
          <nav>
            <a href="#tester">Type tester</a><a href="#glyphs">Glyphs</a
            ><a href="#studio">Foundry</a>
          </nav>
          <a class="pill" href="#download"
            >Get font <svg class="down"><use href="#arrow" /></svg
          ></a>
          <button class="menu" aria-label="Open menu" @click="menu?.showModal()">
            <span></span><span></span>
          </button>
        </header>
        <div class="hero">
          <div class="copy">
            <div class="kicker"><i></i> Experimental type foundry</div>
            <h1 aria-label="Softserve">Soft<span>™</span><br />serve</h1>
            <p>Variable type with a soft spot <br />for the unexpected.</p>
          </div>
          <div class="art" role="img" :aria-label="'Fraunces Black, ' + chars[active]">
            <div v-if="!ready" class="flat">{{ chars[active] }}</div>
            <canvas
              ref="canvas"
              @pointerdown="startSwipe"
              @pointercancel="cancelSwipe"
              @lostpointercapture="cancelSwipe"
              @pointerup="swipe"
              @webglcontextlost.prevent="ready = false"
              @webglcontextrestored="ready = true"
            ></canvas>
          </div>
        </div>
        <div class="rail">
          <a href="#tester" class="scroll"
            ><svg class="down"><use href="#arrow" /></svg> Scroll to explore</a
          >
          <div class="picker" role="group" aria-label="Choose a character">
            <button
              v-for="(char, i) in chars"
              :key="char"
              :aria-pressed="i === active"
              @click="select(i)"
            >
              {{ char }}
            </button>
          </div>
          <div class="counter">
            <span aria-live="polite">0{{ active + 1 }} <em>/ 06</em></span>
            <button aria-label="Previous character" @click="select(active - 1)">
              <svg class="left"><use href="#arrow" /></svg>
            </button>
            <button aria-label="Next character" @click="select(active + 1)">
              <svg><use href="#arrow" /></svg>
            </button>
          </div>
        </div>
      </div>
    </section>
    <section tabindex="-1" id="tester" class="block">
      <div class="label">01 / Type tester <button @click="reset">Reset ↺</button></div>
      <h2>Fraunces <sup>VF</sup></h2>
      <div class="controls">
        <label
          >Size <output>{{ size }}px</output
          ><input
            v-model.number="size"
            @input="customSize = true"
            type="range"
            min="20"
            max="240"
            aria-label="Size"
        /></label>
        <label v-for="([name, tag, min, max], i) in axes" :key="tag"
          >{{ name }}<output>{{ settings[i] }}</output>
          <input
            v-model.number="settings[i]"
            type="range"
            :min="min"
            :max="max"
            :aria-label="name"
          />
        </label>
      </div>
      <div class="hint">↓ Type your own text</div>
      <textarea
        v-model="sample"
        aria-label="Edit the specimen"
        spellcheck="false"
        placeholder="Type here"
        :style="{ fontVariationSettings: variation, fontSize: size + 'px' }"
      ></textarea>
    </section>
    <section tabindex="-1" id="glyphs" class="block">
      <div class="label">02 / Glyph set <span>Selected characters</span></div>
      <div class="atlas">
        <div class="specimen" aria-live="polite">
          <span>{{ selected }}</span
          ><small>U+{{ code }}</small>
        </div>
        <div>
          <div class="tabs">
            <button
              v-for="([name], i) in groups"
              :key="name"
              :aria-pressed="group === i"
              @click="switchGroup(i)"
            >
              {{ name }}
            </button>
          </div>
          <div class="grid">
            <button
              v-for="letter in groups[group][1]"
              :key="letter"
              :aria-pressed="letter === selected"
              @click="selected = letter"
            >
              {{ letter }}
            </button>
          </div>
        </div>
      </div>
    </section>
    <section tabindex="-1" id="studio" class="block">
      <div class="label">03 / Foundry <img src="/mark.svg" alt="" /></div>
      <h2>Type you can <i>feel.</i></h2>
      <div class="story">
        <p>
          Softserve is an experimental type foundry concept. We take open-source letters off the
          page and give them volume, weight and a little wobble.
        </p>
        <p>
          Our first study is Fraunces by Undercase Type. Its soft serifs and offbeat curves do most
          of the talking. Try turning up Softness, then switch Wonk on and watch the lowercase
          <b>n</b> lean into the joke.
        </p>
      </div>
    </section>
    <div class="ribbon" ref="ribbon" aria-hidden="true">
      <div>
        <span v-for="i in 4" :key="i">Fraunces <img src="/mark.svg" alt="" /></span>
      </div>
    </div>
    <section tabindex="-1" id="download" class="block">
      <div class="label">
        04 / Download
        <a href="./fonts/fraunces-OFL.txt" target="_blank" rel="noopener">Read license ↗</a>
      </div>
      <h2>Take it to go.</h2>
      <a class="pill" href="./Fraunces-OFL.zip" download
        >Download Fraunces <svg class="down"><use href="#arrow" /></svg
      ></a>
      <p>Variable TTF + SIL Open Font License 1.1</p>
    </section>
  </main>
  <footer>
    <a class="brand" href="#parade"><img src="/mark.svg" alt="" />Softserve<sup>™</sup></a
    ><a href="#parade">Back to top ↑</a>
  </footer>
  <dialog ref="menu" aria-label="Site navigation" @click.self="menu?.close()">
    <div class="label">Index <button @click="menu?.close()">Close ×</button></div>
    <a v-for="([id, label], i) in chapters" :key="id" :href="'#' + id" @click="openChapter(id)"
      ><small>0{{ i }}</small
      >{{ label }}<svg><use href="#arrow" /></svg
    ></a>
  </dialog>
</template>

<template>
  <div class="abacus-wrapper">
    <div ref="canvasContainer" class="canvas-container"></div>
    <div class="value-display">{{ displayValue }}</div>
    <div class="controls">
      <button
        v-if="motionSupported && !motionEnabled"
        @click="enableMotion"
        @touchend.prevent="enableMotion"
        class="btn motion-btn"
      >
        傾きリセット有効化
      </button>
      <span v-if="motionEnabled" class="motion-status">
        傾き検知ON ({{ tiltInfo }})
      </span>
      <button
        @click="resetAbacus"
        @touchend.prevent="resetAbacus"
        class="btn reset-btn"
      >
        リセット
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'
import p5 from 'p5'
import { Abacus } from '../lib/abacus/Abacus'
import { ABACUS_CONFIG } from '../lib/abacus/constants'

const canvasContainer = ref<HTMLElement | null>(null)
const abacus = new Abacus()
const currentValue = ref(0)
const motionSupported = ref(false)
const motionEnabled = ref(false)
const tiltInfo = ref('--')

let p5Instance: p5 | null = null
let lastTiltActionTime = 0

const displayValue = computed(() => {
  return currentValue.value.toLocaleString()
})

const resetAbacus = () => {
  abacus.reset()
  currentValue.value = 0
}

const handleDeviceOrientation = (event: DeviceOrientationEvent) => {
  const gamma = event.gamma ?? 0 // 左右の傾き: 正=右に傾ける, 負=左に傾ける
  const now = Date.now()

  tiltInfo.value = `γ:${Math.round(gamma)}`

  // 傾きが大きい時のみ反応（閾値: 40度）
  const tiltThreshold = 40
  const cooldown = 600 // ミリ秒

  if (now - lastTiltActionTime < cooldown) return

  // 右に傾ける（gamma > threshold）→ 玉が画面上方向に寄る
  // 五玉: 上端に移動（非アクティブ）、一玉: 梁に接触（アクティブ）
  if (gamma > tiltThreshold) {
    abacus.tiltUp()
    currentValue.value = abacus.getTotalValue()
    lastTiltActionTime = now
  }
  // 左に傾ける（gamma < -threshold）→ 玉が画面下方向に寄る
  // 五玉: 梁に接触（アクティブ）、一玉: 下端に移動（非アクティブ）
  else if (gamma < -tiltThreshold) {
    abacus.tiltDown()
    currentValue.value = abacus.getTotalValue()
    lastTiltActionTime = now
  }
}

const enableMotion = async () => {
  try {
    if (
      typeof DeviceOrientationEvent !== 'undefined' &&
      typeof (DeviceOrientationEvent as any).requestPermission === 'function'
    ) {
      const permission = await (DeviceOrientationEvent as any).requestPermission()
      if (permission === 'granted') {
        window.addEventListener('deviceorientation', handleDeviceOrientation, true)
        motionEnabled.value = true
      } else {
        alert('傾き検知の許可が拒否されました')
      }
    } else if ('DeviceOrientationEvent' in window) {
      window.addEventListener('deviceorientation', handleDeviceOrientation, true)
      motionEnabled.value = true
      setTimeout(() => {
        if (tiltInfo.value === '--') {
          tiltInfo.value = '検知中...'
        }
      }, 1000)
    } else {
      alert('このデバイスは傾き検知に対応していません')
    }
  } catch (e) {
    console.error('DeviceOrientation error:', e)
    alert('傾き検知を有効にできませんでした: ' + e)
  }
}

const createSketch = (p: p5) => {
  let canvasWidth: number
  let canvasHeight: number
  let canvas: p5.Renderer

  let touchStartX = 0
  let touchStartY = 0
  let touchStartTime = 0

  p.setup = () => {
    const container = canvasContainer.value
    if (!container) return

    const maxWidth = Math.min(container.clientWidth - 8, 560)
    canvasWidth = maxWidth
    canvasHeight =
      ABACUS_CONFIG.FRAME_PADDING * 2 +
      ABACUS_CONFIG.HEAVEN_AREA_HEIGHT +
      ABACUS_CONFIG.BEAM_HEIGHT +
      ABACUS_CONFIG.EARTH_AREA_HEIGHT

    canvas = p.createCanvas(canvasWidth, canvasHeight)

    const canvasEl = canvas.elt as HTMLCanvasElement
    canvasEl.style.touchAction = 'none'

    canvasEl.addEventListener('touchstart', (e) => {
      e.preventDefault()
      const rect = canvasEl.getBoundingClientRect()
      const touch = e.touches[0]
      touchStartX = touch.clientX - rect.left
      touchStartY = touch.clientY - rect.top
      touchStartTime = Date.now()
    }, { passive: false })

    canvasEl.addEventListener('touchend', (e) => {
      e.preventDefault()
      if (e.changedTouches.length === 0) return

      const rect = canvasEl.getBoundingClientRect()
      const touch = e.changedTouches[0]
      const endX = touch.clientX - rect.left
      const endY = touch.clientY - rect.top
      const endTime = Date.now()

      const dx = endX - touchStartX
      const dy = endY - touchStartY
      const dt = endTime - touchStartTime
      const distance = Math.sqrt(dx * dx + dy * dy)

      if (dt < 300 && distance > 30) {
        if (Math.abs(dy) > Math.abs(dx)) {
          handleFlick(touchStartX, touchStartY, dy < 0 ? 'up' : 'down')
        }
      } else if (distance < 15) {
        handleTouch(touchStartX, touchStartY)
      }
    }, { passive: false })

    canvasEl.addEventListener('mousedown', (e) => {
      const rect = canvasEl.getBoundingClientRect()
      const x = e.clientX - rect.left
      const y = e.clientY - rect.top
      handleTouch(x, y)
    })

    abacus.initialize(canvasWidth, canvasHeight)
    p.frameRate(60)
  }

  p.draw = () => {
    const { COLORS, FRAME_PADDING, HEAVEN_AREA_HEIGHT, BEAM_HEIGHT } = ABACUS_CONFIG

    p.background(COLORS.BACKGROUND)

    p.stroke(COLORS.FRAME)
    p.strokeWeight(6)
    p.fill(COLORS.FRAME_INNER)
    p.rect(3, 3, canvasWidth - 6, canvasHeight - 6, 6)

    drawRods(p, canvasHeight)

    const beamY = FRAME_PADDING + HEAVEN_AREA_HEIGHT
    p.fill(COLORS.BEAM)
    p.noStroke()
    p.rect(0, beamY, canvasWidth, BEAM_HEIGHT)

    drawBeads(p)

    abacus.update()
  }

  const drawRods = (p: p5, height: number) => {
    const { COLORS, ROD_WIDTH, FRAME_PADDING } = ABACUS_CONFIG
    p.stroke(COLORS.ROD)
    p.strokeWeight(ROD_WIDTH)

    const columns = abacus.getColumns()
    columns.forEach((column) => {
      p.line(column.x, FRAME_PADDING, column.x, height - FRAME_PADDING)
    })
  }

  const drawBeads = (p: p5) => {
    const { COLORS, BEAD_RADIUS, BEAD_HEIGHT } = ABACUS_CONFIG
    const beads = abacus.getAllBeads()

    beads.forEach((bead) => {
      p.fill(COLORS.BEAD_DARK)
      p.noStroke()
      p.ellipse(bead.x + 1, bead.y + 2, BEAD_RADIUS * 2, BEAD_HEIGHT)

      p.fill(COLORS.BEAD)
      p.stroke(COLORS.FRAME)
      p.strokeWeight(1)
      p.ellipse(bead.x, bead.y, BEAD_RADIUS * 2, BEAD_HEIGHT)

      p.fill(COLORS.BEAD_HIGHLIGHT)
      p.noStroke()
      p.ellipse(bead.x - 3, bead.y - 3, BEAD_RADIUS * 0.7, BEAD_HEIGHT * 0.35)
    })
  }

  const handleTouch = (x: number, y: number) => {
    if (abacus.handleTap(x, y)) {
      currentValue.value = abacus.getTotalValue()
    }
  }

  const handleFlick = (x: number, y: number, direction: 'up' | 'down') => {
    if (abacus.handleFlick(x, y, direction)) {
      currentValue.value = abacus.getTotalValue()
    }
  }
}

onMounted(() => {
  motionSupported.value = 'DeviceOrientationEvent' in window

  if (canvasContainer.value) {
    p5Instance = new p5(createSketch, canvasContainer.value)
  }
})

onUnmounted(() => {
  if (p5Instance) {
    p5Instance.remove()
  }
  window.removeEventListener('deviceorientation', handleDeviceOrientation, true)
})
</script>

<style scoped>
.abacus-wrapper {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  padding: 4px;
  padding-top: 0;
  width: 100%;
  max-width: 600px;
}

.canvas-container {
  width: 100%;
  display: flex;
  justify-content: center;
  overflow: hidden;
}

.value-display {
  font-size: 26px;
  font-weight: bold;
  font-family: 'Courier New', monospace;
  color: #4E342E;
  background: rgba(255, 255, 255, 0.95);
  padding: 6px 20px;
  border-radius: 8px;
  min-width: 180px;
  text-align: center;
  box-shadow: 0 2px 8px rgba(0,0,0,0.15);
  border: 2px solid #8D6E63;
}

.controls {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  justify-content: center;
  align-items: center;
  padding: 8px;
}

.btn {
  padding: 12px 20px;
  font-size: 14px;
  border: none;
  border-radius: 8px;
  cursor: pointer;
  font-weight: bold;
  user-select: none;
  -webkit-user-select: none;
}

.motion-btn {
  background: #6D4C41;
  color: white;
}

.reset-btn {
  background: #5D4037;
  color: white;
}

.motion-status {
  font-size: 11px;
  color: #5D4037;
  padding: 4px 8px;
  background: rgba(93, 64, 55, 0.1);
  border-radius: 4px;
}

@media (max-width: 480px) {
  .abacus-wrapper {
    gap: 6px;
  }

  .value-display {
    font-size: 22px;
    padding: 5px 14px;
    min-width: 140px;
  }

  .btn {
    padding: 10px 16px;
    font-size: 13px;
  }

  .motion-status {
    font-size: 10px;
  }
}
</style>

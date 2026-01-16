import { Column } from './Column'
import { Bead } from './Bead'
import { ABACUS_CONFIG } from './constants'

export class Abacus {
  private columns: Column[] = []
  private beamY: number = 0
  private width: number = 0
  private topY: number = 0
  private bottomY: number = 0

  initialize(canvasWidth: number, canvasHeight: number): void {
    this.width = canvasWidth
    this.columns = []

    const { COLUMNS, COLUMN_WIDTH, FRAME_PADDING, HEAVEN_AREA_HEIGHT } = ABACUS_CONFIG

    this.topY = FRAME_PADDING
    this.bottomY = canvasHeight - FRAME_PADDING
    this.beamY = FRAME_PADDING + HEAVEN_AREA_HEIGHT

    const totalWidth = COLUMNS * COLUMN_WIDTH
    const startX = (canvasWidth - totalWidth) / 2 + COLUMN_WIDTH / 2

    for (let i = 0; i < COLUMNS; i++) {
      const x = startX + i * COLUMN_WIDTH
      this.columns.push(new Column(i, x, this.beamY, this.topY, this.bottomY))
    }
  }

  handleTap(px: number, py: number): boolean {
    for (const column of this.columns) {
      const result = column.findBeadAt(px, py)
      if (result) {
        if (result.isHeaven) {
          column.toggleHeavenBead(result.bead.beadIndex)
        } else {
          column.toggleEarthBead(result.bead.beadIndex)
        }
        return true
      }
    }
    return false
  }

  // フリック操作の処理
  handleFlick(px: number, py: number, direction: 'up' | 'down'): boolean {
    // フリック位置から対応する桁を探す
    const column = this.findColumnAt(px)
    if (!column) return false

    // 五玉エリアでのフリック
    if (py < this.beamY) {
      if (direction === 'up') {
        // 上方向フリック → 五玉を上に（非アクティブに）
        column.setHeavenBeadActive(false)
      } else {
        // 下方向フリック → 五玉を下に（アクティブに）
        column.setHeavenBeadActive(true)
      }
      return true
    }

    // 一玉エリアでのフリック
    if (py > this.beamY + ABACUS_CONFIG.BEAM_HEIGHT) {
      if (direction === 'up') {
        // 上方向フリック → 全ての一玉を上に（アクティブに）
        column.setAllEarthBeadsActive(true)
      } else {
        // 下方向フリック → 全ての一玉を下に（非アクティブに）
        column.setAllEarthBeadsActive(false)
      }
      return true
    }

    return false
  }

  private findColumnAt(px: number): Column | null {
    const { COLUMN_WIDTH } = ABACUS_CONFIG
    for (const column of this.columns) {
      if (Math.abs(column.x - px) < COLUMN_WIDTH / 2) {
        return column
      }
    }
    return null
  }

  getTotalValue(): number {
    let total = 0
    const columnsCount = this.columns.length
    for (let i = 0; i < columnsCount; i++) {
      const digit = columnsCount - 1 - i
      const multiplier = Math.pow(10, digit)
      total += this.columns[i].getValue() * multiplier
    }
    return total
  }

  reset(): void {
    this.columns.forEach((column) => column.reset())
  }

  // 玉が画面下方向に寄る（左に傾ける）
  // 重力で全ての玉が下に移動
  // 五玉: 梁に接触（アクティブ）
  // 一玉: 下端に移動（非アクティブ）
  tiltDown(): void {
    this.columns.forEach((column) => {
      column.setHeavenBeadActive(true)   // 五玉は下（梁側）へ
      column.setAllEarthBeadsActive(false) // 一玉は下（下端）へ
    })
  }

  // 玉が画面上方向に寄る（右に傾ける）
  // 重力で全ての玉が上に移動
  // 五玉: 上端に移動（非アクティブ）
  // 一玉: 梁に接触（アクティブ）
  tiltUp(): void {
    this.columns.forEach((column) => {
      column.setHeavenBeadActive(false)  // 五玉は上（上端）へ
      column.setAllEarthBeadsActive(true)  // 一玉は上（梁側）へ
    })
  }

  update(): void {
    this.columns.forEach((column) => column.update())
  }

  getColumns(): Column[] {
    return this.columns
  }

  getAllBeads(): Bead[] {
    const beads: Bead[] = []
    this.columns.forEach((column) => {
      beads.push(...column.getAllBeads())
    })
    return beads
  }

  getBeamY(): number {
    return this.beamY
  }

  getWidth(): number {
    return this.width
  }
}

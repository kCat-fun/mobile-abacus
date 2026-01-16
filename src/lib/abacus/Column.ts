import { Bead } from './Bead'
import { ABACUS_CONFIG } from './constants'

export class Column {
  public heavenBeads: Bead[] = []
  public earthBeads: Bead[] = []
  public columnIndex: number
  public x: number
  private beamY: number
  private topY: number
  private bottomY: number

  constructor(columnIndex: number, x: number, beamY: number, topY: number, bottomY: number) {
    this.columnIndex = columnIndex
    this.x = x
    this.beamY = beamY
    this.topY = topY
    this.bottomY = bottomY
    this.initializeBeads()
  }

  private initializeBeads(): void {
    const { HEAVEN_BEADS, EARTH_BEADS } = ABACUS_CONFIG

    for (let i = 0; i < HEAVEN_BEADS; i++) {
      this.heavenBeads.push(new Bead(this.columnIndex, i, true, this.x))
    }

    // 一玉: index 0 が梁に一番近い玉
    for (let i = 0; i < EARTH_BEADS; i++) {
      this.earthBeads.push(new Bead(this.columnIndex, i, false, this.x))
    }

    this.updateBeadPositions()
  }

  updateBeadPositions(): void {
    const { BEAD_HEIGHT, BEAM_HEIGHT } = ABACUS_CONFIG

    // 五玉の位置計算
    this.heavenBeads.forEach((bead) => {
      if (bead.isActive) {
        // アクティブ: 梁に接触（下へ）
        bead.targetY = this.beamY - BEAD_HEIGHT * 0.5
      } else {
        // 非アクティブ: フレーム上端に接触（上へ）
        bead.targetY = this.topY + BEAD_HEIGHT * 0.5
      }
    })

    // 一玉の位置計算
    const activeBeads = this.earthBeads.filter(b => b.isActive)
    const inactiveBeads = this.earthBeads.filter(b => !b.isActive)

    // アクティブな玉: 梁の下に積み上げ（index順、0が梁直下）
    activeBeads.forEach((bead, i) => {
      bead.targetY = this.beamY + BEAM_HEIGHT + BEAD_HEIGHT * (0.5 + i)
    })

    // 非アクティブな玉: 下端に積み上げ
    // index 0 が画面上で一番上（梁に近い）、index大が画面上で一番下
    inactiveBeads.forEach((bead, i) => {
      const posFromBottom = inactiveBeads.length - 1 - i
      bead.targetY = this.bottomY - BEAD_HEIGHT * (0.5 + posFromBottom)
    })
  }

  // 一玉をタップした時の処理
  // タップした玉とそれより上（indexが小さい = 梁に近い）の玉をアクティブに
  toggleEarthBead(beadIndex: number): void {
    const bead = this.earthBeads[beadIndex]
    if (!bead) return

    if (bead.isActive) {
      // アクティブな玉をタップ → この玉とそれより下（indexが大きい）を非アクティブに
      for (let i = beadIndex; i < this.earthBeads.length; i++) {
        this.earthBeads[i].isActive = false
      }
    } else {
      // 非アクティブな玉をタップ → この玉とそれより上（indexが小さい）をアクティブに
      for (let i = 0; i <= beadIndex; i++) {
        this.earthBeads[i].isActive = true
      }
    }

    this.updateBeadPositions()
  }

  // 五玉をタップした時の処理
  // 実際のそろばんでは、タップ（押す）で下に移動するのみ
  // 上に戻すには「はじく」（フリック）が必要
  toggleHeavenBead(beadIndex: number): void {
    const bead = this.heavenBeads[beadIndex]
    if (!bead) return

    if (!bead.isActive) {
      // 非アクティブ → アクティブ（下に押す）
      bead.isActive = true
      this.updateBeadPositions()
    }
    // アクティブな状態でタップしても何も起きない（上に戻すにはフリックが必要）
  }

  // 五玉の状態を直接設定（フリック用）
  setHeavenBeadActive(active: boolean): void {
    this.heavenBeads.forEach((bead) => {
      bead.isActive = active
    })
    this.updateBeadPositions()
  }

  // 全ての一玉の状態を設定（フリック用）
  setAllEarthBeadsActive(active: boolean): void {
    this.earthBeads.forEach((bead) => {
      bead.isActive = active
    })
    this.updateBeadPositions()
  }

  getValue(): number {
    let value = 0
    this.heavenBeads.forEach((bead) => {
      if (bead.isActive) value += ABACUS_CONFIG.HEAVEN_VALUE
    })
    this.earthBeads.forEach((bead) => {
      if (bead.isActive) value += ABACUS_CONFIG.EARTH_VALUE
    })
    return value
  }

  reset(): void {
    this.heavenBeads.forEach((bead) => (bead.isActive = false))
    this.earthBeads.forEach((bead) => (bead.isActive = false))
    this.updateBeadPositions()
  }

  findBeadAt(px: number, py: number): { bead: Bead; isHeaven: boolean } | null {
    for (const bead of this.heavenBeads) {
      if (bead.containsPoint(px, py)) {
        return { bead, isHeaven: true }
      }
    }
    for (const bead of this.earthBeads) {
      if (bead.containsPoint(px, py)) {
        return { bead, isHeaven: false }
      }
    }
    return null
  }

  update(): void {
    this.heavenBeads.forEach((bead) => bead.update())
    this.earthBeads.forEach((bead) => bead.update())
  }

  getAllBeads(): Bead[] {
    return [...this.heavenBeads, ...this.earthBeads]
  }
}

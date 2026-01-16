import { ABACUS_CONFIG } from './constants'

export class Bead {
  public columnIndex: number
  public beadIndex: number
  public isHeaven: boolean
  public isActive: boolean
  public x: number
  public y: number
  public targetY: number

  constructor(
    columnIndex: number,
    beadIndex: number,
    isHeaven: boolean,
    x: number
  ) {
    this.columnIndex = columnIndex
    this.beadIndex = beadIndex
    this.isHeaven = isHeaven
    this.isActive = false
    this.x = x
    this.y = 0
    this.targetY = 0
  }

  update(): void {
    const diff = this.targetY - this.y
    if (Math.abs(diff) > 0.5) {
      this.y += diff * ABACUS_CONFIG.ANIMATION_SPEED
    } else {
      this.y = this.targetY
    }
  }

  containsPoint(px: number, py: number): boolean {
    const rx = ABACUS_CONFIG.BEAD_RADIUS * 1.5
    const ry = ABACUS_CONFIG.BEAD_HEIGHT * 0.7
    const dx = (px - this.x) / rx
    const dy = (py - this.y) / ry
    return dx * dx + dy * dy <= 1
  }

  getId(): string {
    return `${this.columnIndex}-${this.isHeaven ? 'h' : 'e'}-${this.beadIndex}`
  }
}

export const ABACUS_CONFIG = {
  // 桁数
  COLUMNS: 13,

  // 玉の設定
  HEAVEN_BEADS: 1,  // 五玉の数
  EARTH_BEADS: 4,   // 一玉の数
  HEAVEN_VALUE: 5,  // 五玉の値
  EARTH_VALUE: 1,   // 一玉の値

  // 描画設定
  BEAD_RADIUS: 16,
  BEAD_HEIGHT: 24,
  COLUMN_WIDTH: 42,
  ROD_WIDTH: 3,
  BEAM_HEIGHT: 10,

  // 領域（玉が端から端へ動くように調整）
  FRAME_PADDING: 8,
  HEAVEN_AREA_HEIGHT: 55,  // 五玉エリア
  EARTH_AREA_HEIGHT: 120,   // 一玉エリア

  // 色（実際のそろばん風の茶色系）
  COLORS: {
    FRAME: '#5D4037',       // フレーム（濃い茶色）
    BEAM: '#4E342E',        // 梁（さらに濃い茶色）
    ROD: '#8D6E63',         // 軸（明るめの茶色）
    BEAD: '#A1887F',        // 玉（ベージュ茶色）
    BEAD_DARK: '#8D6E63',   // 玉の影
    BEAD_HIGHLIGHT: '#D7CCC8', // 玉のハイライト
    BACKGROUND: '#EFEBE9',  // 背景（薄いベージュ）
    FRAME_INNER: '#BCAAA4', // 内枠
  },

  // アニメーション
  ANIMATION_SPEED: 0.35,
} as const

export type AbacusConfig = typeof ABACUS_CONFIG

// International Standard Rubik's Cube Colors
// White: Bottom (D), Yellow: Top (U)
// Red: Front (F), Orange: Back (B)
// Blue: Right (R), Green: Left (L)

export const CUBE_COLORS = {
  U: '#FFFF00', // Yellow (Up/Top)
  D: '#FFFFFF', // White (Down/Bottom)
  F: '#FF0000', // Red (Front)
  B: '#FF8800', // Orange (Back)
  R: '#0000FF', // Blue (Right)
  L: '#00FF00', // Green (Left)
  X: '#1a1a1a', // Black (internal/hidden)
} as const

export type CubeFace = keyof typeof CUBE_COLORS

// Cube size parameters
export const CUBE_SIZE = 1
export const CUBE_GAP = 0.05
export const STICKER_SIZE = CUBE_SIZE * 0.9
export const STICKER_DEPTH = 0.02
export const ROUNDED_RADIUS = 0.1

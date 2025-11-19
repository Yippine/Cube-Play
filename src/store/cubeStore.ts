import { create } from 'zustand'

export type Move = 'U' | 'D' | 'L' | 'R' | 'F' | 'B' | "U'" | "D'" | "L'" | "R'" | "F'" | "B'"

interface CubeStore {
  // Animation state
  isAnimating: boolean
  setIsAnimating: (value: boolean) => void

  // Cube state (54 stickers as string, standard notation)
  cubeState: string
  setCubeState: (state: string) => void

  // Rotation functions
  executeMove: (move: Move) => void

  // Scramble & Reset
  scrambleCube: () => void
  resetCube: () => void
}

// Initial solved state: U(yellow) R(blue) F(red) D(white) L(green) B(orange)
// Each face has 9 stickers (0-8), reading order: top-left to bottom-right
const SOLVED_STATE = 'UUUUUUUUURRRRRRRRFFFFFFFFFDDDDDDDDDLLLLLLLLLBBBBBBBBB'

export const useCubeStore = create<CubeStore>((set) => ({
  isAnimating: false,
  cubeState: SOLVED_STATE,

  setIsAnimating: (value) => set({ isAnimating: value }),
  setCubeState: (state) => set({ cubeState: state }),

  executeMove: (move) => {
    // This will be implemented with rotation logic
    console.log('Executing move:', move)
  },

  scrambleCube: () => {
    const moves: Move[] = ['U', 'D', 'L', 'R', 'F', 'B', "U'", "D'", "L'", "R'", "F'", "B'"]
    const scramble: Move[] = []

    for (let i = 0; i < 20; i++) {
      scramble.push(moves[Math.floor(Math.random() * moves.length)])
    }

    console.log('Scramble:', scramble.join(' '))
    // Execute scramble moves with animation
  },

  resetCube: () => {
    set({ cubeState: SOLVED_STATE })
  },
}))

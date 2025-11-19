import { useCubeStore, type Move } from '../store/cubeStore'
import { type RubiksCubeHandle } from './RubiksCube'
import { type RefObject } from 'react'

interface ControlsProps {
  cubeRef: RefObject<RubiksCubeHandle>
}

export function Controls({ cubeRef }: ControlsProps) {
  const { isAnimating, setIsAnimating } = useCubeStore()

  const handleScramble = () => {
    if (isAnimating || !cubeRef.current) return

    const moves: Move[] = ['U', 'D', 'L', 'R', 'F', 'B', "U'", "D'", "L'", "R'", "F'", "B'"]
    const scramble: Move[] = []

    // Generate 20 random moves
    for (let i = 0; i < 20; i++) {
      scramble.push(moves[Math.floor(Math.random() * moves.length)])
    }

    console.log('Scramble sequence:', scramble.join(' '))

    // Execute moves sequentially
    let index = 0
    setIsAnimating(true)

    const executeNext = () => {
      if (index < scramble.length) {
        cubeRef.current!.executeMove(scramble[index], () => {
          index++
          executeNext()
        })
      } else {
        setIsAnimating(false)
      }
    }

    executeNext()
  }

  const handleReset = () => {
    if (isAnimating || !cubeRef.current) return
    cubeRef.current.reset()
  }

  return (
    <div style={{
      position: 'absolute',
      top: '50%',
      right: '20px',
      transform: 'translateY(-50%)',
      display: 'flex',
      flexDirection: 'column',
      gap: '12px',
    }}>
      <button
        onClick={handleScramble}
        disabled={isAnimating}
        style={{
          padding: '12px 24px',
          fontSize: '16px',
          fontWeight: 'bold',
          border: 'none',
          borderRadius: '8px',
          background: isAnimating ? '#555' : 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          color: 'white',
          cursor: isAnimating ? 'not-allowed' : 'pointer',
          boxShadow: '0 4px 12px rgba(0,0,0,0.3)',
          transition: 'all 0.2s',
        }}
        onMouseEnter={(e) => {
          if (!isAnimating) {
            e.currentTarget.style.transform = 'scale(1.05)'
            e.currentTarget.style.boxShadow = '0 6px 16px rgba(0,0,0,0.4)'
          }
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.transform = 'scale(1)'
          e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.3)'
        }}
      >
        🎲 打亂
      </button>

      <button
        onClick={handleReset}
        disabled={isAnimating}
        style={{
          padding: '12px 24px',
          fontSize: '16px',
          fontWeight: 'bold',
          border: 'none',
          borderRadius: '8px',
          background: isAnimating ? '#555' : 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
          color: 'white',
          cursor: isAnimating ? 'not-allowed' : 'pointer',
          boxShadow: '0 4px 12px rgba(0,0,0,0.3)',
          transition: 'all 0.2s',
        }}
        onMouseEnter={(e) => {
          if (!isAnimating) {
            e.currentTarget.style.transform = 'scale(1.05)'
            e.currentTarget.style.boxShadow = '0 6px 16px rgba(0,0,0,0.4)'
          }
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.transform = 'scale(1)'
          e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.3)'
        }}
      >
        ↺ 還原
      </button>
    </div>
  )
}

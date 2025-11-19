import { Canvas } from '@react-three/fiber'
import { OrbitControls, PerspectiveCamera } from '@react-three/drei'
import { RubiksCube, type RubiksCubeHandle } from './components/RubiksCube'
import { Controls } from './components/Controls'
import { useEffect, useRef } from 'react'
import { useCubeStore } from './store/cubeStore'
import './App.css'

function App() {
  const cubeRef = useRef<RubiksCubeHandle>(null)
  const { isAnimating, setIsAnimating } = useCubeStore()

  // Keyboard controls
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (isAnimating) return

      const keyToMove: Record<string, string> = {
        'u': 'U',
        'U': "U'",
        'd': 'D',
        'D': "D'",
        'l': 'L',
        'L': "L'",
        'r': 'R',
        'R': "R'",
        'f': 'F',
        'F': "F'",
        'b': 'B',
        'B': "B'",
      }

      const move = keyToMove[e.key]
      if (move && cubeRef.current) {
        setIsAnimating(true)
        cubeRef.current.executeMove(move as any, () => {
          setIsAnimating(false)
        })
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isAnimating, setIsAnimating])

  return (
    <div style={{ width: '100%', height: '100vh', background: '#1a1a1a' }}>
      <Canvas>
        <PerspectiveCamera makeDefault position={[5, 5, 5]} fov={50} />

        {/* Lighting */}
        <ambientLight intensity={0.6} />
        <directionalLight position={[10, 10, 5]} intensity={1} />
        <directionalLight position={[-5, -5, -5]} intensity={0.3} />

        {/* Rubik's Cube */}
        <RubiksCube ref={cubeRef} />

        {/* Camera Controls */}
        <OrbitControls
          enableDamping
          dampingFactor={0.05}
          minDistance={3}
          maxDistance={15}
        />
      </Canvas>

      {/* UI Overlay */}
      <div style={{
        position: 'absolute',
        top: '20px',
        left: '20px',
        color: 'white',
        fontSize: '28px',
        fontWeight: 'bold',
        textShadow: '0 2px 8px rgba(0,0,0,0.8)',
        fontFamily: 'Arial, sans-serif'
      }}>
        🧊 魔術方塊模擬器
      </div>

      <div style={{
        position: 'absolute',
        bottom: '20px',
        left: '20px',
        color: 'rgba(255,255,255,0.7)',
        fontSize: '14px',
        textShadow: '0 1px 4px rgba(0,0,0,0.8)',
        lineHeight: '1.6'
      }}>
        <div>🖱️ 拖曳滑鼠旋轉視角 | 滾輪縮放</div>
        <div>⌨️ 鍵盤: u/d/l/r/f/b (小寫順時針, 大寫逆時針)</div>
      </div>

      {/* Control Buttons */}
      <Controls cubeRef={cubeRef} />
    </div>
  )
}

export default App

import { useRef, forwardRef, useImperativeHandle, useState } from 'react'
import { RoundedBox } from '@react-three/drei'
import { CUBE_COLORS, CUBE_SIZE, STICKER_SIZE, STICKER_DEPTH, ROUNDED_RADIUS } from '../constants/cubeColors'
import * as THREE from 'three'
import gsap from 'gsap'
import { type Move } from '../store/cubeStore'

interface CubeletProps {
  position: [number, number, number]
  indexInCube: number
}

// Helper to determine face colors based on position
function getFaceColors(x: number, y: number, z: number) {
  return {
    top: y === 1 ? CUBE_COLORS.U : CUBE_COLORS.X,    // Yellow on top layer
    bottom: y === -1 ? CUBE_COLORS.D : CUBE_COLORS.X, // White on bottom layer
    front: z === 1 ? CUBE_COLORS.F : CUBE_COLORS.X,   // Red on front layer
    back: z === -1 ? CUBE_COLORS.B : CUBE_COLORS.X,   // Orange on back layer
    right: x === 1 ? CUBE_COLORS.R : CUBE_COLORS.X,   // Blue on right layer
    left: x === -1 ? CUBE_COLORS.L : CUBE_COLORS.X,   // Green on left layer
  }
}

// Individual small cube (cubelet)
function Cubelet({ position }: CubeletProps) {
  const [x, y, z] = position
  const colors = getFaceColors(x, y, z)
  const groupRef = useRef<THREE.Group>(null)

  return (
    <group ref={groupRef} position={[x * (CUBE_SIZE + 0.05), y * (CUBE_SIZE + 0.05), z * (CUBE_SIZE + 0.05)]}>
      {/* Black cube body */}
      <RoundedBox args={[CUBE_SIZE, CUBE_SIZE, CUBE_SIZE]} radius={ROUNDED_RADIUS * 0.5} smoothness={4}>
        <meshStandardMaterial color="#1a1a1a" />
      </RoundedBox>

      {/* Stickers on each visible face */}
      {/* Top sticker (Yellow) */}
      {colors.top !== CUBE_COLORS.X && (
        <mesh position={[0, CUBE_SIZE / 2 + STICKER_DEPTH / 2, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[STICKER_SIZE, STICKER_SIZE]} />
          <meshStandardMaterial color={colors.top} />
        </mesh>
      )}

      {/* Bottom sticker (White) */}
      {colors.bottom !== CUBE_COLORS.X && (
        <mesh position={[0, -CUBE_SIZE / 2 - STICKER_DEPTH / 2, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <planeGeometry args={[STICKER_SIZE, STICKER_SIZE]} />
          <meshStandardMaterial color={colors.bottom} />
        </mesh>
      )}

      {/* Front sticker (Red) */}
      {colors.front !== CUBE_COLORS.X && (
        <mesh position={[0, 0, CUBE_SIZE / 2 + STICKER_DEPTH / 2]}>
          <planeGeometry args={[STICKER_SIZE, STICKER_SIZE]} />
          <meshStandardMaterial color={colors.front} />
        </mesh>
      )}

      {/* Back sticker (Orange) */}
      {colors.back !== CUBE_COLORS.X && (
        <mesh position={[0, 0, -CUBE_SIZE / 2 - STICKER_DEPTH / 2]} rotation={[0, Math.PI, 0]}>
          <planeGeometry args={[STICKER_SIZE, STICKER_SIZE]} />
          <meshStandardMaterial color={colors.back} />
        </mesh>
      )}

      {/* Right sticker (Blue) */}
      {colors.right !== CUBE_COLORS.X && (
        <mesh position={[CUBE_SIZE / 2 + STICKER_DEPTH / 2, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
          <planeGeometry args={[STICKER_SIZE, STICKER_SIZE]} />
          <meshStandardMaterial color={colors.right} />
        </mesh>
      )}

      {/* Left sticker (Green) */}
      {colors.left !== CUBE_COLORS.X && (
        <mesh position={[-CUBE_SIZE / 2 - STICKER_DEPTH / 2, 0, 0]} rotation={[0, -Math.PI / 2, 0]}>
          <planeGeometry args={[STICKER_SIZE, STICKER_SIZE]} />
          <meshStandardMaterial color={colors.left} />
        </mesh>
      )}
    </group>
  )
}

export interface RubiksCubeHandle {
  executeMove: (move: Move, onComplete?: () => void) => void
  reset: () => void
}

// Full 3x3x3 Rubik's Cube with rotation capabilities
export const RubiksCube = forwardRef<RubiksCubeHandle, {}>((props, ref) => {
  const cubeGroupRef = useRef<THREE.Group>(null)
  const cubeletRefs = useRef<THREE.Group[]>([])
  const [resetKey, setResetKey] = useState(0)

  // Generate all 27 cubelets (3x3x3)
  const cubelets: [number, number, number][] = []
  for (let x = -1; x <= 1; x++) {
    for (let y = -1; y <= 1; y++) {
      for (let z = -1; z <= 1; z++) {
        cubelets.push([x, y, z])
      }
    }
  }

  const executeMove = (move: Move, onComplete?: () => void) => {
    if (!cubeGroupRef.current) return

    // Determine which cubelets to rotate based on the move
    const { axis, layer, direction } = parseMoveNotation(move)
    const selectedCubelets: THREE.Group[] = []
    const selectedIndices: number[] = []

    cubeletRefs.current.forEach((cubelet, index) => {
      const pos = cubelets[index]
      const coord = axis === 'x' ? pos[0] : axis === 'y' ? pos[1] : pos[2]

      if (coord === layer) {
        selectedCubelets.push(cubelet)
        selectedIndices.push(index)
      }
    })

    // Create a temporary pivot group
    const pivot = new THREE.Group()
    cubeGroupRef.current.add(pivot)

    // Store original positions
    const originalData: Array<{
      position: THREE.Vector3
      quaternion: THREE.Quaternion
      parent: THREE.Object3D
    }> = []

    // Manually attach cubelets to pivot
    selectedCubelets.forEach((cubelet) => {
      const worldPos = new THREE.Vector3()
      const worldQuat = new THREE.Quaternion()

      cubelet.getWorldPosition(worldPos)
      cubelet.getWorldQuaternion(worldQuat)

      originalData.push({
        position: worldPos.clone(),
        quaternion: worldQuat.clone(),
        parent: cubelet.parent!
      })

      cubelet.parent!.remove(cubelet)
      pivot.add(cubelet)

      // Set local transforms
      pivot.worldToLocal(worldPos)
      cubelet.position.copy(worldPos)
      cubelet.quaternion.copy(worldQuat)
    })

    // Animate rotation
    const rotation = { value: 0 }
    const targetRotation = direction * Math.PI / 2

    gsap.to(rotation, {
      value: targetRotation,
      duration: 0.3,
      ease: 'power2.inOut',
      onUpdate: () => {
        if (axis === 'x') pivot.rotation.x = rotation.value
        else if (axis === 'y') pivot.rotation.y = rotation.value
        else pivot.rotation.z = rotation.value
      },
      onComplete: () => {
        // Manually detach cubelets back to main group
        selectedCubelets.forEach((cubelet, idx) => {
          const worldPos = new THREE.Vector3()
          const worldQuat = new THREE.Quaternion()

          cubelet.getWorldPosition(worldPos)
          cubelet.getWorldQuaternion(worldQuat)

          pivot.remove(cubelet)
          originalData[idx].parent.add(cubelet)

          // Set world transforms
          originalData[idx].parent.worldToLocal(worldPos)
          cubelet.position.copy(worldPos)
          cubelet.quaternion.copy(worldQuat)
        })

        cubeGroupRef.current!.remove(pivot)
        onComplete?.()
      }
    })
  }

  const reset = () => {
    // Force re-render by changing key
    setResetKey(prev => prev + 1)
  }

  useImperativeHandle(ref, () => ({
    executeMove,
    reset
  }))

  return (
    <group key={resetKey} ref={cubeGroupRef}>
      {cubelets.map((pos, i) => (
        <group key={i} ref={(el) => el && (cubeletRefs.current[i] = el)}>
          <Cubelet position={pos} indexInCube={i} />
        </group>
      ))}
    </group>
  )
})

RubiksCube.displayName = 'RubiksCube'

// Parse move notation (e.g., "U", "R'", "F") into axis, layer, and direction
function parseMoveNotation(move: Move): { axis: 'x' | 'y' | 'z', layer: number, direction: number } {
  const isPrime = move.includes("'")
  const direction = isPrime ? -1 : 1
  const face = move.replace("'", '') as 'U' | 'D' | 'L' | 'R' | 'F' | 'B'

  const moveMap: Record<typeof face, { axis: 'x' | 'y' | 'z', layer: number }> = {
    U: { axis: 'y', layer: 1 },   // Top layer
    D: { axis: 'y', layer: -1 },  // Bottom layer
    R: { axis: 'x', layer: 1 },   // Right layer
    L: { axis: 'x', layer: -1 },  // Left layer
    F: { axis: 'z', layer: 1 },   // Front layer
    B: { axis: 'z', layer: -1 },  // Back layer
  }

  return { ...moveMap[face], direction }
}

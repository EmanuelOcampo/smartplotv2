import { useRef, useMemo, useState, useEffect } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'

// Ensures the canvas clears to transparent so the CSS gradient behind shows through
function TransparentClear() {
  const { gl } = useThree()
  useEffect(() => {
    gl.setClearColor(0x000000, 0)
  }, [gl])
  return null
}

// In front of the mound dome so the billboard isn't occluded (mound surface at y≈1.05 is at z≈2)
const PLANT_POSITION = new THREE.Vector3(0, 1.05, 2.15)
const PLANT_IMAGE_PATH =
  (import.meta.env.BASE_URL || '/').replace(/\/?$/, '/') +
  'cartoon-potted-plant-with-happy-face-free-png-removebg-preview.png'

// Billboard character using the cartoon plant image when texture has loaded.
function PlantCharacterBillboard({
  texture,
  isWatered,
}: {
  texture: THREE.Texture
  isWatered: boolean
}) {
  const meshRef = useRef<THREE.Mesh>(null)
  const { gl } = useThree()
  useFrame(({ camera }) => {
    if (!meshRef.current) return
    meshRef.current.lookAt(camera.position)
  })
  useMemo(() => {
    texture.colorSpace = THREE.SRGBColorSpace
    texture.anisotropy = Math.min(4, gl.capabilities.getMaxAnisotropy?.() ?? 1)
  }, [texture, gl])
  const scale = isWatered ? 1.12 : 1
  return (
    <group position={[0, 1.05, 2.15]} scale={scale}>
      {/* Soft shadow/outline behind character so it pops */}
      <mesh ref={meshRef} renderOrder={1}>
        <planeGeometry args={[1.5, 2]} />
        <meshBasicMaterial
          map={texture}
          transparent
          alphaTest={0.08}
          side={THREE.DoubleSide}
          depthWrite={true}
        />
      </mesh>
    </group>
  )
}

// Loads plant image in the background; always shows procedural plant until image loads, then shows image.
function PlantCharacter({ isWatered }: { isWatered: boolean }) {
  const [texture, setTexture] = useState<THREE.Texture | null>(null)
  const textureRef = useRef<THREE.Texture | null>(null)
  useEffect(() => {
    const url =
      typeof window !== 'undefined'
        ? window.location.origin + PLANT_IMAGE_PATH
        : PLANT_IMAGE_PATH
    const loader = new THREE.TextureLoader()
    loader.load(
      url,
      (tex) => {
        textureRef.current = tex
        setTexture(tex)
      },
      undefined,
      () => {
        // onError: keep texture null, procedural plant stays visible
      }
    )
    return () => {
      if (textureRef.current) {
        textureRef.current.dispose()
        textureRef.current = null
      }
    }
  }, [])

  return (
    <>
      {texture ? (
        <PlantCharacterBillboard texture={texture} isWatered={isWatered} />
      ) : (
        <group position={[0, 0, 0.15]} scale={1.25}>
          <Pot />
          <Soil />
          <Plant isWatered={isWatered} />
        </group>
      )}
    </>
  )
}

function Ground() {
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
      <planeGeometry args={[12, 12]} />
      <meshStandardMaterial color="#78716c" roughness={0.9} metalness={0.1} />
    </mesh>
  )
}


function Pot() {
  return (
    <group position={[0, 0.5, 0]}>
      {/* Rim – soft lip, lighter */}
      <mesh castShadow position={[0, 0.1, 0]}>
        <cylinderGeometry args={[0.42, 0.38, 0.05, 32]} />
        <meshStandardMaterial color="#f0d4b8" roughness={0.78} metalness={0.02} flatShading />
      </mesh>
      {/* Body – warm taper */}
      <mesh castShadow position={[0, -0.14, 0]}>
        <cylinderGeometry args={[0.38, 0.3, 0.42, 32]} />
        <meshStandardMaterial color="#e8b896" roughness={0.72} metalness={0.05} flatShading />
      </mesh>
      {/* Base ring */}
      <mesh castShadow position={[0, -0.38, 0]}>
        <cylinderGeometry args={[0.3, 0.31, 0.06, 32]} />
        <meshStandardMaterial color="#a04020" roughness={0.78} metalness={0.08} flatShading />
      </mesh>
      {/* Face – friendlier proportions */}
      <group position={[0, -0.1, 0.4]}>
        <mesh position={[-0.11, 0.07, 0]}>
          <sphereGeometry args={[0.07, 24, 24]} />
          <meshStandardMaterial color="#1a1a1a" roughness={0.25} />
        </mesh>
        <mesh position={[-0.102, 0.092, 0.032]}>
          <sphereGeometry args={[0.022, 14, 14]} />
          <meshStandardMaterial color="#ffffff" roughness={0.15} />
        </mesh>
        <mesh position={[0.11, 0.07, 0]}>
          <sphereGeometry args={[0.07, 24, 24]} />
          <meshStandardMaterial color="#1a1a1a" roughness={0.25} />
        </mesh>
        <mesh position={[0.112, 0.092, 0.032]}>
          <sphereGeometry args={[0.022, 14, 14]} />
          <meshStandardMaterial color="#ffffff" roughness={0.15} />
        </mesh>
        <mesh position={[0, -0.04, 0.018]} rotation={[0, 0, Math.PI / 2]}>
          <torusGeometry args={[0.1, 0.014, 10, 20, Math.PI]} />
          <meshStandardMaterial color="#2d2d2d" roughness={0.35} />
        </mesh>
        <mesh position={[-0.18, 0.01, 0.025]} rotation={[0, 0, Math.PI / 2]} scale={[1, 0.55, 0.38]}>
          <sphereGeometry args={[0.05, 16, 16]} />
          <meshStandardMaterial color="#f9a8d4" roughness={0.95} metalness={0} transparent opacity={0.9} />
        </mesh>
        <mesh position={[0.18, 0.01, 0.025]} rotation={[0, 0, Math.PI / 2]} scale={[1, 0.55, 0.38]}>
          <sphereGeometry args={[0.05, 16, 16]} />
          <meshStandardMaterial color="#f9a8d4" roughness={0.95} metalness={0} transparent opacity={0.9} />
        </mesh>
      </group>
    </group>
  )
}

function Soil() {
  return (
    <mesh position={[0, 0.28, 0]} castShadow receiveShadow>
      <cylinderGeometry args={[0.27, 0.29, 0.07, 28]} />
      <meshStandardMaterial color="#4a3528" roughness={0.95} metalness={0} flatShading />
    </mesh>
  )
}

function LeafShape() {
  const geom = useMemo(() => {
    const shape = new THREE.Shape()
    // Slightly more oval / leaf-like
    shape.absellipse(0, 0, 0.22, 0.34, 0, Math.PI * 2)
    return new THREE.ShapeGeometry(shape)
  }, [])
  return <primitive object={geom} attach="geometry" />
}

function Leaf({
  position,
  rotation,
  scale = 1,
  color = '#84cc16',
}: {
  position: [number, number, number]
  rotation: [number, number, number]
  scale?: number
  color?: string
}) {
  return (
    <mesh position={position} rotation={rotation} scale={scale} castShadow>
      <LeafShape />
      <meshStandardMaterial color={color} roughness={0.65} metalness={0} side={THREE.DoubleSide} flatShading />
    </mesh>
  )
}

function Plant({ isWatered }: { isWatered: boolean }) {
  const scale = isWatered ? 1.08 : 1
  return (
    <group position={[0, 0.32, 0]} scale={scale}>
      <mesh position={[-0.12, 0.16, 0.02]} rotation={[0.08, 0, 0.18]}>
        <cylinderGeometry args={[0.016, 0.02, 0.2, 10]} />
        <meshStandardMaterial color="#65a30d" roughness={0.78} flatShading />
      </mesh>
      <mesh position={[0.1, 0.19, 0.02]} rotation={[-0.04, 0, -0.14]}>
        <cylinderGeometry args={[0.016, 0.02, 0.22, 10]} />
        <meshStandardMaterial color="#65a30d" roughness={0.78} flatShading />
      </mesh>
      <mesh position={[0.02, 0.24, 0.034]} rotation={[0, 0, 0.08]}>
        <cylinderGeometry args={[0.018, 0.022, 0.26, 10]} />
        <meshStandardMaterial color="#65a30d" roughness={0.78} flatShading />
      </mesh>
      <mesh position={[0.14, 0.09, 0.01]} rotation={[0.18, 0, -0.28]}>
        <cylinderGeometry args={[0.01, 0.013, 0.12, 8]} />
        <meshStandardMaterial color="#84cc16" roughness={0.78} flatShading />
      </mesh>
      <mesh position={[-0.06, 0.24, 0.03]} rotation={[0.1, 0, 0.22]}>
        <cylinderGeometry args={[0.014, 0.018, 0.18, 10]} />
        <meshStandardMaterial color="#65a30d" roughness={0.78} flatShading />
      </mesh>
      <Leaf position={[-0.12, 0.34, 0.09]} rotation={[0.28, 0, 0.48]} color="#65a30d" />
      <Leaf position={[0.1, 0.38, 0.09]} rotation={[0.22, 0, -0.42]} color="#65a30d" />
      <Leaf position={[0.02, 0.42, 0.11]} rotation={[0.1, 0, 0.06]} color="#84cc16" />
      <Leaf position={[0.14, 0.18, 0.05]} rotation={[0.38, 0, -0.48]} scale={0.62} color="#a3e635" />
      <Leaf position={[-0.06, 0.36, 0.07]} rotation={[0.2, 0, 0.32]} scale={0.88} color="#84cc16" />
    </group>
  )
}

function Pump({ isOn }: { isOn: boolean }) {
  return (
    <group position={[-1.4, 0.35, 0.8]}>
      <mesh castShadow>
        <boxGeometry args={[0.2, 0.45, 0.15]} />
        <meshStandardMaterial
          color={isOn ? '#374151' : '#3f3f46'}
          emissive={isOn ? '#10b981' : '#000000'}
          emissiveIntensity={isOn ? 0.3 : 0}
          roughness={0.7}
          metalness={0.3}
        />
      </mesh>
      <mesh position={[0, 0.28, 0]} castShadow>
        <cylinderGeometry args={[0.06, 0.08, 0.12, 12]} />
        <meshStandardMaterial
          color={isOn ? '#10b981' : '#52525b'}
          emissive={isOn ? '#34d399' : '#000000'}
          emissiveIntensity={isOn ? 0.4 : 0}
          roughness={0.5}
        />
      </mesh>
    </group>
  )
}

function WaterStream({ visible }: { visible: boolean }) {
  if (!visible) return null
  return (
    <group position={[0, 1.1, 0.2]}>
      {[...Array(8)].map((_, i) => (
        <mesh key={i} position={[(i - 4) * 0.06, -i * 0.08, 0]}>
          <sphereGeometry args={[0.04, 8, 8]} />
          <meshStandardMaterial
            color="#38bdf8"
            transparent
            opacity={0.9 - i * 0.1}
          />
        </mesh>
      ))}
    </group>
  )
}

function PlantScreenPosition({
  onScreenPosition,
}: {
  onScreenPosition: (x: number, y: number) => void
}) {
  const vec = useRef(new THREE.Vector3())
  useFrame(({ camera, size }) => {
    vec.current.copy(PLANT_POSITION).project(camera)
    const x = (vec.current.x * 0.5 + 0.5) * size.width
    const y = (-vec.current.y * 0.5 + 0.5) * size.height
    onScreenPosition(x, y)
  })
  return null
}

function SceneContent({
  isPumping,
  isPouring,
  onPlantScreenPosition,
}: {
  isPumping: boolean
  isPouring: boolean
  onPlantScreenPosition: (x: number, y: number) => void
}) {
  return (
    <>
      <TransparentClear />
      <ambientLight intensity={0.88} />
      <directionalLight
        position={[4, 6, 5]}
        intensity={1.35}
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-far={12}
        shadow-camera-left={-3}
        shadow-camera-right={3}
        shadow-camera-top={3}
        shadow-camera-bottom={-3}
        shadow-bias={-0.0002}
      />
      <directionalLight position={[-2, 4, 3]} intensity={0.35} color="#fff8f0" />
      <pointLight position={[0.5, 0.6, 1.2]} intensity={0.2} color="#fef3c7" distance={5} />
      {/* <Ground /> */}
      <PlantCharacter isWatered={isPouring} />
      {/* <Pump isOn={isPumping} /> */}
      <WaterStream visible={isPouring} />
      <PlantScreenPosition onScreenPosition={onPlantScreenPosition} />
    </>
  )
}

export function Scene3D({
  isPumping,
  isPouring,
  onPlantScreenPosition,
}: {
  isPumping: boolean
  isPouring: boolean
  onPlantScreenPosition: (x: number, y: number) => void
}) {
  return (
    <div className="absolute inset-0 w-full h-full min-h-0 pointer-events-none">
      <Canvas
        shadows
        camera={{ position: [0, 2, 6], fov: 100 }}
        gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
        className="touch-none block w-full h-full"
        style={{ display: 'block', width: '100%', height: '100%', background: 'transparent' }}
      >
        <SceneContent
          isPumping={isPumping}
          isPouring={isPouring}
          onPlantScreenPosition={onPlantScreenPosition}
        />
      </Canvas>
    </div>
  )
}

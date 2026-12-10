'use client';

import { Component, ReactNode, useEffect, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';

const SCENE_URL = '/scene/a5-machine-line.glb';

function MachineLine({ progress }: { progress: number }) {
  const { scene } = useGLTF(SCENE_URL);
  const { camera } = useThree();
  const progressRef = useRef(progress);
  const packets = useRef<THREE.Group>(null);
  const curve = useRef(new THREE.CatmullRomCurve3([
    new THREE.Vector3(-8.5, 4.2, 9),
    new THREE.Vector3(-2.5, 2.4, 5.2),
    new THREE.Vector3(3.4, 2.2, 4.4),
    new THREE.Vector3(7.5, 3.6, 7),
  ]));
  const target = useRef(new THREE.Vector3());
  useEffect(() => { progressRef.current = progress; }, [progress]);
  useEffect(() => () => {
    scene.traverse((object) => {
      if (object instanceof THREE.Mesh) {
        object.geometry.dispose();
        const materials = Array.isArray(object.material) ? object.material : [object.material];
        materials.forEach((material) => material.dispose());
      }
    });
    useGLTF.clear(SCENE_URL);
  }, [scene]);
  useFrame(({ clock }) => {
    const p = THREE.MathUtils.clamp(progressRef.current, 0, 1);
    camera.position.copy(curve.current.getPoint(p));
    target.current.set(THREE.MathUtils.lerp(-2.5, 2.5, p), 0.5, 0);
    camera.lookAt(target.current);
    if (packets.current) {
      packets.current.children.forEach((packet, index) => {
        packet.position.x = ((clock.elapsedTime * 0.55 + index * 2.2) % 6.6) - 3.3;
        packet.position.y = 0.82 + Math.sin(clock.elapsedTime * 1.2 + index) * 0.025;
      });
    }
  });
  return (
    <>
      <primitive object={scene} />
      <group ref={packets}>
        {[0, 1, 2].map((index) => <mesh key={index} position={[index * 2 - 3, 0.82, 0]}><boxGeometry args={[0.24, 0.12, 0.12]} /><meshStandardMaterial color={index === 2 ? '#FF5C5C' : '#A7B2BB'} emissive={index === 2 ? '#5A1414' : '#101820'} roughness={0.35} /></mesh>)}
      </group>
    </>
  );
}

function ContextLossWatcher({ onFailure }: { onFailure: () => void }) {
  const gl = useThree((state) => state.gl);
  useEffect(() => {
    const handle = (event: Event) => {
      event.preventDefault();
      console.error('Parry WebGL context lost; using the Blender poster.');
      onFailure();
    };
    gl.domElement.addEventListener('webglcontextlost', handle);
    return () => gl.domElement.removeEventListener('webglcontextlost', handle);
  }, [gl, onFailure]);
  return null;
}

class SceneBoundary extends Component<{ children: ReactNode; fallback: ReactNode; onError: () => void }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(error: Error) { console.error('Parry 3D scene failed; using the Blender poster.', error); this.props.onError(); }
  render() { return this.state.failed ? this.props.fallback : this.props.children; }
}

export function ScenePoster() {
  return <img src="/scene/a6-machine-line-poster.jpg" alt="Blender-rendered machine line: controller, Parry gate, and actuator" className="absolute inset-0 h-full w-full object-cover" />;
}

export default function PipelineScene({ progress, active, onFailure }: { progress: number; active: boolean; onFailure: () => void }) {
  return (
    <SceneBoundary fallback={<ScenePoster />} onError={onFailure}>
      <Canvas
        frameloop={active ? 'always' : 'never'}
        dpr={[1, 1.75]}
        camera={{ position: [-8.5, 4.2, 9], fov: 42, near: 0.1, far: 100 }}
        gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      >
        <ContextLossWatcher onFailure={onFailure} />
        <color attach="background" args={['#0A0D10']} />
        <ambientLight intensity={0.55} />
        <directionalLight position={[-4, 7, 5]} intensity={2.4} color="#EAF0F4" />
        <pointLight position={[0, 2, 1]} intensity={10} color="#FF5C5C" distance={5} />
        <MachineLine progress={progress} />
      </Canvas>
    </SceneBoundary>
  );
}

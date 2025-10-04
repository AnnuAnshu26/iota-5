"use client";

import React, { useRef, useMemo, useState, useEffect } from "react";
import { Canvas, useFrame, useLoader } from "@react-three/fiber";
import { OrbitControls, Sphere, Line, Text } from "@react-three/drei";
import * as THREE from "three";
import { useMissionStore } from "@/store/useMissionStore";

// Import debris images
import Debris1 from "@/assets/debris1.png";
import Debris2 from "@/assets/debris2.png";
import Debris3 from "@/assets/debris3.png";
import Debris4 from "@/assets/debris4.png";
const debrisImages = [Debris1, Debris2, Debris3, Debris4];

// ---------------- Hash function for deterministic image selection ----------------
const hashStringToIndex = (str: string, max: number) => {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash << 5) - hash + str.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash) % max;
};

// ---------------- Earth ----------------
const Earth = () => {
  const earthRef = useRef<THREE.Mesh>(null);
  useFrame(() => { if (earthRef.current) earthRef.current.rotation.y += 0.002; });

  return (
    <Sphere ref={earthRef} args={[1, 32, 32]}>
      <meshPhongMaterial
        color="#4169E1"
        emissive="#001133"
        shininess={100}
        transparent
        opacity={0.85}
      />
    </Sphere>
  );
};

// ---------------- Orbit Path ----------------
const OrbitPath = ({ radius }: { radius: number }) => {
  const points = useMemo(() => {
    const curve = new THREE.EllipseCurve(0, 0, radius, radius, 0, 2 * Math.PI);
    return curve.getPoints(120).map((p) => new THREE.Vector3(p.x, 0, p.y));
  }, [radius]);
  return <Line points={points} color="#00ffff" lineWidth={1} opacity={0.3} />;
};

// ---------------- Debris ----------------
import { TextureLoader } from "three";

const DebrisObject = ({ detection }: { detection: any }) => {
  const debrisRef = useRef<THREE.Mesh>(null);
  const textRef = useRef<any>(null);
  const [hovered, setHovered] = useState(false);

  const { risk } = detection;
  const textures = useLoader(TextureLoader, debrisImages);
  const texture = textures[hashStringToIndex(detection.id, textures.length)];

  const orbitalParams = useMemo(() => {
    const altitude = parseFloat(detection.orbit?.match(/\d+/)?.[0] || "400");
    return {
      r: 1 + (altitude - 300) * 0.002,
      speed: 0.3 + Math.random() * 0.7,
      phase: Math.random() * Math.PI * 2,
      yOffset: (Math.random() - 0.5) * 0.05,
      yTwist: (Math.random() - 0.5) * 0.05,
    };
  }, [detection]);

  useFrame(({ clock }) => {
    if (!debrisRef.current) return;
    const t = clock.getElapsedTime() * orbitalParams.speed + orbitalParams.phase;

    debrisRef.current.position.set(
      Math.cos(t) * orbitalParams.r,
      orbitalParams.yOffset + Math.sin(t * 2) * orbitalParams.yTwist,
      Math.sin(t) * orbitalParams.r
    );

    detection.position = debrisRef.current.position.clone();

    if (textRef.current) textRef.current.lookAt(0, 0, 0);
  });

  const color =
    risk === "HIGH" ? "#ff0040" : risk === "MEDIUM" ? "#ffaa00" : "#0080ff";

  return (
    <group>
      <mesh
        ref={debrisRef}
        onPointerOver={() => setHovered(true)}
        onPointerOut={() => setHovered(false)}
      >
        <boxGeometry args={[0.06, 0.06, 0.06]} />
        <meshPhongMaterial map={texture} emissive={color} />
      </mesh>

      {hovered && (
        <Text
          ref={textRef}
          position={[0, 0.12, 0]}
          fontSize={0.08}
          color={color}
          anchorX="center"
          anchorY="middle"
        >
          {detection.riskPercentage || "50%"} RISK
        </Text>
      )}
    </group>
  );
};

// ---------------- Spacecraft (Realistic + Thruster Flame) ----------------
const Spacecraft = ({
  detections,
  onCapture,
}: {
  detections: any[];
  onCapture: (d: any) => void;
}) => {
  const spacecraftRef = useRef<THREE.Group>(null);
  const cargoRef = useRef<THREE.Group>(null);
  const capturedCargo = useRef<{ mesh: THREE.Mesh; angleOffset: number }[]>([]);
  const fadingPuffs = useRef<(() => boolean)[]>([]);
  const flameRef = useRef<THREE.Mesh>(null);

  const textures = useLoader(THREE.TextureLoader, debrisImages);

  useFrame(({ clock }) => {
    if (!spacecraftRef.current) return;

    const t = clock.getElapsedTime() * 0.5;
    const r = 1.5;
    spacecraftRef.current.position.x = Math.cos(t) * r;
    spacecraftRef.current.position.z = Math.sin(t) * r;
    spacecraftRef.current.lookAt(0, 0, 0);

    // Thruster flame animation
    if (flameRef.current) {
      flameRef.current.scale.y = 0.5 + Math.abs(Math.sin(clock.getElapsedTime() * 20)) * 0.5;
      const flameMaterial = flameRef.current.material as THREE.MeshStandardMaterial;
      flameMaterial.opacity = 0.5 + Math.abs(Math.sin(clock.getElapsedTime() * 20)) * 0.5;
    }

    // Capture debris
    detections.forEach((d) => {
      if (!d.position || d._captured) return;
      const distance = spacecraftRef.current.position.distanceTo(d.position);
      if (distance < 0.12) {
        d._captured = true;
        onCapture(d);

        // Puff effect
        const puff = new THREE.Mesh(
          new THREE.SphereGeometry(0.08, 8, 8),
          new THREE.MeshBasicMaterial({ color: "#fff", transparent: true, opacity: 0.8 })
        );
        puff.position.copy(spacecraftRef.current.position);
        cargoRef.current?.add(puff);
        const startTime = clock.getElapsedTime();
        fadingPuffs.current.push(() => {
          const elapsed = clock.getElapsedTime() - startTime;
          puff.material.opacity = THREE.MathUtils.clamp(0.8 - elapsed * 2.5, 0, 0.8);
          if (puff.material.opacity <= 0) {
            cargoRef.current?.remove(puff);
            return false;
          }
          return true;
        });

        // Spiral cargo
        const idx = hashStringToIndex(d.id, textures.length);
        const debrisMesh = new THREE.Mesh(
          new THREE.BoxGeometry(0.06, 0.06, 0.06),
          new THREE.MeshPhongMaterial({ map: textures[idx] })
        );
        cargoRef.current?.add(debrisMesh);
        capturedCargo.current.push({ mesh: debrisMesh, angleOffset: Math.random() * Math.PI * 2 });

        const audio = new Audio("/sounds/clunk.mp3");
        audio.volume = 0.3;
        audio.play();
      }
    });

    capturedCargo.current.forEach((item, i) => {
      const angle = clock.getElapsedTime() * 0.5 + item.angleOffset + i * 0.2;
      const radius = 0.1 + i * 0.015;
      const height = -0.1 + i * 0.02;
      item.mesh.position.set(Math.cos(angle) * radius, height, Math.sin(angle) * radius);
      item.mesh.rotation.x += 0.01;
      item.mesh.rotation.y += 0.01;
    });

    fadingPuffs.current = fadingPuffs.current.filter((fn) => fn());
  });

  return (
    <group ref={spacecraftRef}>
      {/* Main Body */}
      <mesh>
        <cylinderGeometry args={[0.07, 0.07, 0.3, 16]} />
        <meshStandardMaterial color="#00ffff" metalness={0.7} roughness={0.3} emissive="#004444" />
      </mesh>

      {/* Cockpit Dome */}
      <mesh position={[0, 0.17, 0]}>
        <sphereGeometry args={[0.08, 16, 16]} />
        <meshStandardMaterial color="#66ffff" metalness={0.8} roughness={0.2} emissive="#003344" transparent opacity={0.9} />
      </mesh>

      {/* Side Wings */}
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * 0.15, 0, 0]}>
          <boxGeometry args={[0.02, 0.001, 0.25]} />
          <meshStandardMaterial color="#008080" metalness={0.6} roughness={0.3} emissive="#004444" />
        </mesh>
      ))}

      {/* Thruster */}
      <mesh ref={flameRef} position={[0, -0.17, 0]}>
        <coneGeometry args={[0.03, 0.1, 12]} />
        <meshStandardMaterial color="#ffaa33" emissive="#ff5500" metalness={0.8} roughness={0.2} transparent opacity={0.6} />
      </mesh>

      {/* Label */}
      <Text position={[0, 0.35, 0]} fontSize={0.08} color="#00ffff">
        IOTA-5
      </Text>

      {/* Cargo */}
      <group ref={cargoRef} position={[0, 0, 0]} />
    </group>
  );
};

// ---------------- Scene ----------------
const Scene = () => {
  const { detections, isActive, removeDetection, addLog } = useMissionStore();
  const [localDetections, setLocalDetections] = useState<any[]>([]);

  useEffect(() => setLocalDetections(detections), [detections]);

  const handleCapture = (d: any) => {
    removeDetection(d.id);
    addLog({ type: "SUCCESS", message: `Captured debris ${d.id}` });
    setLocalDetections((prev) => prev.filter((x) => x.id !== d.id));
  };

  return (
    <>
      <ambientLight intensity={0.4} />
      <directionalLight position={[5, 5, 5]} intensity={1.2} />
      <Earth />
      {[1.3, 1.6, 1.9, 2.2].map((r) => <OrbitPath key={r} radius={r} />)}

      {isActive && (
        <>
          {localDetections.map((d) => <DebrisObject key={d.id} detection={d} />)}
          <Spacecraft detections={localDetections} onCapture={handleCapture} />
        </>
      )}

      <OrbitControls enableZoom />
    </>
  );
};

// ---------------- Orbital Map ----------------
export const OrbitalMap = () => {
  const { logs } = useMissionStore();

  return (
    <div className="relative h-full w-full bg-black rounded-lg overflow-hidden">
      <Canvas camera={{ position: [3, 2, 3], fov: 60 }}>
        <Scene />
      </Canvas>

      <div className="absolute bottom-4 left-4 bg-black/60 text-white text-xs p-2 rounded">
        DRAG: Rotate • SCROLL: Zoom • CLICK: Select
      </div>

      <div className="absolute top-4 right-4 w-64 h-40 bg-black/70 text-white text-xs p-2 rounded overflow-y-auto">
        <p className="font-bold mb-1">Mission Log</p>
        {logs.length === 0 ? (
          <p className="text-gray-400">No events yet</p>
        ) : (
          logs.map((log, i) => (
            <p key={i} className="mb-1">
              [{log.type}] {log.message}
            </p>
          ))
        )}
      </div>
    </div>
  );
};

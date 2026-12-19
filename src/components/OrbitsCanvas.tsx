import { useEffect, useRef, useState, MouseEvent, WheelEvent } from 'react';
import { CelestialBody, SimulationState } from '../types';
import { CELESTIAL_BODIES } from '../data/planets';

interface OrbitsCanvasProps {
  selectedId: string;
  onSelect: (id: string) => void;
  state: SimulationState;
  onChangeState: (updater: Partial<SimulationState> | ((prev: SimulationState) => Partial<SimulationState>)) => void;
  bodies: CelestialBody[];
  onChangeBodies?: (newBodies: CelestialBody[]) => void;
  physicsMode: boolean;
  onAddLog: (msg: string) => void;
  isAsteroidPending: boolean;
  onAsteroidSpawned: () => void;
  chaosCounter: number;
}

// Fixed background stars generated once
interface Star3D {
  x: number;
  y: number;
  z: number;
  brightness: number;
  size: number;
}

interface PhysBody {
  id: string;
  name: string;
  englishName: string;
  type: string;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  mass: number;
  radius: number;
  color: string[];
  glowColor: string;
  trail: Array<{ x: number; y: number; z: number }>;
  isDestroyed: boolean;
}

interface CollisionImpact {
  x: number;
  y: number;
  z: number;
  startTime: number;
  life: number;
  maxRadius: number;
}

interface CometParticle {
  id: string;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  age: number;
  maxAge: number;
  size: number;
  color: string;
  type: 'ion' | 'dust';
  pNoiseOffset: number;
}

export default function OrbitsCanvas({
  selectedId,
  onSelect,
  state,
  onChangeState,
  bodies,
  onChangeBodies,
  physicsMode,
  onAddLog,
  isAsteroidPending,
  onAsteroidSpawned,
  chaosCounter,
}: OrbitsCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [windowSize, setWindowSize] = useState({ width: 800, height: 600 });
  const mouseRef = useRef({ isDragging: false, startX: 0, startY: 0, startYaw: 0, startPitch: 0 });

  // Planetary orbital angles (in radians)
  const planetPositionsRef = useRef<Record<string, number>>({
    mercury: Math.random() * Math.PI * 2,
    venus: Math.random() * Math.PI * 2,
    earth: Math.random() * Math.PI * 2,
    mars: Math.random() * Math.PI * 2,
    jupiter: Math.random() * Math.PI * 2,
    saturn: Math.random() * Math.PI * 2,
    uranus: Math.random() * Math.PI * 2,
    neptune: Math.random() * Math.PI * 2,
    pluto: Math.random() * Math.PI * 2,
  });

  const physBodiesRef = useRef<PhysBody[]>([]);
  const impactsRef = useRef<CollisionImpact[]>([]);
  const lastChaosCount = useRef<number>(0);
  const cometParticlesRef = useRef<CometParticle[]>([]);

  const initPhysics = () => {
    const list: PhysBody[] = [];
    
    const sunData = bodies.find(b => b.id === 'sun') || CELESTIAL_BODIES[0];
    list.push({
      id: 'sun',
      name: sunData.name,
      englishName: sunData.englishName,
      type: 'star',
      x: 0,
      y: 0,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      mass: sunData.massRatio,
      radius: getPlanetRadius(sunData),
      color: sunData.bodyColor,
      glowColor: sunData.glowColor,
      trail: [],
      isDestroyed: false,
    });

    bodies.forEach((body) => {
      if (body.id === 'sun') return;

      const orbitalRadius = getOrbitRadius(body);
      const angle = planetPositionsRef.current[body.id] || 0;
      const inclRad = (body.inclination * Math.PI) / 180;

      const xPlane = orbitalRadius * Math.cos(angle);
      const yPlane = orbitalRadius * Math.sin(angle);

      const x = xPlane;
      const y = yPlane * Math.cos(inclRad);
      const z = yPlane * Math.sin(inclRad);

      // Orbital period and circular motion tangent speed
      const baseVelocity = (2 * Math.PI * orbitalRadius) / (body.orbitalPeriod / 12);
      const vx = -baseVelocity * Math.sin(angle);
      const vy = baseVelocity * Math.cos(angle) * Math.cos(inclRad);
      const vz = baseVelocity * Math.cos(angle) * Math.sin(inclRad);

      list.push({
        id: body.id,
        name: body.name,
        englishName: body.englishName,
        type: body.type,
        x,
        y,
        z,
        vx,
        vy,
        vz,
        mass: body.massRatio,
        radius: getPlanetRadius(body),
        color: body.bodyColor,
        glowColor: body.glowColor,
        trail: [],
        isDestroyed: false,
      });
    });

    physBodiesRef.current = list;
  };

  // Sync sliders dynamically during live physics play
  useEffect(() => {
    if (physicsMode && physBodiesRef.current.length > 0) {
      physBodiesRef.current.forEach((pBody) => {
        const customBodyObj = bodies.find((b) => b.id === pBody.id);
        if (customBodyObj) {
          pBody.mass = customBodyObj.massRatio;
          pBody.radius = getPlanetRadius(customBodyObj);
        }
      });

      // Inject any newly state-added celestial bodies (like comets) on the fly
      bodies.forEach((body) => {
        const exists = physBodiesRef.current.some((p) => p.id === body.id);
        if (!exists) {
          const orbitalRadius = getOrbitRadius(body);
          // Spawn starting location opposite or tangent
          const angle = Math.random() * Math.PI * 2;
          const inclRad = (body.inclination * Math.PI) / 180;

          const xPlane = orbitalRadius * Math.cos(angle);
          const yPlane = orbitalRadius * Math.sin(angle);

          const x = xPlane;
          const y = yPlane * Math.cos(inclRad);
          const z = yPlane * Math.sin(inclRad);

          let vx = 0;
          let vy = 0;
          let vz = 0;

          if (body.type === 'comet' && body.id.includes('target')) {
            // High-speed direct deep-space collision plunge targeting coordinate
            const parts = body.id.split('_target_');
            const targetId = parts[1] || 'sun';
            const targetPhys = physBodiesRef.current.find((p) => p.id === targetId);

            const tx = targetPhys ? targetPhys.x : 0;
            const ty = targetPhys ? targetPhys.y : 0;
            const tz = targetPhys ? targetPhys.z : 0;

            const dx = tx - x;
            const dy = ty - y;
            const dz = tz - z;
            const dist = Math.hypot(dx, dy, dz) || 1;

            const launchSpeed = 210;
            vx = (dx / dist) * launchSpeed + (targetPhys ? targetPhys.vx : 0);
            vy = (dy / dist) * launchSpeed + (targetPhys ? targetPhys.vy : 0);
            vz = (dz / dist) * launchSpeed + (targetPhys ? targetPhys.vz : 0);

            // Add slight off-tangent bias to create a gorgeous sweeping gravitational swing or impact
            vx += -dy / dist * 35;
            vy += dx / dist * 35;
          } else {
            // Periodic orbit circular velocities
            const baseVelocity = (2 * Math.PI * orbitalRadius) / (body.orbitalPeriod / 12);
            vx = -baseVelocity * Math.sin(angle);
            vy = baseVelocity * Math.cos(angle) * Math.cos(inclRad);
            vz = baseVelocity * Math.cos(angle) * Math.sin(inclRad);

            // Eccentric periodic orbits loop slower
            if (body.type === 'comet') {
              vx *= 0.65;
              vy *= 0.65;
              vz *= 0.65;
            }
          }

          physBodiesRef.current.push({
            id: body.id,
            name: body.name,
            englishName: body.englishName,
            type: body.type,
            x,
            y,
            z,
            vx,
            vy,
            vz,
            mass: body.massRatio,
            radius: getPlanetRadius(body),
            color: body.bodyColor,
            glowColor: body.glowColor,
            trail: [],
            isDestroyed: false,
          });
        }
      });
    }
  }, [bodies, physicsMode]);

  // Handle re-initialization when physics mode is toggled or reset
  useEffect(() => {
    if (physicsMode) {
      initPhysics();
    } else {
      physBodiesRef.current = [];
    }
  }, [physicsMode]);

  // Handle chaotic trigger event
  useEffect(() => {
    if (chaosCounter > 0 && chaosCounter > lastChaosCount.current) {
      lastChaosCount.current = chaosCounter;
      if (physicsMode && physBodiesRef.current.length > 0) {
        physBodiesRef.current.forEach((body) => {
          if (body.id === 'sun') {
            body.vx = (Math.random() * 20 - 10);
            body.vy = (Math.random() * 20 - 10);
          } else {
            // Highly eccentric velocities
            body.vx = (Math.random() * 260 - 130);
            body.vy = (Math.random() * 260 - 130);
            body.vz = (Math.random() * 80 - 40);
            if (Math.random() > 0.6) {
              body.mass *= 4;
              body.radius *= 1.25;
            }
          }
        });
      }
    }
  }, [chaosCounter, physicsMode]);

  // Background stars
  const starsRef = useRef<Star3D[]>([]);

  // Generate stars on mount
  if (starsRef.current.length === 0) {
    const list: Star3D[] = [];
    for (let i = 0; i < 220; i++) {
      // Celestial sphere mapping
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(Math.random() * 2 - 1);
      const r = 1000 + Math.random() * 400; // Far sphere
      list.push({
        x: r * Math.sin(phi) * Math.cos(theta),
        y: r * Math.sin(phi) * Math.sin(theta),
        z: r * Math.cos(phi),
        brightness: 0.3 + Math.random() * 0.7,
        size: 0.6 + Math.random() * 1.5,
      });
    }
    starsRef.current = list;
  }

  // Handle Resize
  useEffect(() => {
    const handleResize = () => {
      if (containerRef.current) {
        setWindowSize({
          width: containerRef.current.clientWidth,
          height: containerRef.current.clientHeight || 550,
        });
      }
    };

    handleResize();
    const observer = new ResizeObserver(handleResize);
    if (containerRef.current) {
      observer.observe(containerRef.current);
    }
    return () => observer.disconnect();
  }, []);

  // Projection logic
  const projectPoint = (
    x3d: number,
    y3d: number,
    z3d: number,
    pitchRad: number,
    yawRad: number,
    zoomFactor: number,
    cx: number,
    cy: number
  ) => {
    // 1. Rotate in horizontal plane around Z-axis (Yaw)
    const xYaw = x3d * Math.cos(yawRad) - y3d * Math.sin(yawRad);
    const yYaw = x3d * Math.sin(yawRad) + y3d * Math.cos(yawRad);
    const zYaw = z3d;

    // 2. Rotate around X-axis (Pitch) to tilt the ecliptic plane
    const xProj = xYaw;
    const yProj = yYaw * Math.cos(pitchRad) - zYaw * Math.sin(pitchRad);
    const zProj = yYaw * Math.sin(pitchRad) + zYaw * Math.cos(pitchRad); // depth coordinate

    // 3. Zoom / Perspective scaling (subtle perspective effect)
    const perspective = 1.0; 
    const sizeAdjust = zoomFactor * perspective;

    return {
      x: cx + xProj * sizeAdjust,
      y: cy + yProj * sizeAdjust,
      depth: zProj, // smaller is closer (or larger depends on coordinate rotation)
    };
  };

  // Drag interaction
  const handleMouseDown = (e: MouseEvent<HTMLCanvasElement>) => {
    if (e.button !== 0) return; // Only left button
    mouseRef.current = {
      isDragging: true,
      startX: e.clientX,
      startY: e.clientY,
      startYaw: state.yaw,
      startPitch: state.pitch,
    };
  };

  const handleMouseMove = (e: MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    if (mouseRef.current.isDragging) {
      const dx = e.clientX - mouseRef.current.startX;
      const dy = e.clientY - mouseRef.current.startY;

      // Sensitivity settings
      const yawSpeed = 0.4;
      const pitchSpeed = 0.3;

      let nextYaw = (mouseRef.current.startYaw + dx * yawSpeed) % 360;
      if (nextYaw < 0) nextYaw += 360;

      let nextPitch = mouseRef.current.startPitch + dy * pitchSpeed;
      nextPitch = Math.max(2, Math.min(88, nextPitch)); // Clamp so layout isn't upside down

      onChangeState({ yaw: nextYaw, pitch: nextPitch });
      return;
    }

    // Hover detection
    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;

    // We can evaluate which body matches closest in screen space
    const projectedPositions = getProjectedPositions();
    let foundId: string | null = null;
    let minDistance = 25; // Target hover radius in pixels

    Object.entries(projectedPositions).forEach(([id, pos]) => {
      const dist = Math.hypot(mx - pos.x, my - pos.y);
      if (dist < minDistance) {
        minDistance = dist;
        foundId = id;
      }
    });

    setHoveredId(foundId);
  };

  const handleMouseUp = () => {
    mouseRef.current.isDragging = false;
  };

  const handleMouseLeave = () => {
    mouseRef.current.isDragging = false;
    setHoveredId(null);
  };

  const handleWheel = (e: WheelEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const delta = e.deltaY;
    const zoomFactor = delta < 0 ? 1.1 : 0.9;
    onChangeState((prev) => {
      const nextZoom = Math.max(0.2, Math.min(6.0, prev.zoom * zoomFactor));
      return { zoom: nextZoom };
    });
  };

  const handleClick = (e: MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;

    if (isAsteroidPending) {
      const cx = windowSize.width / 2;
      const cy = windowSize.height / 2;
      const pitchRad = (state.pitch * Math.PI) / 180;
      const yawRad = (state.yaw * Math.PI) / 180;

      const dx = (mx - cx) / state.zoom;
      const dy = (my - cy) / (state.zoom * Math.cos(pitchRad));
      const cosYaw = Math.cos(-yawRad);
      const sinYaw = Math.sin(-yawRad);

      const spawnX = dx * cosYaw - dy * sinYaw;
      const spawnY = dx * sinYaw + dy * cosYaw;
      const spawnZ = 0;

      const asteroidId = `asteroid_${Date.now()}`;
      const asteroidName = `☄️探路陨星-${Math.floor(Math.random() * 9000 + 1000)}`;

      const distToCenter = Math.hypot(spawnX, spawnY) || 1;
      const launchSpeed = 160;

      const vUnitX = -spawnX / distToCenter;
      const vUnitY = -spawnY / distToCenter;

      const tangentX = -vUnitY;
      const tangentY = vUnitX;

      const vx = vUnitX * launchSpeed + tangentX * 45;
      const vy = vUnitY * launchSpeed + tangentY * 45;
      const vz = (Math.random() * 30 - 15);

      if (physicsMode) {
        if (physBodiesRef.current.length === 0) {
          initPhysics();
        }
        physBodiesRef.current.push({
          id: asteroidId,
          name: asteroidName,
          englishName: 'Rogue Asteroid',
          type: 'asteroid',
          x: spawnX,
          y: spawnY,
          z: spawnZ,
          vx,
          vy,
          vz,
          mass: 12.0, // strong gravitational mass
          radius: 4,
          color: ['#EF4444', '#F97316', '#7C2D12'],
          glowColor: 'rgba(239, 68, 68, 0.65)',
          trail: [],
          isDestroyed: false,
        });
        onAddLog(`☄️ 外部突跃天体 [${asteroidName}] 被日核引力捕获，切入黄道坐标系！`);
      } else {
        onAddLog(`⚠️ 请先启用“N-Body引力计算”，即可向仿真轨道发射此外部灭世小行星！`);
      }

      onAsteroidSpawned();
      return;
    }

    const projectedPositions = getProjectedPositions();
    let clickedId: string | null = null;
    let minDistance = 25;

    Object.entries(projectedPositions).forEach(([id, pos]) => {
      const dist = Math.hypot(mx - pos.x, my - pos.y);
      if (dist < minDistance) {
        minDistance = dist;
        clickedId = id;
      }
    });

    if (clickedId) {
      onSelect(clickedId);
    }
  };

  // Helper to retrieve current projected coordinates of all bodies for selection/interaction
  const getProjectedPositions = () => {
    const cx = windowSize.width / 2;
    const cy = windowSize.height / 2;
    const pitchRad = (state.pitch * Math.PI) / 180;
    const yawRad = (state.yaw * Math.PI) / 180;

    const res: Record<string, { x: number; y: number; depth: number }> = {};

    // Center is the sun
    res['sun'] = { x: cx, y: cy, depth: 0 };

    if (physicsMode && physBodiesRef.current.length > 0) {
      physBodiesRef.current.forEach((pBody) => {
        if (pBody.isDestroyed) return;
        res[pBody.id] = projectPoint(pBody.x, pBody.y, pBody.z, pitchRad, yawRad, state.zoom, cx, cy);
      });
    } else {
      bodies.forEach((body) => {
        if (body.id === 'sun') return;

        const orbitalRadius = getOrbitRadius(body);
        const angle = planetPositionsRef.current[body.id] || 0;
        const inclRad = (body.inclination * Math.PI) / 180;

        // 3D position tilted by inclination relative to central ecliptic
        // Rotate coordinates in orbits plane:
        const xPlane = orbitalRadius * Math.cos(angle);
        const yPlane = orbitalRadius * Math.sin(angle);

        // Tilt orbit plane around X-axis
        const x3d = xPlane;
        const y3d = yPlane * Math.cos(inclRad);
        const z3d = yPlane * Math.sin(inclRad);

        res[body.id] = projectPoint(x3d, y3d, z3d, pitchRad, yawRad, state.zoom, cx, cy);
      });
    }

    return res;
  };

  // Orbital Spacing calculations
  const getOrbitRadius = (body: CelestialBody) => {
    if (state.orbitScale === 'realistic') {
      // 1 AU = 140px in realistic scale
      return body.distFromSun * 140;
    } else {
      // Find standard baseline dist
      const baseAU = CELESTIAL_BODIES.find((b) => b.id === body.id)?.distFromSun || 1.0;
      const ratio = body.distFromSun / baseAU;
      
      // Schematic logarithmic layout spacing
      let baseVal = 100;
      switch (body.id) {
        case 'mercury': baseVal = 55; break;
        case 'venus': baseVal = 80; break;
        case 'earth': baseVal = 110; break;
        case 'mars': baseVal = 145; break;
        case 'jupiter': baseVal = 195; break;
        case 'saturn': baseVal = 255; break;
        case 'uranus': baseVal = 310; break;
        case 'neptune': baseVal = 360; break;
        case 'pluto': baseVal = 410; break;
      }
      return baseVal * ratio;
    }
  };

  // Planet dimensions for display
  const getPlanetRadius = (body: CelestialBody) => {
    if (state.sizeScale === 'realistic') {
      if (body.id === 'sun') return Math.max(15, 30 * state.zoom);
      // Realistic sizes are extremely small compared to Sun.
      // We map logarithmic style or clamped proportional styles so objects are visible.
      const ratio = body.diameterRatio;
      if (body.type === 'gas_giant') {
        return Math.max(3.5, ratio * 1.6);
      }
      return Math.max(1.5, ratio * 1.5);
    } else {
      // Schematic sizes (clear visual details)
      let base = 8;
      switch (body.id) {
        case 'sun': base = 28; break;
        case 'mercury': base = 5.5; break;
        case 'venus': base = 9.5; break;
        case 'earth': base = 10.5; break;
        case 'mars': base = 7.5; break;
        case 'jupiter': base = 20; break;
        case 'saturn': base = 16.5; break;
        case 'uranus': base = 13; break;
        case 'neptune': base = 12.5; break;
        case 'pluto': base = 4.5; break;
      }
      return base * (body.id === 'sun' ? 1.0 : body.diameterRatio);
    }
  };

  // Primary Animation Loop
  useEffect(() => {
    let animationFrameId: number;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let lastTime = performance.now();

    const render = (time: number) => {
      const dt = (time - lastTime) / 1000; // in seconds
      lastTime = time;

      // 1. Advance Orbit Angle or Physics Positions if playing
      if (state.isPlaying) {
        if (physicsMode) {
          if (physBodiesRef.current.length === 0) {
            initPhysics();
          }

          const list = physBodiesRef.current;
          const G = 15; // Universal gravity scaling factor tuned perfectly for our screen size
          
          const ax = new Array(list.length).fill(0);
          const ay = new Array(list.length).fill(0);
          const az = new Array(list.length).fill(0);

          const activeScale = state.timeScale;

          // Compute N-Body pulls
          for (let i = 0; i < list.length; i++) {
            if (list[i].isDestroyed) continue;
            for (let j = 0; j < list.length; j++) {
              if (i === j || list[j].isDestroyed) continue;

              const dx = list[j].x - list[i].x;
              const dy = list[j].y - list[i].y;
              const dz = list[j].z - list[i].z;

              const distSq = dx * dx + dy * dy + dz * dz;
              // Softening parameter to prevent extreme near-infinity accelerations
              const dist = Math.sqrt(distSq) + 0.15;

              if (dist < 4) continue; // Collision check handles extremely close contacts

              // Force proportional to Newton's law: forceMag = G * Mass_j / distSq
              const forceMag = (G * list[j].mass) / (distSq * dist);

              ax[i] += forceMag * dx;
              ay[i] += forceMag * dy;
              az[i] += forceMag * dz;
            }
          }

          // Apply integration updates
          const step = dt * activeScale * 3.5;
          for (let i = 0; i < list.length; i++) {
            if (list[i].isDestroyed) continue;
            
            list[i].vx += ax[i] * step;
            list[i].vy += ay[i] * step;
            list[i].vz += az[i] * step;

            list[i].x += list[i].vx * step;
            list[i].y += list[i].vy * step;
            list[i].z += list[i].vz * step;

            // Record orbital trails
            const trail = list[i].trail;
            trail.push({ x: list[i].x, y: list[i].y, z: list[i].z });
            if (trail.length > 250) {
              trail.shift();
            }
          }

          // COLLISION DETECTION & MERGING
          for (let i = 0; i < list.length; i++) {
            if (list[i].isDestroyed) continue;
            for (let j = i + 1; j < list.length; j++) {
              if (list[j].isDestroyed) continue;

              const dx = list[j].x - list[i].x;
              const dy = list[j].y - list[i].y;
              const dz = list[j].z - list[i].z;
              const distance = Math.hypot(dx, dy, dz);

              const rI = list[i].radius;
              const rJ = list[j].radius;

              // Collision visual threshold (clamped relative size)
              const threshold = Math.max(5, (rI + rJ) * 0.42);

              if (distance < threshold) {
                const heavier = list[i].mass >= list[j].mass ? list[i] : list[j];
                const lighter = list[i].mass < list[j].mass ? list[i] : list[j];

                lighter.isDestroyed = true;

                // Conserve Momentum
                const totalMass = heavier.mass + lighter.mass;
                heavier.vx = (heavier.vx * heavier.mass + lighter.vx * lighter.mass) / totalMass;
                heavier.vy = (heavier.vy * heavier.mass + lighter.vy * lighter.mass) / totalMass;
                heavier.vz = (heavier.vz * heavier.mass + lighter.vz * lighter.mass) / totalMass;
                heavier.mass = totalMass;

                // Swell visual size of merger
                heavier.radius = Math.min(65, heavier.radius * 1.12);

                let collisionMsg = heavier.id === 'sun'
                  ? `💥 毁灭！[${lighter.name}] 受太阳极强潮汐引力拉扯骤降，在大气层中被瞬间气化！`
                  : `💥 巨星大撕裂！[${lighter.name}] 以极高相对速度撞击 [${heavier.name}] 并与之拼合！巨爆能量溢出！`;
                
                if (lighter.id.includes('comet') || lighter.type === 'comet') {
                  if (heavier.id === 'sun') {
                    collisionMsg = `☄️ 太阳大撞击！冰火山系外彗星 [${lighter.name}] 直扑近日磁冕，瞬间气化爆发巨型等离子体与日冕耀斑！`;
                  } else {
                    collisionMsg = `☄️ 彗星灭世撞击！系外冻土彗星 [${lighter.name}] 猛烈轰击行星 [${heavier.name}]！撞击致使大量水冰气化挥发，行星包络形成崭新固态尘埃环！`;
                  }
                }

                onAddLog(collisionMsg);

                // Add active kinetic explosion radial shockwave ring
                impactsRef.current.push({
                  x: heavier.x,
                  y: heavier.y,
                  z: heavier.z,
                  startTime: time,
                  life: 1.5,
                  maxRadius: heavier.radius * 3.5,
                });
              }
            }
          }
        } else {
          bodies.forEach((body) => {
            if (body.id === 'sun') return;
            // Analytical advance
            const orbitalPeriodDays = body.orbitalPeriod;
            const baseVelocity = (2 * Math.PI) / (orbitalPeriodDays / 12);
            
            let speedFactor = 1;
            if (body.eccentricity && body.eccentricity > 0) {
              if (planetPositionsRef.current[body.id] === undefined) {
                planetPositionsRef.current[body.id] = Math.random() * Math.PI * 2;
              }
              const angle = planetPositionsRef.current[body.id];
              const e = body.eccentricity;
              const w = body.perihelionAngle || 0;
              // Kepler's Second Law approximation formula: angular velocity is inversely proportional to (r/a)^2
              // r/a = (1 - e^2) / (1 + e cos(θ - ω))
              const rOverA = (1 - e * e) / (1 + e * Math.cos(angle - w));
              speedFactor = Math.min(20, 1 / (rOverA * rOverA)); // cap upper range to avoid delta spikes
            }

            const deltaAngle = baseVelocity * state.timeScale * dt * speedFactor;

            planetPositionsRef.current[body.id] = ((planetPositionsRef.current[body.id] || 0) + deltaAngle) % (Math.PI * 2);
          });

          // Kepler-mode Comet Collision Check
          if (onChangeBodies) {
            const crashComets = bodies.filter(b => b.type === 'comet' && b.id.includes('crash'));
            
            crashComets.forEach((comet) => {
              // Extract target ID from comet id format (e.g. comet_12345_target_earth)
              const parts = comet.id.split('_target_');
              const targetId = parts[1] || 'sun';
              const targetBody = bodies.find((b) => b.id === targetId) || bodies[0]; // fallback sun

              // Calc Comet 3D coordinates
              const comRad = getOrbitRadius(comet);
              const comAngle = planetPositionsRef.current[comet.id] || 0;
              const comI = (comet.inclination * Math.PI) / 180;
              let comR = comRad;
              if (comet.eccentricity) {
                const e = comet.eccentricity;
                const w = comet.perihelionAngle || 0;
                comR = (comRad * (1 - e * e)) / (1 + e * Math.cos(comAngle - w));
              }
              const cometX = comR * Math.cos(comAngle);
              const cometY = comR * Math.sin(comAngle) * Math.cos(comI);
              const cometZ = comR * Math.sin(comAngle) * Math.sin(comI);

              // Calc Target 3D coordinates
              let targetX = 0, targetY = 0, targetZ = 0;
              if (targetBody.id !== 'sun') {
                const tarRad = getOrbitRadius(targetBody);
                const tarAngle = planetPositionsRef.current[targetBody.id] || 0;
                const tarI = (targetBody.inclination * Math.PI) / 180;
                let tarR = tarRad;
                if (targetBody.eccentricity) {
                  const e = targetBody.eccentricity;
                  const w = targetBody.perihelionAngle || 0;
                  tarR = (tarRad * (1 - e * e)) / (1 + e * Math.cos(tarAngle - w));
                }
                targetX = tarR * Math.cos(tarAngle);
                targetY = tarR * Math.sin(tarAngle) * Math.cos(tarI);
                targetZ = tarR * Math.sin(tarAngle) * Math.sin(tarI);
              }

              const distance3d = Math.hypot(cometX - targetX, cometY - targetY, cometZ - targetZ);

              // 14 units is a perfect visual close-contact limit
              if (distance3d < 14) {
                // Spawn impact shockwave ring on Canvas
                impactsRef.current.push({
                  x: cometX,
                  y: cometY,
                  z: cometZ,
                  startTime: time,
                  life: 2.0,
                  maxRadius: 45,
                });

                // Epic collision event update
                const crashMsg = targetBody.id === 'sun'
                  ? `☄️ 完美撞击！系外冲日彗星 [${comet.name}] 撞向近日点，瞬间爆发巨型等离子体与强磁场耀斑！日面出现微型黑子群！`
                  : `☄️ 完美撞击！系外冲日彗星 [${comet.name}] 沿超轨道命中目标行星 [${targetBody.name}]！撞击能量气化了大量高压水冰尘埃，注入大气！`;
                onAddLog(crashMsg);

                // Instantly remove this comet from bodies state
                const nextBodies = bodies.filter((b) => b.id !== comet.id);
                onChangeBodies(nextBodies);
              }
            });
          }
        }

        // --- START OF COMET PARTICLE UPDATE & EMISSION ENGINE ---
        {
          const cometDataList: Array<{ id: string; x: number; y: number; z: number; vx: number; vy: number; vz: number }> = [];

          if (physicsMode) {
            physBodiesRef.current.forEach((pb) => {
              if ((pb.type === 'comet' || pb.id.includes('comet')) && !pb.isDestroyed) {
                cometDataList.push({
                  id: pb.id,
                  x: pb.x,
                  y: pb.y,
                  z: pb.z,
                  vx: pb.vx,
                  vy: pb.vy,
                  vz: pb.vz
                });
              }
            });
          } else {
            bodies.forEach((body) => {
              if (body.type === 'comet' || body.id.includes('comet')) {
                const orbitalRadius = getOrbitRadius(body);
                const angle = planetPositionsRef.current[body.id] || 0;
                const inclRad = (body.inclination * Math.PI) / 180;
                let r = orbitalRadius;
                if (body.eccentricity && body.eccentricity > 0) {
                  const e = body.eccentricity;
                  const w = body.perihelionAngle || 0;
                  r = (orbitalRadius * (1 - e * e)) / (1 + e * Math.cos(angle - w));
                }

                const xPlane = r * Math.cos(angle);
                const yPlane = r * Math.sin(angle);
                const cx3d = xPlane;
                const cy3d = yPlane * Math.cos(inclRad);
                const cz3d = yPlane * Math.sin(inclRad);

                const vMag = (2 * Math.PI * orbitalRadius) / (body.orbitalPeriod / 12);
                let vx = -vMag * Math.sin(angle);
                let vy = vMag * Math.cos(angle) * Math.cos(inclRad);
                let vz = vMag * Math.cos(angle) * Math.sin(inclRad);
                vx *= 0.65;
                vy *= 0.65;
                vz *= 0.65;

                cometDataList.push({
                  id: body.id,
                  x: cx3d,
                  y: cy3d,
                  z: cz3d,
                  vx,
                  vy,
                  vz
                });
              }
            });
          }

          // Emit particles
          cometDataList.forEach((comet) => {
            const distToSun = Math.hypot(comet.x, comet.y, comet.z) || 1;
            const d0 = 65;
            const closeness = Math.pow(Math.max(0.01, d0 / Math.max(d0, distToSun)), 1.4);
            const finalIntensity = Math.max(0.12, closeness * 4.5);

            // Emission rate scaled by closeness (distToSun) & timeScale & dt
            const particlesToEmit = Math.min(25, (state.timeScale * dt * 45) * finalIntensity);
            const emitCount = Math.floor(particlesToEmit) + (Math.random() < (particlesToEmit % 1) ? 1 : 0);

            const ux = comet.x / distToSun;
            const uy = comet.y / distToSun;
            const uz = comet.z / distToSun;

            for (let k = 0; k < emitCount; k++) {
              const pType = Math.random() < 0.35 ? 'ion' : 'dust';
              let vx = 0, vy = 0, vz = 0;
              let maxAge = 1;
              let size = 1;
              let color = '';

              const pNoiseOffset = Math.random() * Math.PI * 2;

              if (pType === 'ion') {
                const windSpeed = 230 + Math.random() * 80;
                const spread = 9;
                vx = ux * windSpeed + (Math.random() - 0.5) * spread;
                vy = uy * windSpeed + (Math.random() - 0.5) * spread;
                vz = uz * windSpeed + (Math.random() - 0.5) * spread;
                maxAge = 0.6 + Math.random() * 0.7;
                size = 1.0 + Math.random() * 1.5;
                color = `rgba(${Math.floor(160 + Math.random() * 50)}, ${210 + Math.floor(Math.random() * 45)}, 255, `;
              } else {
                const windSpeed = 50 + Math.random() * 60;
                const spread = 28;
                vx = comet.vx * 0.78 + ux * windSpeed + (Math.random() - 0.5) * spread;
                vy = comet.vy * 0.78 + uy * windSpeed + (Math.random() - 0.5) * spread;
                vz = comet.vz * 0.78 + uz * windSpeed + (Math.random() - 0.5) * spread;
                maxAge = 1.8 + Math.random() * 1.8;
                size = 1.5 + Math.random() * 2.2;
                
                if (Math.random() < 0.45) {
                  color = `rgba(${240 + Math.floor(Math.random() * 15)}, ${225 + Math.floor(Math.random() * 20)}, ${185 + Math.floor(Math.random() * 45)}, `;
                } else {
                  color = `rgba(${190 + Math.floor(Math.random() * 45)}, ${225 + Math.floor(Math.random() * 15)}, ${240 + Math.floor(Math.random() * 15)}, `;
                }
              }

              cometParticlesRef.current.push({
                id: comet.id,
                x: comet.x,
                y: comet.y,
                z: comet.z,
                vx,
                vy,
                vz,
                age: 0,
                maxAge,
                size,
                color,
                type: pType,
                pNoiseOffset
              });
            }
          });

          // Update existing particles
          const nextParticles: CometParticle[] = [];
          cometParticlesRef.current.forEach((p) => {
            p.age += dt * state.timeScale;
            if (p.age < p.maxAge) {
              p.x += p.vx * dt * state.timeScale;
              p.y += p.vy * dt * state.timeScale;
              p.z += p.vz * dt * state.timeScale;

              if (p.type === 'dust') {
                p.vx *= Math.pow(0.965, dt * state.timeScale);
                p.vy *= Math.pow(0.965, dt * state.timeScale);
                p.vz *= Math.pow(0.965, dt * state.timeScale);
              }

              const wFreq = 11.0;
              const wAmp = 0.5;
              p.x += Math.sin(p.age * wFreq + p.pNoiseOffset) * wAmp;
              p.y += Math.cos(p.age * (wFreq * 0.8) + p.pNoiseOffset) * wAmp;
              p.z += Math.sin(p.age * (wFreq * 1.2) + p.pNoiseOffset) * wAmp;

              nextParticles.push(p);
            }
          });

          // Guard trail ceiling to avoid overflow
          if (nextParticles.length > 2500) {
            cometParticlesRef.current = nextParticles.slice(-2500);
          } else {
            cometParticlesRef.current = nextParticles;
          }
        }
        // --- END OF COMET PARTICLE UPDATE & EMISSION ENGINE ---
      }

      // Camera auto rotation
      if (state.autoRotate) {
        onChangeState((prev) => ({
          yaw: (prev.yaw + 3 * dt) % 360,
        }));
      }

      // 2. Clear Canvas
      ctx.fillStyle = '#030712'; // Tailwind Gray-950
      ctx.fillRect(0, 0, windowSize.width, windowSize.height);

      const cx = windowSize.width / 2;
      const cy = windowSize.height / 2;
      const pitchRad = (state.pitch * Math.PI) / 180;
      const yawRad = (state.yaw * Math.PI) / 180;

      // 3. Render 3D Parallax Stars
      starsRef.current.forEach((star) => {
        const projected = projectPoint(star.x, star.y, star.z, pitchRad, yawRad, 0.6, cx, cy);
        
        ctx.fillStyle = `rgba(255, 255, 255, ${star.brightness * (0.8 + 0.2 * Math.sin(time / 400 + star.brightness * 10))})`;
        ctx.beginPath();
        ctx.arc(projected.x, projected.y, star.size, 0, Math.PI * 2);
        ctx.fill();
      });

      // 4. Render Grid plane (if enabled)
      if (state.showGrid) {
        ctx.strokeStyle = 'rgba(75, 85, 99, 0.12)';
        ctx.lineWidth = 1;
        const gridLinesCount = 14;
        const gridSize = 60;

        // Draw concentric circles in horizontal plane
        for (let i = 1; i <= gridLinesCount; i++) {
          const r = i * gridSize;
          ctx.beginPath();
          for (let angle = 0; angle < Math.PI * 2; angle += 0.05) {
            const px = r * Math.cos(angle);
            const py = r * Math.sin(angle);
            const pos = projectPoint(px, py, 0, pitchRad, yawRad, state.zoom, cx, cy);
            if (angle === 0) {
              ctx.moveTo(pos.x, pos.y);
            } else {
              ctx.lineTo(pos.x, pos.y);
            }
          }
          ctx.closePath();
          ctx.stroke();
        }

        // Draw grid spikes/axes
        ctx.strokeStyle = 'rgba(120, 113, 108, 0.04)';
        for (let i = 0; i < 12; i++) {
          const angle = (i * Math.PI) / 6;
          const posStart = projectPoint(0, 0, 0, pitchRad, yawRad, state.zoom, cx, cy);
          const posEnd = projectPoint(700 * Math.cos(angle), 700 * Math.sin(angle), 0, pitchRad, yawRad, state.zoom, cx, cy);
          ctx.beginPath();
          ctx.moveTo(posStart.x, posStart.y);
          ctx.lineTo(posEnd.x, posEnd.y);
          ctx.stroke();
        }
      }

      // 5. Gather Draw List (Orbits + Stars/Planets) with Depth sorting
      const drawList: Array<{
        type: 'planet' | 'orbit' | 'star_center' | 'rings_back' | 'rings_front';
        body: CelestialBody;
        depth: number;
        screenPos: { x: number; y: number; depth: number };
      }> = [];

      if (physicsMode && physBodiesRef.current.length > 0) {
        physBodiesRef.current.forEach((pBody) => {
          if (pBody.isDestroyed) return;

          const proj = projectPoint(pBody.x, pBody.y, pBody.z, pitchRad, yawRad, state.zoom, cx, cy);

          // Find the customized celestial body definition or create a fallback for the visual renderer
          const celestialBodyObj: CelestialBody = bodies.find(b => b.id === pBody.id) || {
            id: pBody.id,
            name: pBody.name,
            englishName: pBody.englishName,
            type: pBody.type as any,
            bodyColor: pBody.color,
            glowColor: pBody.glowColor,
            distFromSun: Math.hypot(pBody.x, pBody.y) / 140, // Back-calculating AU
            distFromSunKm: '',
            orbitalPeriod: 0,
            orbitalPeriodText: '',
            rotationPeriod: 24,
            rotationPeriodText: '',
            orbitalSpeed: 0,
            gravity: 1,
            gravityRatio: 1,
            temperature: '',
            moonsCount: 0,
            moonsList: [],
            tilt: 0,
            inclination: 0,
            orbitColor: 'rgba(255,255,255,0.2)',
            description: '自定义发射的外源小行星。可在沙盘中配置质量。',
            funFacts: [],
            atmosphere: [],
            structure: { core: '金属铁镍', mantle: '硅酸盐幔层', crustOrAtmosphere: '火山熔融表壳' },
            mass: '未知',
            massRatio: pBody.mass,
            diameter: pBody.radius * 2 * 600,
            diameterRatio: pBody.radius,
          };

          // Render high-intensity physics orbit trails
          if (state.showOrbits && pBody.trail.length > 1) {
            ctx.strokeStyle = pBody.id === selectedId 
              ? 'rgba(239, 68, 68, 0.75)' 
              : pBody.id === hoveredId
                ? 'rgba(255, 255, 255, 0.55)'
                : pBody.id.startsWith('asteroid')
                  ? 'rgba(239, 68, 68, 0.45)'
                  : pBody.glowColor.replace('0.45', '0.2').replace('0.25', '0.1').replace('0.3', '0.2');
            ctx.lineWidth = pBody.id === selectedId ? 1.8 : 1.0;
            ctx.beginPath();
            pBody.trail.forEach((pt, idx) => {
              const ptProj = projectPoint(pt.x, pt.y, pt.z, pitchRad, yawRad, state.zoom, cx, cy);
              if (idx === 0) ctx.moveTo(ptProj.x, ptProj.y);
              else ctx.lineTo(ptProj.x, ptProj.y);
            });
            ctx.stroke();
          }

          if (pBody.id === 'sun') {
            drawList.push({
              type: 'star_center',
              body: celestialBodyObj,
              depth: proj.depth,
              screenPos: proj,
            });
          } else {
            if (pBody.id === 'saturn' || pBody.id === 'uranus') {
              drawList.push({
                type: 'rings_back',
                body: celestialBodyObj,
                depth: proj.depth + 0.1,
                screenPos: proj,
              });
              drawList.push({
                type: 'rings_front',
                body: celestialBodyObj,
                depth: proj.depth - 0.1,
                screenPos: proj,
              });
            }
            drawList.push({
              type: 'planet',
              body: celestialBodyObj,
              depth: proj.depth,
              screenPos: proj,
            });
          }
        });
      } else {
        // Standard Kepler static layout from stateful bodies parameter
        const sunBody = bodies.find((b) => b.id === 'sun') || bodies[0];
        const sunProj = { x: cx, y: cy, depth: 0 };
        drawList.push({
          type: 'star_center',
          body: sunBody,
          depth: 0,
          screenPos: sunProj,
        });

        bodies.forEach((body) => {
          if (body.id === 'sun') return;

          const orbitalRadius = getOrbitRadius(body);
          
          // Ensure angle is defined
          if (planetPositionsRef.current[body.id] === undefined) {
            planetPositionsRef.current[body.id] = Math.random() * Math.PI * 2;
          }
          const angle = planetPositionsRef.current[body.id];

          const inclRad = (body.inclination * Math.PI) / 180;

          // Plane orbit points calculations (adjust radius for eccentricity if defined)
          let r = orbitalRadius;
          if (body.eccentricity && body.eccentricity > 0) {
            const e = body.eccentricity;
            const w = body.perihelionAngle || 0;
            r = (orbitalRadius * (1 - e * e)) / (1 + e * Math.cos(angle - w));
          }

          const xPlane = r * Math.cos(angle);
          const yPlane = r * Math.sin(angle);
          const x3d = xPlane;
          const y3d = yPlane * Math.cos(inclRad);
          const z3d = yPlane * Math.sin(inclRad);

          const proj = projectPoint(x3d, y3d, z3d, pitchRad, yawRad, state.zoom, cx, cy);

          drawList.push({
            type: 'orbit',
            body,
            depth: body.id === selectedId ? -100 : body.id === hoveredId ? -50 : 200, 
            screenPos: { x: cx, y: cy, depth: 0 },
          });

          // Add Saturn/Uranus ring indices
          if (body.id === 'saturn' || body.id === 'uranus') {
            drawList.push({
              type: 'rings_back',
              body,
              depth: proj.depth + 0.1,
              screenPos: proj,
            });
            drawList.push({
              type: 'rings_front',
              body,
              depth: proj.depth - 0.1,
              screenPos: proj,
            });
          }

          drawList.push({
            type: 'planet',
            body,
            depth: proj.depth,
            screenPos: proj,
          });
        });
      }

      // Sort DRAW LIST by depth: largest depth first (furthest) -> smallest depth last (nearest)
      drawList.sort((a, b) => b.depth - a.depth);

      // 6. Draw Sorted Elements
      drawList.forEach((item) => {
        const radius = getPlanetRadius(item.body);

        if (item.type === 'orbit' && state.showOrbits) {
          // Render Orbit ring
          const orbitalRadius = getOrbitRadius(item.body);
          const iRad = (item.body.inclination * Math.PI) / 180;
          ctx.strokeStyle = item.body.id === selectedId 
            ? 'rgba(239, 68, 68, 0.45)' 
            : item.body.id === hoveredId
              ? 'rgba(255, 255, 255, 0.35)'
              : item.body.orbitColor;
          ctx.lineWidth = item.body.id === selectedId ? 1.8 : 1.0;

          ctx.beginPath();
          // Generate tilted circle or ellipse path
          for (let a = 0; a <= Math.PI * 2 + 0.05; a += 0.04) {
            let r = orbitalRadius;
            if (item.body.eccentricity && item.body.eccentricity > 0) {
              const e = item.body.eccentricity;
              const w = item.body.perihelionAngle || 0;
              r = (orbitalRadius * (1 - e * e)) / (1 + e * Math.cos(a - w));
            }
            const xPlane = r * Math.cos(a);
            const yPlane = r * Math.sin(a);
            const ox3d = xPlane;
            const oy3d = yPlane * Math.cos(iRad);
            const oz3d = yPlane * Math.sin(iRad);

            const pt = projectPoint(ox3d, oy3d, oz3d, pitchRad, yawRad, state.zoom, cx, cy);
            if (a === 0) {
              ctx.moveTo(pt.x, pt.y);
            } else {
              ctx.lineTo(pt.x, pt.y);
            }
          }
          ctx.stroke();

          // Highlight ascending node or inclination lines for selected celestial body
          if (item.body.id === selectedId) {
            // Draw a subtle helper line showing inclination angle compared to flat plane
            ctx.setLineDash([2, 4]);
            ctx.strokeStyle = 'rgba(239, 68, 68, 0.2)';
            ctx.beginPath();
            // flat orbit (inclination = 0)
            for (let a = 0; a <= Math.PI * 2; a += 0.2) {
              const ptFlat = projectPoint(orbitalRadius * Math.cos(a), orbitalRadius * Math.sin(a), 0, pitchRad, yawRad, state.zoom, cx, cy);
              if (a === 0) ctx.moveTo(ptFlat.x, ptFlat.y);
              else ctx.lineTo(ptFlat.x, ptFlat.y);
            }
            ctx.stroke();
            ctx.setLineDash([]);
          }
        }

        else if (item.type === 'star_center') {
          // Render Sun (Animated pulsating fire outer glow)
          const glowSize = radius * (1.2 + 0.15 * Math.sin(time / 180));
          
          // Outer coronal flare
          const outerGlow = ctx.createRadialGradient(
            item.screenPos.x, item.screenPos.y, radius * 0.4,
            item.screenPos.x, item.screenPos.y, glowSize * 2.2
          );
          outerGlow.addColorStop(0, 'rgba(245, 158, 11, 0.7)');
          outerGlow.addColorStop(0.3, 'rgba(239, 68, 68, 0.35)');
          outerGlow.addColorStop(0.6, 'rgba(220, 38, 38, 0.1)');
          outerGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');

          ctx.fillStyle = outerGlow;
          ctx.beginPath();
          ctx.arc(item.screenPos.x, item.screenPos.y, glowSize * 2.2, 0, Math.PI * 2);
          ctx.fill();

          // Sun body
          const sunRadial = ctx.createRadialGradient(
            item.screenPos.x - radius * 0.2, item.screenPos.y - radius * 0.2, radius * 0.1,
            item.screenPos.x, item.screenPos.y, radius
          );
          sunRadial.addColorStop(0, '#FFFBEB'); // White hot core
          sunRadial.addColorStop(0.2, '#FDE047'); // Yellow
          sunRadial.addColorStop(0.6, '#F59E0B'); // Orange
          sunRadial.addColorStop(1, '#DC2626'); // Red edge

          ctx.fillStyle = sunRadial;
          ctx.beginPath();
          ctx.arc(item.screenPos.x, item.screenPos.y, radius, 0, Math.PI * 2);
          ctx.fill();

          // Optional Center Core Text label if enabled
          if (state.showLabels) {
            ctx.fillStyle = 'rgba(253, 224, 71, 0.85)';
            ctx.font = '500 11px system-ui';
            ctx.shadowColor = '#000000';
            ctx.shadowBlur = 3;
            ctx.fillText(item.body.name, item.screenPos.x + radius + 6, item.screenPos.y + 4);
            ctx.shadowBlur = 0;
          }
        }

        else if (item.type === 'planet') {
          const { x, y } = item.screenPos;

          // Render rotating Moons around their parent if enabled
          if (state.showMoons && item.body.moonsCount > 0) {
            const moonsToDraw = Math.min(item.body.moonsCount === 1 ? 1 : 3, item.body.moonsCount);
            ctx.fillStyle = 'rgba(209, 213, 219, 0.85)';
            
            for (let m = 0; m < moonsToDraw; m++) {
              // Custom speed and angle for moons
              const moonAngle = (time / 800) * (1.2 + m * 0.4) + m * (Math.PI / 1.5);
              const moonDist = radius * 1.5 + (m * 4);
              
              // Local circular coordinates around planet
              const mxLocal = moonDist * Math.cos(moonAngle);
              const myLocal = moonDist * Math.sin(moonAngle) * 0.5; // Flatten slightly based on viewport pitch, but keep it simple
              
              // Projection tilted with the planet
              const mx = x + mxLocal;
              const my = y + myLocal;

              ctx.beginPath();
              ctx.arc(mx, my, 1.2, 0, Math.PI * 2);
              ctx.fill();
            }
          }

          // Render Selected Marker (pulsing neon ring)
          if (item.body.id === selectedId) {
            ctx.strokeStyle = '#EF4444'; // Red selected glow
            ctx.lineWidth = 1.3;
            ctx.setLineDash([3, 3]);
            ctx.beginPath();
            ctx.arc(x, y, radius + 8, 0, Math.PI * 2);
            ctx.stroke();
            ctx.setLineDash([]);

            // Draw selection details
            ctx.strokeStyle = 'rgba(239, 68, 68, 0.45)';
            ctx.beginPath();
            ctx.moveTo(x - radius - 12, y);
            ctx.lineTo(x + radius + 12, y);
            ctx.moveTo(x, y - radius - 12);
            ctx.lineTo(x, y + radius + 12);
            ctx.stroke();
          }

          // Hover Glow
          if (item.body.id === hoveredId) {
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
            ctx.lineWidth = 1.0;
            ctx.beginPath();
            ctx.arc(x, y, radius + 5, 0, Math.PI * 2);
            ctx.stroke();
          }

          // Comet vs Planet rendering
          if (item.body.type === 'comet' || item.body.id.includes('comet')) {
            // Calculate 3D closeness: closer to the Sun (0,0,0) = stronger solar wind/sublimation = longer & brighter tail
            let dist3d = 120;
            if (physicsMode) {
              const pb = physBodiesRef.current.find(p => p.id === item.body.id);
              if (pb) dist3d = Math.hypot(pb.x, pb.y, pb.z) || 1;
            } else {
              const orbitalRadius = getOrbitRadius(item.body);
              const angle = planetPositionsRef.current[item.body.id] || 0;
              let r = orbitalRadius;
              if (item.body.eccentricity) {
                const e = item.body.eccentricity;
                const w = item.body.perihelionAngle || 0;
                r = (orbitalRadius * (1 - e * e)) / (1 + e * Math.cos(angle - w));
              }
              dist3d = r;
            }

            const closeness = Math.pow(Math.max(0.01, 65 / Math.max(65, dist3d)), 1.4);
            const intensity = Math.max(0.05, closeness);

            // Draw comet tails pointing directly away from the Sun (cx, cy)
            const dx = x - cx;
            const dy = y - cy;
            const dist = Math.hypot(dx, dy) || 1;
            const ux = dx / dist;
            const uy = dy / dist;

            ctx.save();
            // Vector tail length scales dynamically matching closeness
            const baseTailLength = 110;
            const tailLength = baseTailLength * Math.max(0.2, closeness * 2.5);

            // Orthogonal vector for fanning width
            const rx = -uy;
            const ry = ux;

            // 1. Dust Tail (Broad, fanning, curved vector backdrop)
            const dustGrd = ctx.createLinearGradient(x, y, x + ux * tailLength, y + uy * tailLength);
            dustGrd.addColorStop(0, `rgba(224, 242, 254, ${0.40 * intensity})`); // core cyan-white
            dustGrd.addColorStop(0.25, `rgba(186, 230, 253, ${0.20 * intensity})`); // pale sky blue
            dustGrd.addColorStop(0.65, `rgba(241, 245, 249, ${0.06 * intensity})`); // faint grey-white dust
            dustGrd.addColorStop(1, 'rgba(0,0,0,0)');

            ctx.beginPath();
            ctx.moveTo(x - rx * (radius * 0.4), y - ry * (radius * 0.4));
            // Curve out to tail end (wide tip)
            ctx.quadraticCurveTo(
              x + ux * (tailLength * 0.4) - rx * (radius * 0.8), y + uy * (tailLength * 0.4) - ry * (radius * 0.8),
              x + ux * tailLength - rx * (radius * 4.2), y + uy * tailLength - ry * (radius * 4.2)
            );
            ctx.lineTo(x + ux * tailLength + rx * (radius * 2.0), y + uy * tailLength + ry * (radius * 2.0));
            ctx.quadraticCurveTo(
              x + ux * (tailLength * 0.4) + rx * (radius * 0.8), y + uy * (tailLength * 0.4) + ry * (radius * 0.8),
              x + rx * (radius * 0.4), y + ry * (radius * 0.4)
            );
            ctx.closePath();
            ctx.fillStyle = dustGrd;
            ctx.fill();

            // 2. Ion Tail (Narrow, straight vector backdrop pointing directly away)
            const ionGrd = ctx.createLinearGradient(x, y, x + ux * (tailLength * 1.45), y + uy * (tailLength * 1.45));
            ionGrd.addColorStop(0, `rgba(255, 255, 255, ${intensity})`);
            ionGrd.addColorStop(0.18, `rgba(34, 211, 238, ${0.80 * intensity})`); // Cyan/Blue
            ionGrd.addColorStop(0.55, `rgba(14, 165, 233, ${0.35 * intensity})`);  // Sky blue
            ionGrd.addColorStop(1, 'rgba(0,0,0,0)');

            ctx.strokeStyle = ionGrd;
            ctx.lineWidth = Math.max(1.8, radius * 0.35);
            ctx.beginPath();
            ctx.moveTo(x, y);
            ctx.lineTo(x + ux * (tailLength * 1.45), y + uy * (tailLength * 1.45));
            ctx.stroke();

            ctx.restore();

            // 2.5 GPU-Shader style Particle Fluid simulation overlay!
            // Renders 3D physical particles with screen additive blending,
            // implementing dynamic turbulence, fluid dissipation, and age fading.
            ctx.save();
            ctx.globalCompositeOperation = 'screen';

            const particles = cometParticlesRef.current.filter((p) => p.id === item.body.id);
            particles.forEach((p) => {
              // Project 3D coordinate to screen 2D space
              const proj = projectPoint(p.x, p.y, p.z, pitchRad, yawRad, state.zoom, cx, cy);

              const progress = p.age / p.maxAge;
              if (progress >= 1 || progress < 0) return;

              // Alpha fades out as particle ages, and is overall scaled by solar wind intensity
              const pAlpha = (1.0 - progress) * intensity * 0.8;
              if (pAlpha <= 0.005) return;

              let currentSize = p.size;
              if (p.type === 'ion') {
                // Ion stays relatively collimated
                currentSize = p.size * (1.0 - progress * 0.3) * (state.zoom * 1.15);
              } else {
                // Dust particles disperse and swell outwards
                currentSize = p.size * (1.0 + progress * 2.8) * (state.zoom * 0.95);
              }

              // Double-layered gas envelope shader look
              // A. Core bright density emitter
              ctx.fillStyle = `${p.color}${pAlpha * 0.85})`;
              ctx.beginPath();
              ctx.arc(proj.x, proj.y, Math.max(0.6, currentSize), 0, Math.PI * 2);
              ctx.fill();

              // B. Fuzzy halo thermal scattering envelope
              ctx.fillStyle = `${p.color}${pAlpha * 0.16})`;
              ctx.beginPath();
              ctx.arc(proj.x, proj.y, Math.max(1.2, currentSize * 2.6), 0, Math.PI * 2);
              ctx.fill();
            });

            ctx.restore();

            // 3. Comet Nucleus (gradient sphere, cyan/cyan-white)
            const fillGrd = ctx.createRadialGradient(
              x - radius * 0.2, y - radius * 0.2, radius * 0.05,
              x, y, radius
            );
            fillGrd.addColorStop(0, '#FFFFFF'); // Hot white core
            fillGrd.addColorStop(0.35, '#E0F2FE'); // Cyan core
            fillGrd.addColorStop(0.8, '#06B6D4'); // Cyan edge
            fillGrd.addColorStop(1, '#083344');   // Deep space blue shadow

            ctx.fillStyle = fillGrd;
            ctx.beginPath();
            ctx.arc(x, y, radius * 0.85, 0, Math.PI * 2);
            ctx.fill();

            // 4. Comet Coma Glow (fuzzy turquoise halo)
            const glowGrd = ctx.createRadialGradient(x, y, radius * 0.4, x, y, radius * 2.2);
            glowGrd.addColorStop(0, 'rgba(34, 211, 238, 0.55)');
            glowGrd.addColorStop(0.45, 'rgba(14, 165, 233, 0.22)');
            glowGrd.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = glowGrd;
            ctx.beginPath();
            ctx.arc(x, y, radius * 2.2, 0, Math.PI * 2);
            ctx.fill();
          } else {
            // Planet Gradient Sphere
            // Light shines from the center coordinates (Sun at center)
            // Gradient starts from planet's sun-facing side and ends on dark shadow side
            const angleToSun = Math.atan2(cy - y, cx - x);
            const lightOffsetX = Math.cos(angleToSun) * radius * 0.35;
            const lightOffsetY = Math.sin(angleToSun) * radius * 0.35;

            const fillGrd = ctx.createRadialGradient(
              x + lightOffsetX, y + lightOffsetY, radius * 0.1,
              x, y, radius
            );
            
            const colors = item.body.bodyColor;
            fillGrd.addColorStop(0, colors[0] || '#FFF');
            fillGrd.addColorStop(0.45, colors[1] || '#999');
            fillGrd.addColorStop(1, colors[2] || '#050510'); // Dark edge shadow

            ctx.fillStyle = fillGrd;
            ctx.beginPath();
            ctx.arc(x, y, radius, 0, Math.PI * 2);
            ctx.fill();

            //Atmospheric Glow envelope (nebula/atmosphere halo)
            const glowGrd = ctx.createRadialGradient(x, y, radius * 0.8, x, y, radius * 1.25);
            glowGrd.addColorStop(0, item.body.glowColor);
            glowGrd.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = glowGrd;
            ctx.beginPath();
            ctx.arc(x, y, radius * 1.25, 0, Math.PI * 2);
            ctx.fill();
          }

          // Labels
          if (state.showLabels) {
            ctx.fillStyle = item.body.id === selectedId ? '#EF4444' : '#F3F4F6';
            ctx.font = item.body.id === selectedId ? '600 11px system-ui' : '400 10px system-ui';
            ctx.textAlign = 'center';
            ctx.fillText(item.body.name, x, y - radius - 7);
            
            // Subtle subtitle on hover / selected
            if (item.body.id === selectedId || item.body.id === hoveredId) {
              ctx.fillStyle = 'rgba(156, 163, 175, 0.8)';
              ctx.font = 'italic 8px monospace';
              ctx.fillText(item.body.englishName, x, y - radius - 18);
            }
          }
        }

        // Saturn / Uranus Rings Back and Front layers:
        else if (item.type === 'rings_back' || item.type === 'rings_front') {
          const { x, y } = item.screenPos;
          const rInner = radius * (item.body.id === 'saturn' ? 1.35 : 1.25);
          const rOuter = radius * (item.body.id === 'saturn' ? 2.1 : 1.55);

          // Render rings centered on planet.
          // Saturn's rings are tilted in line with the planet's axial tilt + ecliptic pitch.
          // For simplicity, we align the ring projection with the current view pitch/yaw!
          // This matches the visual orientation perfectly.
          ctx.strokeStyle = item.body.id === 'saturn' ? 'rgba(245, 158, 11, 0.45)' : 'rgba(34, 211, 238, 0.25)';
          ctx.lineWidth = radius * (item.body.id === 'saturn' ? 0.35 : 0.08);

          ctx.shadowColor = item.body.glowColor;
          ctx.shadowBlur = 2;

          ctx.beginPath();
          // Draw standard flat ellipse matching space projection pitch.
          // In 3D space, the ring lies mostly horizontally. Flattening factor is Math.cos(pitchRad).
          ctx.ellipse(
            x,
            y,
            rOuter,
            rOuter * Math.abs(Math.sin(pitchRad)),
            (item.body.tilt * Math.PI) / 180 + yawRad, // combine axial tilt and camera rotation
            item.type === 'rings_back' ? Math.PI : 0, // Draw half behind, half outer
            item.type === 'rings_back' ? 2 * Math.PI : Math.PI,
            false
          );
          ctx.stroke();
          ctx.shadowBlur = 0;
        }
      });

      // 6.5 Render active kinetic impact explosions
      const activeImpacts: CollisionImpact[] = [];
      impactsRef.current.forEach((impact) => {
        const elapsed = (time - impact.startTime); // milisec
        if (elapsed < impact.life * 1000) {
          activeImpacts.push(impact);

          const proj = projectPoint(impact.x, impact.y, impact.z, pitchRad, yawRad, state.zoom, cx, cy);
          const progress = elapsed / (impact.life * 1000);
          const currentRadius = progress * impact.maxRadius;
          const alpha = 1.0 - progress;

          // Expanding double kinetic fire concentric shockwaves
          ctx.strokeStyle = `rgba(251, 146, 60, ${alpha * 0.95})`; // Intense orange fire
          ctx.lineWidth = 3.5 * (1.1 - progress);
          ctx.beginPath();
          ctx.arc(proj.x, proj.y, currentRadius, 0, Math.PI * 2);
          ctx.stroke();

          ctx.strokeStyle = `rgba(239, 68, 68, ${alpha * 0.65})`; // Outer plasma ring
          ctx.lineWidth = 1.8 * (1.1 - progress);
          ctx.beginPath();
          ctx.arc(proj.x, proj.y, currentRadius * 1.35, 0, Math.PI * 2);
          ctx.stroke();

          // Shockwave radial gradient fill
          const expGrd = ctx.createRadialGradient(proj.x, proj.y, currentRadius * 0.2, proj.x, proj.y, currentRadius * 1.5);
          expGrd.addColorStop(0, `rgba(254, 215, 170, ${alpha * 0.55})`);
          expGrd.addColorStop(0.5, `rgba(239, 68, 68, ${alpha * 0.25})`);
          expGrd.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = expGrd;
          ctx.beginPath();
          ctx.arc(proj.x, proj.y, currentRadius * 1.5, 0, Math.PI * 2);
          ctx.fill();
        }
      });
      impactsRef.current = activeImpacts;

      // 7. Mini compass coordinate system on corner
      drawCompass(ctx);

      animationFrameId = requestAnimationFrame(render);
    };

    // Draw coordinate helper axis
    const drawCompass = (c: CanvasRenderingContext2D) => {
      const size = 30;
      const ox = 50;
      const oy = windowSize.height - 50;

      const pRad = (state.pitch * Math.PI) / 180;
      const yRad = (state.yaw * Math.PI) / 180;

      // Project axes indicators in 3D
      const getAxisPos = (ax: number, ay: number, az: number) => {
        const xY = ax * Math.cos(yRad) - ay * Math.sin(yRad);
        const yY = ax * Math.sin(yRad) + ay * Math.cos(yRad);
        const zY = az;

        const xP = xY;
        const yP = yY * Math.cos(pRad) - zY * Math.sin(pRad);
        return { x: ox + xP * size, y: oy + yP * size };
      };

      const xHead = getAxisPos(1, 0, 0);
      const yHead = getAxisPos(0, 1, 0);
      const zHead = getAxisPos(0, 0, 1);

      // X-Axis
      c.strokeStyle = 'rgba(239, 68, 68, 0.6)'; // Red
      c.lineWidth = 1.5;
      c.beginPath(); c.moveTo(ox, oy); c.lineTo(xHead.x, xHead.y); c.stroke();
      c.fillStyle = 'rgba(239, 68, 68, 0.8)';
      c.font = '8px monospace';
      c.fillText('X', xHead.x + 2, xHead.y + 2);

      // Y-Axis
      c.strokeStyle = 'rgba(34, 197, 94, 0.6)'; // Green
      c.beginPath(); c.moveTo(ox, oy); c.lineTo(yHead.x, yHead.y); c.stroke();
      c.fillStyle = 'rgba(34, 197, 94, 0.8)';
      c.fillText('Y', yHead.x + 2, yHead.y + 2);

      // Z-Axis (Vertical inclination axis)
      c.strokeStyle = 'rgba(59, 130, 246, 0.6)'; // Blue
      c.beginPath(); c.moveTo(ox, oy); c.lineTo(zHead.x, zHead.y); c.stroke();
      c.fillStyle = 'rgba(59, 130, 246, 0.8)';
      c.fillText('Z', zHead.x + 2, zHead.y + 2);

      // Labels
      c.fillStyle = 'rgba(156, 163, 175, 0.6)';
      c.font = '9px system-ui';
      c.fillText(`Pitch: ${Math.round(state.pitch)}°  Yaw: ${Math.round(state.yaw)}°`, 20, windowSize.height - 15);
    };

    animationFrameId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animationFrameId);
  }, [state, windowSize, selectedId, hoveredId]);

  return (
    <div
      ref={containerRef}
      id="orbits-canvas-container"
      className="relative w-full h-full min-h-[480px] bg-gray-950 overflow-hidden cursor-grab active:cursor-grabbing select-none"
    >
      {/* Dynamic Overlay Scale Legends on top */}
      <div className="absolute top-4 left-4 flex flex-col gap-1 z-10 bg-gray-900/80 backdrop-blur-md rounded-lg p-2.5 border border-gray-800 pointer-events-none text-[10px] text-gray-400 font-mono">
        <div className="flex items-center gap-1.5 font-bold text-gray-200">
          <span className="w-2.5 h-2.5 rounded-full bg-red-500 inline-block animate-pulse"></span>
          教学缩放状态:
        </div>
        <div className="mt-1 flex items-center justify-between gap-4">
          <span>轨道间距:</span>
          <span className={state.orbitScale === 'realistic' ? 'text-cyan-400 font-bold' : 'text-amber-400 font-bold'}>
            {state.orbitScale === 'realistic' ? '真实比例 (AU天文学位)' : '示意比例 (对数均匀)'}
          </span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span>星体体积:</span>
          <span className={state.sizeScale === 'realistic' ? 'text-cyan-400 font-bold' : 'text-amber-400 font-bold'}>
            {state.sizeScale === 'realistic' ? '真实等比 (可辨别修正)' : '示意等比 (大而清晰)'}
          </span>
        </div>
        <div className="text-[9px] mt-1 text-gray-500 border-t border-gray-800/60 pt-1">
          提示：鼠标双击或拖拽可旋转视角，滚轮可缩放
        </div>
      </div>

      <canvas
        ref={canvasRef}
        width={windowSize.width}
        height={windowSize.height}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseLeave}
        onWheel={handleWheel}
        onClick={handleClick}
        className="block w-full h-full"
      />
    </div>
  );
}

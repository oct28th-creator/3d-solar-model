import { useEffect, useRef, useState, MouseEvent, WheelEvent } from 'react';
import { AsteroidConfig, CelestialBody, SimulationState } from '../types';
import { CELESTIAL_BODIES, TOUR_ORDER } from '../data/planets';

interface OrbitsCanvasProps {
  selectedId: string;
  onSelect: (id: string) => void;
  state: SimulationState;
  onChangeState: (updater: Partial<SimulationState> | ((prev: SimulationState) => Partial<SimulationState>)) => void;
  bodies: CelestialBody[];
  onChangeBodies: (updater: CelestialBody[] | ((prev: CelestialBody[]) => CelestialBody[])) => void;
  physicsMode: boolean;
  onAddLog: (msg: string) => void;
  isAsteroidPending: boolean;
  onAsteroidSpawned: () => void;
  asteroidConfig: AsteroidConfig;
  chaosCounter: number;
  epochSyncVersion: number;
  onDateTick: (epochDays: number) => void;
  onNotify: (type: 'success' | 'info' | 'warning' | 'error', text: string) => void;
}

interface Star3D {
  x: number;
  y: number;
  z: number;
  brightness: number;
  size: number;
  tint: string;
}

interface BeltParticle {
  baseRadiusFrac: number; // 0..1 within belt band
  angle: number;
  zOffset: number;
  speed: number;
  size: number;
  alpha: number;
  color: string;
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
  rotationPeriod: number;
  inclination: number;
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
  colorRgb: string;
  type: 'ion' | 'dust';
  noiseOffset: number;
}

const DEFAULT_BASE_RADII: Record<string, number> = {
  sun: 26,
  mercury: 5.2,
  venus: 8.6,
  earth: 9.6,
  mars: 6.8,
  jupiter: 20.5,
  saturn: 17.0,
  uranus: 12.8,
  neptune: 12.2,
  pluto: 4.6,
};

const SCHEMATIC_ORBIT_BASE: Record<string, number> = {
  mercury: 58,
  venus: 86,
  earth: 118,
  mars: 152,
  jupiter: 215,
  saturn: 274,
  uranus: 330,
  neptune: 382,
  pluto: 432,
};

const TOUR_ZOOM_MAP: Record<string, number> = {
  sun: 1.0,
  mercury: 2.3,
  venus: 2.1,
  earth: 2.2,
  mars: 2.2,
  jupiter: 1.55,
  saturn: 1.5,
  uranus: 1.75,
  neptune: 1.75,
  pluto: 1.9,
};

function solveKepler(M: number, e: number): number {
  let E = M;
  for (let i = 0; i < 4; i++) {
    E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
  }
  return E;
}

/** Compute heliocentric true anomaly angle (radians) from J2000.0 days */
function computeEphemerisAngle(body: CelestialBody, epochDays: number): number {
  if (body.id === 'sun' || body.orbitalPeriod <= 0) return 0;
  const e = body.eccentricity || 0;
  const w = body.perihelionAngle || 0;
  const L0 = ((body.j2000MeanLongitudeDeg ?? 0) * Math.PI) / 180;
  const meanMotion = (2 * Math.PI) / body.orbitalPeriod;
  const M = ((L0 + meanMotion * epochDays - w) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI);
  const E = solveKepler(M, e);
  const trueAnomaly = 2 * Math.atan2(Math.sqrt(1 + e) * Math.sin(E / 2), Math.sqrt(1 - e) * Math.cos(E / 2));
  return ((trueAnomaly + w) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI);
}

function getOrbitRadius(body: CelestialBody, orbitScale: 'schematic' | 'realistic'): number {
  if (body.id === 'sun') return 0;
  if (orbitScale === 'realistic') {
    return body.distFromSun * 140;
  }
  const baseBody = CELESTIAL_BODIES.find((b) => b.id === body.id);
  const baseAU = baseBody?.distFromSun || Math.max(0.1, body.distFromSun);
  const ratio = Math.max(0.15, body.distFromSun / baseAU);
  const baseVal =
    SCHEMATIC_ORBIT_BASE[body.id] ??
    Math.min(460, Math.max(95, 55 + Math.log10(Math.max(1, body.distFromSun + 0.6)) * 215));
  return baseVal * ratio;
}

function getPlanetRadius(body: CelestialBody, sizeScale: 'schematic' | 'realistic'): number {
  if (sizeScale === 'realistic') {
    if (body.id === 'sun') return 30;
    const ratio = body.diameterRatio;
    if (body.type === 'gas_giant') return Math.max(3.8, ratio * 1.45);
    return Math.max(1.8, ratio * 1.5);
  }
  const base = DEFAULT_BASE_RADII[body.id] ?? (body.type === 'comet' ? 4.4 : 8.5);
  if (body.id === 'sun') return base;
  const baselineDiam = CELESTIAL_BODIES.find((b) => b.id === body.id)?.diameterRatio ?? body.diameterRatio;
  const scaleFactor = Math.max(0.35, Math.min(3.2, Math.pow(body.diameterRatio / Math.max(0.05, baselineDiam), 0.55)));
  return base * scaleFactor;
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
  asteroidConfig,
  chaosCounter,
  epochSyncVersion,
  onDateTick,
  onNotify,
}: OrbitsCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [windowSize, setWindowSize] = useState({ width: 800, height: 600 });
  const [hudCamera, setHudCamera] = useState({ pitch: state.pitch, yaw: state.yaw, zoom: state.zoom });

  // Always-fresh refs so the single rAF loop never reads stale closures
  const stateRef = useRef(state);
  const bodiesRef = useRef(bodies);
  const physicsModeRef = useRef(physicsMode);
  const selectedIdRef = useRef(selectedId);
  const hoveredIdRef = useRef(hoveredId);
  const windowSizeRef = useRef(windowSize);
  const asteroidConfigRef = useRef(asteroidConfig);
  const callbacksRef = useRef({
    onChangeState,
    onChangeBodies,
    onAddLog,
    onSelect,
    onDateTick,
    onNotify,
  });

  stateRef.current = state;
  bodiesRef.current = bodies;
  physicsModeRef.current = physicsMode;
  selectedIdRef.current = selectedId;
  hoveredIdRef.current = hoveredId;
  windowSizeRef.current = windowSize;
  asteroidConfigRef.current = asteroidConfig;
  callbacksRef.current = {
    onChangeState,
    onChangeBodies,
    onAddLog,
    onSelect,
    onDateTick,
    onNotify,
  };

  // Internal camera ref updated smoothly at 60fps without triggering React re-renders
  const camRef = useRef({
    yaw: state.yaw,
    pitch: state.pitch,
    zoom: state.zoom,
    targetX: 0,
    targetY: 0,
    targetZ: 0,
  });

  // Sync external slider / preset / lesson camera updates cleanly
  useEffect(() => {
    camRef.current.yaw = state.yaw;
    camRef.current.pitch = state.pitch;
    camRef.current.zoom = state.zoom;
    setHudCamera({ pitch: state.pitch, yaw: state.yaw, zoom: state.zoom });
  }, [state.yaw, state.pitch, state.zoom]);

  const mouseRef = useRef({
    isDragging: false,
    movedDist: 0,
    startX: 0,
    startY: 0,
    startYaw: 0,
    startPitch: 0,
  });

  const planetPositionsRef = useRef<Record<string, number>>({});
  const simEpochDaysRef = useRef<number>(state.simEpochDays);
  const physBodiesRef = useRef<PhysBody[]>([]);
  const impactsRef = useRef<CollisionImpact[]>([]);
  const lastChaosCount = useRef<number>(0);
  const cometParticlesRef = useRef<CometParticle[]>([]);
  const spinPhaseRef = useRef<number>(0);
  const lastHudSyncRef = useRef<number>(0);
  const lastDateTickRef = useRef<number>(0);
  const tourTimerRef = useRef<number>(0);
  const tourIndexRef = useRef<number>(0);

  // Initialize / sync orbital angles from J2000 ephemeris
  const syncAnglesToEpoch = (epochDays: number) => {
    simEpochDaysRef.current = epochDays;
    bodiesRef.current.forEach((b) => {
      if (b.id === 'sun') return;
      planetPositionsRef.current[b.id] = computeEphemerisAngle(b, epochDays);
    });
  };

  // Initial mount ephemeris sync
  useEffect(() => {
    syncAnglesToEpoch(state.simEpochDays);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Triggered whenever user jumps to a historical date or alignment preset
  useEffect(() => {
    if (epochSyncVersion > 0) {
      syncAnglesToEpoch(stateRef.current.simEpochDays);
      if (physicsModeRef.current) {
        initPhysics();
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [epochSyncVersion]);

  const initPhysics = () => {
    const curBodies = bodiesRef.current;
    const curState = stateRef.current;
    const list: PhysBody[] = [];

    const sunData = curBodies.find((b) => b.id === 'sun') || CELESTIAL_BODIES[0];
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
      radius: getPlanetRadius(sunData, curState.sizeScale),
      color: sunData.bodyColor,
      glowColor: sunData.glowColor,
      rotationPeriod: sunData.rotationPeriod,
      inclination: 0,
      trail: [],
      isDestroyed: false,
    });

    const G_PHYS = 0.032; // Tuned so Sun (333000) balances schematic orbits stably

    curBodies.forEach((body) => {
      if (body.id === 'sun') return;

      const orbitalRadius = getOrbitRadius(body, curState.orbitScale);
      const angle = planetPositionsRef.current[body.id] ?? computeEphemerisAngle(body, simEpochDaysRef.current);
      const inclRad = (body.inclination * Math.PI) / 180;

      const xPlane = orbitalRadius * Math.cos(angle);
      const yPlane = orbitalRadius * Math.sin(angle);
      const x = xPlane;
      const y = yPlane * Math.cos(inclRad);
      const z = yPlane * Math.sin(inclRad);

      const isCrashComet = body.type === 'comet' && body.id.includes('_target_');
      let vx = 0;
      let vy = 0;
      let vz = 0;

      if (isCrashComet) {
        const targetId = body.id.split('_target_')[1] || 'sun';
        const targetBody = list.find((p) => p.id === targetId);
        const tx = targetBody ? targetBody.x : 0;
        const ty = targetBody ? targetBody.y : 0;
        const tz = targetBody ? targetBody.z : 0;
        const dx = tx - x;
        const dy = ty - y;
        const dz = tz - z;
        const dist = Math.hypot(dx, dy, dz) || 1;
        const speed = 130;
        vx = (dx / dist) * speed + (targetBody ? targetBody.vx * 0.4 : 0);
        vy = (dy / dist) * speed + (targetBody ? targetBody.vy * 0.4 : 0);
        vz = (dz / dist) * speed + (targetBody ? targetBody.vz * 0.4 : 0);
      } else {
        // Circular orbital speed sqrt(G * M_sun / r)
        const vCirc = Math.sqrt((G_PHYS * Math.max(1000, sunData.massRatio)) / Math.max(12, orbitalRadius));
        const factor = body.type === 'comet' ? 0.72 : 1.0;
        vx = -vCirc * factor * Math.sin(angle);
        vy = vCirc * factor * Math.cos(angle) * Math.cos(inclRad);
        vz = vCirc * factor * Math.cos(angle) * Math.sin(inclRad);
      }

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
        radius: getPlanetRadius(body, curState.sizeScale),
        color: body.bodyColor,
        glowColor: body.glowColor,
        rotationPeriod: body.rotationPeriod,
        inclination: body.inclination,
        trail: [],
        isDestroyed: false,
      });
    });

    physBodiesRef.current = list;
  };

  // Sync slider mass/radius/new bodies dynamically in N-Body mode
  useEffect(() => {
    if (!physicsMode || physBodiesRef.current.length === 0) return;

    physBodiesRef.current.forEach((pBody) => {
      const custom = bodies.find((b) => b.id === pBody.id);
      if (custom) {
        pBody.mass = custom.massRatio;
        pBody.radius = getPlanetRadius(custom, state.sizeScale);
        pBody.rotationPeriod = custom.rotationPeriod;
      }
    });

    // Inject newly added comets on the fly
    bodies.forEach((body) => {
      if (physBodiesRef.current.some((p) => p.id === body.id)) return;

      const orbitalRadius = getOrbitRadius(body, state.orbitScale);
      const angle = Math.random() * Math.PI * 2;
      const inclRad = (body.inclination * Math.PI) / 180;
      const x = orbitalRadius * Math.cos(angle);
      const y = orbitalRadius * Math.sin(angle) * Math.cos(inclRad);
      const z = orbitalRadius * Math.sin(angle) * Math.sin(inclRad);

      let vx = 0;
      let vy = 0;
      let vz = 0;

      if (body.type === 'comet' && body.id.includes('_target_')) {
        const targetId = body.id.split('_target_')[1] || 'sun';
        const targetPhys = physBodiesRef.current.find((p) => p.id === targetId && !p.isDestroyed);
        const tx = targetPhys ? targetPhys.x : 0;
        const ty = targetPhys ? targetPhys.y : 0;
        const tz = targetPhys ? targetPhys.z : 0;
        const dx = tx - x;
        const dy = ty - y;
        const dz = tz - z;
        const dist = Math.hypot(dx, dy, dz) || 1;
        const speed = 135;
        vx = (dx / dist) * speed + (targetPhys ? targetPhys.vx * 0.45 : 0);
        vy = (dy / dist) * speed + (targetPhys ? targetPhys.vy * 0.45 : 0);
        vz = (dz / dist) * speed + (targetPhys ? targetPhys.vz * 0.45 : 0);
      } else {
        const sunMass = physBodiesRef.current.find((p) => p.id === 'sun')?.mass || 333000;
        const vCirc = Math.sqrt((0.032 * sunMass) / Math.max(20, orbitalRadius)) * (body.type === 'comet' ? 0.72 : 1);
        vx = -vCirc * Math.sin(angle);
        vy = vCirc * Math.cos(angle) * Math.cos(inclRad);
        vz = vCirc * Math.cos(angle) * Math.sin(inclRad);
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
        radius: getPlanetRadius(body, state.sizeScale),
        color: body.bodyColor,
        glowColor: body.glowColor,
        rotationPeriod: body.rotationPeriod,
        inclination: body.inclination,
        trail: [],
        isDestroyed: false,
      });
    });
  }, [bodies, physicsMode, state.orbitScale, state.sizeScale]);

  // Reset physics world when toggling N-Body mode
  useEffect(() => {
    if (physicsMode) {
      initPhysics();
    } else {
      physBodiesRef.current = [];
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [physicsMode]);

  // Handle chaos impulse trigger
  useEffect(() => {
    if (chaosCounter > 0 && chaosCounter > lastChaosCount.current) {
      lastChaosCount.current = chaosCounter;
      if (physicsMode && physBodiesRef.current.length > 0) {
        physBodiesRef.current.forEach((body) => {
          if (body.id === 'sun') {
            body.vx += Math.random() * 6 - 3;
            body.vy += Math.random() * 6 - 3;
          } else {
            body.vx += Math.random() * 140 - 70;
            body.vy += Math.random() * 140 - 70;
            body.vz += Math.random() * 40 - 20;
            if (Math.random() > 0.6) {
              body.mass *= 3;
              body.radius = Math.min(34, body.radius * 1.2);
            }
          }
        });
      }
    }
  }, [chaosCounter, physicsMode]);

  // Pre-generated deep starfield
  const starsRef = useRef<Star3D[]>([]);
  if (starsRef.current.length === 0) {
    const tints = ['#FFFFFF', '#E0F2FE', '#FEF3C7', '#DBEAFE', '#F1F5F9'];
    for (let i = 0; i < 280; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(Math.random() * 2 - 1);
      const r = 1050 + Math.random() * 450;
      starsRef.current.push({
        x: r * Math.sin(phi) * Math.cos(theta),
        y: r * Math.sin(phi) * Math.sin(theta),
        z: r * Math.cos(phi),
        brightness: 0.25 + Math.random() * 0.7,
        size: 0.55 + Math.random() * 1.35,
        tint: tints[i % tints.length],
      });
    }
  }

  // Pre-generated Main Asteroid Belt (Mars–Jupiter) & Kuiper Belt (beyond Neptune)
  const mainBeltRef = useRef<BeltParticle[]>([]);
  const kuiperBeltRef = useRef<BeltParticle[]>([]);
  if (mainBeltRef.current.length === 0) {
    for (let i = 0; i < 650; i++) {
      const frac = Math.random();
      mainBeltRef.current.push({
        baseRadiusFrac: frac,
        angle: Math.random() * Math.PI * 2,
        zOffset: (Math.random() - 0.5) * 8,
        speed: 0.045 + (1 - frac) * 0.035,
        size: 0.65 + Math.random() * 1.15,
        alpha: 0.18 + Math.random() * 0.34,
        color: i % 3 === 0 ? '#CBD5E1' : '#94A3B8',
      });
    }
    for (let i = 0; i < 420; i++) {
      const frac = Math.random();
      kuiperBeltRef.current.push({
        baseRadiusFrac: frac,
        angle: Math.random() * Math.PI * 2,
        zOffset: (Math.random() - 0.5) * 28,
        speed: 0.008 + (1 - frac) * 0.008,
        size: 0.7 + Math.random() * 1.25,
        alpha: 0.14 + Math.random() * 0.24,
        color: i % 2 === 0 ? '#7DD3FC' : '#BAE6FD',
      });
    }
  }

  // Resize observer
  useEffect(() => {
    const handleResize = () => {
      if (containerRef.current) {
        setWindowSize({
          width: Math.max(240, containerRef.current.clientWidth),
          height: Math.max(360, containerRef.current.clientHeight || 550),
        });
      }
    };
    handleResize();
    const observer = new ResizeObserver(handleResize);
    if (containerRef.current) observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, []);

  // Keyboard shortcuts: Space = Play/Pause, Escape = Exit Follow / Tour
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) {
        return;
      }
      if (e.code === 'Space') {
        e.preventDefault();
        callbacksRef.current.onChangeState((prev) => ({ isPlaying: !prev.isPlaying }));
      } else if (e.code === 'Escape') {
        if (stateRef.current.followTargetId || stateRef.current.isTouring) {
          callbacksRef.current.onChangeState({ followTargetId: null, isTouring: false });
          callbacksRef.current.onNotify('info', '已退出镜头追踪与漫游模式');
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Helper: 3D world position of any body at current frame
  const getBodyWorldPos = (body: CelestialBody): { x: number; y: number; z: number } => {
    if (physicsModeRef.current && physBodiesRef.current.length > 0) {
      const pb = physBodiesRef.current.find((p) => p.id === body.id && !p.isDestroyed);
      if (pb) return { x: pb.x, y: pb.y, z: pb.z };
    }
    if (body.id === 'sun') return { x: 0, y: 0, z: 0 };

    const orbitalRadius = getOrbitRadius(body, stateRef.current.orbitScale);
    const angle = planetPositionsRef.current[body.id] ?? computeEphemerisAngle(body, simEpochDaysRef.current);
    const inclRad = (body.inclination * Math.PI) / 180;
    let r = orbitalRadius;
    if (body.eccentricity && body.eccentricity > 0) {
      const e = body.eccentricity;
      const w = body.perihelionAngle || 0;
      r = (orbitalRadius * (1 - e * e)) / (1 + e * Math.cos(angle - w));
    }
    const xPlane = r * Math.cos(angle);
    const yPlane = r * Math.sin(angle);
    return {
      x: xPlane,
      y: yPlane * Math.cos(inclRad),
      z: yPlane * Math.sin(inclRad),
    };
  };

  // Projection relative to current camera target (supports smooth camera tracking!)
  const projectPoint = (
    x3d: number,
    y3d: number,
    z3d: number,
    pitchRad: number,
    yawRad: number,
    zoomFactor: number,
    cx: number,
    cy: number,
    useTargetOffset = true
  ) => {
    const ox = useTargetOffset ? x3d - camRef.current.targetX : x3d;
    const oy = useTargetOffset ? y3d - camRef.current.targetY : y3d;
    const oz = useTargetOffset ? z3d - camRef.current.targetZ : z3d;

    const cosY = Math.cos(yawRad);
    const sinY = Math.sin(yawRad);
    const xYaw = ox * cosY - oy * sinY;
    const yYaw = ox * sinY + oy * cosY;

    const cosP = Math.cos(pitchRad);
    const sinP = Math.sin(pitchRad);
    const yProj = yYaw * cosP - oz * sinP;
    const zProj = yYaw * sinP + oz * cosP;

    return {
      x: cx + xYaw * zoomFactor,
      y: cy + yProj * zoomFactor,
      depth: zProj,
    };
  };

  const getProjectedPositions = () => {
    const cx = windowSizeRef.current.width / 2;
    const cy = windowSizeRef.current.height / 2;
    const pitchRad = (camRef.current.pitch * Math.PI) / 180;
    const yawRad = (camRef.current.yaw * Math.PI) / 180;
    const zoom = camRef.current.zoom;

    const res: Record<string, { x: number; y: number; depth: number }> = {};

    if (physicsModeRef.current && physBodiesRef.current.length > 0) {
      physBodiesRef.current.forEach((pBody) => {
        if (pBody.isDestroyed) return;
        res[pBody.id] = projectPoint(pBody.x, pBody.y, pBody.z, pitchRad, yawRad, zoom, cx, cy);
      });
    } else {
      bodiesRef.current.forEach((body) => {
        const pos = getBodyWorldPos(body);
        res[body.id] = projectPoint(pos.x, pos.y, pos.z, pitchRad, yawRad, zoom, cx, cy);
      });
    }
    return res;
  };

  // Mouse interactions (drag vs click properly discriminated)
  const handleMouseDown = (e: MouseEvent<HTMLCanvasElement>) => {
    if (e.button !== 0) return;
    mouseRef.current = {
      isDragging: true,
      movedDist: 0,
      startX: e.clientX,
      startY: e.clientY,
      startYaw: camRef.current.yaw,
      startPitch: camRef.current.pitch,
    };
  };

  const handleMouseMove = (e: MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    if (mouseRef.current.isDragging) {
      const dx = e.clientX - mouseRef.current.startX;
      const dy = e.clientY - mouseRef.current.startY;
      mouseRef.current.movedDist = Math.hypot(dx, dy);

      if (mouseRef.current.movedDist > 5 && stateRef.current.isTouring) {
        callbacksRef.current.onChangeState({ isTouring: false });
      }

      let nextYaw = (mouseRef.current.startYaw + dx * 0.4) % 360;
      if (nextYaw < 0) nextYaw += 360;
      const nextPitch = Math.max(4, Math.min(88, mouseRef.current.startPitch + dy * 0.3));

      camRef.current.yaw = nextYaw;
      camRef.current.pitch = nextPitch;
      setHudCamera({ pitch: nextPitch, yaw: nextYaw, zoom: camRef.current.zoom });
      return;
    }

    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;

    const projected = getProjectedPositions();
    let foundId: string | null = null;
    let minDistance = 26;
    Object.entries(projected).forEach(([id, pos]) => {
      const dist = Math.hypot(mx - pos.x, my - pos.y);
      if (dist < minDistance) {
        minDistance = dist;
        foundId = id;
      }
    });
    setHoveredId(foundId);
  };

  const handleMouseUp = () => {
    if (mouseRef.current.isDragging && mouseRef.current.movedDist > 5) {
      callbacksRef.current.onChangeState({
        yaw: camRef.current.yaw,
        pitch: camRef.current.pitch,
      });
    }
    mouseRef.current.isDragging = false;
  };

  const handleMouseLeave = () => {
    mouseRef.current.isDragging = false;
    setHoveredId(null);
  };

  const handleWheel = (e: WheelEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.1 : 0.91;
    const nextZoom = Math.max(0.22, Math.min(5.5, camRef.current.zoom * factor));
    camRef.current.zoom = nextZoom;
    setHudCamera((prev) => ({ ...prev, zoom: nextZoom }));
    callbacksRef.current.onChangeState({ zoom: nextZoom });
  };

  const handleClick = (e: MouseEvent<HTMLCanvasElement>) => {
    // Ignore click event fired at the end of a drag
    if (mouseRef.current.movedDist > 5) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;

    if (isAsteroidPending) {
      const cx = windowSizeRef.current.width / 2;
      const cy = windowSizeRef.current.height / 2;
      const pitchRad = (camRef.current.pitch * Math.PI) / 180;
      const yawRad = (camRef.current.yaw * Math.PI) / 180;

      // Safe denominator to avoid explosion near edge-on view
      const safeCosPitch = Math.max(0.22, Math.cos(pitchRad));
      const dx = (mx - cx) / camRef.current.zoom;
      const dy = (my - cy) / (camRef.current.zoom * safeCosPitch);

      const cosNeg = Math.cos(-yawRad);
      const sinNeg = Math.sin(-yawRad);
      const spawnX = dx * cosNeg - dy * sinNeg + camRef.current.targetX;
      const spawnY = dx * sinNeg + dy * cosNeg + camRef.current.targetY;

      const asteroidId = `asteroid_${Date.now()}`;
      const asteroidName = `陨星-${Math.floor(Math.random() * 9000 + 1000)}`;
      const distToCenter = Math.hypot(spawnX, spawnY) || 1;
      const launchSpeed = asteroidConfigRef.current.speed;
      const launchMass = asteroidConfigRef.current.mass;

      const vux = -spawnX / distToCenter;
      const vuy = -spawnY / distToCenter;
      const tx = -vuy;
      const ty = vux;

      if (physicsModeRef.current) {
        if (physBodiesRef.current.length === 0) initPhysics();
        physBodiesRef.current.push({
          id: asteroidId,
          name: asteroidName,
          englishName: 'Rogue Asteroid',
          type: 'asteroid',
          x: spawnX,
          y: spawnY,
          z: 0,
          vx: vux * launchSpeed * 0.65 + tx * 28,
          vy: vuy * launchSpeed * 0.65 + ty * 28,
          vz: (Math.random() - 0.5) * 20,
          mass: launchMass,
          radius: Math.max(3.5, Math.min(11, 3 + Math.log10(Math.max(1, launchMass)) * 2.5)),
          color: ['#FDE68A', '#EF4444', '#7C2D12'],
          glowColor: 'rgba(239, 68, 68, 0.65)',
          rotationPeriod: 12,
          inclination: 0,
          trail: [],
          isDestroyed: false,
        });
        callbacksRef.current.onAddLog(`已发射 [${asteroidName}]（质量 ${launchMass}× 地球，初速 ${launchSpeed}）切入黄道面。`);
        callbacksRef.current.onNotify('success', `已发射 ${asteroidName}`);
      } else {
        callbacksRef.current.onNotify('warning', '请先开启「N-Body 引力计算」后再发射陨星');
      }

      onAsteroidSpawned();
      return;
    }

    const projected = getProjectedPositions();
    let clickedId: string | null = null;
    let minDistance = 26;
    Object.entries(projected).forEach(([id, pos]) => {
      const dist = Math.hypot(mx - pos.x, my - pos.y);
      if (dist < minDistance) {
        minDistance = dist;
        clickedId = id;
      }
    });
    if (clickedId) {
      callbacksRef.current.onSelect(clickedId);
    }
  };

  const handleDoubleClick = (e: MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;

    const projected = getProjectedPositions();
    let clickedId: string | null = null;
    let minDistance = 28;
    Object.entries(projected).forEach(([id, pos]) => {
      const dist = Math.hypot(mx - pos.x, my - pos.y);
      if (dist < minDistance) {
        minDistance = dist;
        clickedId = id;
      }
    });

    if (clickedId) {
      const targetName = bodiesRef.current.find((b) => b.id === clickedId)?.name || clickedId;
      callbacksRef.current.onSelect(clickedId);
      callbacksRef.current.onChangeState({
        followTargetId: clickedId,
        isTouring: false,
        zoom: TOUR_ZOOM_MAP[clickedId] ?? 1.9,
      });
      callbacksRef.current.onNotify('info', `镜头已锁定追踪：${targetName}（按 Esc 或双击空白处解除）`);
    } else {
      callbacksRef.current.onChangeState({
        followTargetId: null,
        isTouring: false,
        pitch: 48,
        yaw: 135,
        zoom: 1.0,
      });
      callbacksRef.current.onNotify('info', '已重置观察视角');
    }
  };

  // Single persistent rAF animation loop
  useEffect(() => {
    let animationFrameId: number;
    let lastTime = performance.now();

    const drawCompass = (c: CanvasRenderingContext2D, w: number, h: number) => {
      const size = 28;
      const ox = 46;
      const oy = h - 46;
      const pRad = (camRef.current.pitch * Math.PI) / 180;
      const yRad = (camRef.current.yaw * Math.PI) / 180;

      const getAxisPos = (ax: number, ay: number, az: number) => {
        const xY = ax * Math.cos(yRad) - ay * Math.sin(yRad);
        const yY = ax * Math.sin(yRad) + ay * Math.cos(yRad);
        return {
          x: ox + xY * size,
          y: oy + (yY * Math.cos(pRad) - az * Math.sin(pRad)) * size,
        };
      };

      const axes: Array<{ label: string; vec: [number, number, number]; color: string }> = [
        { label: 'X', vec: [1, 0, 0], color: 'rgba(248, 113, 113, 0.75)' },
        { label: 'Y', vec: [0, 1, 0], color: 'rgba(74, 222, 128, 0.75)' },
        { label: 'Z', vec: [0, 0, 1], color: 'rgba(96, 165, 250, 0.75)' },
      ];

      axes.forEach((axis) => {
        const head = getAxisPos(...axis.vec);
        c.strokeStyle = axis.color;
        c.lineWidth = 1.4;
        c.beginPath();
        c.moveTo(ox, oy);
        c.lineTo(head.x, head.y);
        c.stroke();
        c.fillStyle = axis.color;
        c.font = '10px ui-monospace, monospace';
        c.textAlign = 'left';
        c.fillText(axis.label, head.x + 3, head.y + 3);
      });

      c.fillStyle = 'rgba(148, 163, 184, 0.7)';
      c.font = '10px ui-monospace, monospace';
      c.textAlign = 'left';
      c.fillText(
        `P ${Math.round(camRef.current.pitch)}° · Y ${Math.round(camRef.current.yaw)}° · ${camRef.current.zoom.toFixed(2)}x`,
        16,
        Math.min(h - 12, h - 12)
      );
      void w;
    };

    const computeGravityWellZ = (wx: number, wy: number): number => {
      const curBodies = bodiesRef.current;
      let well = 0;

      if (physicsModeRef.current && physBodiesRef.current.length > 0) {
        for (const pb of physBodiesRef.current) {
          if (pb.isDestroyed) continue;
          const d = Math.hypot(wx - pb.x, wy - pb.y);
          const massWeight =
            pb.id === 'sun' ? 190 * (pb.mass / 333000) : Math.min(85, Math.log10(1 + pb.mass * 3) * 14);
          well += massWeight / (Math.sqrt(d * d + 2200) / 48);
        }
      } else {
        for (const body of curBodies) {
          const pos = getBodyWorldPos(body);
          const d = Math.hypot(wx - pos.x, wy - pos.y);
          const massWeight =
            body.id === 'sun'
              ? 185 * (body.massRatio / 333000)
              : Math.min(72, Math.log10(1 + body.massRatio * 2.5) * 11);
          well += massWeight / (Math.sqrt(d * d + (body.id === 'sun' ? 2400 : 900)) / 42);
        }
      }
      return -Math.min(185, well * 0.62);
    };

    const render = (time: number) => {
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (!canvas || !ctx) {
        animationFrameId = requestAnimationFrame(render);
        return;
      }

      const rawDt = (time - lastTime) / 1000;
      lastTime = time;
      // Clamp dt to prevent physics explosion after tab switch
      const dt = Math.min(0.05, Math.max(0.001, rawDt));

      const curState = stateRef.current;
      const curBodies = bodiesRef.current;
      const curPhysics = physicsModeRef.current;
      const curSelectedId = selectedIdRef.current;
      const curHoveredId = hoveredIdRef.current;
      const { width, height } = windowSizeRef.current;

      // Hi-DPI crisp scaling
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const targetW = Math.floor(width * dpr);
      const targetH = Math.floor(height * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const cx = width / 2;
      const cy = height / 2;

      // 1. Advance tour / auto-rotate / smooth camera tracking
      if (curState.isTouring) {
        tourTimerRef.current += dt;
        if (tourTimerRef.current > 6.5) {
          tourTimerRef.current = 0;
          tourIndexRef.current = (tourIndexRef.current + 1) % TOUR_ORDER.length;
          const nextId = TOUR_ORDER[tourIndexRef.current];
          callbacksRef.current.onSelect(nextId);
          callbacksRef.current.onChangeState({
            followTargetId: nextId,
            zoom: TOUR_ZOOM_MAP[nextId] ?? 1.8,
          });
        }
        camRef.current.yaw = (camRef.current.yaw + 6 * dt) % 360;
      } else if (curState.autoRotate && !mouseRef.current.isDragging) {
        camRef.current.yaw = (camRef.current.yaw + 8 * dt) % 360;
      }

      // Smooth camera target tracking lerp
      let desiredTX = 0;
      let desiredTY = 0;
      let desiredTZ = 0;
      if (curState.followTargetId) {
        const targetBody = curBodies.find((b) => b.id === curState.followTargetId);
        if (targetBody) {
          const wp = getBodyWorldPos(targetBody);
          desiredTX = wp.x;
          desiredTY = wp.y;
          desiredTZ = wp.z;
        }
      }
      const lerpAlpha = 1 - Math.exp(-5.5 * dt);
      camRef.current.targetX += (desiredTX - camRef.current.targetX) * lerpAlpha;
      camRef.current.targetY += (desiredTY - camRef.current.targetY) * lerpAlpha;
      camRef.current.targetZ += (desiredTZ - camRef.current.targetZ) * lerpAlpha;

      const pitchRad = (camRef.current.pitch * Math.PI) / 180;
      const yawRad = (camRef.current.yaw * Math.PI) / 180;
      const zoom = camRef.current.zoom;

      // Throttle HUD readout updates
      if ((curState.autoRotate || curState.isTouring) && time - lastHudSyncRef.current > 120) {
        lastHudSyncRef.current = time;
        setHudCamera({ pitch: camRef.current.pitch, yaw: camRef.current.yaw, zoom: camRef.current.zoom });
      }

      // 2. Advance Physics or Kepler Ephemeris
      if (curState.isPlaying) {
        spinPhaseRef.current += dt * curState.timeScale * 1.4;

        // Rotate asteroid belts smoothly
        if (curState.showAsteroidBelt) {
          for (const p of mainBeltRef.current) p.angle = (p.angle + p.speed * dt * curState.timeScale) % (Math.PI * 2);
          for (const p of kuiperBeltRef.current) p.angle = (p.angle + p.speed * dt * curState.timeScale) % (Math.PI * 2);
        }

        if (curPhysics) {
          if (physBodiesRef.current.length === 0) initPhysics();

          const list = physBodiesRef.current;
          const G = 0.032;
          const substeps = 4;
          const subDt = (dt * curState.timeScale * 1.9) / substeps;

          const computeAccel = (ax: number[], ay: number[], az: number[]) => {
            ax.fill(0);
            ay.fill(0);
            az.fill(0);
            for (let i = 0; i < list.length; i++) {
              if (list[i].isDestroyed) continue;
              for (let j = i + 1; j < list.length; j++) {
                if (list[j].isDestroyed) continue;
                const dx = list[j].x - list[i].x;
                const dy = list[j].y - list[i].y;
                const dz = list[j].z - list[i].z;
                const distSq = dx * dx + dy * dy + dz * dz + 16; // softening
                const invDist3 = 1 / (distSq * Math.sqrt(distSq));
                const fi = G * list[j].mass * invDist3;
                const fj = G * list[i].mass * invDist3;
                ax[i] += fi * dx;
                ay[i] += fi * dy;
                az[i] += fi * dz;
                ax[j] -= fj * dx;
                ay[j] -= fj * dy;
                az[j] -= fj * dz;
              }
            }
          };

          const ax = new Array<number>(list.length).fill(0);
          const ay = new Array<number>(list.length).fill(0);
          const az = new Array<number>(list.length).fill(0);

          // Velocity Verlet substeps for orbital energy stability
          for (let s = 0; s < substeps; s++) {
            computeAccel(ax, ay, az);
            for (let i = 0; i < list.length; i++) {
              if (list[i].isDestroyed) continue;
              list[i].vx += 0.5 * ax[i] * subDt;
              list[i].vy += 0.5 * ay[i] * subDt;
              list[i].vz += 0.5 * az[i] * subDt;
              list[i].x += list[i].vx * subDt;
              list[i].y += list[i].vy * subDt;
              list[i].z += list[i].vz * subDt;
            }
            computeAccel(ax, ay, az);
            for (let i = 0; i < list.length; i++) {
              if (list[i].isDestroyed) continue;
              list[i].vx += 0.5 * ax[i] * subDt;
              list[i].vy += 0.5 * ay[i] * subDt;
              list[i].vz += 0.5 * az[i] * subDt;
            }
          }

          // Record trails
          for (const b of list) {
            if (b.isDestroyed) continue;
            const last = b.trail[b.trail.length - 1];
            if (!last || Math.hypot(b.x - last.x, b.y - last.y, b.z - last.z) > 2.2) {
              b.trail.push({ x: b.x, y: b.y, z: b.z });
              if (b.trail.length > 220) b.trail.shift();
            }
          }

          // Collision detection & momentum-conserving merge
          for (let i = 0; i < list.length; i++) {
            if (list[i].isDestroyed) continue;
            for (let j = i + 1; j < list.length; j++) {
              if (list[j].isDestroyed) continue;
              const dx = list[j].x - list[i].x;
              const dy = list[j].y - list[i].y;
              const dz = list[j].z - list[i].z;
              const distance = Math.hypot(dx, dy, dz);
              const threshold = Math.max(5.5, (list[i].radius + list[j].radius) * 0.52);

              if (distance < threshold) {
                const heavier = list[i].mass >= list[j].mass ? list[i] : list[j];
                const lighter = list[i].mass < list[j].mass ? list[i] : list[j];
                lighter.isDestroyed = true;

                const totalMass = heavier.mass + lighter.mass;
                heavier.vx = (heavier.vx * heavier.mass + lighter.vx * lighter.mass) / totalMass;
                heavier.vy = (heavier.vy * heavier.mass + lighter.vy * lighter.mass) / totalMass;
                heavier.vz = (heavier.vz * heavier.mass + lighter.vz * lighter.mass) / totalMass;
                heavier.mass = totalMass;
                heavier.radius = Math.min(48, heavier.radius * 1.1);

                const msg =
                  heavier.id === 'sun'
                    ? `撞击事件：[${lighter.name}] 坠入太阳并气化，引发日冕耀斑爆发！`
                    : `撞击融合：[${lighter.name}] 与 [${heavier.name}] 合并，动能释放产生冲击波！`;
                callbacksRef.current.onAddLog(msg);
                callbacksRef.current.onNotify('warning', msg);

                impactsRef.current.push({
                  x: heavier.x,
                  y: heavier.y,
                  z: heavier.z,
                  startTime: time,
                  life: 1.8,
                  maxRadius: Math.max(36, heavier.radius * 3.2),
                });
              }
            }
          }
        } else {
          // Kepler mode: advance simulated epoch days
          const daysPerSecond = 18 * curState.timeScale;
          simEpochDaysRef.current += dt * daysPerSecond;

          curBodies.forEach((body) => {
            if (body.id === 'sun') return;
            if (body.type === 'comet') {
              const baseVel = (2 * Math.PI) / Math.max(60, body.orbitalPeriod / 12);
              const curAngle = planetPositionsRef.current[body.id] ?? 0;
              const e = body.eccentricity || 0;
              const w = body.perihelionAngle || 0;
              const rOverA = e > 0 ? (1 - e * e) / (1 + e * Math.cos(curAngle - w)) : 1;
              const speedFactor = Math.min(14, 1 / Math.max(0.05, rOverA * rOverA));
              planetPositionsRef.current[body.id] = (curAngle + baseVel * curState.timeScale * dt * speedFactor) % (Math.PI * 2);
            } else {
              planetPositionsRef.current[body.id] = computeEphemerisAngle(body, simEpochDaysRef.current);
            }
          });

          // Throttled date display update
          if (time - lastDateTickRef.current > 240) {
            lastDateTickRef.current = time;
            callbacksRef.current.onDateTick(simEpochDaysRef.current);
          }

          // Fixed Kepler-mode crash comet collision check (matches _target_ IDs)
          const crashComets = curBodies.filter((b) => b.type === 'comet' && b.id.includes('_target_'));
          const collidedIds: string[] = [];

          crashComets.forEach((comet) => {
            const targetId = comet.id.split('_target_')[1] || 'sun';
            const targetBody = curBodies.find((b) => b.id === targetId) || curBodies[0];
            const cPos = getBodyWorldPos(comet);
            const tPos = getBodyWorldPos(targetBody);
            const dist3d = Math.hypot(cPos.x - tPos.x, cPos.y - tPos.y, cPos.z - tPos.z);

            if (dist3d < 16) {
              collidedIds.push(comet.id);
              impactsRef.current.push({
                x: tPos.x,
                y: tPos.y,
                z: tPos.z,
                startTime: time,
                life: 2.0,
                maxRadius: 48,
              });
              const crashMsg =
                targetBody.id === 'sun'
                  ? `冲日彗星 [${comet.name}] 命中太阳近日点，激发强日冕冲击波！`
                  : `冲日彗星 [${comet.name}] 命中 [${targetBody.name}]，冰尘挥发产生冲击波！`;
              callbacksRef.current.onAddLog(crashMsg);
              callbacksRef.current.onNotify('warning', crashMsg);
            }
          });

          if (collidedIds.length > 0) {
            callbacksRef.current.onChangeBodies((prev) => prev.filter((b) => !collidedIds.includes(b.id)));
          }
        }

        // Comet particle tail simulation
        {
          const cometData: Array<{ id: string; x: number; y: number; z: number; vx: number; vy: number; vz: number }> = [];
          if (curPhysics) {
            physBodiesRef.current.forEach((pb) => {
              if ((pb.type === 'comet' || pb.id.includes('comet')) && !pb.isDestroyed) {
                cometData.push({ id: pb.id, x: pb.x, y: pb.y, z: pb.z, vx: pb.vx, vy: pb.vy, vz: pb.vz });
              }
            });
          } else {
            curBodies.forEach((b) => {
              if (b.type === 'comet' || b.id.includes('comet')) {
                const pos = getBodyWorldPos(b);
                cometData.push({ id: b.id, x: pos.x, y: pos.y, z: pos.z, vx: 0, vy: 0, vz: 0 });
              }
            });
          }

          cometData.forEach((comet) => {
            const distToSun = Math.hypot(comet.x, comet.y, comet.z) || 1;
            const closeness = Math.pow(Math.max(0.01, 65 / Math.max(65, distToSun)), 1.35);
            const emitRate = Math.min(18, curState.timeScale * dt * 36 * Math.max(0.15, closeness * 4));
            const count = Math.floor(emitRate) + (Math.random() < emitRate % 1 ? 1 : 0);

            const ux = comet.x / distToSun;
            const uy = comet.y / distToSun;
            const uz = comet.z / distToSun;

            for (let k = 0; k < count; k++) {
              const isIon = Math.random() < 0.35;
              const ws = isIon ? 210 + Math.random() * 70 : 50 + Math.random() * 55;
              const spread = isIon ? 9 : 26;
              cometParticlesRef.current.push({
                id: comet.id,
                x: comet.x,
                y: comet.y,
                z: comet.z,
                vx: (isIon ? 0 : comet.vx * 0.5) + ux * ws + (Math.random() - 0.5) * spread,
                vy: (isIon ? 0 : comet.vy * 0.5) + uy * ws + (Math.random() - 0.5) * spread,
                vz: (isIon ? 0 : comet.vz * 0.5) + uz * ws + (Math.random() - 0.5) * spread,
                age: 0,
                maxAge: isIon ? 0.55 + Math.random() * 0.55 : 1.5 + Math.random() * 1.4,
                size: isIon ? 1.0 + Math.random() * 1.3 : 1.4 + Math.random() * 2.0,
                colorRgb: isIon ? '125, 211, 252' : '226, 232, 240',
                type: isIon ? 'ion' : 'dust',
                noiseOffset: Math.random() * Math.PI * 2,
              });
            }
          });

          const nextParticles: CometParticle[] = [];
          for (const p of cometParticlesRef.current) {
            p.age += dt * curState.timeScale;
            if (p.age < p.maxAge) {
              p.x += p.vx * dt * curState.timeScale + Math.sin(p.age * 10 + p.noiseOffset) * 0.35;
              p.y += p.vy * dt * curState.timeScale + Math.cos(p.age * 9 + p.noiseOffset) * 0.35;
              p.z += p.vz * dt * curState.timeScale;
              nextParticles.push(p);
            }
          }
          cometParticlesRef.current = nextParticles.length > 1800 ? nextParticles.slice(-1800) : nextParticles;
        }
      }

      // 3. Background Clear
      ctx.fillStyle = '#04070D';
      ctx.fillRect(0, 0, width, height);

      // Subtle deep nebula glow centered behind Sun
      const sunScreen = projectPoint(0, 0, 0, pitchRad, yawRad, zoom, cx, cy);
      const neb = ctx.createRadialGradient(sunScreen.x, sunScreen.y, 10, sunScreen.x, sunScreen.y, Math.max(width, height) * 0.6);
      neb.addColorStop(0, 'rgba(30, 58, 138, 0.14)');
      neb.addColorStop(0.5, 'rgba(15, 23, 42, 0.08)');
      neb.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = neb;
      ctx.fillRect(0, 0, width, height);

      // 4. Parallax Starfield (no target offset so sky feels infinitely distant)
      for (const star of starsRef.current) {
        const proj = projectPoint(star.x, star.y, star.z, pitchRad, yawRad, 0.65, cx, cy, false);
        const twinkle = 0.78 + 0.22 * Math.sin(time / 550 + star.brightness * 12);
        ctx.globalAlpha = star.brightness * twinkle;
        ctx.fillStyle = star.tint;
        ctx.beginPath();
        ctx.arc(proj.x, proj.y, star.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // 5. Ecliptic Grid OR Gravity Well Contour Mesh
      if (curState.showGrid || curState.showGravityWell) {
        if (curState.showGravityWell) {
          const half = 480;
          const step = 40;
          const cols = Math.floor((half * 2) / step) + 1;
          ctx.lineWidth = 0.85;

          // Pre-sample grid vertices with gravitational potential depth
          const gridPts: Array<Array<{ x: number; y: number; well: number }>> = [];
          for (let r = 0; r < cols; r++) {
            const wy = -half + r * step;
            const row: Array<{ x: number; y: number; well: number }> = [];
            for (let c = 0; c < cols; c++) {
              const wx = -half + c * step;
              const wz = computeGravityWellZ(wx, wy);
              const pt = projectPoint(wx, wy, wz, pitchRad, yawRad, zoom, cx, cy);
              row.push({ x: pt.x, y: pt.y, well: Math.min(1, Math.abs(wz) / 145) });
            }
            gridPts.push(row);
          }

          for (let r = 0; r < cols; r++) {
            for (let c = 0; c < cols - 1; c++) {
              const p1 = gridPts[r][c];
              const p2 = gridPts[r][c + 1];
              const w = (p1.well + p2.well) * 0.5;
              const red = Math.round(56 + w * 189);
              const green = Math.round(189 - w * 31);
              const blue = Math.round(248 - w * 200);
              ctx.strokeStyle = `rgba(${red}, ${green}, ${blue}, ${0.09 + w * 0.36})`;
              ctx.beginPath();
              ctx.moveTo(p1.x, p1.y);
              ctx.lineTo(p2.x, p2.y);
              ctx.stroke();
            }
          }
          for (let c = 0; c < cols; c++) {
            for (let r = 0; r < cols - 1; r++) {
              const p1 = gridPts[r][c];
              const p2 = gridPts[r + 1][c];
              const w = (p1.well + p2.well) * 0.5;
              const red = Math.round(56 + w * 189);
              const green = Math.round(189 - w * 31);
              const blue = Math.round(248 - w * 200);
              ctx.strokeStyle = `rgba(${red}, ${green}, ${blue}, ${0.09 + w * 0.36})`;
              ctx.beginPath();
              ctx.moveTo(p1.x, p1.y);
              ctx.lineTo(p2.x, p2.y);
              ctx.stroke();
            }
          }
        } else {
          ctx.strokeStyle = 'rgba(100, 116, 139, 0.14)';
          ctx.lineWidth = 1;
          for (let i = 1; i <= 10; i++) {
            const r = i * 52;
            ctx.beginPath();
            for (let a = 0; a <= Math.PI * 2 + 0.06; a += 0.08) {
              const pos = projectPoint(r * Math.cos(a), r * Math.sin(a), 0, pitchRad, yawRad, zoom, cx, cy);
              if (a === 0) ctx.moveTo(pos.x, pos.y);
              else ctx.lineTo(pos.x, pos.y);
            }
            ctx.stroke();
          }
          ctx.strokeStyle = 'rgba(100, 116, 139, 0.06)';
          for (let i = 0; i < 12; i++) {
            const a = (i * Math.PI) / 6;
            const p0 = projectPoint(0, 0, 0, pitchRad, yawRad, zoom, cx, cy);
            const p1 = projectPoint(540 * Math.cos(a), 540 * Math.sin(a), 0, pitchRad, yawRad, zoom, cx, cy);
            ctx.beginPath();
            ctx.moveTo(p0.x, p0.y);
            ctx.lineTo(p1.x, p1.y);
            ctx.stroke();
          }
        }
      }

      // 6. Main Asteroid Belt & Kuiper Belt Particles
      if (curState.showAsteroidBelt) {
        const isRealistic = curState.orbitScale === 'realistic';
        const mbInner = isRealistic ? 2.15 * 140 : 168;
        const mbOuter = isRealistic ? 3.25 * 140 : 197;
        const kbInner = isRealistic ? 30.8 * 140 : 408;
        const kbOuter = isRealistic ? 46.0 * 140 : 478;

        for (const p of mainBeltRef.current) {
          const r = mbInner + (mbOuter - mbInner) * p.baseRadiusFrac;
          const pos = projectPoint(r * Math.cos(p.angle), r * Math.sin(p.angle), p.zOffset, pitchRad, yawRad, zoom, cx, cy);
          if (pos.x < -10 || pos.x > width + 10 || pos.y < -10 || pos.y > height + 10) continue;
          ctx.globalAlpha = p.alpha;
          ctx.fillStyle = p.color;
          ctx.fillRect(pos.x, pos.y, p.size * Math.min(1.5, Math.max(0.7, zoom * 0.7)), p.size * Math.min(1.5, Math.max(0.7, zoom * 0.7)));
        }

        for (const p of kuiperBeltRef.current) {
          const r = kbInner + (kbOuter - kbInner) * p.baseRadiusFrac;
          const pos = projectPoint(r * Math.cos(p.angle), r * Math.sin(p.angle), p.zOffset, pitchRad, yawRad, zoom, cx, cy);
          if (pos.x < -10 || pos.x > width + 10 || pos.y < -10 || pos.y > height + 10) continue;
          ctx.globalAlpha = p.alpha;
          ctx.fillStyle = p.color;
          ctx.fillRect(pos.x, pos.y, p.size * Math.min(1.4, Math.max(0.7, zoom * 0.65)), p.size * Math.min(1.4, Math.max(0.7, zoom * 0.65)));
        }
        ctx.globalAlpha = 1;
      }

      // 7. Build depth-sorted draw list
      const drawList: Array<{
        type: 'planet' | 'orbit' | 'star_center' | 'rings_back' | 'rings_front';
        body: CelestialBody;
        depth: number;
        screenPos: { x: number; y: number; depth: number };
        radius: number;
      }> = [];

      const sunBody = curBodies.find((b) => b.id === 'sun') || curBodies[0];
      let sunScreenPos = projectPoint(0, 0, 0, pitchRad, yawRad, zoom, cx, cy);

      if (curPhysics && physBodiesRef.current.length > 0) {
        const sunPhys = physBodiesRef.current.find((p) => p.id === 'sun' && !p.isDestroyed);
        if (sunPhys) {
          sunScreenPos = projectPoint(sunPhys.x, sunPhys.y, sunPhys.z, pitchRad, yawRad, zoom, cx, cy);
        }

        physBodiesRef.current.forEach((pBody) => {
          if (pBody.isDestroyed) return;
          const proj = projectPoint(pBody.x, pBody.y, pBody.z, pitchRad, yawRad, zoom, cx, cy);
          const matched: CelestialBody = curBodies.find((b) => b.id === pBody.id) || {
            id: pBody.id,
            name: pBody.name,
            englishName: pBody.englishName,
            type: pBody.type as CelestialBody['type'],
            mass: `${pBody.mass.toFixed(1)}× 地球`,
            massRatio: pBody.mass,
            diameter: Math.round(pBody.radius * 1200),
            diameterRatio: pBody.radius / 10,
            distFromSun: Math.hypot(pBody.x, pBody.y) / 140,
            distFromSunKm: '',
            orbitalPeriod: 0,
            orbitalPeriodText: '物理摄动轨道',
            rotationPeriod: pBody.rotationPeriod,
            rotationPeriodText: '',
            orbitalSpeed: Math.hypot(pBody.vx, pBody.vy),
            gravity: 1,
            gravityRatio: 1,
            temperature: '',
            moonsCount: 0,
            moonsList: [],
            tilt: 0,
            inclination: 0,
            orbitColor: 'rgba(248, 113, 113, 0.4)',
            bodyColor: pBody.color,
            glowColor: pBody.glowColor,
            description: '自定义发射的外来天体，受实时 N-Body 万有引力影响。',
            funFacts: [],
            atmosphere: [],
            structure: { core: '铁镍金属核', mantle: '硅酸盐岩层', crustOrAtmosphere: '高能熔融碎屑壳' },
          };

          // Render N-Body trails
          if (curState.showOrbits && pBody.trail.length > 1) {
            ctx.strokeStyle =
              pBody.id === curSelectedId
                ? 'rgba(56, 189, 248, 0.72)'
                : pBody.id === curHoveredId
                  ? 'rgba(255, 255, 255, 0.5)'
                  : pBody.id.startsWith('asteroid')
                    ? 'rgba(248, 113, 113, 0.52)'
                    : 'rgba(148, 163, 184, 0.25)';
            ctx.lineWidth = pBody.id === curSelectedId ? 1.7 : 1.0;
            ctx.beginPath();
            pBody.trail.forEach((pt, idx) => {
              const tp = projectPoint(pt.x, pt.y, pt.z, pitchRad, yawRad, zoom, cx, cy);
              if (idx === 0) ctx.moveTo(tp.x, tp.y);
              else ctx.lineTo(tp.x, tp.y);
            });
            ctx.stroke();
          }

          const drawRadius = Math.max(2, pBody.radius * Math.min(1.65, Math.max(0.65, zoom * 0.85)));
          if (pBody.id === 'sun') {
            drawList.push({ type: 'star_center', body: matched, depth: proj.depth, screenPos: proj, radius: drawRadius });
          } else {
            if (pBody.id === 'saturn' || pBody.id === 'uranus') {
              drawList.push({ type: 'rings_back', body: matched, depth: proj.depth + 0.1, screenPos: proj, radius: drawRadius });
              drawList.push({ type: 'rings_front', body: matched, depth: proj.depth - 0.1, screenPos: proj, radius: drawRadius });
            }
            drawList.push({ type: 'planet', body: matched, depth: proj.depth, screenPos: proj, radius: drawRadius });
          }
        });
      } else {
        const sunR = getPlanetRadius(sunBody, curState.sizeScale) * Math.min(1.45, Math.max(0.65, zoom * 0.85));
        drawList.push({ type: 'star_center', body: sunBody, depth: sunScreenPos.depth, screenPos: sunScreenPos, radius: sunR });

        curBodies.forEach((body) => {
          if (body.id === 'sun') return;
          const pos = getBodyWorldPos(body);
          const proj = projectPoint(pos.x, pos.y, pos.z, pitchRad, yawRad, zoom, cx, cy);
          const drawRadius =
            getPlanetRadius(body, curState.sizeScale) * Math.min(1.65, Math.max(0.65, zoom * 0.88));

          drawList.push({
            type: 'orbit',
            body,
            depth: body.id === curSelectedId ? 900 : 1200,
            screenPos: sunScreenPos,
            radius: drawRadius,
          });

          if (body.id === 'saturn' || body.id === 'uranus') {
            drawList.push({ type: 'rings_back', body, depth: proj.depth + 0.1, screenPos: proj, radius: drawRadius });
            drawList.push({ type: 'rings_front', body, depth: proj.depth - 0.1, screenPos: proj, radius: drawRadius });
          }
          drawList.push({ type: 'planet', body, depth: proj.depth, screenPos: proj, radius: drawRadius });
        });
      }

      drawList.sort((a, b) => b.depth - a.depth);

      // 8. Draw sorted elements
      for (const item of drawList) {
        const { x, y } = item.screenPos;
        const r = item.radius;

        if (item.type === 'orbit' && curState.showOrbits) {
          const orbitalRadius = getOrbitRadius(item.body, curState.orbitScale);
          const iRad = (item.body.inclination * Math.PI) / 180;
          const isSel = item.body.id === curSelectedId;
          const isHov = item.body.id === curHoveredId;

          ctx.strokeStyle = isSel
            ? 'rgba(56, 189, 248, 0.72)'
            : isHov
              ? 'rgba(241, 245, 249, 0.45)'
              : item.body.orbitColor;
          ctx.lineWidth = isSel ? 1.6 : 1.0;

          ctx.beginPath();
          const e = item.body.eccentricity || 0;
          const w = item.body.perihelionAngle || 0;
          for (let a = 0; a <= Math.PI * 2 + 0.05; a += 0.045) {
            const rad = e > 0 ? (orbitalRadius * (1 - e * e)) / (1 + e * Math.cos(a - w)) : orbitalRadius;
            const xp = rad * Math.cos(a);
            const yp = rad * Math.sin(a);
            const pt = projectPoint(xp, yp * Math.cos(iRad), yp * Math.sin(iRad), pitchRad, yawRad, zoom, cx, cy);
            if (a === 0) ctx.moveTo(pt.x, pt.y);
            else ctx.lineTo(pt.x, pt.y);
          }
          ctx.stroke();

          // Flat ecliptic reference ring for selected inclined body
          if (isSel && Math.abs(item.body.inclination) > 0.5) {
            ctx.setLineDash([3, 5]);
            ctx.strokeStyle = 'rgba(56, 189, 248, 0.22)';
            ctx.beginPath();
            for (let a = 0; a <= Math.PI * 2 + 0.1; a += 0.14) {
              const rad = e > 0 ? (orbitalRadius * (1 - e * e)) / (1 + e * Math.cos(a - w)) : orbitalRadius;
              const pt = projectPoint(rad * Math.cos(a), rad * Math.sin(a), 0, pitchRad, yawRad, zoom, cx, cy);
              if (a === 0) ctx.moveTo(pt.x, pt.y);
              else ctx.lineTo(pt.x, pt.y);
            }
            ctx.stroke();
            ctx.setLineDash([]);
          }
        } else if (item.type === 'star_center') {
          const glowPulse = r * (1.25 + 0.08 * Math.sin(time / 240));
          const corona = ctx.createRadialGradient(x, y, r * 0.35, x, y, glowPulse * 2.4);
          corona.addColorStop(0, 'rgba(251, 191, 36, 0.72)');
          corona.addColorStop(0.28, 'rgba(249, 115, 22, 0.32)');
          corona.addColorStop(0.65, 'rgba(220, 38, 38, 0.08)');
          corona.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = corona;
          ctx.beginPath();
          ctx.arc(x, y, glowPulse * 2.4, 0, Math.PI * 2);
          ctx.fill();

          const sunGrd = ctx.createRadialGradient(x - r * 0.22, y - r * 0.22, r * 0.08, x, y, r);
          sunGrd.addColorStop(0, '#FFFBEB');
          sunGrd.addColorStop(0.25, '#FDE047');
          sunGrd.addColorStop(0.68, '#F59E0B');
          sunGrd.addColorStop(1, '#B45309');
          ctx.fillStyle = sunGrd;
          ctx.beginPath();
          ctx.arc(x, y, r, 0, Math.PI * 2);
          ctx.fill();

          // Subtle rotating solar granulation spots
          ctx.save();
          ctx.beginPath();
          ctx.arc(x, y, r, 0, Math.PI * 2);
          ctx.clip();
          for (let g = 0; g < 6; g++) {
            const ga = spinPhaseRef.current * 0.15 + g * (Math.PI / 3);
            const gx = x + Math.cos(ga) * r * 0.55;
            const gy = y + Math.sin(ga * 0.7 + g) * r * 0.42;
            ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
            ctx.beginPath();
            ctx.arc(gx, gy, r * 0.14, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();

          if (curState.showLabels) {
            ctx.fillStyle = 'rgba(253, 224, 71, 0.9)';
            ctx.font = '600 11px system-ui, sans-serif';
            ctx.textAlign = 'left';
            ctx.fillText(item.body.name, x + r + 8, y + 4);
          }
        } else if (item.type === 'rings_back' || item.type === 'rings_front') {
          const isSaturn = item.body.id === 'saturn';
          const rOuter = r * (isSaturn ? 2.15 : 1.6);
          const tiltAngle = (item.body.tilt * Math.PI) / 180;
          const minor = Math.max(rOuter * 0.12, rOuter * Math.abs(Math.sin(pitchRad)));

          ctx.strokeStyle = isSaturn ? 'rgba(245, 208, 128, 0.52)' : 'rgba(103, 232, 249, 0.28)';
          ctx.lineWidth = r * (isSaturn ? 0.32 : 0.08);
          ctx.beginPath();
          ctx.ellipse(
            x,
            y,
            rOuter,
            minor,
            tiltAngle * 0.55,
            item.type === 'rings_back' ? Math.PI : 0,
            item.type === 'rings_back' ? Math.PI * 2 : Math.PI,
            false
          );
          ctx.stroke();

          if (isSaturn) {
            ctx.strokeStyle = 'rgba(120, 80, 32, 0.32)';
            ctx.lineWidth = r * 0.06;
            ctx.beginPath();
            ctx.ellipse(
              x,
              y,
              rOuter * 0.85,
              minor * 0.85,
              tiltAngle * 0.55,
              item.type === 'rings_back' ? Math.PI : 0,
              item.type === 'rings_back' ? Math.PI * 2 : Math.PI,
              false
            );
            ctx.stroke();
          }
        } else if (item.type === 'planet') {
          // Moons
          if (curState.showMoons && item.body.moonsCount > 0) {
            const count = item.body.moonsCount === 1 ? 1 : Math.min(3, item.body.moonsCount);
            ctx.fillStyle = 'rgba(226, 232, 240, 0.85)';
            for (let m = 0; m < count; m++) {
              const mAngle = (time / 900) * (1.1 + m * 0.35) + m * 2.1;
              const mDist = r * 1.55 + m * 4;
              ctx.beginPath();
              ctx.arc(x + mDist * Math.cos(mAngle), y + mDist * Math.sin(mAngle) * Math.max(0.25, Math.abs(Math.cos(pitchRad))), 1.35, 0, Math.PI * 2);
              ctx.fill();
            }
          }

          // Selected reticle
          if (item.body.id === curSelectedId) {
            const isFollow = item.body.id === curState.followTargetId;
            ctx.strokeStyle = isFollow ? '#38BDF8' : '#F59E0B';
            ctx.lineWidth = 1.25;
            ctx.setLineDash([3, 3]);
            ctx.beginPath();
            ctx.arc(x, y, r + 7, 0, Math.PI * 2);
            ctx.stroke();
            ctx.setLineDash([]);
          } else if (item.body.id === curHoveredId) {
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.arc(x, y, r + 5, 0, Math.PI * 2);
            ctx.stroke();
          }

          if (item.body.type === 'comet' || item.body.id.includes('comet')) {
            // Comet vector tails pointing away from Sun
            const dx = x - sunScreenPos.x;
            const dy = y - sunScreenPos.y;
            const dist = Math.hypot(dx, dy) || 1;
            const ux = dx / dist;
            const uy = dy / dist;
            const tailLen = Math.min(180, Math.max(42, 4800 / Math.max(30, dist)));

            const ionGrd = ctx.createLinearGradient(x, y, x + ux * tailLen, y + uy * tailLen);
            ionGrd.addColorStop(0, 'rgba(224, 242, 254, 0.95)');
            ionGrd.addColorStop(0.25, 'rgba(56, 189, 248, 0.55)');
            ionGrd.addColorStop(1, 'rgba(0, 0, 0, 0)');
            ctx.strokeStyle = ionGrd;
            ctx.lineWidth = Math.max(1.8, r * 0.42);
            ctx.beginPath();
            ctx.moveTo(x, y);
            ctx.lineTo(x + ux * tailLen, y + uy * tailLen);
            ctx.stroke();

            // Fluid particles
            ctx.save();
            ctx.globalCompositeOperation = 'screen';
            for (const p of cometParticlesRef.current) {
              if (p.id !== item.body.id) continue;
              const prog = p.age / p.maxAge;
              if (prog >= 1) continue;
              const pp = projectPoint(p.x, p.y, p.z, pitchRad, yawRad, zoom, cx, cy);
              ctx.fillStyle = `rgba(${p.colorRgb}, ${(1 - prog) * 0.55})`;
              ctx.beginPath();
              ctx.arc(pp.x, pp.y, Math.max(0.7, p.size * (p.type === 'dust' ? 1 + prog * 1.8 : 1 - prog * 0.25)), 0, Math.PI * 2);
              ctx.fill();
            }
            ctx.restore();

            // Comet nucleus
            const coma = ctx.createRadialGradient(x, y, r * 0.3, x, y, r * 2.2);
            coma.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
            coma.addColorStop(0.35, 'rgba(56, 189, 248, 0.5)');
            coma.addColorStop(1, 'rgba(0, 0, 0, 0)');
            ctx.fillStyle = coma;
            ctx.beginPath();
            ctx.arc(x, y, r * 2.2, 0, Math.PI * 2);
            ctx.fill();
          } else {
            // 1. Base sphere with Sun-facing highlight
            const angleToSun = Math.atan2(sunScreenPos.y - y, sunScreenPos.x - x);
            const lx = x + Math.cos(angleToSun) * r * 0.38;
            const ly = y + Math.sin(angleToSun) * r * 0.38;

            const colors = item.body.bodyColor;
            const baseGrd = ctx.createRadialGradient(lx, ly, r * 0.08, x, y, r);
            baseGrd.addColorStop(0, colors[0] || '#FFFFFF');
            baseGrd.addColorStop(0.58, colors[1] || '#94A3B8');
            baseGrd.addColorStop(1, colors[2] || '#0F172A');
            ctx.fillStyle = baseGrd;
            ctx.beginPath();
            ctx.arc(x, y, r, 0, Math.PI * 2);
            ctx.fill();

            // 2. Clipped planetary rotation texture + atmospheric bands + terminator shadow
            ctx.save();
            ctx.beginPath();
            ctx.arc(x, y, r, 0, Math.PI * 2);
            ctx.clip();

            const dir = item.body.rotationPeriod < 0 ? -1 : 1;
            const speedFactor = Math.max(0.25, Math.min(2.8, 24 / Math.max(6, Math.abs(item.body.rotationPeriod))));
            const rot = spinPhaseRef.current * dir * speedFactor;

            if (item.body.type === 'gas_giant') {
              const bands = item.body.id === 'jupiter' ? 6 : 4;
              for (let b = 0; b < bands; b++) {
                const by = y - r + ((b + 1) * r * 2) / (bands + 1);
                ctx.fillStyle = b % 2 === 0 ? 'rgba(255,255,255,0.16)' : 'rgba(15,23,42,0.16)';
                ctx.fillRect(x - r, by - r * 0.09, r * 2, r * 0.14);
              }
              if (item.body.id === 'jupiter') {
                const spotX = x + Math.sin(rot * 0.65) * r * 0.72;
                if (Math.cos(rot * 0.65) > -0.15) {
                  ctx.fillStyle = 'rgba(220, 38, 38, 0.72)';
                  ctx.beginPath();
                  ctx.ellipse(spotX, y + r * 0.25, r * 0.24, r * 0.13, 0, 0, Math.PI * 2);
                  ctx.fill();
                }
              }
            } else if (item.body.id === 'earth') {
              // Rotating stylized continents & polar ice caps
              ctx.fillStyle = 'rgba(34, 197, 94, 0.58)';
              for (let c = 0; c < 3; c++) {
                const ca = rot * 0.6 + c * 2.1;
                if (Math.cos(ca) > -0.25) {
                  ctx.beginPath();
                  ctx.ellipse(x + Math.sin(ca) * r * 0.75, y + (c - 1) * r * 0.34, r * 0.3, r * 0.18, 0.25, 0, Math.PI * 2);
                  ctx.fill();
                }
              }
              ctx.fillStyle = 'rgba(248, 250, 252, 0.72)';
              ctx.fillRect(x - r, y - r, r * 2, r * 0.22);
              ctx.fillRect(x - r, y + r * 0.8, r * 2, r * 0.22);
            } else if (item.body.id === 'mars') {
              ctx.fillStyle = 'rgba(127, 29, 29, 0.32)';
              const mx = x + Math.sin(rot * 0.55) * r * 0.72;
              if (Math.cos(rot * 0.55) > -0.2) {
                ctx.beginPath();
                ctx.ellipse(mx, y + r * 0.1, r * 0.28, r * 0.16, -0.2, 0, Math.PI * 2);
                ctx.fill();
              }
              ctx.fillStyle = 'rgba(255, 247, 237, 0.65)';
              ctx.fillRect(x - r, y - r, r * 2, r * 0.18);
            } else if (item.body.id === 'venus') {
              ctx.fillStyle = 'rgba(254, 243, 199, 0.22)';
              const vx = x + Math.sin(rot * 0.4) * r * 0.6;
              ctx.beginPath();
              ctx.ellipse(vx, y - r * 0.15, r * 0.65, r * 0.22, 0.2, 0, Math.PI * 2);
              ctx.fill();
            } else if (item.body.id === 'mercury') {
              ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
              for (let c = 0; c < 3; c++) {
                const ca = rot * 0.45 + c * 2.0;
                if (Math.cos(ca) > -0.1) {
                  ctx.beginPath();
                  ctx.arc(x + Math.sin(ca) * r * 0.65, y + (c - 1) * r * 0.3, r * 0.14, 0, Math.PI * 2);
                  ctx.fill();
                }
              }
            }

            // 3. Physically oriented day-night terminator shading (dark side away from Sun)
            const shadowX = x - Math.cos(angleToSun) * r * 0.95;
            const shadowY = y - Math.sin(angleToSun) * r * 0.95;
            const terminator = ctx.createRadialGradient(shadowX, shadowY, r * 0.15, x - Math.cos(angleToSun) * r * 0.25, y - Math.sin(angleToSun) * r * 0.25, r * 1.45);
            terminator.addColorStop(0, 'rgba(2, 6, 23, 0.84)');
            terminator.addColorStop(0.55, 'rgba(2, 6, 23, 0.42)');
            terminator.addColorStop(1, 'rgba(2, 6, 23, 0)');
            ctx.fillStyle = terminator;
            ctx.fillRect(x - r - 1, y - r - 1, r * 2 + 2, r * 2 + 2);

            ctx.restore();

            // Subtle atmospheric rim glow
            const atm = ctx.createRadialGradient(x, y, r * 0.86, x, y, r * 1.32);
            atm.addColorStop(0, item.body.glowColor);
            atm.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = atm;
            ctx.beginPath();
            ctx.arc(x, y, r * 1.32, 0, Math.PI * 2);
            ctx.fill();
          }

          if (curState.showLabels) {
            ctx.textAlign = 'center';
            ctx.fillStyle = item.body.id === curSelectedId ? '#38BDF8' : '#E2E8F0';
            ctx.font = item.body.id === curSelectedId ? '600 11px system-ui, sans-serif' : '500 10px system-ui, sans-serif';
            ctx.fillText(item.body.name, x, y - r - 8);
            if (item.body.id === curSelectedId || item.body.id === curHoveredId) {
              ctx.fillStyle = 'rgba(148, 163, 184, 0.85)';
              ctx.font = '10px ui-monospace, monospace';
              ctx.fillText(item.body.englishName, x, y - r - 20);
            }
          }
        }
      }

      // 9. Kinetic impact shockwaves
      const aliveImpacts: CollisionImpact[] = [];
      for (const imp of impactsRef.current) {
        const elapsed = time - imp.startTime;
        if (elapsed < imp.life * 1000) {
          aliveImpacts.push(imp);
          const proj = projectPoint(imp.x, imp.y, imp.z, pitchRad, yawRad, zoom, cx, cy);
          const prog = elapsed / (imp.life * 1000);
          const rad = prog * imp.maxRadius;
          const alpha = 1 - prog;

          ctx.strokeStyle = `rgba(251, 146, 60, ${alpha * 0.9})`;
          ctx.lineWidth = 3 * (1 - prog * 0.65);
          ctx.beginPath();
          ctx.arc(proj.x, proj.y, rad, 0, Math.PI * 2);
          ctx.stroke();

          ctx.strokeStyle = `rgba(248, 113, 113, ${alpha * 0.55})`;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(proj.x, proj.y, rad * 1.35, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
      impactsRef.current = aliveImpacts;

      // 10. Compass axes overlay
      drawCompass(ctx, width, height);

      animationFrameId = requestAnimationFrame(render);
    };

    animationFrameId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animationFrameId);
  }, []);

  return (
    <div
      ref={containerRef}
      id="orbits-canvas-container"
      className={`relative w-full h-full min-h-[480px] bg-[#04070d] overflow-hidden select-none ${
        isAsteroidPending ? 'cursor-crosshair' : 'cursor-grab active:cursor-grabbing'
      }`}
    >
      {/* Compact calibration legend overlay */}
      <div className="absolute top-3.5 left-3.5 z-10 bg-slate-950/80 backdrop-blur-md rounded-lg px-3 py-2 border border-slate-800/80 pointer-events-none text-[11px] text-slate-400 font-mono tabular-nums space-y-0.5">
        <div className="flex items-center justify-between gap-4">
          <span>轨道</span>
          <span className={state.orbitScale === 'realistic' ? 'text-cyan-400' : 'text-amber-300'}>
            {state.orbitScale === 'realistic' ? '真实 AU' : '示意对数'}
          </span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span>体积</span>
          <span className={state.sizeScale === 'realistic' ? 'text-cyan-400' : 'text-amber-300'}>
            {state.sizeScale === 'realistic' ? '真实等比' : '示意可读'}
          </span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span>视角</span>
          <span className="text-slate-200">
            {Math.round(hudCamera.pitch)}° / {Math.round(hudCamera.yaw)}° · {hudCamera.zoom.toFixed(1)}x
          </span>
        </div>
      </div>

      {/* Mode banner when pending asteroid launch or camera touring */}
      {(isAsteroidPending || state.isTouring || state.followTargetId) && (
        <div className="absolute bottom-3.5 left-1/2 -translate-x-1/2 z-10 bg-slate-950/90 backdrop-blur-md border border-slate-700/80 rounded-lg px-3.5 py-1.5 text-xs text-slate-200 whitespace-nowrap flex items-center gap-3 shadow-lg">
          {isAsteroidPending && (
            <span className="text-amber-300 font-medium">点击画布任意位置发射陨星（Esc 取消）</span>
          )}
          {!isAsteroidPending && state.isTouring && (
            <span className="text-cyan-300">太阳系自动漫游中 · 拖拽或按 Esc 退出</span>
          )}
          {!isAsteroidPending && !state.isTouring && state.followTargetId && (
            <>
              <span className="text-cyan-300">
                镜头追踪：{bodies.find((b) => b.id === state.followTargetId)?.name || state.followTargetId}
              </span>
              <button
                type="button"
                onClick={() => onChangeState({ followTargetId: null, isTouring: false })}
                className="text-slate-400 hover:text-white underline underline-offset-2 cursor-pointer"
              >
                解除
              </button>
            </>
          )}
        </div>
      )}

      <canvas
        ref={canvasRef}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseLeave}
        onWheel={handleWheel}
        onClick={handleClick}
        onDoubleClick={handleDoubleClick}
        className="block w-full h-full"
      />
    </div>
  );
}

export interface AtmosphereGas {
  name: string;
  percentage: string;
}

export interface CelestialBodyStructure {
  core: string;
  mantle: string;
  crustOrAtmosphere: string;
}

export interface CelestialBody {
  id: string;
  name: string;
  englishName: string;
  type: 'star' | 'terrestrial' | 'gas_giant' | 'dwarf' | 'comet';
  mass: string;          // e.g. "5.97 x 10^24 kg"
  massRatio: number;     // relative to Earth
  diameter: number;      // in km
  diameterRatio: number; // relative to Earth
  distFromSun: number;   // in AU
  distFromSunKm: string; // text e.g. "1.496 亿公里"
  orbitalPeriod: number; // in Earth days
  orbitalPeriodText: string; // text e.g. "365.25 天"
  rotationPeriod: number;// in hours (negative if retrograde)
  rotationPeriodText: string; // text e.g. "23.9 小时"
  orbitalSpeed: number;  // km/s
  gravity: number;       // m/s^2
  gravityRatio: number;  // relative to Earth
  temperature: string;   // text e.g. "-88°C 至 58°C"
  moonsCount: number;
  moonsList: string[];
  tilt: number;          // axial tilt in degrees
  inclination: number;   // orbital inclination in degrees (relative to ecliptic)
  orbitColor: string;    // CSS/Canvas color for orbit ring
  bodyColor: string[];   // Gradient stops for planet body rendering
  glowColor: string;     // Color of atmosphere glow
  description: string;
  funFacts: string[];
  atmosphere: AtmosphereGas[];
  structure: CelestialBodyStructure;
  eccentricity?: number;
  perihelionAngle?: number;      // radians (argument of perihelion)
  j2000MeanLongitudeDeg?: number; // J2000.0 mean longitude in degrees for ephemeris positioning
}

export interface SimulationState {
  isPlaying: boolean;
  timeScale: number;      // multiplier for animation speed
  orbitScale: 'schematic' | 'realistic'; // realistic AU vs schematic logarithmic distances
  sizeScale: 'schematic' | 'realistic';  // realistic relative sizes vs readable sizes
  showOrbits: boolean;
  showLabels: boolean;
  showGrid: boolean;
  showMoons: boolean;
  showAsteroidBelt: boolean; // Main asteroid belt + Kuiper belt particles
  showGravityWell: boolean;  // Deform ecliptic grid by gravitational potential
  zoom: number;
  pitch: number;          // perspective slant angle (0 = top-down, 90 = edge-on)
  yaw: number;            // perspective orbit rotation angle (0 - 360)
  autoRotate: boolean;    // auto spin camera yaw
  followTargetId: string | null; // smooth camera tracking target
  isTouring: boolean;     // auto flyby tour through solar system
  simEpochDays: number;   // days since J2000.0 (2000-01-01 12:00 UTC)
}

export interface TeachingLesson {
  id: string;
  title: string;
  icon: string;
  description: string;
  setup: {
    pitch: number;
    yaw: number;
    zoom: number;
    orbitScale: 'schematic' | 'realistic';
    sizeScale: 'schematic' | 'realistic';
    timeScale: number;
    selectedId: string;
    showGrid: boolean;
    showAsteroidBelt?: boolean;
    showGravityWell?: boolean;
    followTargetId?: string | null;
  };
  explanationPoints: string[];
}

export interface HistoricalEvent {
  id: string;
  label: string;
  dateStr: string; // YYYY-MM-DD
  summary: string;
  pitch: number;
  yaw: number;
  zoom: number;
}

export type ToastType = 'success' | 'info' | 'warning' | 'error';

export interface ToastMessage {
  id: string;
  type: ToastType;
  text: string;
}

export interface AsteroidConfig {
  speed: number;
  mass: number;
}

/** Convert a UTC YYYY-MM-DD string to days since J2000.0 (2000-01-01T12:00:00Z) */
export function dateToJ2000Days(dateStr: string): number {
  const j2000Ms = Date.UTC(2000, 0, 1, 12, 0, 0);
  const parts = dateStr.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) {
    return (Date.now() - j2000Ms) / 86400000;
  }
  const targetMs = Date.UTC(parts[0], parts[1] - 1, parts[2], 12, 0, 0);
  return (targetMs - j2000Ms) / 86400000;
}

/** Convert days since J2000.0 back to YYYY-MM-DD */
export function j2000DaysToDateStr(days: number): string {
  const j2000Ms = Date.UTC(2000, 0, 1, 12, 0, 0);
  const d = new Date(j2000Ms + days * 86400000);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

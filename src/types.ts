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
  perihelionAngle?: number;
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
  zoom: number;
  pitch: number;          // perspective slant angle (0 = top-down, 90 = edge-on)
  yaw: number;            // perspective orbit rotation angle (0 - 360)
  autoRotate: boolean;    // auto spin camera yaw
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
  };
  explanationPoints: string[];
}

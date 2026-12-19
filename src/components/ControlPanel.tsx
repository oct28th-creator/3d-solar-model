import { SimulationState, CelestialBody } from '../types';
import { 
  Play, 
  Pause, 
  Settings2, 
  Eye, 
  Grid,
  Maximize2,
  ListFilter,
  EyeOff,
  Compass,
  ChevronsRight,
  Sun
} from 'lucide-react';
import { CELESTIAL_BODIES } from '../data/planets';

interface ControlPanelProps {
  state: SimulationState;
  onChangeState: (updater: Partial<SimulationState> | ((prev: SimulationState) => Partial<SimulationState>)) => void;
  selectedId: string;
  onSelect: (id: string) => void;
}

export default function ControlPanel({
  state,
  onChangeState,
  selectedId,
  onSelect,
}: ControlPanelProps) {
  
  const selectedBody = CELESTIAL_BODIES.find((b) => b.id === selectedId);

  const togglePlay = () => {
    onChangeState((prev) => ({ isPlaying: !prev.isPlaying }));
  };

  const handleTimeScaleChange = (val: number) => {
    onChangeState({ timeScale: val });
  };

  const resetCamera = () => {
    onChangeState({
      pitch: 45,
      yaw: 135,
      zoom: 1.0,
      autoRotate: false
    });
  };

  return (
    <div className="bg-gray-900 border border-gray-800 rounded-2xl p-4 shadow-xl space-y-4 font-sans">
      
      {/* 1. Header with Simulator Controls name */}
      <div className="flex items-center justify-between border-b border-gray-800 pb-3">
        <div className="flex items-center gap-2">
          <Settings2 className="w-4 h-4 text-cyan-400" />
          <h3 className="text-sm font-bold text-white uppercase tracking-wider">星系控制台 (Control Deck)</h3>
        </div>
        <button 
          onClick={resetCamera}
          className="text-[10px] text-gray-400 hover:text-white px-2 py-0.5 rounded border border-gray-800 hover:border-gray-700 bg-gray-950/80 transition"
        >
          重置视角 (Reset View)
        </button>
      </div>

      {/* 2. Simulation Playhead and Time Velocity controls */}
      <div className="space-y-2.5">
        <label className="text-[11px] text-gray-400 font-medium flex items-center gap-1.5 justify-between">
          <span>时间推进速度 (Orbit Speed)</span>
          <span className="font-mono text-cyan-400 text-xs font-bold">{state.timeScale.toFixed(1)}x</span>
        </label>
        
        <div className="flex items-center gap-3">
          <button
            onClick={togglePlay}
            className={`cursor-pointer w-9 h-9 flex items-center justify-center rounded-lg transition-transform hover:scale-105 active:scale-95 ${
              state.isPlaying 
                ? 'bg-amber-500 hover:bg-amber-600 text-black shadow-lg shadow-amber-500/20' 
                : 'bg-emerald-500 hover:bg-emerald-600 text-white shadow-lg shadow-emerald-500/20'
            }`}
          >
            {state.isPlaying ? <Pause className="w-4 h-4 fill-current text-current" /> : <Play className="w-4 h-4 fill-current text-current ml-0.5" />}
          </button>

          <input
            type="range"
            min="0.1"
            max="12"
            step="0.1"
            value={state.timeScale}
            onChange={(e) => handleTimeScaleChange(parseFloat(e.target.value))}
            className="flex-1 accent-cyan-400 h-1.5 bg-gray-850 rounded-lg appearance-none cursor-pointer"
          />
        </div>

        {/* Speed presets snap shortcuts */}
        <div className="grid grid-cols-4 gap-1.5">
          {[0.2, 1.0, 3.0, 8.0].map((speed) => (
            <button
              key={speed}
              onClick={() => handleTimeScaleChange(speed)}
              className={`py-1 rounded text-[10px] font-mono border transition ${
                state.timeScale === speed 
                  ? 'bg-cyan-950/40 text-cyan-400 border-cyan-800' 
                  : 'bg-gray-950/40 text-gray-400 border-gray-850 hover:bg-gray-800/60'
              }`}
            >
              {speed === 0.2 ? '极慢' : speed === 1.0 ? '常规' : speed === 3.0 ? '加速' : '极速'} ({speed}x)
            </button>
          ))}
        </div>
      </div>

      {/* 3. Distance and Spheres Scale Toggles */}
      <div className="space-y-2.5 border-t border-gray-800 pt-3">
        <h4 className="text-[11px] text-gray-400 font-bold tracking-wide">轨道与星体缩放模式 (Space Scaling)</h4>
        
        <div className="space-y-2">
          {/* Orbit distance scale button selection */}
          <div className="space-y-1">
            <span className="text-[10px] text-gray-500">轨道半径分布：</span>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                onClick={() => onChangeState({ orbitScale: 'schematic' })}
                className={`py-1.5 rounded-lg text-[10px] font-medium border transition duration-150 ${
                  state.orbitScale === 'schematic'
                    ? 'bg-cyan-950/40 text-cyan-400 border-cyan-800'
                    : 'bg-gray-950/40 text-gray-450 border-gray-850 hover:bg-gray-850/60 hover:text-white'
                }`}
              >
                示意分布 (易观测)
              </button>
              <button
                onClick={() => onChangeState({ orbitScale: 'realistic' })}
                className={`py-1.5 rounded-lg text-[10px] font-medium border transition duration-150 ${
                  state.orbitScale === 'realistic'
                    ? 'bg-cyan-950/40 text-cyan-400 border-cyan-800'
                    : 'bg-gray-950/40 text-gray-450 border-gray-850 hover:bg-gray-850/60 hover:text-white'
                }`}
              >
                真实分布 (天文AU)
              </button>
            </div>
          </div>

          {/* Planet sizing scale button selection */}
          <div className="space-y-1">
            <span className="text-[10px] text-gray-500">星体体积对比：</span>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                onClick={() => onChangeState({ sizeScale: 'schematic' })}
                className={`py-1.5 rounded-lg text-[10px] font-medium border transition duration-150 ${
                  state.sizeScale === 'schematic'
                    ? 'bg-cyan-950/40 text-cyan-400 border-cyan-800'
                    : 'bg-gray-950/40 text-gray-450 border-gray-850 hover:bg-gray-850/60 hover:text-white'
                }`}
              >
                示意对等 (看清构造)
              </button>
              <button
                onClick={() => onChangeState({ sizeScale: 'realistic' })}
                className={`py-1.5 rounded-lg text-[10px] font-medium border transition duration-150 ${
                  state.sizeScale === 'realistic'
                    ? 'bg-cyan-950/40 text-cyan-400 border-cyan-800'
                    : 'bg-gray-950/40 text-gray-450 border-gray-850 hover:bg-gray-850/60 hover:text-white'
                }`}
              >
                等比大小 (感知渺小)
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 4. Display Toggles options */}
      <div className="space-y-2 border-t border-gray-800 pt-3">
        <h4 className="text-[11px] text-gray-400 font-bold tracking-wide">视觉辅助标线 (Layers Visibility)</h4>
        
        <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-xs text-gray-300">
          {/* Show Orbits */}
          <label className="flex items-center gap-1.5 cursor-pointer hover:text-white">
            <input
              type="checkbox"
              checked={state.showOrbits}
              onChange={(e) => onChangeState({ showOrbits: e.target.checked })}
              className="rounded bg-gray-950 border-gray-800 text-cyan-500 focus:ring-0 w-3.5 h-3.5 accent-cyan-400"
            />
            <span>运行轨道轨迹</span>
          </label>

          {/* Show Labels */}
          <label className="flex items-center gap-1.5 cursor-pointer hover:text-white">
            <input
              type="checkbox"
              checked={state.showLabels}
              onChange={(e) => onChangeState({ showLabels: e.target.checked })}
              className="rounded bg-gray-950 border-gray-800 text-cyan-500 focus:ring-0 w-3.5 h-3.5 accent-cyan-400"
            />
            <span>星体名称标签</span>
          </label>

          {/* Show Moons */}
          <label className="flex items-center gap-1.5 cursor-pointer hover:text-white">
            <input
              type="checkbox"
              checked={state.showMoons}
              onChange={(e) => onChangeState({ showMoons: e.target.checked })}
              className="rounded bg-gray-950 border-gray-800 text-cyan-500 focus:ring-0 w-3.5 h-3.5 accent-cyan-400"
            />
            <span>月球与卫星</span>
          </label>

          {/* Show Grid */}
          <label className="flex items-center gap-1.5 cursor-pointer hover:text-white">
            <input
              type="checkbox"
              checked={state.showGrid}
              onChange={(e) => onChangeState({ showGrid: e.target.checked })}
              className="rounded bg-gray-950 border-gray-800 text-cyan-500 focus:ring-0 w-3.5 h-3.5 accent-cyan-400"
            />
            <span>黄道平面网格</span>
          </label>

          {/* Auto Rotate Camera */}
          <label className="flex items-center gap-1.5 cursor-pointer hover:text-white col-span-2 mt-1 border-t border-gray-800/40 pt-1.5">
            <input
              type="checkbox"
              checked={state.autoRotate}
              onChange={(e) => onChangeState({ autoRotate: e.target.checked })}
              className="rounded bg-gray-950 border-gray-800 text-cyan-500 focus:ring-0 w-3.5 h-3.5 accent-cyan-400"
            />
            <span className="text-[11px] font-medium text-amber-300">自动旋转行星视角 (Space Spinner)</span>
          </label>
        </div>
      </div>

      {/* 5. Classroom quick focus dropdown planetary search */}
      <div className="space-y-1.5 border-t border-gray-800 pt-3">
        <label className="text-[11px] text-gray-400 font-bold flex items-center gap-1.5">
          <ListFilter className="w-3.5 h-3.5 text-orange-400" />
          <span>微课定位：快速锁定星体 (Instant Focus)</span>
        </label>
        <div className="relative">
          <select
            value={selectedId}
            onChange={(e) => onSelect(e.target.value)}
            className="w-full bg-gray-950 border border-gray-800 rounded-lg pl-3 pr-8 py-2 text-xs text-white font-medium focus:ring-1 focus:ring-cyan-500 focus:outline-none appearance-none cursor-pointer"
          >
            {CELESTIAL_BODIES.map((body) => (
              <option key={body.id} value={body.id} className="bg-gray-900 text-white">
                {body.name} ({body.englishName}) - {body.type === 'star' ? '恒星' : body.type === 'dwarf' ? '矮行星' : '大行星'}
              </option>
            ))}
          </select>
          <div className="absolute top-1/2 right-3 -translate-y-1/2 pointer-events-none text-gray-500 text-[10px]">
            ▼
          </div>
        </div>
      </div>
    </div>
  );
}

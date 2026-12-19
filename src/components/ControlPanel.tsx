import {
  Play,
  Pause,
  Settings2,
  ListFilter,
  CalendarClock,
  Navigation,
  Route,
  RotateCcw,
} from 'lucide-react';
import {
  CelestialBody,
  HistoricalEvent,
  SimulationState,
  dateToJ2000Days,
  j2000DaysToDateStr,
} from '../types';
import { HISTORICAL_EVENTS } from '../data/planets';

interface ControlPanelProps {
  state: SimulationState;
  bodies: CelestialBody[];
  onChangeState: (updater: Partial<SimulationState> | ((prev: SimulationState) => Partial<SimulationState>)) => void;
  selectedId: string;
  onSelect: (id: string) => void;
  onJumpToDate: (epochDays: number, label?: string, camera?: { pitch: number; yaw: number; zoom: number }) => void;
  onResetCamera: () => void;
  onToggleTour: () => void;
  onToggleFollow: (id: string) => void;
  physicsMode: boolean;
}

export default function ControlPanel({
  state,
  bodies,
  onChangeState,
  selectedId,
  onSelect,
  onJumpToDate,
  onResetCamera,
  onToggleTour,
  onToggleFollow,
  physicsMode,
}: ControlPanelProps) {
  const currentDateStr = j2000DaysToDateStr(state.simEpochDays);
  const isFollowingSelected = state.followTargetId === selectedId;

  const handleEventClick = (evt: HistoricalEvent) => {
    const days = dateToJ2000Days(evt.dateStr);
    onJumpToDate(days, `${evt.label}（${evt.dateStr}）`, {
      pitch: evt.pitch,
      yaw: evt.yaw,
      zoom: evt.zoom,
    });
  };

  return (
    <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 shadow-xl space-y-4 font-sans text-xs">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-800 pb-3">
        <div className="flex items-center gap-2">
          <Settings2 className="w-4 h-4 text-cyan-400" />
          <h3 className="text-sm font-semibold text-white tracking-wide">星系控制台</h3>
        </div>
        <button
          type="button"
          onClick={onResetCamera}
          className="text-[11px] text-slate-300 hover:text-white px-2.5 py-1 rounded-md border border-slate-700/80 hover:border-slate-600 bg-slate-950/70 transition cursor-pointer flex items-center gap-1 whitespace-nowrap"
        >
          <RotateCcw className="w-3 h-3" />
          重置视角
        </button>
      </div>

      {/* Playback & Time Velocity */}
      <div className="space-y-2.5">
        <div className="text-[11px] text-slate-400 flex items-center justify-between">
          <span>模拟推进速度</span>
          <span className="font-mono tabular-nums text-cyan-400 font-semibold">{state.timeScale.toFixed(1)}x</span>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => onChangeState((prev) => ({ isPlaying: !prev.isPlaying }))}
            aria-label={state.isPlaying ? '暂停模拟' : '继续模拟'}
            className={`cursor-pointer w-9 h-9 flex items-center justify-center rounded-lg transition active:scale-95 shrink-0 ${
              state.isPlaying
                ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
            }`}
          >
            {state.isPlaying ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current ml-0.5" />}
          </button>

          <input
            type="range"
            min="0.1"
            max="12"
            step="0.1"
            value={state.timeScale}
            onChange={(e) => onChangeState({ timeScale: parseFloat(e.target.value) })}
            className="flex-1 accent-cyan-400 h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer"
          />
        </div>

        <div className="grid grid-cols-4 gap-1.5">
          {[
            { speed: 0.2, label: '极慢' },
            { speed: 1.0, label: '常规' },
            { speed: 3.0, label: '加速' },
            { speed: 8.0, label: '极速' },
          ].map((item) => (
            <button
              key={item.speed}
              type="button"
              onClick={() => onChangeState({ timeScale: item.speed })}
              className={`py-1.5 rounded-md text-[10px] font-mono tabular-nums border transition cursor-pointer whitespace-nowrap ${
                Math.abs(state.timeScale - item.speed) < 0.05
                  ? 'bg-cyan-950/60 text-cyan-300 border-cyan-700/70'
                  : 'bg-slate-950/60 text-slate-400 border-slate-800 hover:bg-slate-800 hover:text-slate-200'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* Historical Date Fast-Forward & Planetary Alignment */}
      <div className="space-y-2.5 border-t border-slate-800 pt-3">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold text-slate-300 flex items-center gap-1.5">
            <CalendarClock className="w-3.5 h-3.5 text-cyan-400" />
            历史天象与日期定位
          </span>
          {physicsMode && <span className="text-[10px] text-amber-400">跳转将重置物理</span>}
        </div>

        <div className="flex items-center gap-2">
          <input
            type="date"
            min="1900-01-01"
            max="2150-12-31"
            value={currentDateStr}
            onChange={(e) => {
              if (!e.target.value) return;
              onJumpToDate(dateToJ2000Days(e.target.value), `跳转至 ${e.target.value} 星历`);
            }}
            className="flex-1 bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-[11px] font-mono tabular-nums text-slate-200 focus:outline-none focus:border-cyan-500/70"
          />
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          {HISTORICAL_EVENTS.map((evt) => (
            <button
              key={evt.id}
              type="button"
              onClick={() => handleEventClick(evt)}
              title={evt.summary}
              className="py-1.5 px-2 rounded-md text-[10px] text-left bg-slate-950/70 border border-slate-800 text-slate-300 hover:text-cyan-300 hover:border-cyan-800/70 transition cursor-pointer truncate"
            >
              {evt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Space Scaling */}
      <div className="space-y-2.5 border-t border-slate-800 pt-3">
        <h4 className="text-[11px] text-slate-300 font-semibold">轨道与星体比例</h4>
        <div className="space-y-2">
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => onChangeState({ orbitScale: 'schematic' })}
              className={`py-1.5 rounded-lg text-[11px] border transition cursor-pointer whitespace-nowrap ${
                state.orbitScale === 'schematic'
                  ? 'bg-cyan-950/60 text-cyan-300 border-cyan-700/70'
                  : 'bg-slate-950/60 text-slate-400 border-slate-800 hover:bg-slate-800 hover:text-white'
              }`}
            >
              示意轨道间距
            </button>
            <button
              type="button"
              onClick={() => onChangeState({ orbitScale: 'realistic' })}
              className={`py-1.5 rounded-lg text-[11px] border transition cursor-pointer whitespace-nowrap ${
                state.orbitScale === 'realistic'
                  ? 'bg-cyan-950/60 text-cyan-300 border-cyan-700/70'
                  : 'bg-slate-950/60 text-slate-400 border-slate-800 hover:bg-slate-800 hover:text-white'
              }`}
            >
              真实天文 AU
            </button>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => onChangeState({ sizeScale: 'schematic' })}
              className={`py-1.5 rounded-lg text-[11px] border transition cursor-pointer whitespace-nowrap ${
                state.sizeScale === 'schematic'
                  ? 'bg-cyan-950/60 text-cyan-300 border-cyan-700/70'
                  : 'bg-slate-950/60 text-slate-400 border-slate-800 hover:bg-slate-800 hover:text-white'
              }`}
            >
              示意清晰体积
            </button>
            <button
              type="button"
              onClick={() => onChangeState({ sizeScale: 'realistic' })}
              className={`py-1.5 rounded-lg text-[11px] border transition cursor-pointer whitespace-nowrap ${
                state.sizeScale === 'realistic'
                  ? 'bg-cyan-950/60 text-cyan-300 border-cyan-700/70'
                  : 'bg-slate-950/60 text-slate-400 border-slate-800 hover:bg-slate-800 hover:text-white'
              }`}
            >
              真实等比大小
            </button>
          </div>
        </div>
      </div>

      {/* Visual Layers */}
      <div className="space-y-2 border-t border-slate-800 pt-3">
        <h4 className="text-[11px] text-slate-300 font-semibold">视觉图层</h4>
        <div className="grid grid-cols-2 gap-x-3 gap-y-2 text-[11px] text-slate-300">
          {[
            { key: 'showOrbits' as const, label: '轨道轨迹' },
            { key: 'showLabels' as const, label: '星体标签' },
            { key: 'showMoons' as const, label: '月球与卫星' },
            { key: 'showGrid' as const, label: '黄道平面网格' },
            { key: 'showAsteroidBelt' as const, label: '小行星/柯伊伯带' },
            { key: 'showGravityWell' as const, label: '引力阱网格变形' },
          ].map((item) => (
            <label key={item.key} className="flex items-center gap-1.5 cursor-pointer hover:text-white select-none">
              <input
                type="checkbox"
                checked={state[item.key]}
                onChange={(e) => onChangeState({ [item.key]: e.target.checked })}
                className="rounded bg-slate-950 border-slate-700 w-3.5 h-3.5 accent-cyan-400"
              />
              <span className="truncate">{item.label}</span>
            </label>
          ))}
          <label className="flex items-center gap-1.5 cursor-pointer hover:text-white select-none col-span-2 pt-1 border-t border-slate-800/70">
            <input
              type="checkbox"
              checked={state.autoRotate}
              onChange={(e) => onChangeState({ autoRotate: e.target.checked })}
              className="rounded bg-slate-950 border-slate-700 w-3.5 h-3.5 accent-amber-400"
            />
            <span className="text-amber-300">自动缓慢旋转视角</span>
          </label>
        </div>
      </div>

      {/* Instant Focus & Camera Flyby Tour */}
      <div className="space-y-2 border-t border-slate-800 pt-3">
        <label className="text-[11px] text-slate-300 font-semibold flex items-center gap-1.5">
          <ListFilter className="w-3.5 h-3.5 text-cyan-400" />
          <span>快速定位与镜头漫游</span>
        </label>

        <div className="relative">
          <select
            value={selectedId}
            onChange={(e) => onSelect(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-3 pr-8 py-2 text-[11px] text-white focus:ring-1 focus:ring-cyan-500 focus:outline-none appearance-none cursor-pointer"
          >
            {bodies.map((body) => (
              <option key={body.id} value={body.id} className="bg-slate-900 text-white">
                {body.name} ({body.englishName}) ·{' '}
                {body.type === 'star'
                  ? '恒星'
                  : body.type === 'dwarf'
                    ? '矮行星'
                    : body.type === 'comet'
                      ? '彗星'
                      : '行星'}
              </option>
            ))}
          </select>
          <div className="absolute top-1/2 right-3 -translate-y-1/2 pointer-events-none text-slate-500 text-[10px]">
            ▼
          </div>
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={() => onToggleFollow(selectedId)}
            className={`py-1.5 px-2.5 rounded-lg text-[11px] font-medium border transition cursor-pointer flex items-center justify-center gap-1.5 whitespace-nowrap ${
              isFollowingSelected
                ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/50'
                : 'bg-slate-950/70 text-slate-300 border-slate-800 hover:border-slate-700 hover:text-white'
            }`}
          >
            <Navigation className="w-3.5 h-3.5" />
            {isFollowingSelected ? '取消追踪' : '追踪当前星体'}
          </button>

          <button
            type="button"
            onClick={onToggleTour}
            className={`py-1.5 px-2.5 rounded-lg text-[11px] font-medium border transition cursor-pointer flex items-center justify-center gap-1.5 whitespace-nowrap ${
              state.isTouring
                ? 'bg-amber-500/20 text-amber-300 border-amber-500/50'
                : 'bg-slate-950/70 text-slate-300 border-slate-800 hover:border-slate-700 hover:text-white'
            }`}
          >
            <Route className="w-3.5 h-3.5" />
            {state.isTouring ? '停止漫游' : '太阳系漫游'}
          </button>
        </div>
      </div>
    </div>
  );
}

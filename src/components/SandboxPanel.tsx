import { useState } from 'react';
import { CelestialBody, SimulationState } from '../types';
import { 
  Sliders, 
  Database, 
  Sparkles, 
  RefreshCw, 
  Flame, 
  Zap, 
  TrendingUp, 
  ShieldAlert, 
  Trash2,
  Download,
  Upload
} from 'lucide-react';

interface SandboxPanelProps {
  bodies: CelestialBody[];
  onChangeBodies: (newBodies: CelestialBody[]) => void;
  selectedId: string;
  onSelectBody: (id: string) => void;
  physicsMode: boolean;
  onTogglePhysics: (active: boolean) => void;
  onLaunchAsteroid: () => void;
  isAsteroidPending: boolean;
  onChaosTrigger: () => void;
  onLaunchComet: (targetId: string, orbitType: 'periodic' | 'crash') => void;
  eventLogs: string[];
  onClearLogs: () => void;
  onResetDefaults: () => void;
}

export default function SandboxPanel({
  bodies,
  onChangeBodies,
  selectedId,
  onSelectBody,
  physicsMode,
  onTogglePhysics,
  onLaunchAsteroid,
  isAsteroidPending,
  onChaosTrigger,
  onLaunchComet,
  eventLogs,
  onClearLogs,
  onResetDefaults,
}: SandboxPanelProps) {
  const [selectedSlot, setSelectedSlot] = useState<string>('slot1');
  const [asteroidSpeed, setAsteroidSpeed] = useState<number>(180);
  const [asteroidMass, setAsteroidMass] = useState<number>(5.0); // earth masses relative multiplier
  const [cometTarget, setCometTarget] = useState<string>('earth');
  const [cometOrbitType, setCometOrbitType] = useState<'periodic' | 'crash'>('crash');

  const selectedBody = bodies.find((b) => b.id === selectedId) || bodies[0];

  // Config saver / loader
  const handleSaveConfig = () => {
    try {
      const dataStr = JSON.stringify(bodies);
      localStorage.setItem(`custom_solar_system_${selectedSlot}`, dataStr);
      alert(`星系配置已保存至 ${selectedSlot === 'slot1' ? '存档槽 1' : selectedSlot === 'slot2' ? '存档槽 2' : '存档槽 3'}！`);
    } catch (e) {
      console.error(e);
      alert('保存配置出错。');
    }
  };

  const handleLoadConfig = () => {
    try {
      const saved = localStorage.getItem(`custom_solar_system_${selectedSlot}`);
      if (!saved) {
        alert(`存档槽 ${selectedSlot === 'slot1' ? '1' : selectedSlot === 'slot2' ? '2' : '3'} 中暂无保存的配置！`);
        return;
      }
      const parsed: CelestialBody[] = JSON.parse(saved);
      onChangeBodies(parsed);
      alert('星系自定义配置加载成功！模型已实时渲染。');
    } catch (e) {
      console.error(e);
      alert('加载配置格式不匹配或出错。');
    }
  };

  // Updaters for selected body
  const updateBodyParam = (key: keyof CelestialBody, value: any) => {
    const updated = bodies.map((b) => {
      if (b.id === selectedBody.id) {
        return { 
          ...b, 
          [key]: value,
          // If updating orbit radius or speed, recalculate display tags for consistency
          ...(key === 'distFromSun' ? { distFromSunKm: `${(value * 1.496).toFixed(3)} 亿公里` } : {}),
          ...(key === 'orbitalPeriod' ? { orbitalPeriodText: `${value.toFixed(1)} 天` } : {}),
          ...(key === 'rotationPeriod' ? { rotationPeriodText: `${value.toFixed(1)} 小时` } : {}),
        };
      }
      return b;
    });
    onChangeBodies(updated);
  };

  return (
    <div className="bg-[#0a0d14]/90 border border-slate-800/80 rounded-2xl p-4 shadow-xl space-y-4 font-sans text-slate-200">
      
      {/* 1. SECTION: Interactive Sandbox Headers */}
      <div className="flex items-center justify-between border-b border-slate-800/60 pb-3">
        <div className="flex items-center gap-2">
          <Sliders className="w-4 h-4 text-blue-400" />
          <h3 className="text-sm font-bold text-white uppercase tracking-wider">物理微调 / 撞击沙盒</h3>
        </div>
        <button 
          onClick={onResetDefaults}
          className="text-[10px] text-slate-400 hover:text-white px-2 py-0.5 rounded border border-slate-800 hover:border-slate-700 bg-slate-950/80 transition cursor-pointer flex items-center gap-1"
        >
          <RefreshCw className="w-2.5 h-2.5" />
          重置星体 (Default)
        </button>
      </div>

      {/* 2. SECTION: Active Dynamic Gravity Mode */}
      <div className="bg-slate-950/60 border border-slate-800/50 p-3 rounded-xl space-y-2.5">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-xs font-bold text-white flex items-center gap-1">
              <Zap className={`w-3.5 h-3.5 ${physicsMode ? 'text-amber-400 animate-bounce' : 'text-slate-400'}`} />
              <span>N-Body 物理引力计算模式</span>
            </div>
            <p className="text-[9px] text-slate-500 mt-0.5">
              开/关：万有引力轨迹拉扯，支持星体偏移及碰撞融合
            </p>
          </div>
          <button
            onClick={() => onTogglePhysics(!physicsMode)}
            className={`text-xs px-3 py-1.5 rounded-lg font-bold tracking-wide transition cursor-pointer ${
              physicsMode 
                ? 'bg-amber-500 hover:bg-amber-400 text-black shadow-[0_0_12px_rgba(245,158,11,0.3)]' 
                : 'bg-slate-800 hover:bg-slate-700 text-slate-300'
            }`}
          >
            {physicsMode ? '运行中 (ON)' : '已关闭 (OFF)'}
          </button>
        </div>

        {/* Asteroid and Chaos launchers */}
        {physicsMode && (
          <div className="grid grid-cols-2 gap-2 pt-1 border-t border-slate-800/40">
            <button
              onClick={onLaunchAsteroid}
              className={`w-full py-1.5 px-2 rounded-lg text-[11px] font-bold cursor-pointer transition flex items-center justify-center gap-1.5 ${
                isAsteroidPending
                  ? 'bg-red-500/20 text-red-400 border border-red-500/50 animate-pulse'
                  : 'bg-blue-600/25 hover:bg-blue-600/40 text-blue-400 border border-blue-800/50'
              }`}
            >
              <Flame className="w-3.5 h-3.5" />
              {isAsteroidPending ? '待点击画布发射...' : '发射灭世陨星'}
            </button>
            <button
              onClick={onChaosTrigger}
              className="w-full py-1.5 px-2 bg-red-650/40 hover:bg-red-650/60 text-red-300 border border-red-900/50 rounded-lg text-[11px] font-bold cursor-pointer transition flex items-center justify-center gap-1.5"
            >
              <ShieldAlert className="w-3.5 h-3.5" />
              一键轨道崩塌
            </button>
          </div>
        )}
      </div>

      {/* 2.5 SECTION: Comet Launcher & Impact Simulator */}
      <div className="bg-slate-950/60 border border-slate-800/50 p-3 rounded-xl space-y-3">
        <div className="text-xs font-bold text-white flex items-center gap-1.5 border-b border-slate-900 pb-2">
          <span className="text-cyan-400 animate-pulse text-sm">☄️</span>
          <span>彗星轨道注入与引力撞击模拟器</span>
        </div>
        
        <div className="grid grid-cols-2 gap-2 text-[11px]">
          <div className="space-y-1">
            <span className="text-slate-400 block">选择撞击目标 (Target)：</span>
            <select
              value={cometTarget}
              onChange={(e) => setCometTarget(e.target.value)}
              className="w-full bg-slate-900 border border-slate-800 text-white rounded px-2 py-1 scrollbar-thin outline-none text-[11px]"
            >
              <option value="sun">☀️ 太阳 (Solar Center)</option>
              <option value="earth">💙 地球 (Earth Planet)</option>
              <option value="jupiter">🧡 木星 (Jupiter Shield)</option>
              <option value="mars">❤️ 火星 (Desert Mars)</option>
            </select>
          </div>

          <div className="space-y-1">
            <span className="text-slate-400 block">轨道形态 (Orbit Mode)：</span>
            <select
              value={cometOrbitType}
              onChange={(e) => setCometOrbitType(e.target.value as 'periodic' | 'crash')}
              className="w-full bg-slate-900 border border-slate-800 text-white rounded px-2 py-1 scrollbar-thin outline-none text-[11px]"
            >
              <option value="crash">☄️ 系外灭星撞击轨道 (Crash)</option>
              <option value="periodic">🔄 76年周期哈雷轨道 (Periodic)</option>
            </select>
          </div>
        </div>

        <button
          onClick={() => onLaunchComet(cometTarget, cometOrbitType)}
          className="w-full py-1.5 px-2 bg-gradient-to-r from-cyan-600 to-indigo-650 hover:from-cyan-500 hover:to-indigo-550 text-white border border-cyan-800/60 rounded-lg text-xs font-bold cursor-pointer transition flex items-center justify-center gap-1.5 shadow-[0_0_10px_rgba(6,182,212,0.15)] hover:shadow-[0_0_15px_rgba(6,182,212,0.3)] duration-200"
        >
          <Sparkles className="w-3.5 h-3.5 text-cyan-200 animate-pulse animate-spin-slow" />
          <span>立即向太阳系注入此彗星 ☄️</span>
        </button>
        
        <p className="text-[9px] text-slate-500 leading-relaxed bg-[#05070a]/40 p-1.5 rounded border border-slate-900/40">
          💡 <strong className="text-slate-400">运行指南：</strong>系外彗星会根据设定的目标和轨道切入。如果启用 N-Body 引力模式，彗星轨道将受各大行星质量实时万有引力牵引出现物理拉扯偏差甚至是变轨撞击！
        </p>
      </div>

      {/* 3. SECTION: Selected celestial body properties editor */}
      <div className="gap-2.5 space-y-3">
        <div className="flex items-center justify-between">
          <label className="text-[11px] text-slate-400 font-bold uppercase tracking-wide">
            正在微调对象：
          </label>
          <select
            value={selectedId}
            onChange={(e) => onSelectBody(e.target.value)}
            className="text-[11px] bg-slate-900 border border-slate-800 text-white rounded px-2 py-1 scrollbar-thin outline-none"
          >
            {bodies.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name} ({b.englishName})
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-3 bg-[#0a0d14] border border-slate-850 p-3 rounded-xl text-xs space-y-2.5">
          <div className="flex justify-between items-center text-[10px] text-slate-400 font-mono">
            <span>当前：<span className="text-white font-bold">{selectedBody.name}</span></span>
            <span>类型：<span className="text-blue-400 font-semibold">{selectedBody.type === 'star' ? '恒星 (Center)' : selectedBody.type === 'terrestrial' ? '岩石行星' : '类木气态巨星'}</span></span>
          </div>

          {/* 1. SIZE SLIDER */}
          {selectedBody.id !== 'sun' && (
            <div className="space-y-1">
              <div className="flex justify-between text-[11px]">
                <span className="text-slate-400">星体表面直径 (Ratio)</span>
                <span className="font-mono text-blue-400 font-bold">
                  {(selectedBody.diameterRatio).toFixed(2)}x
                </span>
              </div>
              <input
                type="range"
                min="0.05"
                max="30.0"
                step="0.05"
                value={selectedBody.diameterRatio}
                onChange={(e) => updateBodyParam('diameterRatio', parseFloat(e.target.value))}
                className="w-full accent-blue-500 h-1 bg-slate-950 rounded"
              />
            </div>
          )}

          {/* 2. MASS RATIO */}
          <div className="space-y-1">
            <div className="flex justify-between text-[11px]">
              <span className="text-slate-400">星体物理质量 (Mass Ratio)</span>
              <span className="font-mono text-emerald-400 font-bold">
                {selectedBody.massRatio < 1 
                  ? selectedBody.massRatio.toFixed(4)
                  : Math.round(selectedBody.massRatio).toLocaleString()
                }x Earth
              </span>
            </div>
            <input
              type="range"
              min={selectedBody.id === 'sun' ? 50000 : 0.001}
              max={selectedBody.id === 'sun' ? 800000 : 1000}
              step={selectedBody.id === 'sun' ? 5000 : 0.01}
              value={selectedBody.massRatio}
              onChange={(e) => updateBodyParam('massRatio', parseFloat(e.target.value))}
              className="w-full accent-emerald-500 h-1 bg-slate-950 rounded"
            />
          </div>

          {/* 3. ROTATION PERIOD (positive normally, negative retrograde) */}
          <div className="space-y-1">
            <div className="flex justify-between text-[11px]">
              <span className="text-slate-400">自转周期 (Rotation Period)</span>
              <span className="font-mono text-indigo-400 font-bold">
                {selectedBody.rotationPeriod.toFixed(1)}h
              </span>
            </div>
            <input
              type="range"
              min="-2000"
              max="2000"
              step="1"
              value={selectedBody.rotationPeriod}
              onChange={(e) => updateBodyParam('rotationPeriod', parseFloat(e.target.value))}
              className="w-full accent-indigo-500 h-1 bg-slate-950 rounded"
            />
          </div>

          {/* 4. ORBIT RADIUS */}
          {selectedBody.id !== 'sun' && (
            <div className="space-y-1">
              <div className="flex justify-between text-[11px]">
                <span className="text-slate-400">公转轨半径 (Orbit Radius)</span>
                <span className="font-mono text-orange-400 font-bold">
                  {selectedBody.distFromSun.toFixed(3)} AU
                </span>
              </div>
              <input
                type="range"
                min="0.1"
                max="45.0"
                step="0.05"
                value={selectedBody.distFromSun}
                onChange={(e) => {
                  const val = parseFloat(e.target.value);
                  updateBodyParam('distFromSun', val);
                }}
                className="w-full accent-orange-500 h-1 bg-slate-950 rounded"
              />
            </div>
          )}

          {/* 5. ORBIT PERIOD / VELOCITY */}
          {selectedBody.id !== 'sun' && (
            <div className="space-y-1">
              <div className="flex justify-between text-[11px]">
                <span className="text-slate-400">基础公转周期 (Orbit Days)</span>
                <span className="font-mono text-cyan-400 font-bold">
                  {Math.round(selectedBody.orbitalPeriod)} 天
                </span>
              </div>
              <input
                type="range"
                min="10"
                max="90000"
                step="5"
                value={selectedBody.orbitalPeriod}
                onChange={(e) => updateBodyParam('orbitalPeriod', parseInt(e.target.value))}
                className="w-full accent-cyan-500 h-1 bg-slate-950 rounded"
              />
            </div>
          )}
        </div>
      </div>

      {/* 4. SECTION: Save Slot management */}
      <div className="bg-slate-950/40 p-3 rounded-xl border border-slate-800/60 space-y-2 text-xs">
        <label className="text-[11px] text-slate-400 font-bold uppercase tracking-wider block flex items-center gap-1">
          <Database className="w-3 h-3 text-emerald-400" />
          <span>微调云数据库存档</span>
        </label>
        
        <div className="flex items-center gap-2">
          <select
            value={selectedSlot}
            onChange={(e) => setSelectedSlot(e.target.value)}
            className="flex-1 bg-slate-900 border border-slate-800 hover:border-slate-700 text-white rounded px-2 py-1 outline-none text-[11px] transition"
          >
            <option value="slot1">💾 存档槽位一 (Custom Block 1)</option>
            <option value="slot2">💾 存档槽位二 (Custom Block 2)</option>
            <option value="slot3">💾 存档槽位三 (Custom Block 3)</option>
          </select>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={handleSaveConfig}
            className="bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-400 border border-emerald-900/60 rounded py-1 px-2 font-semibold text-[10px] cursor-pointer transition text-center flex items-center justify-center gap-1"
          >
            <Upload className="w-3 h-3" />
            保存星系 (Save)
          </button>
          <button
            onClick={handleLoadConfig}
            className="bg-blue-600/20 hover:bg-blue-600/30 text-blue-400 border border-blue-900/60 rounded py-1 px-2 font-semibold text-[10px] cursor-pointer transition text-center flex items-center justify-center gap-1"
          >
            <Download className="w-3 h-3" />
            加载星系 (Load)
          </button>
        </div>
      </div>

      {/* 5. SECTION: Interactive Physics Logs Output Console */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-[11px]">
          <span className="text-slate-400 font-bold uppercase tracking-wide flex items-center gap-1">
            <TrendingUp className="w-3.5 h-3.5 text-red-400" />
            <span>万有引力 & 碰撞事件日志</span>
          </span>
          <button 
            onClick={onClearLogs}
            className="text-[9px] text-slate-500 hover:text-white transition flex items-center gap-0.5 cursor-pointer"
          >
            <Trash2 className="w-2.5 h-2.5" />
            清空 (Clear)
          </button>
        </div>

        <div className="bg-[#05070a]/95 border border-slate-800 p-2.5 rounded-lg h-[110px] overflow-y-auto text-[10px] font-mono text-slate-400 space-y-1.5 scrollbar-thin select-text">
          {eventLogs.length === 0 ? (
            <div className="text-slate-600 italic text-center pt-8">
              暂无引力偏移或毁灭合并碰撞事件
            </div>
          ) : (
            eventLogs.map((log, index) => (
              <div 
                key={index} 
                className={`py-0.5 border-b border-slate-900/50 leading-relaxed ${
                  log.includes('碰撞') || log.includes('毁灭') || log.includes('吞噬')
                    ? 'text-red-400 font-semibold' 
                    : log.includes('新天体') || log.includes('加载')
                      ? 'text-emerald-400' 
                      : log.includes('发射') || log.includes('小行星')
                        ? 'text-blue-400'
                        : 'text-slate-400'
                }`}
              >
                {log}
              </div>
            ))
          )}
        </div>
      </div>

    </div>
  );
}

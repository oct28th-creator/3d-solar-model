import { useRef, useState } from 'react';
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
  Upload,
  FileDown,
  FileUp,
} from 'lucide-react';
import { AsteroidConfig, CelestialBody, ToastType } from '../types';

interface SandboxPanelProps {
  bodies: CelestialBody[];
  onChangeBodies: (newBodies: CelestialBody[]) => void;
  selectedId: string;
  onSelectBody: (id: string) => void;
  physicsMode: boolean;
  onTogglePhysics: (active: boolean) => void;
  onLaunchAsteroid: () => void;
  isAsteroidPending: boolean;
  asteroidConfig: AsteroidConfig;
  onChangeAsteroidConfig: (cfg: AsteroidConfig) => void;
  onChaosTrigger: () => void;
  onLaunchComet: (targetId: string, orbitType: 'periodic' | 'crash') => void;
  eventLogs: string[];
  onClearLogs: () => void;
  onResetDefaults: () => void;
  onNotify: (type: ToastType, text: string) => void;
}

const VALID_TYPES = new Set(['star', 'terrestrial', 'gas_giant', 'dwarf', 'comet']);

function validateBodiesPayload(data: unknown): data is CelestialBody[] {
  if (!Array.isArray(data) || data.length === 0) return false;
  return data.every(
    (item) =>
      typeof item === 'object' &&
      item !== null &&
      typeof (item as CelestialBody).id === 'string' &&
      typeof (item as CelestialBody).name === 'string' &&
      VALID_TYPES.has((item as CelestialBody).type) &&
      typeof (item as CelestialBody).massRatio === 'number' &&
      typeof (item as CelestialBody).diameterRatio === 'number' &&
      typeof (item as CelestialBody).distFromSun === 'number'
  );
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
  asteroidConfig,
  onChangeAsteroidConfig,
  onChaosTrigger,
  onLaunchComet,
  eventLogs,
  onClearLogs,
  onResetDefaults,
  onNotify,
}: SandboxPanelProps) {
  const [selectedSlot, setSelectedSlot] = useState<string>('slot1');
  const [cometTarget, setCometTarget] = useState<string>('earth');
  const [cometOrbitType, setCometOrbitType] = useState<'periodic' | 'crash'>('crash');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const selectedBody = bodies.find((b) => b.id === selectedId) || bodies[0];
  const slotLabel = selectedSlot === 'slot1' ? '槽位 1' : selectedSlot === 'slot2' ? '槽位 2' : '槽位 3';

  const handleSaveConfig = () => {
    try {
      localStorage.setItem(`custom_solar_system_${selectedSlot}`, JSON.stringify(bodies));
      onNotify('success', `已将当前星系保存至本地${slotLabel}`);
    } catch {
      onNotify('error', '本地存储写入失败，请检查浏览器存储空间');
    }
  };

  const handleLoadConfig = () => {
    try {
      const saved = localStorage.getItem(`custom_solar_system_${selectedSlot}`);
      if (!saved) {
        onNotify('warning', `本地${slotLabel}暂无存档`);
        return;
      }
      const parsed: unknown = JSON.parse(saved);
      if (!validateBodiesPayload(parsed)) {
        onNotify('error', '存档数据格式无效，无法加载');
        return;
      }
      onChangeBodies(parsed);
      onNotify('success', `已加载本地${slotLabel}星系配置`);
    } catch {
      onNotify('error', '读取本地存档失败，数据可能已损坏');
    }
  };

  const handleExportJson = () => {
    try {
      const blob = new Blob([JSON.stringify(bodies, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `cosmicsim-system-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      onNotify('success', '已导出星系预设 JSON 文件');
    } catch {
      onNotify('error', '导出预设文件失败');
    }
  };

  const handleImportJson = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed: unknown = JSON.parse(String(reader.result));
        if (!validateBodiesPayload(parsed)) {
          onNotify('error', 'JSON 文件结构不符合星系预设规范');
          return;
        }
        onChangeBodies(parsed);
        onNotify('success', `已导入 ${parsed.length} 个天体配置`);
      } catch {
        onNotify('error', '解析 JSON 文件失败，请确认文件内容有效');
      } finally {
        if (fileInputRef.current) fileInputRef.current.value = '';
      }
    };
    reader.readAsText(file);
  };

  const updateBodyParam = (key: keyof CelestialBody, value: number) => {
    const updated = bodies.map((b) => {
      if (b.id !== selectedBody.id) return b;
      return {
        ...b,
        [key]: value,
        ...(key === 'distFromSun' ? { distFromSunKm: `${(value * 1.496).toFixed(3)} 亿公里` } : {}),
        ...(key === 'orbitalPeriod' ? { orbitalPeriodText: `${value.toFixed(1)} 天` } : {}),
        ...(key === 'rotationPeriod' ? { rotationPeriodText: `${Math.abs(value).toFixed(1)} 小时${value < 0 ? ' (逆向自转)' : ''}` } : {}),
      };
    });
    onChangeBodies(updated);
  };

  const typeLabel =
    selectedBody.type === 'star'
      ? '恒星'
      : selectedBody.type === 'terrestrial'
        ? '岩石行星'
        : selectedBody.type === 'gas_giant'
          ? '气态/冰巨星'
          : selectedBody.type === 'comet'
            ? '彗星'
            : '矮行星';

  return (
    <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 shadow-xl space-y-4 font-sans text-slate-200 text-xs">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-800 pb-3">
        <div className="flex items-center gap-2">
          <Sliders className="w-4 h-4 text-cyan-400" />
          <h3 className="text-sm font-semibold text-white tracking-wide">引力沙盒</h3>
        </div>
        <button
          type="button"
          onClick={onResetDefaults}
          className="text-[11px] text-slate-300 hover:text-white px-2.5 py-1 rounded-md border border-slate-700/80 hover:border-slate-600 bg-slate-950/70 transition cursor-pointer flex items-center gap-1 whitespace-nowrap"
        >
          <RefreshCw className="w-3 h-3" />
          重置默认
        </button>
      </div>

      {/* N-Body Gravity Toggle & Asteroid Config */}
      <div className="bg-slate-950/70 border border-slate-800 p-3 rounded-xl space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="font-semibold text-white flex items-center gap-1.5">
              <Zap className={`w-3.5 h-3.5 shrink-0 ${physicsMode ? 'text-amber-400' : 'text-slate-400'}`} />
              <span>N-Body 万有引力</span>
            </div>
            <p className="text-[10px] text-slate-400 mt-0.5 leading-relaxed">
              开启后按 Velocity Verlet 多子步推进引力与合并撞击
            </p>
          </div>
          <button
            type="button"
            onClick={() => onTogglePhysics(!physicsMode)}
            className={`text-[11px] px-3 py-1.5 rounded-lg font-semibold transition cursor-pointer shrink-0 whitespace-nowrap ${
              physicsMode
                ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700'
            }`}
          >
            {physicsMode ? '运行中' : '已关闭'}
          </button>
        </div>

        {physicsMode && (
          <div className="space-y-2.5 pt-2.5 border-t border-slate-800/80">
            <div className="grid grid-cols-2 gap-2.5 text-[10px]">
              <div className="space-y-1">
                <div className="flex justify-between text-slate-400 font-mono tabular-nums">
                  <span>陨星初速</span>
                  <span className="text-cyan-300">{asteroidConfig.speed}</span>
                </div>
                <input
                  type="range"
                  min="40"
                  max="320"
                  step="10"
                  value={asteroidConfig.speed}
                  onChange={(e) => onChangeAsteroidConfig({ ...asteroidConfig, speed: parseInt(e.target.value, 10) })}
                  className="w-full accent-cyan-400 h-1 bg-slate-800 rounded cursor-pointer"
                />
              </div>
              <div className="space-y-1">
                <div className="flex justify-between text-slate-400 font-mono tabular-nums">
                  <span>陨星质量</span>
                  <span className="text-emerald-300">{asteroidConfig.mass}x</span>
                </div>
                <input
                  type="range"
                  min="1"
                  max="200"
                  step="1"
                  value={asteroidConfig.mass}
                  onChange={(e) => onChangeAsteroidConfig({ ...asteroidConfig, mass: parseInt(e.target.value, 10) })}
                  className="w-full accent-emerald-400 h-1 bg-slate-800 rounded cursor-pointer"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={onLaunchAsteroid}
                className={`w-full py-1.5 px-2 rounded-lg text-[11px] font-semibold cursor-pointer transition flex items-center justify-center gap-1 whitespace-nowrap ${
                  isAsteroidPending
                    ? 'bg-red-500/25 text-red-300 border border-red-500/50'
                    : 'bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-300 border border-cyan-700/60'
                }`}
              >
                <Flame className="w-3.5 h-3.5" />
                {isAsteroidPending ? '点击画布发射' : '发射陨星'}
              </button>
              <button
                type="button"
                onClick={onChaosTrigger}
                className="w-full py-1.5 px-2 bg-red-950/60 hover:bg-red-900/60 text-red-300 border border-red-800/70 rounded-lg text-[11px] font-semibold cursor-pointer transition flex items-center justify-center gap-1 whitespace-nowrap"
              >
                <ShieldAlert className="w-3.5 h-3.5" />
                轨道扰动
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Comet Launcher */}
      <div className="bg-slate-950/70 border border-slate-800 p-3 rounded-xl space-y-2.5">
        <div className="font-semibold text-white pb-1.5 border-b border-slate-800/80">
          彗星轨道注入
        </div>

        <div className="grid grid-cols-2 gap-2 text-[11px]">
          <div className="space-y-1">
            <span className="text-slate-400 block text-[10px]">撞击目标</span>
            <select
              value={cometTarget}
              onChange={(e) => setCometTarget(e.target.value)}
              className="w-full bg-slate-900 border border-slate-800 text-white rounded-md px-2 py-1.5 outline-none text-[11px] cursor-pointer"
            >
              <option value="sun">太阳</option>
              <option value="earth">地球</option>
              <option value="jupiter">木星</option>
              <option value="mars">火星</option>
            </select>
          </div>
          <div className="space-y-1">
            <span className="text-slate-400 block text-[10px]">轨道类型</span>
            <select
              value={cometOrbitType}
              onChange={(e) => setCometOrbitType(e.target.value as 'periodic' | 'crash')}
              className="w-full bg-slate-900 border border-slate-800 text-white rounded-md px-2 py-1.5 outline-none text-[11px] cursor-pointer"
            >
              <option value="crash">冲日撞击轨道</option>
              <option value="periodic">周期椭圆轨道</option>
            </select>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onLaunchComet(cometTarget, cometOrbitType)}
          className="w-full py-2 px-3 bg-cyan-600 hover:bg-cyan-500 text-white rounded-lg text-[11px] font-semibold cursor-pointer transition flex items-center justify-center gap-1.5 whitespace-nowrap"
        >
          <Sparkles className="w-3.5 h-3.5" />
          注入彗星
        </button>
      </div>

      {/* Selected Celestial Body Parameter Editor */}
      <div className="space-y-2.5 border-t border-slate-800 pt-3">
        <div className="flex items-center justify-between gap-2">
          <label className="text-[11px] text-slate-300 font-semibold whitespace-nowrap">微调天体</label>
          <select
            value={selectedId}
            onChange={(e) => onSelectBody(e.target.value)}
            className="text-[11px] bg-slate-950 border border-slate-800 text-white rounded-md px-2 py-1 outline-none max-w-[170px] cursor-pointer"
          >
            {bodies.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name} ({b.englishName})
              </option>
            ))}
          </select>
        </div>

        <div className="bg-slate-950/70 border border-slate-800 p-3 rounded-xl space-y-2.5">
          <div className="flex justify-between items-center text-[10px] text-slate-400">
            <span className="text-white font-semibold">{selectedBody.name}</span>
            <span>{typeLabel}</span>
          </div>

          {selectedBody.id !== 'sun' && (
            <div className="space-y-1">
              <div className="flex justify-between text-[11px]">
                <span className="text-slate-400">体积倍率</span>
                <span className="font-mono tabular-nums text-cyan-400">{selectedBody.diameterRatio.toFixed(2)}x</span>
              </div>
              <input
                type="range"
                min="0.05"
                max="30"
                step="0.05"
                value={selectedBody.diameterRatio}
                onChange={(e) => updateBodyParam('diameterRatio', parseFloat(e.target.value))}
                className="w-full accent-cyan-400 h-1 bg-slate-800 rounded cursor-pointer"
              />
            </div>
          )}

          <div className="space-y-1">
            <div className="flex justify-between text-[11px]">
              <span className="text-slate-400">质量倍率</span>
              <span className="font-mono tabular-nums text-emerald-400">
                {selectedBody.massRatio < 1
                  ? selectedBody.massRatio.toFixed(4)
                  : Math.round(selectedBody.massRatio).toLocaleString()}
                x
              </span>
            </div>
            <input
              type="range"
              min={selectedBody.id === 'sun' ? 50000 : 0.001}
              max={selectedBody.id === 'sun' ? 800000 : 1500}
              step={selectedBody.id === 'sun' ? 5000 : 0.1}
              value={selectedBody.massRatio}
              onChange={(e) => updateBodyParam('massRatio', parseFloat(e.target.value))}
              className="w-full accent-emerald-400 h-1 bg-slate-800 rounded cursor-pointer"
            />
          </div>

          <div className="space-y-1">
            <div className="flex justify-between text-[11px]">
              <span className="text-slate-400">自转周期（负值逆转）</span>
              <span className="font-mono tabular-nums text-indigo-300">{selectedBody.rotationPeriod.toFixed(1)}h</span>
            </div>
            <input
              type="range"
              min="-2000"
              max="2000"
              step="1"
              value={selectedBody.rotationPeriod}
              onChange={(e) => updateBodyParam('rotationPeriod', parseFloat(e.target.value))}
              className="w-full accent-indigo-400 h-1 bg-slate-800 rounded cursor-pointer"
            />
          </div>

          {selectedBody.id !== 'sun' && (
            <>
              <div className="space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-400">轨道半径</span>
                  <span className="font-mono tabular-nums text-amber-300">{selectedBody.distFromSun.toFixed(3)} AU</span>
                </div>
                <input
                  type="range"
                  min="0.1"
                  max="45"
                  step="0.05"
                  value={selectedBody.distFromSun}
                  onChange={(e) => updateBodyParam('distFromSun', parseFloat(e.target.value))}
                  className="w-full accent-amber-400 h-1 bg-slate-800 rounded cursor-pointer"
                />
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-400">公转周期</span>
                  <span className="font-mono tabular-nums text-cyan-300">{Math.round(selectedBody.orbitalPeriod)} 天</span>
                </div>
                <input
                  type="range"
                  min="10"
                  max="90560"
                  step="5"
                  value={selectedBody.orbitalPeriod}
                  onChange={(e) => updateBodyParam('orbitalPeriod', parseInt(e.target.value, 10))}
                  className="w-full accent-cyan-400 h-1 bg-slate-800 rounded cursor-pointer"
                />
              </div>
            </>
          )}
        </div>
      </div>

      {/* Local Save Slots + JSON Import/Export */}
      <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-800 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[11px] text-slate-300 font-semibold flex items-center gap-1.5">
            <Database className="w-3.5 h-3.5 text-emerald-400" />
            本地星系存档
          </span>
          <span className="text-[10px] text-slate-500">localStorage</span>
        </div>

        <select
          value={selectedSlot}
          onChange={(e) => setSelectedSlot(e.target.value)}
          className="w-full bg-slate-900 border border-slate-800 text-white rounded-md px-2 py-1.5 outline-none text-[11px] cursor-pointer"
        >
          <option value="slot1">本地槽位 1</option>
          <option value="slot2">本地槽位 2</option>
          <option value="slot3">本地槽位 3</option>
        </select>

        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={handleSaveConfig}
            className="bg-emerald-950/60 hover:bg-emerald-900/60 text-emerald-300 border border-emerald-800/70 rounded-md py-1.5 px-2 font-medium text-[11px] cursor-pointer transition flex items-center justify-center gap-1 whitespace-nowrap"
          >
            <Upload className="w-3 h-3" />
            保存
          </button>
          <button
            type="button"
            onClick={handleLoadConfig}
            className="bg-cyan-950/60 hover:bg-cyan-900/60 text-cyan-300 border border-cyan-800/70 rounded-md py-1.5 px-2 font-medium text-[11px] cursor-pointer transition flex items-center justify-center gap-1 whitespace-nowrap"
          >
            <Download className="w-3 h-3" />
            读取
          </button>
        </div>

        <div className="grid grid-cols-2 gap-1.5 pt-1 border-t border-slate-800/70">
          <button
            type="button"
            onClick={handleExportJson}
            className="bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-700/80 rounded-md py-1.5 px-2 text-[10px] cursor-pointer transition flex items-center justify-center gap-1 whitespace-nowrap"
          >
            <FileDown className="w-3 h-3" />
            导出 JSON
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-700/80 rounded-md py-1.5 px-2 text-[10px] cursor-pointer transition flex items-center justify-center gap-1 whitespace-nowrap"
          >
            <FileUp className="w-3 h-3" />
            导入 JSON
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={(e) => handleImportJson(e.target.files?.[0])}
            className="hidden"
          />
        </div>
      </div>

      {/* Event Logs */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-[11px]">
          <span className="text-slate-300 font-semibold flex items-center gap-1.5">
            <TrendingUp className="w-3.5 h-3.5 text-amber-400" />
            引力与撞击日志
          </span>
          <button
            type="button"
            onClick={onClearLogs}
            className="text-[10px] text-slate-400 hover:text-white transition flex items-center gap-1 cursor-pointer"
          >
            <Trash2 className="w-3 h-3" />
            清空
          </button>
        </div>

        <div className="bg-slate-950/90 border border-slate-800 p-2.5 rounded-lg h-[110px] overflow-y-auto panel-scroll text-[10px] font-mono text-slate-400 space-y-1.5 select-text">
          {eventLogs.length === 0 ? (
            <div className="text-slate-600 text-center pt-8">暂无引力或撞击事件记录</div>
          ) : (
            eventLogs.map((log, idx) => (
              <div
                key={idx}
                className={`py-0.5 border-b border-slate-900 leading-relaxed ${
                  log.includes('撞击') || log.includes('毁灭') || log.includes('融合')
                    ? 'text-red-300'
                    : log.includes('注入') || log.includes('加载') || log.includes('导入')
                      ? 'text-emerald-300'
                      : log.includes('发射') || log.includes('N-Body')
                        ? 'text-cyan-300'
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

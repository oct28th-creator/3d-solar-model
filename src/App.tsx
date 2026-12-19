import { useCallback, useRef, useState } from 'react';
import {
  Compass,
  Settings2,
  GraduationCap,
  HelpCircle,
  Clock,
  Globe,
  Sliders,
} from 'lucide-react';
import {
  AsteroidConfig,
  CelestialBody,
  SimulationState,
  ToastMessage,
  ToastType,
  dateToJ2000Days,
  j2000DaysToDateStr,
} from './types';
import { CELESTIAL_BODIES, TOUR_ORDER } from './data/planets';
import OrbitsCanvas from './components/OrbitsCanvas';
import InfoCard from './components/InfoCard';
import ControlPanel from './components/ControlPanel';
import LessonsPanel from './components/LessonsPanel';
import SandboxPanel from './components/SandboxPanel';
import MusicPlayer from './components/MusicPlayer';
import ToastContainer from './components/ToastContainer';

export default function App() {
  const [selectedId, setSelectedId] = useState<string>('sun');
  const [currentLessonId, setCurrentLessonId] = useState<string | null>('lesson_overview');
  const [activeSideTab, setActiveSideTab] = useState<'lessons' | 'controls' | 'sandbox'>('lessons');
  const [showGuideModal, setShowGuideModal] = useState<boolean>(false);

  const [bodies, setBodies] = useState<CelestialBody[]>(() => JSON.parse(JSON.stringify(CELESTIAL_BODIES)));
  const [physicsMode, setPhysicsMode] = useState<boolean>(false);
  const [isAsteroidPending, setIsAsteroidPending] = useState<boolean>(false);
  const [asteroidConfig, setAsteroidConfig] = useState<AsteroidConfig>({ speed: 160, mass: 12 });
  const [chaosCounter, setChaosCounter] = useState<number>(0);
  const [epochSyncVersion, setEpochSyncVersion] = useState<number>(0);

  const [state, setState] = useState<SimulationState>(() => ({
    isPlaying: true,
    timeScale: 1.5,
    orbitScale: 'schematic',
    sizeScale: 'schematic',
    showOrbits: true,
    showLabels: true,
    showGrid: true,
    showMoons: true,
    showAsteroidBelt: true,
    showGravityWell: false,
    zoom: 1.0,
    pitch: 48,
    yaw: 135,
    autoRotate: false,
    followTargetId: null,
    isTouring: false,
    simEpochDays: dateToJ2000Days(new Date().toISOString().slice(0, 10)),
  }));

  const [eventLogs, setEventLogs] = useState<string[]>([
    '[系统] 3D 太阳系教学沙盒就绪，当前处于开普勒简化星历模式。',
    '[提示] 双击任意星体可平滑追踪镜头，按 Space 暂停/继续。',
  ]);

  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const toastTimersRef = useRef<Map<string, number>>(new Map());

  const handleDismissToast = useCallback((id: string) => {
    const timer = toastTimersRef.current.get(id);
    if (timer !== undefined) {
      window.clearTimeout(timer);
      toastTimersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const handleNotify = useCallback(
    (type: ToastType, text: string) => {
      const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-3), { id, type, text }]);
      const timer = window.setTimeout(() => handleDismissToast(id), 3400);
      toastTimersRef.current.set(id, timer);
    },
    [handleDismissToast]
  );

  const handleAddLog = useCallback((msg: string) => {
    const stamp = new Date().toLocaleTimeString('zh-CN', { hour12: false });
    setEventLogs((prev) => [`[${stamp}] ${msg}`, ...prev].slice(0, 60));
  }, []);

  const handleUpdateState = useCallback(
    (updater: Partial<SimulationState> | ((prev: SimulationState) => Partial<SimulationState>)) => {
      setState((prev) => {
        const next = typeof updater === 'function' ? updater(prev) : updater;
        return { ...prev, ...next };
      });
    },
    []
  );

  const handleResetDefaults = () => {
    setBodies(JSON.parse(JSON.stringify(CELESTIAL_BODIES)));
    setPhysicsMode(false);
    setIsAsteroidPending(false);
    setChaosCounter(0);
    setSelectedId('sun');
    handleUpdateState({ followTargetId: null, isTouring: false });
    setEpochSyncVersion((v) => v + 1);
    setEventLogs([`[${new Date().toLocaleTimeString('zh-CN', { hour12: false })}] 已恢复太阳系默认天体参数。`]);
    handleNotify('info', '已重置为默认太阳系参数');
  };

  const handleTogglePhysics = (active: boolean) => {
    setPhysicsMode(active);
    if (active) {
      handleAddLog('N-Body 万有引力模式已开启（Velocity Verlet 多子步积分）。');
      handleNotify('info', '已开启 N-Body 引力计算');
    } else {
      setIsAsteroidPending(false);
      handleAddLog('已返回简化开普勒星历轨道模式。');
      handleNotify('info', '已返回开普勒轨道模式');
    }
  };

  const handleLaunchAsteroid = () => {
    setIsAsteroidPending((prev) => {
      const next = !prev;
      if (next) {
        handleAddLog('陨星发射就绪：请在 3D 视口中点击目标位置。');
      }
      return next;
    });
  };

  const handleLaunchComet = (targetId: string, type: 'periodic' | 'crash') => {
    const targetBody = bodies.find((b) => b.id === targetId) || bodies[0];
    const cometId = `comet_${Date.now()}${type === 'crash' ? `_target_${targetId}` : ''}`;
    const cometName = type === 'periodic' ? '哈雷型周期彗星' : `冲日彗星 (${targetBody.name})`;

    const newComet: CelestialBody = {
      id: cometId,
      name: cometName,
      englishName: type === 'periodic' ? 'C/2026 P1' : `S/2026-${targetBody.englishName}`,
      type: 'comet',
      mass: '1.4 × 10¹⁵ kg',
      massRatio: 0.15,
      diameter: 12,
      diameterRatio: 0.25,
      distFromSun: type === 'periodic' ? 14 : 26,
      distFromSunKm: type === 'periodic' ? '20.9 亿公里' : '38.9 亿公里',
      orbitalPeriod: type === 'periodic' ? 2500 : 900,
      orbitalPeriodText: type === 'periodic' ? '周期椭圆轨道' : '冲日撞击轨道',
      rotationPeriod: 52,
      rotationPeriodText: '52 小时',
      orbitalSpeed: 48,
      gravity: 0.002,
      gravityRatio: 0.0002,
      temperature: '-210°C 至 95°C',
      moonsCount: 0,
      moonsList: [],
      tilt: 18,
      inclination: type === 'periodic' ? 14 : 18,
      orbitColor: 'rgba(56, 189, 248, 0.55)',
      bodyColor: ['#FFFFFF', '#38BDF8', '#0369A1'],
      glowColor: 'rgba(56, 189, 248, 0.6)',
      description:
        type === 'periodic'
          ? '高偏心率周期性冰晶彗星，靠近近日点时受太阳风作用展开双色彗尾。'
          : `系外高能彗星，正沿着大倾角轨道冲向目标天体 [${targetBody.name}]。`,
      funFacts: [
        '靠近太阳时水冰升华，形成巨大的彗发和离子尾。',
        '离子尾永远背向太阳，受太阳风磁力线牵引。',
      ],
      atmosphere: [
        { name: '水冰蒸汽', percentage: '88%' },
        { name: '一氧化碳', percentage: '10%' },
        { name: '硅酸盐尘埃', percentage: '2%' },
      ],
      structure: {
        core: '多孔冰尘混合核。',
        mantle: '挥发性干冰与固态氨外层。',
        crustOrAtmosphere: '高亮度离子尾与弥散粉尘尾。',
      },
      eccentricity: type === 'periodic' ? 0.78 : 0.92,
      perihelionAngle: Math.random() * Math.PI * 2,
    };

    setBodies((prev) => [...prev, newComet]);
    setSelectedId(cometId);
    const msg = `已注入 [${cometName}]，可在视口中观察其彗尾与轨道演变。`;
    handleAddLog(msg);
    handleNotify('success', `已注入 ${cometName}`);
  };

  const handleChaosTrigger = () => {
    setChaosCounter((prev) => prev + 1);
    handleAddLog('已注入随机速度扰动，行星轨道进入混沌摄动状态。');
    handleNotify('warning', '已触发轨道引力扰动');
  };

  const handleJumpToDate = (
    epochDays: number,
    label?: string,
    camera?: { pitch: number; yaw: number; zoom: number }
  ) => {
    handleUpdateState({
      simEpochDays: epochDays,
      followTargetId: null,
      isTouring: false,
      ...(camera || {}),
    });
    setEpochSyncVersion((v) => v + 1);
    if (label) {
      handleAddLog(`星历跳转：${label}`);
      handleNotify('info', label);
    }
  };

  const handleDateTick = useCallback((epochDays: number) => {
    setState((prev) => (Math.abs(prev.simEpochDays - epochDays) > 0.5 ? { ...prev, simEpochDays: epochDays } : prev));
  }, []);

  const handleResetCamera = () => {
    handleUpdateState({
      pitch: 48,
      yaw: 135,
      zoom: 1.0,
      autoRotate: false,
      followTargetId: null,
      isTouring: false,
    });
    handleNotify('info', '已重置观察视角');
  };

  const handleToggleFollow = (id: string) => {
    const isAlready = state.followTargetId === id;
    const bodyName = bodies.find((b) => b.id === id)?.name || id;
    if (isAlready) {
      handleUpdateState({ followTargetId: null, isTouring: false });
      handleNotify('info', `已解除追踪：${bodyName}`);
    } else {
      setSelectedId(id);
      handleUpdateState({
        followTargetId: id,
        isTouring: false,
        zoom: id === 'sun' ? 1.0 : Math.max(state.zoom, 1.8),
      });
      handleNotify('info', `镜头已锁定追踪：${bodyName}`);
    }
  };

  const handleToggleTour = () => {
    if (state.isTouring) {
      handleUpdateState({ isTouring: false, followTargetId: null });
      handleNotify('info', '已停止自动漫游');
    } else {
      const startId = TOUR_ORDER[0];
      setSelectedId(startId);
      handleUpdateState({
        isTouring: true,
        followTargetId: startId,
        autoRotate: false,
        isPlaying: true,
      });
      handleNotify('info', '已启动太阳系巡航漫游（拖拽或按 Esc 随时退出）');
    }
  };

  const selectedBody = bodies.find((b) => b.id === selectedId) || bodies[0];
  const simDateStr = j2000DaysToDateStr(state.simEpochDays);

  return (
    <div id="solar-app-root" className="min-h-screen w-full bg-[#05070a] text-slate-200 flex flex-col font-sans overflow-x-hidden selection:bg-cyan-500/30 selection:text-cyan-200">
      <ToastContainer toasts={toasts} onDismiss={handleDismissToast} />

      {/* Header */}
      <header className="relative z-10 shrink-0 border-b border-slate-800/80 bg-[#05070a]/95 backdrop-blur-md px-5 py-3.5 flex items-center justify-between gap-6">
        <div className="flex items-center gap-3 whitespace-nowrap shrink-0">
          <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-slate-900 border border-slate-700/80">
            <Globe className="w-4 h-4 text-cyan-400" />
          </div>
          <h1 className="text-base font-semibold tracking-tight text-white">
            Cosmic<span className="text-cyan-400">Sim</span>
          </h1>
        </div>

        <div className="hidden sm:flex items-center gap-2 text-xs text-slate-400 font-mono tabular-nums whitespace-nowrap">
          <Clock className="w-3.5 h-3.5 text-cyan-400" />
          <span>模拟星历：{simDateStr}</span>
          <span aria-hidden="true" className="text-slate-700">·</span>
          <span>{physicsMode ? 'N-Body 引力模式' : '开普勒星历模式'}</span>
        </div>

        <button
          type="button"
          onClick={() => setShowGuideModal(true)}
          className="flex items-center gap-1.5 text-xs font-medium text-slate-200 hover:text-white border border-slate-700/80 hover:border-slate-600 px-3 py-1.5 rounded-lg bg-slate-900/70 transition cursor-pointer whitespace-nowrap shrink-0"
        >
          <HelpCircle className="w-3.5 h-3.5" />
          使用指南
        </button>
      </header>

      {/* Main 3-Column Observatory Workspace */}
      <main className="relative z-10 flex-1 grid grid-cols-1 lg:grid-cols-12 gap-4 p-4 min-h-[calc(100vh-61px)]">
        {/* Left column */}
        <div className="lg:col-span-3 flex flex-col gap-3 min-w-0 lg:max-h-[calc(100vh-93px)]">
          <div className="grid grid-cols-3 p-1 bg-slate-900 border border-slate-800 rounded-xl text-[11px] shrink-0">
            {[
              { id: 'lessons' as const, label: '微课教学', Icon: GraduationCap },
              { id: 'controls' as const, label: '基础控制', Icon: Settings2 },
              { id: 'sandbox' as const, label: '引力沙盒', Icon: Sliders },
            ].map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setActiveSideTab(id)}
                className={`py-2 rounded-lg flex items-center justify-center gap-1 transition cursor-pointer whitespace-nowrap ${
                  activeSideTab === id
                    ? 'bg-slate-800 text-cyan-300 font-semibold'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{label}</span>
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto panel-scroll space-y-3 pr-0.5">
            {activeSideTab === 'lessons' ? (
              <LessonsPanel
                currentLessonId={currentLessonId}
                onSelectLesson={setCurrentLessonId}
                onChangeState={handleUpdateState}
                onSelectPlanet={setSelectedId}
                onExitPhysicsMode={() => setPhysicsMode(false)}
              />
            ) : activeSideTab === 'controls' ? (
              <ControlPanel
                state={state}
                bodies={bodies}
                onChangeState={handleUpdateState}
                selectedId={selectedId}
                onSelect={setSelectedId}
                onJumpToDate={handleJumpToDate}
                onResetCamera={handleResetCamera}
                onToggleTour={handleToggleTour}
                onToggleFollow={handleToggleFollow}
                physicsMode={physicsMode}
              />
            ) : (
              <SandboxPanel
                bodies={bodies}
                onChangeBodies={setBodies}
                selectedId={selectedId}
                onSelectBody={setSelectedId}
                physicsMode={physicsMode}
                onTogglePhysics={handleTogglePhysics}
                onLaunchAsteroid={handleLaunchAsteroid}
                isAsteroidPending={isAsteroidPending}
                asteroidConfig={asteroidConfig}
                onChangeAsteroidConfig={setAsteroidConfig}
                onChaosTrigger={handleChaosTrigger}
                onLaunchComet={handleLaunchComet}
                eventLogs={eventLogs}
                onClearLogs={() => setEventLogs([])}
                onResetDefaults={handleResetDefaults}
                onNotify={handleNotify}
              />
            )}

            <MusicPlayer currentBody={selectedBody} onNotify={handleNotify} />
          </div>
        </div>

        {/* Center 3D Viewport */}
        <div className="lg:col-span-6 flex flex-col bg-slate-950/60 border border-slate-800 rounded-2xl overflow-hidden min-h-[480px] lg:max-h-[calc(100vh-93px)] shadow-2xl relative">
          <div className="absolute top-3.5 right-3.5 z-10 pointer-events-none text-[11px] bg-slate-950/80 backdrop-blur-md text-slate-300 font-mono px-2.5 py-1.5 border border-slate-800 rounded-lg">
            聚焦：<span className="text-cyan-300 font-semibold">{selectedBody.name}</span>
            <span className="text-slate-500"> · {selectedBody.englishName}</span>
          </div>

          <div className="flex-1 min-h-0 w-full relative">
            <OrbitsCanvas
              selectedId={selectedId}
              onSelect={setSelectedId}
              state={state}
              onChangeState={handleUpdateState}
              bodies={bodies}
              onChangeBodies={setBodies}
              physicsMode={physicsMode}
              onAddLog={handleAddLog}
              isAsteroidPending={isAsteroidPending}
              onAsteroidSpawned={() => setIsAsteroidPending(false)}
              asteroidConfig={asteroidConfig}
              chaosCounter={chaosCounter}
              epochSyncVersion={epochSyncVersion}
              onDateTick={handleDateTick}
              onNotify={handleNotify}
            />
          </div>

          <div className="shrink-0 bg-slate-900/90 border-t border-slate-800 px-4 py-2.5 flex justify-between items-center text-[11px] text-slate-400 select-none">
            <span className="flex items-center gap-1.5 truncate">
              <Compass className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
              拖拽旋转视角 · 滚轮缩放 · 双击星体追踪 · 空格暂停
            </span>
            <span className="hidden md:inline font-mono tabular-nums text-slate-500 whitespace-nowrap">
              双击空白处重置视角
            </span>
          </div>
        </div>

        {/* Right Dossier Panel */}
        <div className="lg:col-span-3 lg:max-h-[calc(100vh-93px)] overflow-hidden min-w-0 flex flex-col">
          <InfoCard
            body={selectedBody}
            isFollowing={state.followTargetId === selectedBody.id}
            onToggleFollow={handleToggleFollow}
          />
        </div>
      </main>

      {/* Guide Modal */}
      {showGuideModal && (
        <div
          className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          onClick={() => setShowGuideModal(false)}
        >
          <div
            className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-lg shadow-2xl p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-base font-bold text-white flex items-center gap-2 border-b border-slate-800 pb-3">
              <GraduationCap className="w-5 h-5 text-cyan-400" />
              <span>使用指南与功能说明</span>
            </h2>

            <div className="space-y-3 text-xs text-slate-300 leading-relaxed max-h-[360px] overflow-y-auto panel-scroll pr-1">
              <p>
                本系统为交互式 3D 太阳系天文教学与物理沙盒，支持高清晰度星体投影、简化 J2000 星历定位与多子步万有引力模拟。
              </p>

              <div className="space-y-1">
                <div className="font-semibold text-cyan-300">01. 视角操控与镜头追踪</div>
                <p className="text-slate-400">
                  左键拖拽可自由调整横偏角与俯仰角，滚轮缩放视野。双击任意星体可让镜头平滑跟随它公转；在控制面板中也可一键启动“太阳系漫游”。按 Esc 或双击空白处解除追踪。
                </p>
              </div>

              <div className="space-y-1">
                <div className="font-semibold text-amber-300">02. 历史天象与引力阱</div>
                <p className="text-slate-400">
                  切换至“基础控制”，可选择任意年份或一键跳转“1982 九星连珠”、“2000 五星聚会”、“2020 土木大合相”；开启“引力阱网格变形”可直观观察天体质量对时空网格的弯曲。
                </p>
              </div>

              <div className="space-y-1">
                <div className="font-semibold text-emerald-300">03. 引力沙盒与本地存档</div>
                <p className="text-slate-400">
                  在“引力沙盒”中开启 N-Body 模式后，可自定义陨星质量/初速并点击画布发射，或注入冲日彗星观察碰撞融合。自定义星系可保存至浏览器本地槽位，并支持 JSON 文件导入导出。
                </p>
              </div>
            </div>

            <div className="flex justify-end pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                className="bg-cyan-600 hover:bg-cyan-500 text-white font-semibold text-xs px-5 py-2 rounded-lg cursor-pointer transition whitespace-nowrap"
              >
                开始探索
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

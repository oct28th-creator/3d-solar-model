import { useState } from 'react';
import { CelestialBody, SimulationState } from './types';
import { CELESTIAL_BODIES } from './data/planets';
import OrbitsCanvas from './components/OrbitsCanvas';
import InfoCard from './components/InfoCard';
import ControlPanel from './components/ControlPanel';
import LessonsPanel from './components/LessonsPanel';
import SandboxPanel from './components/SandboxPanel';
import MusicPlayer from './components/MusicPlayer';
import { 
  Compass, 
  Settings2, 
  GraduationCap, 
  HelpCircle,
  Clock,
  Sparkles,
  Info,
  Layers,
  Globe,
  Sliders
} from 'lucide-react';

export default function App() {
  // 1. Core Selected Celestial Body (Defaults to Sun center)
  const [selectedId, setSelectedId] = useState<string>('sun');
  const [currentLessonId, setCurrentLessonId] = useState<string | null>('lesson_overview');
  const [activeSideTab, setActiveSideTab] = useState<'lessons' | 'controls' | 'sandbox'>('lessons');
  const [showGuideModal, setShowGuideModal] = useState<boolean>(false);

  // Customizable celestial bodies list state
  const [bodies, setBodies] = useState<CelestialBody[]>(CELESTIAL_BODIES);

  // Physics engine sandboxing states
  const [physicsMode, setPhysicsMode] = useState<boolean>(false);
  const [isAsteroidPending, setIsAsteroidPending] = useState<boolean>(false);
  const [chaosCounter, setChaosCounter] = useState<number>(0);
  const [eventLogs, setEventLogs] = useState<string[]>([
    '[系统] 太阳系引力碰撞沙盘初始化成功。',
    '[指南] 当前为解析圆轨模式。切换至“引力控制 & 撞击”页并开启“N-Body物理引力”即可启动万有引力和碰撞模拟！',
    '[提示] 可自由修改右侧星体大小质量、甚至直接在画布鼠标点击处发射高能流体流星陨行星！'
  ]);

  const handleAddLog = (msg: string) => {
    setEventLogs((prev) => [
      `[${new Date().toLocaleTimeString('zh-CN', { hour12: false })}] ${msg}`,
      ...prev
    ].slice(0, 50));
  };

  const handleResetDefaults = () => {
    setBodies(JSON.parse(JSON.stringify(CELESTIAL_BODIES))); // deep clone to guarantee reset
    setPhysicsMode(false);
    setIsAsteroidPending(false);
    setChaosCounter(0);
    setEventLogs([
      `[${new Date().toLocaleTimeString('zh-CN', { hour12: false })}] 成功重构经典太阳系教科书圆轨道分布环境！`
    ]);
  };

  const handleTogglePhysics = (active: boolean) => {
    setPhysicsMode(active);
    if (active) {
      handleAddLog('★ N-Body 物理引力计算机制已切替 [启动]！所有天体受重力相互拉扯摄动、支持偏心形变和融并撞击！');
    } else {
      handleAddLog('★ 平定重力。天体公转轨道恢复圆周解析圆轨道。');
    }
  };

  const handleTriggerAsteroidSpawn = () => {
    setIsAsteroidPending(true);
    handleAddLog('☄️ 发射流星就绪！请在黄道面 3D 视口中鼠标点击任意位置，陨击星将切切射入。');
  };

  const handleLaunchComet = (targetId: string, type: 'periodic' | 'crash') => {
    const targetBody = bodies.find((b) => b.id === targetId) || bodies[0];
    const targetName = targetBody.name;

    const cometId = `comet_${Date.now()}${type === 'crash' ? `_target_${targetId}` : ''}`;
    const cometName = type === 'periodic' ? '哈雷科特彗星-3C' : `☄️系外冲日彗星 (${targetName})`;

    const newComet: CelestialBody = {
      id: cometId,
      name: cometName,
      englishName: type === 'periodic' ? 'C/2026 P1' : `S/2026-${targetBody.englishName}`,
      type: 'comet',
      mass: '1.4 × 10¹⁵ kg',
      massRatio: 0.15, // visible mass signature
      diameter: 12,
      diameterRatio: 0.16,
      distFromSun: type === 'periodic' ? 22 : 36,
      distFromSunKm: type === 'periodic' ? '32.9 亿公里' : '53.8 亿公里',
      orbitalPeriod: type === 'periodic' ? 2500 : 900,
      orbitalPeriodText: type === 'periodic' ? '76 年周期公转' : '深空坠落撞击轨道',
      rotationPeriod: 52,
      rotationPeriodText: '52 小时',
      orbitalSpeed: 48,
      gravity: 0.002,
      gravityRatio: 0.0002,
      temperature: '-210°C 至 95°C',
      moonsCount: 0,
      moonsList: [],
      tilt: 18,
      inclination: type === 'periodic' ? 14 : 26,
      orbitColor: 'rgba(34, 211, 238, 0.55)',
      bodyColor: ['#FFFFFF', '#38BDF8', '#0369A1'],
      glowColor: 'rgba(34, 211, 238, 0.6)',
      description: type === 'periodic'
        ? '哈雷类周期性椭圆轨道冰晶彗星。拥有极高的轨道偏心率（超椭圆），在接近近日点时释放庞大的双色彗尾体系！'
        : `系外灭绝级星体冲日。因受 [${targetName}] 重力井捕捉，脱离原冥王行星外环带，呼啸向近日包络直接轰击冲锋！`,
      funFacts: [
        '挥发性彗头：由于近日太阳风高热，导致尘块水冰迅速升华喷射。',
        '极高偏心偏角：拥有超越常规行星的 20°-40° 的黄道轨道仰角倾斜。',
        '双色分离尾迹：弯曲的银灰色粉尘气尾与笔直的浅蓝色电离离子射线。'
      ],
      atmosphere: [
        { name: '冷凝水冰气体', percentage: '88%' },
        { name: '一氧化碳气体', percentage: '10%' },
        { name: '重硅酸盐尘埃', percentage: '2%' }
      ],
      structure: {
        core: '多孔冰尘结晶体核心，构造极脆弱容易碎裂。',
        mantle: '含有硫、挥发性固态挥发气合物的外围冻土包裹。',
        crustOrAtmosphere: '横跨数千万公里的巨大气流尘埃彗发套筒和尾翼。'
      },
      eccentricity: type === 'periodic' ? 0.88 : 0.98,
      perihelionAngle: Math.random() * Math.PI * 2,
    };

    setBodies((prev) => [...prev, newComet]);
    const welcomeMsg = type === 'periodic'
      ? `☄️ 新天体编组！[哈雷科特彗星-3C] 周期性冰彗星成功飞入，切入极高偏心率椭圆公转轨道，双色离尾正全力铺展！`
      : `☄️ 冲击发射！星系遭到系外重力畸变拉扯，[${cometName}] 毁灭级系外彗星已垂直折入内黄道面，直指目标 [${targetName}] 呼啸而去！`;
    handleAddLog(welcomeMsg);
  };

  const handleChaosTrigger = () => {
    setChaosCounter((prev) => prev + 1);
    handleAddLog('💥 警报！一键混沌引力爆发！星体被随机注入巨大轨道切向加速度，星系陷入彻底崩落！');
  };

  const handleClearLogs = () => {
    setEventLogs([]);
  };

  // 2. Primary Simulation Configuration
  const [state, setState] = useState<SimulationState>({
    isPlaying: true,
    timeScale: 1.5,
    orbitScale: 'schematic', 
    sizeScale: 'schematic',  
    showOrbits: true,
    showLabels: true,
    showGrid: true,
    showMoons: true,
    zoom: 1.1,
    pitch: 45,
    yaw: 135,
    autoRotate: false,
  });

  // State updater supporting both partial objects and updater functions
  const handleUpdateState = (
    updater: Partial<SimulationState> | ((prev: SimulationState) => Partial<SimulationState>)
  ) => {
    setState((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      return { ...prev, ...next };
    });
  };

  const selectedBody = bodies.find((b) => b.id === selectedId) || bodies[0];

  return (
    <div id="solar-app-root" className="min-h-screen w-full bg-[#05070a] text-slate-200 flex flex-col font-sans overflow-x-hidden selection:bg-blue-500/30 selection:text-blue-300">
      
      {/* Sleek Radial cosmic background gradient matching the theme's spec */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_#111827_0%,_#05070a_100%)] pointer-events-none z-0" />

      {/* Title Bar (Sleek Observatory Header with border line matching style guidelines) */}
      <header className="relative z-10 shrink-0 border-b border-slate-800/60 bg-[#05070a]/90 backdrop-blur-md px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="relative flex items-center justify-center w-9 h-9 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-500 shadow-inner">
            <Globe className="w-5 h-5 text-white animate-spin-slow" />
            <div className="absolute inset-0 rounded-xl border border-white/20 animate-pulse" />
          </div>
          <div>
            <h1 className="text-base font-light tracking-tight text-white flex items-center gap-2">
              <span>Cosmic<span className="font-bold text-blue-400">Sim</span></span>
              <span className="text-[9px] uppercase tracking-wider bg-blue-950 text-blue-400 px-1.5 py-0.5 rounded border border-blue-900/40 font-mono font-normal">
                SYS v2.5
              </span>
            </h1>
            <p className="text-[10px] text-slate-500 uppercase tracking-[0.25em] mt-0.5 font-bold">
              Interactive Solar Laboratory • 3D太阳系教学演示
            </p>
          </div>
        </div>

        {/* Outer right header details: timezone/helper */}
        <div className="flex items-center gap-4">
          <div className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0a0d14]/80 border border-slate-800/80 text-[10px] text-slate-400 font-mono">
            <Clock className="w-3.5 h-3.5 text-blue-400" />
            观测基准时间：{new Date().toLocaleString('zh-CN', { hour12: false })}
          </div>

          <button
            onClick={() => setShowGuideModal(true)}
            className="flex items-center gap-1 text-[11px] font-medium text-slate-300 hover:text-blue-400 border border-slate-800 hover:border-blue-800/40 px-3 py-1.5 rounded-lg bg-[#0a0d14]/40 transition cursor-pointer"
          >
            <HelpCircle className="w-3.5 h-3.5" />
            使用指南
          </button>
        </div>
      </header>

      {/* Main Observatory Workspace Panel */}
      <main className="relative z-10 flex-1 grid grid-cols-1 lg:grid-cols-12 gap-5 p-5 min-h-[calc(100vh-77px)] overflow-hidden">
        
        {/* COLUMN 1: Learning Board & flight controllers (Left Side) (Span 3) */}
        <div className="lg:col-span-3 flex flex-col gap-4 min-w-0 h-full max-h-[calc(100vh-117px)] xl:max-h-[820px] overflow-hidden">
          
          {/* Top segment tabs selector to switch compact column elements */}
          <div className="grid grid-cols-3 p-1 bg-[#0a0d14]/95 border border-slate-800/85 rounded-xl text-[10px] md:text-xs">
            <button
              onClick={() => setActiveSideTab('lessons')}
              className={`py-2 rounded-lg flex flex-col sm:flex-row items-center justify-center gap-1 transition duration-200 cursor-pointer ${
                activeSideTab === 'lessons'
                  ? 'bg-blue-600/10 text-blue-400 border border-blue-900/40 font-bold shadow-md'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <GraduationCap className="w-3.5 h-3.5 shrink-0" />
              <span>微课教学</span>
            </button>
            <button
              onClick={() => setActiveSideTab('controls')}
              className={`py-2 rounded-lg flex flex-col sm:flex-row items-center justify-center gap-1 transition duration-200 cursor-pointer ${
                activeSideTab === 'controls'
                  ? 'bg-blue-600/10 text-blue-400 border border-blue-900/40 font-bold shadow-md'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Settings2 className="w-3.5 h-3.5 shrink-0" />
              <span>基础控制</span>
            </button>
            <button
              onClick={() => setActiveSideTab('sandbox')}
              className={`py-2 rounded-lg flex flex-col sm:flex-row items-center justify-center gap-1 transition duration-200 cursor-pointer ${
                activeSideTab === 'sandbox'
                  ? 'bg-blue-600/10 text-blue-400 border border-blue-900/40 font-bold shadow-md'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Sliders className="w-3.5 h-3.5 shrink-0" />
              <span>沙盒微调</span>
            </button>
          </div>

          {/* Active section body */}
          <div className="flex-1 overflow-y-auto pr-0.5 space-y-4">
            {activeSideTab === 'lessons' ? (
              <LessonsPanel
                currentLessonId={currentLessonId}
                onSelectLesson={setCurrentLessonId}
                state={state}
                onChangeState={handleUpdateState}
                onSelectPlanet={setSelectedId}
              />
            ) : activeSideTab === 'controls' ? (
              <ControlPanel
                state={state}
                onChangeState={handleUpdateState}
                selectedId={selectedId}
                onSelect={setSelectedId}
              />
            ) : (
              <SandboxPanel
                bodies={bodies}
                onChangeBodies={setBodies}
                selectedId={selectedId}
                onSelectBody={setSelectedId}
                physicsMode={physicsMode}
                onTogglePhysics={handleTogglePhysics}
                onLaunchAsteroid={handleTriggerAsteroidSpawn}
                isAsteroidPending={isAsteroidPending}
                onChaosTrigger={handleChaosTrigger}
                onLaunchComet={handleLaunchComet}
                eventLogs={eventLogs}
                onClearLogs={handleClearLogs}
                onResetDefaults={handleResetDefaults}
              />
            )}
          </div>

          {/* Persistent Cosmic Background Music Studio */}
          <MusicPlayer currentBody={selectedBody} />
        </div>

        {/* COLUMN 2: Grand central orbital Canvas rendering viewport (Span 6) */}
        <div className="lg:col-span-6 flex flex-col bg-[#05070a]/40 border border-slate-800/60 rounded-2xl overflow-hidden min-h-[450px] lg:h-full max-h-[calc(100vh-117px)] xl:max-h-[820px] shadow-2xl relative">
          
          {/* Helper title header inside the map view */}
          <div className="absolute top-4 right-4 z-10 flex items-center gap-2">
            <span className="text-[10px] bg-[#0a0d14]/90 backdrop-blur-md text-slate-300 font-mono px-2 py-1 border border-slate-800/60 rounded-md">
              视场对焦：<span className="text-blue-400 font-bold">{selectedBody.name} ({selectedBody.englishName})</span>
            </span>
          </div>

          {/* Dynamic Interactive 3D Canvas element */}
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
              chaosCounter={chaosCounter}
            />
          </div>

          {/* Visual Bottom instruction rail */}
          <div className="shrink-0 bg-[#0a0d14]/95 border-t border-slate-800/60 p-3 flex justify-between items-center text-[11px] text-slate-400 select-none font-sans px-4">
            <span className="flex items-center gap-1.5">
              <Compass className="w-3 text-blue-400 animate-spin-slow" />
              操作提示：左键拖拽可旋转星体轨盘，滚轮进行视野缩放
            </span>
            <div className="flex gap-4">
              <span className="hidden md:inline">● 双击定轨</span>
              <span className="hidden md:inline">● 左击选星</span>
            </div>
          </div>
        </div>

        {/* COLUMN 3: Detailed celestial parameters dossier panel (Right Side) (Span 3) */}
        <div className="lg:col-span-3 h-full max-h-[calc(100vh-117px)] xl:max-h-[820px] overflow-hidden min-w-0 flex flex-col">
          <InfoCard body={selectedBody} />
        </div>

      </main>

      {/* Guide/Instruction Overlay Modal Popup if clicked */}
      {showGuideModal && (
        <div className="fixed inset-0 bg-[#05070a]/80 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-[#0a0d14] border border-slate-800 rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl p-6 relative font-sans space-y-4">
            <h2 className="text-base font-bold text-white flex items-center gap-2 border-b border-slate-800/80 pb-3">
              <GraduationCap className="w-5 h-5 text-blue-400 animate-pulse" />
              <span>太阳系模拟演示教案与使用指南</span>
            </h2>
            
            <div className="space-y-3.5 text-xs text-slate-300 leading-relaxed max-h-[350px] overflow-y-auto pr-1">
              <p>
                本演示系统是专为中小学地理及天文学科普设计的互动教具，通过自研的 <b>3D 轨道射投影引擎</b> 进行高帧率模拟。
              </p>

              <div className="space-y-2">
                <div className="font-bold text-blue-400 flex items-center gap-2">
                  <span className="w-1 h-3 bg-blue-400 inline-block rounded" />
                  1. 黄道倾角与 3D 视角自由操控
                </div>
                <p className="pl-3 text-slate-400">
                  按住鼠标左键在星系内任意拖拽更新视角，控制 <b>Yaw(横偏自转角)</b> 和 <b>Pitch(黄道俯仰夹角)</b>。你可以将视角切到 5° 左右俯视角，清晰直观地展示矮行星冥王星和水星如何斜穿过平整的黄道坐标平面网格。
                </p>
              </div>

              <div className="space-y-2">
                <div className="font-bold text-emerald-400 flex items-center gap-2">
                  <span className="w-1 h-3 bg-emerald-400 inline-block rounded" />
                  2. 示意对比 vs 真实天文学间距
                </div>
                <p className="pl-3 text-slate-400">
                  由于宇宙天体实际体积、距离悬殊（如海王星距日是水星的百倍），在<b>“真实分布”</b>和<b>“等比大小”</b>下难以近距离看清表面特征。切换到<b>“示意分布/示意对等”</b>，系统采用对数对等渲染大小和距离，即可清晰辨别自转与构造。
                </p>
              </div>

              <div className="space-y-2">
                <div className="font-bold text-indigo-400 flex items-center gap-2">
                  <span className="w-1 h-3 bg-indigo-400 inline-block rounded" />
                  3. 交互式微课与学习讲点
                </div>
                <p className="pl-3 text-slate-400">
                  点击左侧 <b>"交互式微课"</b> 模块，包含《太阳系概览》、《体积大小对比》、《开普勒开行速差》等四个精品教学场景，系统将自动锁定目标教具并配合生成文字讲点板书，方便授课配合。
                </p>
              </div>

              <div className="bg-[#05070a] p-3 rounded-xl border border-slate-800/80 text-[11px] text-slate-400">
                本程序支持客户端离线高帧率运算，无需依赖外部渲染开销，完美保障教室环境流畅操作。
              </div>
            </div>

            <div className="flex justify-end pt-2 border-t border-slate-800">
              <button
                onClick={() => setShowGuideModal(false)}
                className="bg-blue-600 hover:bg-blue-500 active:scale-95 text-white font-bold text-xs px-5 py-2.5 rounded-lg shadow-lg cursor-pointer transition-colors uppercase tracking-wider"
              >
                开始奇妙的探索
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

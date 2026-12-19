import { useEffect, useRef, useState } from 'react';
import { CelestialBody } from '../types';
import {
  Globe,
  Orbit,
  Thermometer,
  Moon,
  Layers,
  Sparkles,
  Scale,
  Compass,
  ChevronRight,
  Navigation,
} from 'lucide-react';

interface InfoCardProps {
  body: CelestialBody;
  isFollowing: boolean;
  onToggleFollow: (id: string) => void;
}

export default function InfoCard({ body, isFollowing, onToggleFollow }: InfoCardProps) {
  const [activeTab, setActiveTab] = useState<'specs' | 'structure' | 'facts'>('specs');
  const miniCanvasRef = useRef<HTMLCanvasElement>(null);

  // Mini rotating preview canvas with Hi-DPI scaling and retrograde support
  useEffect(() => {
    let animId: number;
    const canvas = miniCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = 280;
    const h = 176;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    let angle = 0;

    const drawSpinningBody = () => {
      const cx = w / 2;
      const cy = h / 2 - 8;
      const r = 46;

      ctx.clearRect(0, 0, w, h);

      const bgGlow = ctx.createRadialGradient(cx, cy, 4, cx, cy, r * 1.65);
      bgGlow.addColorStop(0, body.glowColor);
      bgGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.globalAlpha = 0.22;
      ctx.fillStyle = bgGlow;
      ctx.fillRect(0, 0, w, h);
      ctx.globalAlpha = 1;

      const speedSign = body.rotationPeriod < 0 ? -1 : 1;
      angle += 0.012 * speedSign;

      if (body.type === 'comet' || body.id.includes('comet')) {
        const tailGrd = ctx.createLinearGradient(cx, cy, cx + r * 2.1, cy - r * 1.5);
        tailGrd.addColorStop(0, 'rgba(224, 242, 254, 0.9)');
        tailGrd.addColorStop(0.3, 'rgba(56, 189, 248, 0.35)');
        tailGrd.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.strokeStyle = tailGrd;
        ctx.lineWidth = 10;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + r * 2.1, cy - r * 1.5);
        ctx.stroke();
      }

      const hasRings = body.id === 'saturn' || body.id === 'uranus';
      const tiltRad = body.id === 'uranus' ? 1.3 : 0.26;
      if (hasRings) {
        ctx.strokeStyle = body.id === 'saturn' ? 'rgba(245, 208, 128, 0.32)' : 'rgba(103, 232, 249, 0.22)';
        ctx.lineWidth = body.id === 'saturn' ? 14 : 4;
        ctx.beginPath();
        ctx.ellipse(cx, cy, r * 1.78, r * 0.38, tiltRad, Math.PI, Math.PI * 2, false);
        ctx.stroke();
      }

      const bodyGrd = ctx.createRadialGradient(cx - r * 0.35, cy - r * 0.35, r * 0.1, cx, cy, r);
      bodyGrd.addColorStop(0, body.bodyColor[0] || '#FFF');
      bodyGrd.addColorStop(0.55, body.bodyColor[1] || '#94A3B8');
      bodyGrd.addColorStop(1, body.bodyColor[2] || '#0F172A');
      ctx.fillStyle = bodyGrd;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.clip();

      if (body.type === 'gas_giant') {
        const bands = body.id === 'jupiter' ? 7 : 4;
        for (let i = 0; i < bands; i++) {
          const dy = cy - r + (r * 2 * (i + 1)) / (bands + 1);
          ctx.fillStyle = i % 2 === 0 ? 'rgba(0, 0, 0, 0.12)' : 'rgba(255, 255, 255, 0.1)';
          ctx.fillRect(cx - r, dy - 4, r * 2, 8);
        }
        if (body.id === 'jupiter') {
          const spotX = cx + Math.sin(angle * 1.6) * r * 0.7;
          if (Math.cos(angle * 1.6) > -0.2) {
            ctx.fillStyle = 'rgba(220, 38, 38, 0.7)';
            ctx.beginPath();
            ctx.ellipse(spotX, cy + r * 0.3, r * 0.22, r * 0.13, 0, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      } else if (body.id === 'earth') {
        ctx.fillStyle = 'rgba(34, 197, 94, 0.5)';
        for (let c = 0; c < 3; c++) {
          const ca = angle * 1.2 + c * 2.1;
          if (Math.cos(ca) > -0.2) {
            ctx.beginPath();
            ctx.ellipse(cx + Math.sin(ca) * r * 0.72, cy + (c - 1) * r * 0.32, r * 0.3, r * 0.18, 0.25, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        ctx.fillStyle = 'rgba(248, 250, 252, 0.7)';
        ctx.fillRect(cx - r, cy - r, r * 2, 9);
        ctx.fillRect(cx - r, cy + r - 9, r * 2, 9);
      } else if (body.id === 'sun') {
        for (let s = 0; s < 5; s++) {
          const sa = angle * 1.1 + s * (Math.PI / 2.5);
          ctx.fillStyle = 'rgba(254, 240, 138, 0.35)';
          ctx.beginPath();
          ctx.arc(cx + r * 0.58 * Math.cos(sa), cy + r * 0.42 * Math.sin(sa * 0.7), r * 0.13, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        for (let c = 0; c < 5; c++) {
          const ca = angle * 1.4 + c * 1.25;
          if (Math.cos(ca) > -0.15) {
            ctx.fillStyle = 'rgba(15, 23, 42, 0.2)';
            ctx.beginPath();
            ctx.arc(cx + r * 0.72 * Math.sin(ca), cy + ((c % 3) - 1) * r * 0.28, r * 0.11, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      const shadowGrd = ctx.createRadialGradient(cx + r * 0.42, cy + r * 0.38, r * 0.45, cx + r * 0.42, cy + r * 0.38, r * 1.05);
      shadowGrd.addColorStop(0, 'rgba(0,0,0,0)');
      shadowGrd.addColorStop(0.75, 'rgba(2,6,23,0.55)');
      shadowGrd.addColorStop(1, 'rgba(2,6,23,0.88)');
      ctx.fillStyle = shadowGrd;
      ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
      ctx.restore();

      if (hasRings) {
        ctx.strokeStyle = body.id === 'saturn' ? 'rgba(245, 208, 128, 0.62)' : 'rgba(103, 232, 249, 0.4)';
        ctx.lineWidth = body.id === 'saturn' ? 14 : 4;
        ctx.beginPath();
        ctx.ellipse(cx, cy, r * 1.78, r * 0.38, tiltRad, 0, Math.PI, false);
        ctx.stroke();
      }

      animId = requestAnimationFrame(drawSpinningBody);
    };

    drawSpinningBody();
    return () => cancelAnimationFrame(animId);
  }, [body]);

  const getComparisonScale = (val: number, maxVal = 2.6) => {
    if (val <= 0) return 0;
    return (Math.max(0.04, Math.min(val, maxVal)) / maxVal) * 100;
  };

  const getGasBarWidth = (percentage: string) => {
    if (percentage.toLowerCase().includes('ppm')) {
      return 3; // tiny trace amount
    }
    const parsed = parseFloat(percentage);
    if (Number.isNaN(parsed)) return 0;
    return Math.max(2, Math.min(100, parsed));
  };

  const typeInfo =
    body.type === 'star'
      ? { label: '恒星', color: 'text-amber-300' }
      : body.type === 'terrestrial'
        ? { label: '类地岩石行星', color: 'text-orange-300' }
        : body.type === 'gas_giant'
          ? { label: '气态/冰巨星', color: 'text-cyan-300' }
          : body.type === 'comet'
            ? { label: '冰尘彗星', color: 'text-sky-300' }
            : { label: '矮行星', color: 'text-violet-300' };

  return (
    <div className="flex flex-col h-full bg-slate-900/90 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl">
      {/* Preview viewport */}
      <div className="relative w-full h-[176px] flex items-center justify-center border-b border-slate-800 bg-slate-950/80 shrink-0">
        <canvas ref={miniCanvasRef} className="w-[280px] h-[176px] max-w-full" />

        <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between gap-2">
          <div className="pointer-events-none min-w-0">
            <h2 className="text-lg font-bold tracking-tight text-white flex items-baseline gap-2">
              <span className="truncate">{body.name}</span>
              <span className="text-[11px] font-mono text-slate-400 font-normal">
                {body.englishName}
              </span>
            </h2>
            <p className={`text-[11px] mt-0.5 ${typeInfo.color}`}>
              {typeInfo.label} · 倾角 {body.inclination}°
            </p>
          </div>

          <button
            type="button"
            onClick={() => onToggleFollow(body.id)}
            className={`px-2.5 py-1 rounded-md text-[11px] font-medium border transition cursor-pointer flex items-center gap-1 whitespace-nowrap shrink-0 ${
              isFollowing
                ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/50'
                : 'bg-slate-900/90 text-slate-300 border-slate-700 hover:text-white'
            }`}
          >
            <Navigation className="w-3 h-3" />
            {isFollowing ? '追踪中' : '追踪'}
          </button>
        </div>
      </div>

      {/* Description */}
      <div className="px-4 py-3 bg-slate-950/50 text-xs text-slate-300 border-b border-slate-800 leading-relaxed shrink-0">
        {body.description}
      </div>

      {/* Tabs */}
      <div className="grid grid-cols-3 bg-slate-950 border-b border-slate-800 p-1 text-xs shrink-0">
        {[
          { id: 'specs' as const, label: '基本参数', Icon: Compass },
          { id: 'structure' as const, label: '物理构造', Icon: Layers },
          { id: 'facts' as const, label: '科普常识', Icon: Sparkles },
        ].map(({ id, label, Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setActiveTab(id)}
            className={`py-1.5 rounded-lg flex items-center justify-center gap-1.5 transition cursor-pointer whitespace-nowrap ${
              activeTab === id
                ? 'bg-slate-800 text-white font-medium'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
            }`}
          >
            <Icon className="w-3.5 h-3.5" />
            {label}
          </button>
        ))}
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto panel-scroll p-4 space-y-4">
        {activeTab === 'specs' && (
          <div className="space-y-3.5 text-xs">
            <div className="grid grid-cols-2 gap-2.5">
              <div className="bg-slate-800/40 rounded-xl p-3 border border-slate-800">
                <div className="text-[11px] text-slate-400">赤道直径</div>
                <div className="text-sm font-semibold text-white mt-1 font-mono tabular-nums">
                  {body.diameter.toLocaleString()} <span className="text-[10px] text-slate-400">km</span>
                </div>
                {body.id !== 'sun' && (
                  <div className="text-[10px] text-slate-400 mt-1 font-mono tabular-nums">
                    {body.diameterRatio}× 地球
                  </div>
                )}
              </div>

              <div className="bg-slate-800/40 rounded-xl p-3 border border-slate-800">
                <div className="text-[11px] text-slate-400">日均距离</div>
                <div className="text-sm font-semibold text-white mt-1 font-mono tabular-nums">
                  {body.distFromSun.toFixed(body.distFromSun >= 10 ? 1 : 3)}{' '}
                  <span className="text-[10px] text-slate-400">AU</span>
                </div>
                <div className="text-[10px] text-slate-400 mt-1 truncate">{body.distFromSunKm || '动态轨道'}</div>
              </div>
            </div>

            <div className="bg-slate-950/50 rounded-xl border border-slate-800 divide-y divide-slate-800/80">
              <div className="flex items-center justify-between gap-2 p-2.5">
                <span className="text-slate-400 flex items-center gap-1.5 shrink-0">
                  <Scale className="w-3.5 h-3.5 text-amber-400" /> 质量
                </span>
                <span className="text-slate-100 font-mono tabular-nums text-[11px] text-right">{body.mass}</span>
              </div>
              <div className="flex items-center justify-between gap-2 p-2.5">
                <span className="text-slate-400 flex items-center gap-1.5 shrink-0">
                  <Orbit className="w-3.5 h-3.5 text-cyan-400" /> 公转周期
                </span>
                <span className="text-slate-100 font-mono tabular-nums text-[11px] text-right">{body.orbitalPeriodText}</span>
              </div>
              <div className="flex items-center justify-between gap-2 p-2.5">
                <span className="text-slate-400 flex items-center gap-1.5 shrink-0">
                  <Globe className="w-3.5 h-3.5 text-emerald-400" /> 自转周期
                </span>
                <span className="text-slate-100 font-mono tabular-nums text-[11px] text-right">{body.rotationPeriodText}</span>
              </div>
              <div className="flex items-center justify-between gap-2 p-2.5">
                <span className="text-slate-400 flex items-center gap-1.5 shrink-0">
                  <Thermometer className="w-3.5 h-3.5 text-rose-400" /> 表面温度
                </span>
                <span className="text-amber-300 font-mono tabular-nums text-[11px] text-right">{body.temperature}</span>
              </div>
              <div className="flex items-center justify-between gap-2 p-2.5">
                <span className="text-slate-400 flex items-center gap-1.5 shrink-0">
                  <Moon className="w-3.5 h-3.5 text-violet-400" /> 已知卫星
                </span>
                <span className="text-slate-100 font-mono tabular-nums text-[11px]">{body.moonsCount} 颗</span>
              </div>
            </div>

            {body.id !== 'sun' && (
              <div className="bg-slate-950/60 rounded-xl p-3 border border-slate-800 space-y-2.5">
                <h3 className="text-[11px] font-semibold text-slate-200">与地球倍率对比</h3>

                <div className="space-y-1">
                  <div className="flex justify-between text-[10px] text-slate-400 font-mono tabular-nums">
                    <span>表面重力 ({body.gravity} m/s²)</span>
                    <span className="text-slate-200">{body.gravityRatio}x</span>
                  </div>
                  <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
                    <div
                      className="bg-emerald-500 h-full rounded-full transition-all duration-300"
                      style={{ width: `${getComparisonScale(body.gravityRatio, 2.6)}%` }}
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between text-[10px] text-slate-400 font-mono tabular-nums">
                    <span>质量倍率（对数尺）</span>
                    <span className="text-slate-200">
                      {body.massRatio >= 1 ? `${Math.round(body.massRatio)}x` : `${body.massRatio}x`}
                    </span>
                  </div>
                  <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
                    <div
                      className="bg-cyan-500 h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${getComparisonScale(
                          body.massRatio <= 1 ? body.massRatio : 1 + Math.log10(body.massRatio),
                          4.5
                        )}%`,
                      }}
                    />
                  </div>
                </div>
              </div>
            )}

            {body.moonsCount > 0 && body.moonsList.length > 0 && (
              <div className="text-[11px] space-y-1">
                <div className="font-semibold text-slate-300">代表卫星</div>
                <p className="text-slate-400 leading-relaxed">{body.moonsList.join(' · ')}</p>
              </div>
            )}
          </div>
        )}

        {activeTab === 'structure' && (
          <div className="space-y-3 text-xs">
            {[
              { idx: '01', title: '中心核心', text: body.structure.core, tone: 'text-rose-300' },
              { idx: '02', title: '中间地幔 / 内部层', text: body.structure.mantle, tone: 'text-amber-300' },
              {
                idx: '03',
                title: body.type === 'terrestrial' ? '地壳与表层' : '外圈气层 / 包络',
                text: body.structure.crustOrAtmosphere,
                tone: 'text-cyan-300',
              },
            ].map((layer) => (
              <div key={layer.idx} className="bg-slate-800/35 p-3 rounded-xl border border-slate-800 space-y-1">
                <div className={`font-semibold text-xs ${layer.tone}`}>
                  {layer.idx}. {layer.title}
                </div>
                <p className="text-slate-300 leading-relaxed text-[11px]">{layer.text}</p>
              </div>
            ))}

            {body.atmosphere.length > 0 && (
              <div className="space-y-2 border-t border-slate-800 pt-3">
                <span className="font-semibold text-slate-200 text-xs">主要大气组分</span>
                <div className="space-y-2">
                  {body.atmosphere.map((gas, idx) => (
                    <div key={idx} className="space-y-1">
                      <div className="flex justify-between text-[11px] text-slate-400 font-mono tabular-nums">
                        <span className="font-sans text-slate-300">{gas.name}</span>
                        <span>{gas.percentage}</span>
                      </div>
                      <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-cyan-500 to-blue-500"
                          style={{ width: `${getGasBarWidth(gas.percentage)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === 'facts' && (
          <div className="space-y-3">
            {body.funFacts.length === 0 ? (
              <div className="text-center text-slate-500 py-6 text-xs">此天体暂无额外科普词条</div>
            ) : (
              body.funFacts.map((fact, idx) => (
                <div
                  key={idx}
                  className="bg-slate-800/35 p-3 rounded-xl border border-slate-800 text-[11px] leading-relaxed text-slate-300 flex items-start gap-2"
                >
                  <ChevronRight className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                  <span>{fact}</span>
                </div>
              ))
            )}
          </div>
        )}
      </div>

      <div className="bg-slate-950 px-3 py-2 text-center text-[10px] text-slate-500 border-t border-slate-800 select-none shrink-0">
        数据参考自 NASA 与公开天文学资料
      </div>
    </div>
  );
}

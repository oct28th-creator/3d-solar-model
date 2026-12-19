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
  Info
} from 'lucide-react';

interface InfoCardProps {
  body: CelestialBody;
}

export default function InfoCard({ body }: InfoCardProps) {
  const [activeTab, setActiveTab] = useState<'specs' | 'structure' | 'facts'>('specs');
  const miniCanvasRef = useRef<HTMLCanvasElement>(null);

  // Mini canvas spinning preview animation
  useEffect(() => {
    let animId: number;
    const canvas = miniCanvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let angle = 0;

    const drawSpinningBody = () => {
      const w = canvas.width;
      const h = canvas.height;
      const cx = w / 2;
      const cy = h / 2;
      const r = Math.min(w, h) * 0.34;

      ctx.clearRect(0, 0, w, h);

      // Draw space glow background
      const bgGlow = ctx.createRadialGradient(cx, cy, 2, cx, cy, r * 1.5);
      bgGlow.addColorStop(0, 'rgba(31, 41, 55, 0.45)');
      bgGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = bgGlow;
      ctx.fillRect(0, 0, w, h);

      // Rotate angle over time
      angle += 0.008;

      // Draw Comet tail backdrop if type is comet
      if (body.type === 'comet' || body.id.includes('comet')) {
        ctx.save();
        const tx = cx + r * 1.8;
        const ty = cy - r * 1.8;

        const tailGrd = ctx.createLinearGradient(cx, cy, tx, ty);
        tailGrd.addColorStop(0, 'rgba(34, 211, 238, 0.45)');
        tailGrd.addColorStop(0.3, 'rgba(14, 165, 233, 0.2)');
        tailGrd.addColorStop(1, 'rgba(0,0,0,0)');

        ctx.fillStyle = tailGrd;
        ctx.beginPath();
        ctx.moveTo(cx - r * 0.4, cy + r * 0.4);
        ctx.quadraticCurveTo(cx + r * 0.3, cy - r * 0.3, tx - r, ty + r);
        ctx.lineTo(tx + r, ty - r);
        ctx.quadraticCurveTo(cx + r * 1.2, cy + r * 0.1, cx + r * 0.4, cy - r * 0.4);
        ctx.closePath();
        ctx.fill();

        // Ion tail streak
        const ionGrd = ctx.createLinearGradient(cx, cy, tx * 1.2, ty * 1.2);
        ionGrd.addColorStop(0, '#FFFFFF');
        ionGrd.addColorStop(0.2, 'rgba(6, 182, 212, 0.7)');
        ionGrd.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.strokeStyle = ionGrd;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + r * 2.2, cy - r * 2.2);
        ctx.stroke();

        ctx.restore();
      }

      // Draw Saturn/Uranus background ring segment
      const hasRings = body.id === 'saturn' || body.id === 'uranus';
      const tiltRad = 15 * Math.PI / 180; // axial skew

      if (hasRings) {
        ctx.strokeStyle = body.id === 'saturn' ? 'rgba(245, 158, 11, 0.18)' : 'rgba(34, 211, 238, 0.12)';
        ctx.lineWidth = r * 0.3;
        ctx.beginPath();
        ctx.ellipse(cx, cy, r * 1.8, r * 0.4, tiltRad, Math.PI, 2 * Math.PI, false);
        ctx.stroke();
      }

      // Draw Main Gradient sphere
      // Light source shines from upper-left (representing dynamic cosmic ray)
      const lx = cx - r * 0.3;
      const ly = cy - r * 0.35;
      const bodyGrd = ctx.createRadialGradient(lx, ly, r * 0.1, cx, cy, r);
      bodyGrd.addColorStop(0, body.bodyColor[0]);
      bodyGrd.addColorStop(0.5, body.bodyColor[1] || '#999');
      bodyGrd.addColorStop(1, '#050510'); // Dark side shadow

      ctx.fillStyle = bodyGrd;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();

      // Draw atmosphere glow ring
      const atmGrd = ctx.createRadialGradient(cx, cy, r * 0.85, cx, cy, r * 1.155);
      atmGrd.addColorStop(0, body.glowColor);
      atmGrd.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = atmGrd;
      ctx.beginPath();
      ctx.arc(cx, cy, r * 1.155, 0, Math.PI * 2);
      ctx.fill();

      // Draw superficial surface markings (stripes/craters/spots) to show spin rotation!
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.clip(); // Keep surface features inside the planetary boundary

      // Procedural lines/dots traveling horizontally across the sphere
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
      ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
      
      const speedX = body.rotationPeriod < 0 ? -1 : 1; // retrograde rotates opposite

      if (body.type === 'gas_giant') {
        // Render atmospheric bands moving across
        const bandsCount = body.id === 'jupiter' ? 7 : 4;
        for (let idx = 0; idx < bandsCount; idx++) {
          const dy = cy - r + (r * 2 * (idx + 1)) / (bandsCount + 1);
          const height = r * 0.15 * (1 + 0.5 * Math.sin(idx));
          const offset = angle * speedX * 45 * (1 + idx * 0.2);

          ctx.fillStyle = idx % 2 === 0 ? 'rgba(0, 0, 0, 0.08)' : 'rgba(255, 255, 255, 0.05)';
          ctx.beginPath();
          // Sine wave representation of gas bands
          ctx.moveTo(cx - r, dy);
          for (let sx = cx - r; sx <= cx + r; sx += 5) {
            const hShift = Math.sin((sx + offset) * 0.03) * 3;
            ctx.lineTo(sx, dy + hShift + height / 2);
          }
          ctx.lineTo(cx + r, dy + height);
          ctx.lineTo(cx - r, dy + height);
          ctx.closePath();
          ctx.fill();
        }

        // Draw Great Red Spot for Jupiter
        if (body.id === 'jupiter') {
          const spotX = cx + r * 0.3 * Math.sin(angle * 1.8);
          // Only show spot if rotating in front
          if (Math.cos(angle * 1.8) > -0.2) {
            ctx.fillStyle = 'rgba(220, 38, 38, 0.6)';
            ctx.beginPath();
            ctx.ellipse(spotX, cy + r * 0.4, r * 0.22, r * 0.13, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = 'rgba(251, 146, 60, 0.3)';
            ctx.lineWidth = 1.5;
            ctx.stroke();
          }
        }
      } else if (body.id === 'sun') {
        // Sun solar flares spots
        for (let s = 0; s < 5; s++) {
          const sa = angle * 1.4 + s * (Math.PI / 2.5);
          const sx = cx + r * 0.65 * Math.cos(sa);
          const sy = cy + r * 0.45 * Math.sin(sa * 0.5);
          ctx.fillStyle = 'rgba(254, 240, 138, 0.4)';
          ctx.beginPath();
          ctx.arc(sx, sy, r * 0.12 * Math.abs(Math.sin(sa)), 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        // Terrestrial craters or tectonic markings
        for (let c = 0; c < 8; c++) {
          const ca = angle * 2.2 * speedX + c * (Math.PI / 4.0);
          const cxPos = cx + r * 0.8 * Math.cos(ca);
          const cyPos = cy + r * 0.7 * Math.sin(ca) * 0.3; // projection squish
          
          if (Math.sin(ca) > -0.2) { // only front-facing
            ctx.fillStyle = 'rgba(255, 255, 255, 0.04)';
            ctx.strokeStyle = 'rgba(0, 0, 0, 0.15)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.arc(cxPos, cyPos, r * (c % 2 === 0 ? 0.08 : 0.14), 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          }
        }
      }

      // Add simple planet shadow shader to match the lighting offset
      const shadowGrd = ctx.createRadialGradient(
        cx + r * 0.4, cy + r * 0.4, r * 0.6,
        cx + r * 0.4, cy + r * 0.4, r * 1.05
      );
      shadowGrd.addColorStop(0, 'rgba(0, 0, 0, 0)');
      shadowGrd.addColorStop(0.75, 'rgba(0, 0, 0, 0.5)');
      shadowGrd.addColorStop(1, 'rgba(0, 0, 0, 0.85)');
      ctx.fillStyle = shadowGrd;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();

      // Front ring segment overlapping (to place the ring perfectly in front of planet center)
      if (hasRings) {
        ctx.strokeStyle = body.id === 'saturn' ? 'rgba(245, 158, 11, 0.45)' : 'rgba(34, 211, 238, 0.3)';
        ctx.lineWidth = r * 0.3;
        ctx.beginPath();
        ctx.ellipse(cx, cy, r * 1.8, r * 0.4, tiltRad, 0, Math.PI, false);
        ctx.stroke();
      }

      animId = requestAnimationFrame(drawSpinningBody);
    };

    drawSpinningBody();
    return () => cancelAnimationFrame(animId);
  }, [body]);

  // Visual metrics comparison with Earth (1 = Earth equivalence)
  const getComparisonScale = (val: number, maxVal = 2.6) => {
    // Return percentage width for the progress bar
    if (val === 0) return 0;
    const clamped = Math.max(0.04, Math.min(val, maxVal));
    return (clamped / maxVal) * 100;
  };

  return (
    <div className="flex flex-col h-full bg-gray-900 border border-gray-800 rounded-2xl overflow-hidden shadow-2xl">
      {/* 1. Immersive Holographic spinning header */}
      <div className="relative w-full h-[180px] flex items-center justify-center border-b border-gray-800/80 bg-slate-900/40">
        <div className="absolute inset-0 bg-radial-at-t from-gray-800/20 to-transparent"></div>
        
        {/* Spinning planet viewport */}
        <canvas 
          ref={miniCanvasRef} 
          width={280} 
          height={180} 
          className="relative max-w-full z-10"
        />

        {/* Selected Floating Name & Category Tag */}
        <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between z-10 pointer-events-none">
          <div>
            <h2 className="text-xl font-bold tracking-tight text-white flex items-baseline gap-2">
              {body.name}
              <span className="text-[10px] font-mono text-gray-400 tracking-wider font-normal">
                {body.englishName.toUpperCase()}
              </span>
            </h2>
            <p className="text-[10px] text-gray-400 mt-0.5 font-sans">
              类型：{body.type === 'star' ? '恒星 (星系中心)' : body.type === 'terrestrial' ? '岩石类地行星' : body.type === 'gas_giant' ? '气态巨行星' : '星系矮行星'}
            </p>
          </div>
          <span className={`text-[10px] px-2 py-0.5 rounded-full border font-medium ${
            body.type === 'star' ? 'bg-red-950/40 text-red-400 border-red-900/60' :
            body.type === 'terrestrial' ? 'bg-amber-950/40 text-amber-400 border-amber-900/60' :
            body.type === 'gas_giant' ? 'bg-cyan-950/40 text-cyan-400 border-cyan-900/60' :
            'bg-purple-950/40 text-purple-400 border-purple-900/60'
          }`}>
            {body.type === 'star' ? '核心恒星' : body.type === 'terrestrial' ? '固态岩石' : body.type === 'gas_giant' ? '气态巨冰' : '矮行星'}
          </span>
        </div>
      </div>

      {/* 2. Short description container */}
      <div className="p-4 bg-gray-950/60 text-[11px] text-gray-300 border-b border-gray-800 leading-relaxed font-sans flex gap-2">
        <Info className="w-5 h-5 text-gray-500 shrink-0 mt-0.5" />
        <span>{body.description}</span>
      </div>

      {/* 3. Navigation Tabs */}
      <div className="grid grid-cols-3 bg-gray-950 border-b border-gray-800 p-1 text-xs">
        <button
          onClick={() => setActiveTab('specs')}
          className={`py-1.5 rounded-lg flex items-center justify-center gap-1.5 transition ${
            activeTab === 'specs' 
              ? 'bg-gray-800 text-white font-medium shadow' 
              : 'text-gray-400 hover:text-gray-200 hover:bg-gray-850'
          }`}
        >
          <Compass className="w-3.5 h-3.5" />
          基本参数
        </button>
        <button
          onClick={() => setActiveTab('structure')}
          className={`py-1.5 rounded-lg flex items-center justify-center gap-1.5 transition ${
            activeTab === 'structure' 
              ? 'bg-gray-800 text-white font-medium shadow' 
              : 'text-gray-400 hover:text-gray-200 hover:bg-gray-850'
          }`}
        >
          <Layers className="w-3.5 h-3.5" />
          物理构造
        </button>
        <button
          onClick={() => setActiveTab('facts')}
          className={`py-1.5 rounded-lg flex items-center justify-center gap-1.5 transition ${
            activeTab === 'facts' 
              ? 'bg-gray-800 text-white font-medium shadow' 
              : 'text-gray-400 hover:text-gray-200 hover:bg-gray-850'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5" />
          科普常识
        </button>
      </div>

      {/* 4. Tab Contents */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        
        {/* SPECS TAB */}
        {activeTab === 'specs' && (
          <div className="space-y-3.5 text-xs">
            <div className="grid grid-cols-2 gap-3">
              {/* Diameter */}
              <div className="bg-gray-850/60 rounded-xl p-2.5 border border-gray-800">
                <div className="text-[10px] text-gray-400 font-medium">直径大小 (km)</div>
                <div className="text-sm font-semibold text-white mt-1 font-mono">
                  {body.diameter.toLocaleString()} <span className="text-[10px] text-gray-400">km</span>
                </div>
                {body.id !== 'sun' && (
                  <div className="text-[9px] text-gray-400 mt-1 flex justify-between">
                    <span>相当于地球:</span>
                    <span className="font-semibold">{body.diameterRatio} 倍</span>
                  </div>
                )}
              </div>

              {/* Distance from Sun */}
              <div className="bg-gray-850/60 rounded-xl p-2.5 border border-gray-800">
                <div className="text-[10px] text-gray-400 font-medium">距离太阳 (AU / 距离)</div>
                <div className="text-sm font-semibold text-white mt-1 font-mono">
                  {body.distFromSun} <span className="text-[10px] text-gray-400">AU</span>
                </div>
                <div className="text-[9px] text-gray-400 mt-1 flex justify-between">
                  <span>公里数:</span>
                  <span className="font-semibold">{body.distFromSunKm}</span>
                </div>
              </div>
            </div>

            {/* Comprehensive Specs list */}
            <div className="bg-gray-850/30 rounded-xl border border-gray-800 overflow-hidden divide-y divide-gray-800">
              {/* Mass */}
              <div className="flex items-center justify-between p-2.5">
                <span className="text-gray-450 flex items-center gap-1.5">
                  <Scale className="w-3.5 h-3.5 text-orange-500" /> 质量大小:
                </span>
                <span className="text-white font-mono text-[11px] font-medium">{body.mass}</span>
              </div>

              {/* Orbital Period */}
              <div className="flex items-center justify-between p-2.5">
                <span className="text-gray-450 flex items-center gap-1.5">
                  <Orbit className="w-3.5 h-3.5 text-blue-500" /> 公转周期:
                </span>
                <span className="text-white font-mono text-[11px] font-medium">{body.orbitalPeriodText}</span>
              </div>

              {/* Rotation Period */}
              <div className="flex items-center justify-between p-2.5">
                <span className="text-gray-450 flex items-center gap-1.5">
                  <Globe className="w-3.5 h-3.5 text-green-500" /> 自转周期:
                </span>
                <span className="text-white font-mono text-[11px] font-medium">{body.rotationPeriodText}</span>
              </div>

              {/* Average Temperature */}
              <div className="flex items-center justify-between p-2.5">
                <span className="text-gray-450 flex items-center gap-1.5">
                  <Thermometer className="w-3.5 h-3.5 text-red-500" /> 表面温差:
                </span>
                <span className="text-white font-mono text-[11px] font-medium text-amber-300">{body.temperature}</span>
              </div>

              {/* Moons Count */}
              <div className="flex items-center justify-between p-2.5">
                <span className="text-gray-450 flex items-center gap-1.5">
                  <Moon className="w-3.5 h-3.5 text-purple-500" /> 已知卫星数:
                </span>
                <span className="text-white font-mono text-[11px] font-medium">{body.moonsCount} 颗</span>
              </div>
            </div>

            {/* Earth Ratios Comparison Gauges (Educational) */}
            {body.id !== 'sun' && (
              <div className="bg-gray-950/60 rounded-xl p-3 border border-gray-850 font-sans space-y-2.5">
                <h3 className="text-[10px] font-bold text-gray-200 uppercase tracking-wide flex items-center gap-1">
                  物理比地球倍率对比 (Earth Ratios)
                </h3>
                
                {/* Gravity Bar indicator */}
                <div className="space-y-1">
                  <div className="flex justify-between text-[9px] text-gray-400">
                    <span>地壳重力 ({body.gravity} m/s²)</span>
                    <span className="font-semibold text-gray-200">{body.gravityRatio}x 地球</span>
                  </div>
                  <div className="w-full bg-gray-800 h-1.5 rounded-full overflow-hidden">
                    <div 
                      className="bg-emerald-500 h-full rounded-full transition-all duration-500"
                      style={{ width: `${getComparisonScale(body.gravityRatio, 2.5)}%` }}
                    />
                  </div>
                </div>

                {/* Mass Bar indicator */}
                <div className="space-y-1">
                  <div className="flex justify-between text-[9px] text-gray-400">
                    <span>星体质量比例</span>
                    <span className="font-semibold text-gray-200">
                      {body.massRatio >= 1 ? `${Math.round(body.massRatio)}x` : `${body.massRatio}x`} 地球
                    </span>
                  </div>
                  <div className="w-full bg-gray-800 h-1.5 rounded-full overflow-hidden">
                    <div 
                      className="bg-sky-500 h-full rounded-full transition-all duration-500"
                      style={{ width: `${getComparisonScale(body.massRatio <= 1 ? body.massRatio : 1 + Math.log10(body.massRatio), 4.5)}%` }}
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Moons list list if has any */}
            {body.moonsCount > 0 && (
              <div className="bg-gray-850/20 rounded-xl p-3 border border-gray-800 text-[10px]">
                <div className="font-semibold text-gray-300">主要代表卫星：</div>
                <div className="flex flex-wrap gap-1.5 mt-1.5">
                  {body.moonsList.map((moon, index) => (
                    <span key={index} className="px-2 py-0.5 rounded-md bg-gray-800/80 border border-gray-700/50 text-gray-300 font-mono">
                      {moon}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* STRUCTURE TAB */}
        {activeTab === 'structure' && (
          <div className="space-y-4">
            {/* Core Section */}
            <div className="flex gap-2 text-xs bg-gray-850/40 p-3 rounded-xl border border-gray-800/60 font-sans">
              <span className="w-5 h-5 flex items-center justify-center rounded-full bg-red-950/50 border border-red-800 text-red-400 font-bold shrink-0">1</span>
              <div>
                <h4 className="font-bold text-gray-200">中心核心 (Core)</h4>
                <p className="text-gray-400 leading-relaxed mt-1 text-[11px]">{body.structure.core}</p>
              </div>
            </div>

            {/* Mantle Section */}
            <div className="flex gap-2 text-xs bg-gray-850/40 p-3 rounded-xl border border-gray-800/60 font-sans">
              <span className="w-5 h-5 flex items-center justify-center rounded-full bg-amber-950/50 border border-amber-800 text-amber-400 font-bold shrink-0">2</span>
              <div>
                <h4 className="font-bold text-gray-200">中间地幔 (Mantle / Internal)</h4>
                <p className="text-gray-400 leading-relaxed mt-1 text-[11px]">{body.structure.mantle}</p>
              </div>
            </div>

            {/* Crust / Atmosphere outer */}
            <div className="flex gap-2 text-xs bg-gray-850/40 p-3 rounded-xl border border-gray-800/60 font-sans">
              <span className="w-5 h-5 flex items-center justify-center rounded-full bg-cyan-950/50 border border-cyan-800 text-cyan-400 font-bold shrink-0">3</span>
              <div>
                <h4 className="font-bold text-gray-200">{body.type === 'terrestrial' ? '固态地壳与表层' : '外圈气流层/包络'}</h4>
                <p className="text-gray-400 leading-relaxed mt-1 text-[11px]">{body.structure.crustOrAtmosphere}</p>
              </div>
            </div>

            {/* Atmosphere gases diagram (except if Pluto / outer space has none) */}
            {body.atmosphere.length > 0 && (
              <div className="space-y-2 text-xs border-t border-gray-800 pt-3">
                <span className="font-semibold text-gray-300 font-sans">主要大气组分百分比：</span>
                <div className="space-y-1.5 mt-1 font-sans">
                  {body.atmosphere.map((gas, index) => (
                    <div key={index} className="space-y-0.5">
                      <div className="flex justify-between text-[10px] text-gray-400 font-mono">
                        <span>{gas.name}</span>
                        <span>{gas.percentage}</span>
                      </div>
                      <div className="w-full bg-gray-850 h-1 rounded-full overflow-hidden">
                        <div 
                          className="h-full rounded-full bg-gradient-to-r from-cyan-500 to-blue-500"
                          // Standardize string handling for bars rendering
                          style={{ width: `${parseFloat(gas.percentage) || 12}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* FACTS TAB (Educational Trivia) */}
        {activeTab === 'facts' && (
          <div className="space-y-3">
            <h3 className="text-xs font-bold text-amber-400 flex items-center gap-1.5 font-sans">
              <Sparkles className="w-4 h-4 text-amber-400 animate-pulse" /> 你知道吗？ (科普探索)
            </h3>
            
            <div className="space-y-3">
              {body.funFacts.map((fact, index) => (
                <div 
                  key={index} 
                  className="bg-gray-850/30 p-3 rounded-xl border border-gray-800/60 text-[11px] leading-relaxed text-gray-300 flex items-start gap-2 h-auto"
                >
                  <ChevronRight className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                  <span className="font-sans">{fact}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Footer credits info */}
      <div className="bg-gray-950 p-2.5 text-center text-[9px] text-gray-600 border-t border-gray-850 font-mono select-none">
        国家地理 & NASA 科学教具库提供数据参考
      </div>
    </div>
  );
}

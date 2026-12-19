import { useState, useEffect, useRef } from 'react';
import { 
  Play, 
  Pause, 
  Volume2, 
  VolumeX, 
  Sparkles, 
  Loader2, 
  Music, 
  Music2, 
  Info, 
  AlertCircle, 
  Check, 
  HelpCircle,
  FileText
} from 'lucide-react';
import { CelestialBody } from '../types';

interface MusicPlayerProps {
  currentBody: CelestialBody;
}

export default function MusicPlayer({ currentBody }: MusicPlayerProps) {
  // --- STATE FOR PROCEDURAL SYNTH ---
  const [isSynthPlaying, setIsSynthPlaying] = useState<boolean>(false);
  const [synthVolume, setSynthVolume] = useState<number>(0.35);
  const [isMuted, setIsMuted] = useState<boolean>(false);

  // --- STATE FOR AI LYRIA MUSIC ---
  const [prompt, setPrompt] = useState<string>('');
  const [modelType, setModelType] = useState<'clip' | 'pro'>('clip');
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [aiTracks, setAiTracks] = useState<Array<{
    id: string;
    name: string;
    prompt: string;
    url: string;
    lyrics: string;
    model: string;
    timestamp: string;
  }>>([]);
  const [activeTrackId, setActiveTrackId] = useState<string | null>(null);
  const [isAiPlaying, setIsAiPlaying] = useState<boolean>(false);
  const [aiVolume, setAiVolume] = useState<number>(0.6);
  const [apiError, setApiError] = useState<string | null>(null);
  const [hasApiKey, setHasApiKey] = useState<boolean>(true);
  const [showLyricsId, setShowLyricsId] = useState<string | null>(null);

  // --- AUDIO REFS ---
  const audioContextRef = useRef<AudioContext | null>(null);
  const masterGainRef = useRef<GainNode | null>(null);
  // Oscillators for cosmic drone
  const osc1Ref = useRef<OscillatorNode | null>(null);
  const osc2Ref = useRef<OscillatorNode | null>(null);
  const filterRef = useRef<BiquadFilterNode | null>(null);
  const lfoRef = useRef<OscillatorNode | null>(null);
  const lfoGainRef = useRef<GainNode | null>(null);
  
  // HTML Audio element for AI Track playback
  const aiAudioRef = useRef<HTMLAudioElement | null>(null);

  // Ambient sound scheduling interval
  const chimeTimeoutRef = useRef<any>(null);

  // Check if server has API Key configured
  useEffect(() => {
    fetch('/api/check-config')
      .then((res) => res.json())
      .then((data) => {
        setHasApiKey(data.hasApiKey);
      })
      .catch(() => {
        setHasApiKey(false);
      });
  }, []);

  // --- INTERACTIVE PITCH ADAPTATION ---
  // Adjusts the continuous synthesizer frequency based on the selected celestial body!
  // Inner terrestrial planets/sun -> slightly warmer/higher harmonics, gas giants -> incredibly deep sub-bass cosmic drones.
  useEffect(() => {
    if (!isSynthPlaying || !osc1Ref.current || !osc2Ref.current) return;

    let baseFreq = 55; // default F# minor drone note A1 (55Hz)
    let octaveOffset = 0;

    switch (currentBody.id) {
      case 'sun':
        baseFreq = 65.41; // C2 (Warm sun center drone)
        octaveOffset = 0.5;
        break;
      case 'mercury':
        baseFreq = 110.0; // A2 (Fast, high-pitch mercury energy)
        octaveOffset = 1.0;
        break;
      case 'venus':
        baseFreq = 87.31; // F2 (Heavy sulfurous warm pad)
        octaveOffset = 0.25;
        break;
      case 'earth':
        baseFreq = 65.41; // C2 (Balanced earth resonance 7.83Hz Schumann resonance octaves)
        octaveOffset = 0.5;
        break;
      case 'mars':
        baseFreq = 73.42; // D2 (Rusty, dry oxide resonance)
        octaveOffset = 0.5;
        break;
      case 'jupiter':
        baseFreq = 36.71; // D1 (Colossal sub-bass, 36Hz giant drone)
        octaveOffset = 0;
        break;
      case 'saturn':
        baseFreq = 41.20; // E1 (Ethereal ring drone, incredibly deep)
        octaveOffset = 0;
        break;
      case 'uranus':
        baseFreq = 48.99; // G1 (Cold ice giant resonance)
        octaveOffset = 0.25;
        break;
      case 'neptune':
        baseFreq = 43.65; // F1 (Deep ocean cobalt wind)
        octaveOffset = 0.25;
        break;
      case 'pluto':
        baseFreq = 98.00; // G2 (Tiny, distant cold needle pitch)
        octaveOffset = 1.25;
        break;
      default:
        baseFreq = 55.0; // F1
        octaveOffset = 0;
        break;
    }

    const t = audioContextRef.current?.currentTime || 0;
    osc1Ref.current.frequency.exponentialRampToValueAtTime(baseFreq, t + 1.8);
    osc2Ref.current.frequency.exponentialRampToValueAtTime(baseFreq * (1.5 + octaveOffset), t + 2.5);

    if (filterRef.current) {
      // Larger bodies have lower filter cutoff for a darker rumble
      const isGiant = currentBody.type === 'gas_giant' || currentBody.id === 'sun';
      const cutoff = isGiant ? 180 : 380;
      filterRef.current.frequency.exponentialRampToValueAtTime(cutoff, t + 2.0);
    }
  }, [currentBody, isSynthPlaying]);

  // --- PROCEDURAL SYNTH ENGINE CONTROLLER ---
  const startSynth = () => {
    try {
      if (isAiPlaying) {
        pauseAiTrack();
      }

      // Initialize Web Audio context
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) {
        alert('您的浏览器不支持 Web Audio API！');
        return;
      }

      const ctx = new AudioCtx();
      audioContextRef.current = ctx;

      // Master Gain
      const masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(isMuted ? 0 : synthVolume, ctx.currentTime);
      masterGain.connect(ctx.destination);
      masterGainRef.current = masterGain;

      // Low Pass Filter for space hum warmth
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(320, ctx.currentTime);
      filter.Q.setValueAtTime(2.5, ctx.currentTime);
      filter.connect(masterGain);
      filterRef.current = filter;

      // LFO (Low Frequency Oscillator) to modulate the filter cutoff for a "breathing/orbiting" effect
      const lfo = ctx.createOscillator();
      lfo.frequency.setValueAtTime(0.08, ctx.currentTime); // very slow 12-second cycle

      const lfoGain = ctx.createGain();
      lfoGain.gain.setValueAtTime(140, ctx.currentTime); // depth of modulation

      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);
      lfo.start();

      lfoRef.current = lfo;
      lfoGainRef.current = lfoGain;

      // Cosmic Hum Oscillator 1 (Triangle wave for soft, thick warmth)
      const osc1 = ctx.createOscillator();
      osc1.type = 'triangle';
      osc1.frequency.setValueAtTime(55, ctx.currentTime); // A1 note
      
      const osc1Gain = ctx.createGain();
      osc1Gain.gain.setValueAtTime(0.7, ctx.currentTime);
      osc1.connect(osc1Gain);
      osc1Gain.connect(filter);
      osc1.start();
      osc1Ref.current = osc1;

      // Cosmic Hum Oscillator 2 (Sine wave tuned at a perfect fifth above for a beautiful cosmic open pad chord)
      const osc2 = ctx.createOscillator();
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(82.5, ctx.currentTime); // E2 note
      
      const osc2Gain = ctx.createGain();
      osc2Gain.gain.setValueAtTime(0.5, ctx.currentTime);
      osc2.connect(osc2Gain);
      osc2Gain.connect(filter);
      osc2.start();
      osc2Ref.current = osc2;

      setIsSynthPlaying(true);
      scheduleRandomStarlightChimes(ctx, filter);

    } catch (err) {
      console.error('Failed to initialize space synthesizer:', err);
    }
  };

  const stopSynth = () => {
    if (chimeTimeoutRef.current) {
      clearTimeout(chimeTimeoutRef.current);
    }
    try {
      if (osc1Ref.current) osc1Ref.current.stop();
      if (osc2Ref.current) osc2Ref.current.stop();
      if (lfoRef.current) lfoRef.current.stop();
      if (audioContextRef.current) audioContextRef.current.close();
    } catch (e) {}

    osc1Ref.current = null;
    osc2Ref.current = null;
    lfoRef.current = null;
    filterRef.current = null;
    audioContextRef.current = null;
    setIsSynthPlaying(false);
  };

  const handleToggleSynth = () => {
    if (isSynthPlaying) {
      stopSynth();
    } else {
      startSynth();
    }
  };

  // --- RANDOM PENTATONIC BELL CHIMES ENGINE ---
  // Periodically schedules sparkling celestial bells floating across space
  const scheduleRandomStarlightChimes = (ctx: AudioContext, destination: AudioNode) => {
    const playChime = () => {
      if (!audioContextRef.current || audioContextRef.current.state === 'closed') return;

      const now = ctx.currentTime;
      
      // Pentatonic Scale in C/G Major (Frequencies: C4, D4, E4, G4, A4, C5, D5, E5, G5, A5, C6)
      const pentatonic = [261.63, 293.66, 329.63, 392.00, 440.00, 523.25, 587.33, 659.25, 783.99, 880.00, 1046.50];
      const randomFreq = pentatonic[Math.floor(Math.random() * pentatonic.length)];

      // Bell oscillator (Sine + high triangle for crystal purity)
      const oscBell = ctx.createOscillator();
      oscBell.type = 'sine';
      oscBell.frequency.setValueAtTime(randomFreq, now);

      // Delicate overtone
      const oscOver = ctx.createOscillator();
      oscOver.type = 'triangle';
      oscOver.frequency.setValueAtTime(randomFreq * 2.01, now); // slightly detuned octave for warmth

      const bellGain = ctx.createGain();
      bellGain.gain.setValueAtTime(0, now);
      // Fast attack
      bellGain.gain.linearRampToValueAtTime(0.18, now + 0.08);
      // Slow, lingering starlight ring decay (8-second decay)
      bellGain.gain.exponentialRampToValueAtTime(0.0001, now + 7.5);

      // Simple delay/reverb circuit
      const delay = ctx.createDelay(1.0);
      delay.delayTime.setValueAtTime(0.42, now); // 420ms cosmic echo

      const delayFeedback = ctx.createGain();
      delayFeedback.gain.setValueAtTime(0.48, now); // feedback volume

      oscBell.connect(bellGain);
      oscOver.connect(bellGain);

      // Connect direct bell to filter
      bellGain.connect(destination);

      // Connect bell to echo feedback loop
      bellGain.connect(delay);
      delay.connect(delayFeedback);
      delayFeedback.connect(delay); // feedback loops back
      delayFeedback.connect(destination); // also feeds out to filter

      oscBell.start(now);
      oscOver.start(now);
      oscBell.stop(now + 8);
      oscOver.stop(now + 8);

      // Schedule next starlight chime in 4 to 8.5 seconds
      const nextTime = 4000 + Math.random() * 4500;
      chimeTimeoutRef.current = setTimeout(playChime, nextTime);
    };

    // Schedule the first chime
    chimeTimeoutRef.current = setTimeout(playChime, 3000);
  };

  // Adjust volume dynamically
  useEffect(() => {
    if (masterGainRef.current && audioContextRef.current) {
      masterGainRef.current.gain.setValueAtTime(
        isMuted ? 0 : synthVolume, 
        audioContextRef.current.currentTime
      );
    }
  }, [synthVolume, isMuted]);


  // --- AI GENERATED AUDIO CONTROLS ---
  const handleGenerateMusic = async () => {
    if (isGenerating) return;
    setIsGenerating(true);
    setApiError(null);

    const targetPrompt = prompt.trim() || `Atmospheric space ambient track inspired by ${currentBody.name}, ${currentBody.description.slice(0, 40)}`;

    try {
      const res = await fetch('/api/generate-music', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          prompt: targetPrompt,
          modelType,
        }),
      });

      const data = await res.json();

      if (!data.success) {
        throw new Error(data.error);
      }

      // Convert base64 string to Blob url
      const binary = atob(data.audioBase64);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
      }
      const blob = new Blob([bytes], { type: data.mimeType || 'audio/wav' });
      const blobUrl = URL.createObjectURL(blob);

      const trackName = `太空灵感音轨 #${aiTracks.length + 1}`;
      const newTrack = {
        id: `track_${Date.now()}`,
        name: trackName,
        prompt: targetPrompt,
        url: blobUrl,
        lyrics: data.lyrics || '',
        model: data.model,
        timestamp: new Date().toLocaleTimeString('zh-CN', { hour12: false }),
      };

      setAiTracks((prev) => [newTrack, ...prev]);
      playAiTrack(newTrack);
      setPrompt('');

    } catch (err: any) {
      console.error(err);
      setApiError(err.message || '生成音轨失败。请稍后重试。');
    } finally {
      setIsGenerating(false);
    }
  };

  const playAiTrack = (track: typeof aiTracks[0]) => {
    if (isSynthPlaying) {
      stopSynth(); // Mute synth so user only hears their custom masterpiece!
    }

    setActiveTrackId(track.id);
    setIsAiPlaying(true);

    if (aiAudioRef.current) {
      aiAudioRef.current.src = track.url;
      aiAudioRef.current.volume = aiVolume;
      aiAudioRef.current.play().catch((err) => {
        console.error('Playback failed:', err);
      });
    }
  };

  const toggleAiPlayback = () => {
    if (!aiAudioRef.current) return;

    if (isAiPlaying) {
      aiAudioRef.current.pause();
      setIsAiPlaying(false);
    } else {
      if (activeTrackId) {
        aiAudioRef.current.play().then(() => {
          setIsAiPlaying(true);
        }).catch((err) => {
          console.error('Play failed:', err);
        });
      } else if (aiTracks.length > 0) {
        playAiTrack(aiTracks[0]);
      }
    }
  };

  const pauseAiTrack = () => {
    if (aiAudioRef.current) {
      aiAudioRef.current.pause();
    }
    setIsAiPlaying(false);
  };

  useEffect(() => {
    if (aiAudioRef.current) {
      aiAudioRef.current.volume = aiVolume;
    }
  }, [aiVolume]);

  const handlePresetClick = (preset: string) => {
    setPrompt(preset);
  };

  // Clean up on component unmount
  useEffect(() => {
    return () => {
      if (chimeTimeoutRef.current) clearTimeout(chimeTimeoutRef.current);
      if (audioContextRef.current) audioContextRef.current.close();
    };
  }, []);

  return (
    <div className="bg-[#0a0d14]/90 border border-slate-800/80 rounded-xl p-4.5 space-y-4 shadow-xl text-xs relative overflow-hidden backdrop-blur-md">
      {/* Background ambient glow effect */}
      <div className="absolute top-0 right-0 w-24 h-24 bg-blue-500/5 rounded-full blur-2xl pointer-events-none" />

      {/* Title */}
      <div className="flex items-center justify-between border-b border-slate-800/60 pb-2.5">
        <div className="flex items-center gap-2">
          <Music2 className="w-4 h-4 text-blue-400 animate-pulse" />
          <h3 className="font-bold text-slate-100 text-[13px] tracking-wide">
            宇宙观测背景音乐舱
          </h3>
        </div>
        <span className="text-[10px] text-slate-500 font-mono">BGM STUDIO</span>
      </div>

      {/* Segment 1: Web Audio Procedural Synth (Continuous Ambient soundscape) */}
      <div className="bg-[#05070a]/75 border border-slate-800/60 rounded-lg p-3 space-y-3">
        <div className="flex items-center justify-between">
          <div className="space-y-0.5">
            <span className="font-semibold text-slate-200 block text-[11px] flex items-center gap-1.5">
              🪐 1. 实时互动式太空合成器 (BGM)
              <span className="h-1.5 w-1.5 rounded-full bg-blue-500 animate-ping inline-block" style={{ display: isSynthPlaying ? 'inline-block' : 'none' }} />
            </span>
            <span className="text-[10px] text-slate-400 block leading-normal">
              根据聚焦星体 (<span className="text-blue-400">{currentBody.name}</span>) 的体量与温度，实时物理微调合成器频率。
            </span>
          </div>

          <button
            onClick={handleToggleSynth}
            className={`cursor-pointer px-3.5 py-1.5 rounded-lg font-bold text-[11px] transition-all duration-200 active:scale-95 shrink-0 flex items-center gap-1 ${
              isSynthPlaying
                ? 'bg-red-950/40 text-red-400 border border-red-900/50 hover:bg-red-900/30'
                : 'bg-blue-600/10 text-blue-400 border border-blue-900/40 hover:bg-blue-600/20'
            }`}
          >
            {isSynthPlaying ? (
              <>
                <Pause className="w-3 h-3" />
                <span>静音</span>
              </>
            ) : (
              <>
                <Play className="w-3 h-3" />
                <span>启动</span>
              </>
            )}
          </button>
        </div>

        {isSynthPlaying && (
          <div className="flex items-center gap-3 bg-[#0a0d14]/60 p-2 rounded border border-slate-900/40 animate-fadeIn">
            <button
              onClick={() => setIsMuted(!isMuted)}
              className="text-slate-400 hover:text-slate-200 cursor-pointer"
            >
              {isMuted ? <VolumeX className="w-3.5 h-3.5 text-red-400" /> : <Volume2 className="w-3.5 h-3.5 text-blue-400" />}
            </button>
            <div className="flex-1 flex items-center gap-1.5">
              <input
                type="range"
                min="0"
                max="1"
                step="0.01"
                value={synthVolume}
                onChange={(e) => {
                  setSynthVolume(parseFloat(e.target.value));
                  setIsMuted(false);
                }}
                className="w-full accent-blue-500 h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer"
              />
              <span className="text-[9px] text-slate-400 font-mono w-6 text-right">
                {Math.round(synthVolume * 100)}%
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Segment 2: AI Music Generator Panel (Lyria API) */}
      <div className="bg-[#05070a]/75 border border-slate-800/60 rounded-lg p-3 space-y-3.5">
        <div className="space-y-1">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-slate-200 block text-[11px] flex items-center gap-1.5">
              ✨ 2. Google Gemini Lyria 音乐生成器
            </span>
            <span className="text-[10px] text-indigo-400 bg-indigo-950/60 border border-indigo-900/30 px-1.5 py-0.5 rounded-md font-mono">
              Lyria-3 AI
            </span>
          </div>
          <span className="text-[10px] text-slate-400 block leading-normal">
            将创意灵感一键具象化。输入特定画面与乐风，生成定制化背景音乐！
          </span>
        </div>

        {/* API warning or secret instructions if api key not available */}
        {!hasApiKey && (
          <div className="bg-amber-950/30 border border-amber-900/40 rounded-lg p-2.5 flex gap-2 text-[10px] text-amber-300">
            <AlertCircle className="w-4 h-4 shrink-0 text-amber-400 mt-0.5" />
            <p className="leading-normal">
              <b>未检测到 API 密钥。</b> AI 生成音乐需在 AI Studio 侧边栏设置密钥，或继续使用上方<b>「实时太空合成器」</b>畅享流畅背景音乐。
            </p>
          </div>
        )}

        {/* Prompt Input area */}
        <div className="space-y-2">
          <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder={`输入生成指令，例：Cinematic cosmic synth ambient track inspired by ${currentBody.name}, slow majestic pads...`}
            disabled={isGenerating}
            className="w-full min-h-[58px] bg-[#0a0d14]/90 border border-slate-800/80 rounded-lg p-2 text-slate-200 focus:outline-none focus:border-blue-500/60 placeholder:text-slate-500 leading-normal resize-none text-[11px]"
          />

          {/* Prompt Presets */}
          <div className="space-y-1">
            <span className="text-[9px] text-slate-500 block uppercase tracking-wider font-mono">
              推荐灵感预设：
            </span>
            <div className="flex flex-wrap gap-1.5">
              {[
                'Deep dark sub-bass space drone ambient with slow bell echoes',
                'Cinematic retro synthwave with galactic starlight arpeggios',
                'Dramatic orchestral sci-fi landing sequence theme'
              ].map((preset, idx) => (
                <button
                  key={idx}
                  onClick={() => handlePresetClick(preset)}
                  disabled={isGenerating}
                  className="bg-[#0a0d14]/80 text-[9px] text-slate-400 hover:text-slate-200 border border-slate-800/60 hover:border-slate-700 hover:bg-slate-900 px-2 py-1 rounded transition cursor-pointer text-left truncate max-w-full"
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>

          {/* Duration Selector & Generation Actions */}
          <div className="flex items-center justify-between gap-3 pt-1">
            {/* Model switch */}
            <div className="flex items-center gap-1.5 bg-[#0a0d14] border border-slate-800 rounded-lg p-0.5">
              <button
                type="button"
                onClick={() => setModelType('clip')}
                disabled={isGenerating}
                className={`px-2.5 py-1 rounded text-[10px] font-bold cursor-pointer transition ${
                  modelType === 'clip' 
                    ? 'bg-blue-600/15 text-blue-400 font-extrabold' 
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                短样片 (Lyria Clip 30s)
              </button>
              <button
                type="button"
                onClick={() => setModelType('pro')}
                disabled={isGenerating}
                className={`px-2.5 py-1 rounded text-[10px] font-bold cursor-pointer transition ${
                  modelType === 'pro' 
                    ? 'bg-indigo-600/15 text-indigo-400 font-extrabold' 
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                完整版 (Lyria Pro Track)
              </button>
            </div>

            {/* Submit Button */}
            <button
              onClick={handleGenerateMusic}
              disabled={isGenerating || !prompt.trim()}
              className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-bold px-4 py-2 rounded-lg flex items-center gap-1.5 transition active:scale-95 disabled:opacity-40 disabled:pointer-events-none cursor-pointer shadow-lg shadow-indigo-950/20"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>渲染音轨中...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-3.5 h-3.5 text-yellow-300" />
                  <span>AI 音乐生成</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Display Generation Error */}
        {apiError && (
          <div className="bg-red-950/25 border border-red-900/40 rounded-lg p-2.5 text-[10px] text-red-400 flex gap-1.5">
            <AlertCircle className="w-4 h-4 shrink-0 text-red-400" />
            <div className="space-y-1">
              <span className="font-bold block">音轨生成错误</span>
              <p className="leading-relaxed">{apiError}</p>
            </div>
          </div>
        )}

        {/* AI Audio element */}
        <audio
          ref={aiAudioRef}
          onEnded={() => setIsAiPlaying(false)}
          className="hidden"
          loop
        />

        {/* Generated Tracks List */}
        {aiTracks.length > 0 && (
          <div className="space-y-2 border-t border-slate-800/60 pt-3 animate-fadeIn">
            <span className="text-[10px] text-slate-500 block uppercase tracking-wider font-mono">
              已生成的 AI 星际乐章 ({aiTracks.length})
            </span>
            <div className="space-y-1.5 max-h-[140px] overflow-y-auto pr-1">
              {aiTracks.map((track) => {
                const isActive = activeTrackId === track.id;
                return (
                  <div
                    key={track.id}
                    className={`border rounded-lg p-2 transition flex flex-col gap-1.5 ${
                      isActive
                        ? 'bg-blue-950/15 border-blue-900/60 shadow-inner'
                        : 'bg-[#0a0d14]/60 border-slate-800/50 hover:bg-[#0a0d14]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className={`font-bold block ${isActive ? 'text-blue-400' : 'text-slate-300'}`}>
                            {track.name}
                          </span>
                          <span className="text-[8px] bg-slate-900 text-slate-500 border border-slate-800/40 px-1 rounded">
                            {track.model === 'lyria-3-pro-preview' ? 'Pro' : 'Clip'}
                          </span>
                        </div>
                        <span className="text-[9px] text-slate-500 block truncate leading-normal" title={track.prompt}>
                          灵感："{track.prompt}"
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {/* Lyrics toggle */}
                        {track.lyrics && (
                          <button
                            onClick={() => setShowLyricsId(showLyricsId === track.id ? null : track.id)}
                            className="text-slate-400 hover:text-slate-200 cursor-pointer p-1 rounded hover:bg-slate-800"
                            title="查看歌词/声谱描述"
                          >
                            <FileText className="w-3.5 h-3.5" />
                          </button>
                        )}

                        {/* Play/Pause */}
                        <button
                          onClick={() => isActive ? toggleAiPlayback() : playAiTrack(track)}
                          className="cursor-pointer bg-blue-600 hover:bg-blue-500 text-white rounded-full p-1.5 transition active:scale-90 shadow-md"
                        >
                          {isActive && isAiPlaying ? (
                            <Pause className="w-3 h-3" />
                          ) : (
                            <Play className="w-3 h-3" />
                          )}
                        </button>
                      </div>
                    </div>

                    {/* Active Track volume control */}
                    {isActive && (
                      <div className="flex items-center gap-2 border-t border-blue-950/30 pt-1.5">
                        <Volume2 className="w-3 h-3 text-blue-400" />
                        <input
                          type="range"
                          min="0"
                          max="1"
                          step="0.01"
                          value={aiVolume}
                          onChange={(e) => setAiVolume(parseFloat(e.target.value))}
                          className="flex-1 h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-blue-400"
                        />
                        <span className="text-[8px] font-mono text-slate-400">{Math.round(aiVolume * 100)}%</span>
                      </div>
                    )}

                    {/* Show Lyrics / Metadata block if expanded */}
                    {showLyricsId === track.id && track.lyrics && (
                      <div className="text-[10px] text-indigo-300 bg-indigo-950/20 border border-indigo-900/20 rounded p-2 leading-relaxed whitespace-pre-wrap font-mono select-text">
                        <div className="font-bold border-b border-indigo-950/50 pb-1 mb-1 text-[9px] uppercase tracking-wider text-indigo-400">
                          AI Lyrics & Metadata
                        </div>
                        {track.lyrics}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Helper tips */}
      <div className="text-[10px] text-slate-500 leading-normal flex gap-1 bg-[#0a0d14]/30 p-2 rounded-lg border border-slate-900/50">
        <Info className="w-3.5 h-3.5 text-blue-400/80 shrink-0 mt-0.5" />
        <p>
          背景音乐舱支持无缝后台运行。实时合成器使用 Web Audio 硬件实时合成，纯正无延迟，适合长时间开启。
        </p>
      </div>
    </div>
  );
}

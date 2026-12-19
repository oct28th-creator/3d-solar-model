import { useState, useEffect, useRef } from 'react';
import {
  Play,
  Pause,
  Volume2,
  VolumeX,
  Sparkles,
  Loader2,
  Music2,
  AlertCircle,
  FileText,
  Trash2,
} from 'lucide-react';
import { CelestialBody, ToastType } from '../types';

interface AiTrack {
  id: string;
  name: string;
  prompt: string;
  url: string;
  lyrics: string;
  model: string;
  timestamp: string;
}

interface MusicPlayerProps {
  currentBody: CelestialBody;
  onNotify: (type: ToastType, text: string) => void;
}

export default function MusicPlayer({ currentBody, onNotify }: MusicPlayerProps) {
  // Procedural synth state
  const [isSynthPlaying, setIsSynthPlaying] = useState(false);
  const [synthVolume, setSynthVolume] = useState(0.32);
  const [isMuted, setIsMuted] = useState(false);

  // AI Lyria music state
  const [prompt, setPrompt] = useState('');
  const [modelType, setModelType] = useState<'clip' | 'pro'>('clip');
  const [isGenerating, setIsGenerating] = useState(false);
  const [aiTracks, setAiTracks] = useState<AiTrack[]>([]);
  const [activeTrackId, setActiveTrackId] = useState<string | null>(null);
  const [isAiPlaying, setIsAiPlaying] = useState(false);
  const [aiVolume, setAiVolume] = useState(0.6);
  const [apiError, setApiError] = useState<string | null>(null);
  const [hasApiKey, setHasApiKey] = useState(true);
  const [showLyricsId, setShowLyricsId] = useState<string | null>(null);

  // Audio refs
  const audioContextRef = useRef<AudioContext | null>(null);
  const masterGainRef = useRef<GainNode | null>(null);
  const osc1Ref = useRef<OscillatorNode | null>(null);
  const osc2Ref = useRef<OscillatorNode | null>(null);
  const filterRef = useRef<BiquadFilterNode | null>(null);
  const lfoRef = useRef<OscillatorNode | null>(null);
  const chimeTimeoutRef = useRef<number | null>(null);
  const aiAudioRef = useRef<HTMLAudioElement | null>(null);
  const blobUrlsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    let active = true;
    fetch('/api/check-config')
      .then((res) => res.json())
      .then((data) => {
        if (active) setHasApiKey(Boolean(data.hasApiKey));
      })
      .catch(() => {
        if (active) setHasApiKey(false);
      });
    return () => {
      active = false;
    };
  }, []);

  // Dynamically adapt synth pitch based on selected celestial body
  useEffect(() => {
    if (!isSynthPlaying || !osc1Ref.current || !osc2Ref.current || !audioContextRef.current) return;

    const pitchMap: Record<string, { freq: number; offset: number }> = {
      sun: { freq: 65.41, offset: 0.5 },
      mercury: { freq: 110.0, offset: 1.0 },
      venus: { freq: 87.31, offset: 0.25 },
      earth: { freq: 65.41, offset: 0.5 },
      mars: { freq: 73.42, offset: 0.5 },
      jupiter: { freq: 36.71, offset: 0 },
      saturn: { freq: 41.2, offset: 0 },
      uranus: { freq: 48.99, offset: 0.25 },
      neptune: { freq: 43.65, offset: 0.25 },
      pluto: { freq: 98.0, offset: 1.25 },
    };

    const target = pitchMap[currentBody.id] || { freq: 55.0, offset: 0 };
    const t = audioContextRef.current.currentTime;
    osc1Ref.current.frequency.exponentialRampToValueAtTime(target.freq, t + 1.4);
    osc2Ref.current.frequency.exponentialRampToValueAtTime(target.freq * (1.5 + target.offset), t + 1.8);

    if (filterRef.current) {
      const isGiant = currentBody.type === 'gas_giant' || currentBody.id === 'sun';
      filterRef.current.frequency.exponentialRampToValueAtTime(isGiant ? 185 : 390, t + 1.6);
    }
  }, [currentBody, isSynthPlaying]);

  const stopSynth = () => {
    if (chimeTimeoutRef.current !== null) {
      window.clearTimeout(chimeTimeoutRef.current);
      chimeTimeoutRef.current = null;
    }
    try {
      osc1Ref.current?.stop();
      osc2Ref.current?.stop();
      lfoRef.current?.stop();
      if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
        void audioContextRef.current.close();
      }
    } catch {
      // ignore already-stopped nodes
    }
    osc1Ref.current = null;
    osc2Ref.current = null;
    lfoRef.current = null;
    filterRef.current = null;
    masterGainRef.current = null;
    audioContextRef.current = null;
    setIsSynthPlaying(false);
  };

  const scheduleStarlightChimes = (ctx: AudioContext, destination: AudioNode) => {
    const pentatonic = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99, 880.0];
    const playChime = () => {
      if (!audioContextRef.current || audioContextRef.current !== ctx || ctx.state === 'closed') return;
      const now = ctx.currentTime;
      const freq = pentatonic[Math.floor(Math.random() * pentatonic.length)];

      const oscBell = ctx.createOscillator();
      oscBell.type = 'sine';
      oscBell.frequency.setValueAtTime(freq, now);

      const oscOver = ctx.createOscillator();
      oscOver.type = 'triangle';
      oscOver.frequency.setValueAtTime(freq * 2.01, now);

      const bellGain = ctx.createGain();
      bellGain.gain.setValueAtTime(0, now);
      bellGain.gain.linearRampToValueAtTime(0.15, now + 0.08);
      bellGain.gain.exponentialRampToValueAtTime(0.0001, now + 6.8);

      const delay = ctx.createDelay(1.0);
      delay.delayTime.setValueAtTime(0.42, now);
      const feedback = ctx.createGain();
      feedback.gain.setValueAtTime(0.42, now);

      oscBell.connect(bellGain);
      oscOver.connect(bellGain);
      bellGain.connect(destination);
      bellGain.connect(delay);
      delay.connect(feedback);
      feedback.connect(delay);
      feedback.connect(destination);

      oscBell.start(now);
      oscOver.start(now);
      oscBell.stop(now + 7.2);
      oscOver.stop(now + 7.2);

      chimeTimeoutRef.current = window.setTimeout(playChime, 4200 + Math.random() * 4200);
    };

    chimeTimeoutRef.current = window.setTimeout(playChime, 2600);
  };

  const pauseAiTrack = () => {
    aiAudioRef.current?.pause();
    setIsAiPlaying(false);
  };

  const startSynth = () => {
    try {
      stopSynth();
      if (isAiPlaying) pauseAiTrack();

      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) {
        onNotify('error', '当前浏览器不支持 Web Audio API');
        return;
      }

      const ctx = new AudioCtx();
      audioContextRef.current = ctx;

      const masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(isMuted ? 0 : synthVolume, ctx.currentTime);
      masterGain.connect(ctx.destination);
      masterGainRef.current = masterGain;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(320, ctx.currentTime);
      filter.Q.setValueAtTime(2.2, ctx.currentTime);
      filter.connect(masterGain);
      filterRef.current = filter;

      const lfo = ctx.createOscillator();
      lfo.frequency.setValueAtTime(0.08, ctx.currentTime);
      const lfoGain = ctx.createGain();
      lfoGain.gain.setValueAtTime(120, ctx.currentTime);
      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);
      lfo.start();
      lfoRef.current = lfo;

      const osc1 = ctx.createOscillator();
      osc1.type = 'triangle';
      osc1.frequency.setValueAtTime(55, ctx.currentTime);
      const osc1Gain = ctx.createGain();
      osc1Gain.gain.setValueAtTime(0.68, ctx.currentTime);
      osc1.connect(osc1Gain);
      osc1Gain.connect(filter);
      osc1.start();
      osc1Ref.current = osc1;

      const osc2 = ctx.createOscillator();
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(82.5, ctx.currentTime);
      const osc2Gain = ctx.createGain();
      osc2Gain.gain.setValueAtTime(0.45, ctx.currentTime);
      osc2.connect(osc2Gain);
      osc2Gain.connect(filter);
      osc2.start();
      osc2Ref.current = osc2;

      setIsSynthPlaying(true);
      scheduleStarlightChimes(ctx, filter);
    } catch {
      onNotify('error', '初始化太空合成器失败');
    }
  };

  useEffect(() => {
    if (masterGainRef.current && audioContextRef.current && audioContextRef.current.state !== 'closed') {
      masterGainRef.current.gain.setValueAtTime(isMuted ? 0 : synthVolume, audioContextRef.current.currentTime);
    }
  }, [synthVolume, isMuted]);

  useEffect(() => {
    if (aiAudioRef.current) aiAudioRef.current.volume = aiVolume;
  }, [aiVolume]);

  // Revoke all created Blob URLs and stop AudioContext on unmount
  useEffect(() => {
    return () => {
      if (chimeTimeoutRef.current !== null) window.clearTimeout(chimeTimeoutRef.current);
      if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
        void audioContextRef.current.close();
      }
      blobUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
      blobUrlsRef.current.clear();
    };
  }, []);

  const playAiTrack = (track: AiTrack) => {
    if (isSynthPlaying) stopSynth();
    setActiveTrackId(track.id);
    setIsAiPlaying(true);
    if (aiAudioRef.current) {
      aiAudioRef.current.src = track.url;
      aiAudioRef.current.volume = aiVolume;
      aiAudioRef.current.play().catch(() => {
        setIsAiPlaying(false);
        onNotify('warning', '请点击播放按钮以允许浏览器播放音频');
      });
    }
  };

  const toggleAiPlayback = () => {
    if (!aiAudioRef.current) return;
    if (isAiPlaying) {
      aiAudioRef.current.pause();
      setIsAiPlaying(false);
    } else if (activeTrackId) {
      aiAudioRef.current
        .play()
        .then(() => setIsAiPlaying(true))
        .catch(() => onNotify('error', '音轨播放失败'));
    } else if (aiTracks.length > 0) {
      playAiTrack(aiTracks[0]);
    }
  };

  const handleDeleteTrack = (track: AiTrack) => {
    if (activeTrackId === track.id) {
      pauseAiTrack();
      setActiveTrackId(null);
      if (aiAudioRef.current) {
        aiAudioRef.current.removeAttribute('src');
        aiAudioRef.current.load();
      }
    }
    URL.revokeObjectURL(track.url);
    blobUrlsRef.current.delete(track.url);
    setAiTracks((prev) => prev.filter((t) => t.id !== track.id));
    if (showLyricsId === track.id) setShowLyricsId(null);
    onNotify('info', `已移除音轨：${track.name}`);
  };

  const handleGenerateMusic = async () => {
    if (isGenerating) return;
    const targetPrompt =
      prompt.trim() || `Atmospheric space ambient soundtrack inspired by ${currentBody.englishName}`;
    setIsGenerating(true);
    setApiError(null);

    try {
      const res = await fetch('/api/generate-music', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: targetPrompt, modelType }),
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error || '生成失败');

      const binary = atob(data.audioBase64);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
      const blob = new Blob([bytes], { type: data.mimeType || 'audio/wav' });
      const blobUrl = URL.createObjectURL(blob);
      blobUrlsRef.current.add(blobUrl);

      const newTrack: AiTrack = {
        id: `track_${Date.now()}`,
        name: `${currentBody.name}灵感音轨`,
        prompt: targetPrompt,
        url: blobUrl,
        lyrics: data.lyrics || '',
        model: data.model,
        timestamp: new Date().toLocaleTimeString('zh-CN', { hour12: false }),
      };

      setAiTracks((prev) => [newTrack, ...prev]);
      playAiTrack(newTrack);
      setPrompt('');
      onNotify('success', 'AI 太空音轨生成完成');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : '生成音轨失败，请稍后重试。';
      setApiError(msg);
      onNotify('error', msg);
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 space-y-3 shadow-xl text-xs shrink-0">
      <div className="flex items-center justify-between border-b border-slate-800 pb-2">
        <div className="flex items-center gap-2">
          <Music2 className="w-4 h-4 text-cyan-400" />
          <h3 className="font-semibold text-slate-100">太空背景音乐舱</h3>
        </div>
        <span className="text-[10px] text-slate-500">{isSynthPlaying ? '合成器运行中' : isAiPlaying ? '播放 AI 音轨' : '待机'}</span>
      </div>

      {/* Procedural Web Audio Synth */}
      <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-3 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="font-medium text-slate-200">实时物理合成器</div>
            <p className="text-[10px] text-slate-400 mt-0.5 truncate">
              随聚焦星体（{currentBody.name}）动态调谐频谱
            </p>
          </div>
          <button
            type="button"
            onClick={isSynthPlaying ? stopSynth : startSynth}
            className={`cursor-pointer px-3 py-1.5 rounded-lg font-medium text-[11px] transition shrink-0 flex items-center gap-1 whitespace-nowrap ${
              isSynthPlaying
                ? 'bg-red-950/60 text-red-300 border border-red-800/70 hover:bg-red-900/60'
                : 'bg-cyan-500/15 text-cyan-300 border border-cyan-700/60 hover:bg-cyan-500/25'
            }`}
          >
            {isSynthPlaying ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
            <span>{isSynthPlaying ? '停止' : '启动'}</span>
          </button>
        </div>

        {isSynthPlaying && (
          <div className="flex items-center gap-2.5 pt-1 border-t border-slate-800/70">
            <button
              type="button"
              onClick={() => setIsMuted((prev) => !prev)}
              aria-label={isMuted ? '取消静音' : '静音'}
              className="text-slate-400 hover:text-white cursor-pointer"
            >
              {isMuted ? <VolumeX className="w-3.5 h-3.5 text-red-400" /> : <Volume2 className="w-3.5 h-3.5 text-cyan-400" />}
            </button>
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
              className="flex-1 accent-cyan-400 h-1 bg-slate-800 rounded cursor-pointer"
            />
            <span className="text-[10px] text-slate-400 font-mono tabular-nums w-8 text-right">
              {Math.round(synthVolume * 100)}%
            </span>
          </div>
        )}
      </div>

      {/* Lyria AI Music Generator */}
      <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-3 space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="font-medium text-slate-200">AI 配乐生成</span>
          <span className="text-[10px] text-slate-500">Lyria 3</span>
        </div>

        {!hasApiKey && (
          <div className="bg-amber-950/40 border border-amber-800/50 rounded-lg p-2 flex gap-2 text-[10px] text-amber-200">
            <AlertCircle className="w-3.5 h-3.5 shrink-0 text-amber-400 mt-0.5" />
            <span>未检测到服务端 API 密钥，AI 生成暂不可用；上方实时合成器可离线使用。</span>
          </div>
        )}

        <textarea
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          maxLength={500}
          placeholder={`例：Deep space ambient inspired by ${currentBody.englishName}...`}
          disabled={isGenerating}
          className="w-full min-h-[48px] bg-slate-900 border border-slate-800 rounded-lg p-2 text-slate-200 focus:outline-none focus:border-cyan-500/70 placeholder:text-slate-500 resize-none text-[11px]"
        />

        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1 bg-slate-900 border border-slate-800 rounded-lg p-0.5">
            <button
              type="button"
              onClick={() => setModelType('clip')}
              disabled={isGenerating}
              className={`px-2 py-1 rounded text-[10px] cursor-pointer transition whitespace-nowrap ${
                modelType === 'clip' ? 'bg-slate-800 text-cyan-300 font-medium' : 'text-slate-400 hover:text-white'
              }`}
            >
              30s 片段
            </button>
            <button
              type="button"
              onClick={() => setModelType('pro')}
              disabled={isGenerating}
              className={`px-2 py-1 rounded text-[10px] cursor-pointer transition whitespace-nowrap ${
                modelType === 'pro' ? 'bg-slate-800 text-cyan-300 font-medium' : 'text-slate-400 hover:text-white'
              }`}
            >
              完整音轨
            </button>
          </div>

          <button
            type="button"
            onClick={handleGenerateMusic}
            disabled={isGenerating}
            className="bg-cyan-600 hover:bg-cyan-500 text-white font-medium px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition disabled:opacity-40 cursor-pointer whitespace-nowrap text-[11px]"
          >
            {isGenerating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
            <span>{isGenerating ? '生成中' : '生成'}</span>
          </button>
        </div>

        {apiError && (
          <div className="bg-red-950/40 border border-red-800/50 rounded-lg p-2 text-[10px] text-red-300 flex gap-1.5">
            <AlertCircle className="w-3.5 h-3.5 shrink-0 text-red-400 mt-0.5" />
            <span className="leading-relaxed">{apiError}</span>
          </div>
        )}

        <audio ref={aiAudioRef} onEnded={() => setIsAiPlaying(false)} className="hidden" loop />

        {aiTracks.length > 0 && (
          <div className="space-y-1.5 border-t border-slate-800 pt-2 max-h-[120px] overflow-y-auto panel-scroll">
            {aiTracks.map((track) => {
              const isActive = activeTrackId === track.id;
              return (
                <div
                  key={track.id}
                  className={`border rounded-lg p-2 space-y-1.5 ${
                    isActive ? 'bg-cyan-950/25 border-cyan-800/60' : 'bg-slate-900/70 border-slate-800'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <div className={`font-medium truncate ${isActive ? 'text-cyan-300' : 'text-slate-200'}`}>
                        {track.name}
                      </div>
                      <div className="text-[10px] text-slate-500 font-mono truncate">
                        {track.timestamp} · {track.model === 'lyria-3-pro-preview' ? 'Pro' : 'Clip'}
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      {track.lyrics && (
                        <button
                          type="button"
                          onClick={() => setShowLyricsId(showLyricsId === track.id ? null : track.id)}
                          aria-label="查看歌词"
                          className="text-slate-400 hover:text-white p-1 rounded hover:bg-slate-800 cursor-pointer"
                        >
                          <FileText className="w-3.5 h-3.5" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleDeleteTrack(track)}
                        aria-label="删除音轨"
                        className="text-slate-400 hover:text-red-400 p-1 rounded hover:bg-slate-800 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => (isActive ? toggleAiPlayback() : playAiTrack(track))}
                        aria-label={isActive && isAiPlaying ? '暂停' : '播放'}
                        className="cursor-pointer bg-cyan-600 hover:bg-cyan-500 text-white rounded-full p-1.5 transition"
                      >
                        {isActive && isAiPlaying ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                      </button>
                    </div>
                  </div>

                  {isActive && (
                    <div className="flex items-center gap-2 pt-1 border-t border-slate-800/70">
                      <Volume2 className="w-3 h-3 text-cyan-400" />
                      <input
                        type="range"
                        min="0"
                        max="1"
                        step="0.01"
                        value={aiVolume}
                        onChange={(e) => setAiVolume(parseFloat(e.target.value))}
                        className="flex-1 h-1 bg-slate-800 rounded cursor-pointer accent-cyan-400"
                      />
                      <span className="text-[10px] font-mono tabular-nums text-slate-400">
                        {Math.round(aiVolume * 100)}%
                      </span>
                    </div>
                  )}

                  {showLyricsId === track.id && track.lyrics && (
                    <div className="text-[10px] text-slate-300 bg-slate-950/70 border border-slate-800 rounded p-2 whitespace-pre-wrap font-mono">
                      {track.lyrics}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

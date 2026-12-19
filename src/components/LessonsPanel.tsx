import {
  GraduationCap,
  BookOpen,
  Compass,
  Scale,
  Activity,
  CheckCircle2,
  ArrowRight,
} from 'lucide-react';
import { SimulationState, TeachingLesson } from '../types';
import { TEACHING_LESSONS } from '../data/planets';

interface LessonsPanelProps {
  currentLessonId: string | null;
  onSelectLesson: (lessonId: string) => void;
  onChangeState: (updater: Partial<SimulationState> | ((prev: SimulationState) => Partial<SimulationState>)) => void;
  onSelectPlanet: (planetId: string) => void;
  onExitPhysicsMode: () => void;
}

export default function LessonsPanel({
  currentLessonId,
  onSelectLesson,
  onChangeState,
  onSelectPlanet,
  onExitPhysicsMode,
}: LessonsPanelProps) {
  const handleApplyLesson = (lesson: TeachingLesson) => {
    onExitPhysicsMode();
    onSelectLesson(lesson.id);
    onChangeState({
      pitch: lesson.setup.pitch,
      yaw: lesson.setup.yaw,
      zoom: lesson.setup.zoom,
      orbitScale: lesson.setup.orbitScale,
      sizeScale: lesson.setup.sizeScale,
      timeScale: lesson.setup.timeScale,
      showGrid: lesson.setup.showGrid,
      showAsteroidBelt: lesson.setup.showAsteroidBelt ?? true,
      showGravityWell: lesson.setup.showGravityWell ?? false,
      followTargetId: lesson.setup.followTargetId ?? null,
      isTouring: false,
      isPlaying: true,
    });
    onSelectPlanet(lesson.setup.selectedId);
  };

  const currentLesson = TEACHING_LESSONS.find((l) => l.id === currentLessonId);

  const getLessonIcon = (iconName: string) => {
    switch (iconName) {
      case 'Orbit':
        return <BookOpen className="w-4 h-4 text-cyan-400" />;
      case 'Scale':
        return <Scale className="w-4 h-4 text-emerald-400" />;
      case 'Activity':
        return <Activity className="w-4 h-4 text-amber-400" />;
      case 'Compass':
        return <Compass className="w-4 h-4 text-violet-400" />;
      default:
        return <GraduationCap className="w-4 h-4 text-cyan-400" />;
    }
  };

  return (
    <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 shadow-xl space-y-4 font-sans">
      <div className="flex items-center gap-2.5 border-b border-slate-800 pb-3">
        <GraduationCap className="w-5 h-5 text-amber-400 shrink-0" />
        <div>
          <h3 className="text-sm font-semibold text-white tracking-wide">交互微课中心</h3>
          <p className="text-[11px] text-slate-400 mt-0.5">切换教学场景，自动配置视角与图层</p>
        </div>
      </div>

      <div className="space-y-2">
        {TEACHING_LESSONS.map((lesson) => {
          const isSelected = lesson.id === currentLessonId;
          return (
            <button
              key={lesson.id}
              type="button"
              onClick={() => handleApplyLesson(lesson)}
              className={`w-full text-left p-3 rounded-xl border transition cursor-pointer text-xs flex gap-3 items-start ${
                isSelected
                  ? 'bg-cyan-950/35 border-cyan-700/70'
                  : 'bg-slate-950/50 border-slate-800 hover:bg-slate-800/60 hover:border-slate-700'
              }`}
            >
              <div
                className={`p-2 rounded-lg shrink-0 mt-0.5 border ${
                  isSelected ? 'bg-cyan-950 border-cyan-800' : 'bg-slate-900 border-slate-800'
                }`}
              >
                {getLessonIcon(lesson.icon)}
              </div>

              <div className="flex-1 min-w-0 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className={`font-semibold ${isSelected ? 'text-cyan-300' : 'text-slate-100'}`}>
                    {lesson.title}
                  </span>
                  {isSelected && <span className="text-[10px] text-cyan-400 shrink-0">当前课程</span>}
                </div>
                <p className="text-[11px] text-slate-400 leading-relaxed">{lesson.description}</p>
              </div>

              <ArrowRight
                className={`w-3.5 h-3.5 shrink-0 self-center transition-transform ${
                  isSelected ? 'translate-x-0.5 text-cyan-400' : 'text-slate-600'
                }`}
              />
            </button>
          );
        })}
      </div>

      {currentLesson ? (
        <div className="bg-slate-950/60 rounded-xl p-3.5 border border-slate-800 text-xs space-y-2.5">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2">
            <span className="font-semibold text-slate-200">教学要点</span>
            <span className="text-[10px] text-slate-400 font-mono tabular-nums">
              第 {TEACHING_LESSONS.indexOf(currentLesson) + 1} / {TEACHING_LESSONS.length} 课
            </span>
          </div>

          <div className="space-y-2">
            {currentLesson.explanationPoints.map((point, idx) => (
              <div key={idx} className="flex gap-2 items-start text-[11px] leading-relaxed text-slate-300">
                <CheckCircle2 className="w-3.5 h-3.5 text-cyan-400 shrink-0 mt-0.5" />
                <span>{point}</span>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="text-center text-[11px] text-slate-500 py-2">点击上方课程切换到对应教学视角</div>
      )}
    </div>
  );
}

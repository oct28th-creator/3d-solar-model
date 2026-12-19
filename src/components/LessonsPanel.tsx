import { TeachingLesson, SimulationState } from '../types';
import { TEACHING_LESSONS } from '../data/planets';
import { 
  GraduationCap, 
  BookOpen, 
  Compass, 
  Scale, 
  Activity, 
  CheckCircle2, 
  ArrowRight,
  Sparkles
} from 'lucide-react';

interface LessonsPanelProps {
  currentLessonId: string | null;
  onSelectLesson: (lessonId: string) => void;
  state: SimulationState;
  onChangeState: (updater: Partial<SimulationState> | ((prev: SimulationState) => Partial<SimulationState>)) => void;
  onSelectPlanet: (planetId: string) => void;
}

export default function LessonsPanel({
  currentLessonId,
  onSelectLesson,
  state,
  onChangeState,
  onSelectPlanet,
}: LessonsPanelProps) {
  
  // Apply visual preset setup to simulation
  const handleApplyLesson = (lesson: TeachingLesson) => {
    onSelectLesson(lesson.id);
    
    // Smoothly apply state
    onChangeState({
      pitch: lesson.setup.pitch,
      yaw: lesson.setup.yaw,
      zoom: lesson.setup.zoom,
      orbitScale: lesson.setup.orbitScale,
      sizeScale: lesson.setup.sizeScale,
      timeScale: lesson.setup.timeScale,
      showGrid: lesson.setup.showGrid,
      isPlaying: true // auto start running
    });

    onSelectPlanet(lesson.setup.selectedId);
  };

  const currentLesson = TEACHING_LESSONS.find((l) => l.id === currentLessonId);

  // Match icon helper
  const getLessonIcon = (iconName: string) => {
    switch (iconName) {
      case 'Orbit': return <BookOpen className="w-4 h-4 text-cyan-400" />;
      case 'Scale': return <Scale className="w-4 h-4 text-emerald-400" />;
      case 'Activity': return <Activity className="w-4 h-4 text-orange-400" />;
      case 'Compass': return <Compass className="w-4 h-4 text-purple-400" />;
      default: return <GraduationCap className="w-4 h-4 text-blue-400" />;
    }
  };

  return (
    <div className="bg-gray-900 border border-gray-800 rounded-2xl p-4 shadow-xl space-y-4 font-sans">
      
      {/* 1. Header panel info */}
      <div className="flex items-center gap-2 border-b border-gray-800 pb-3">
        <GraduationCap className="w-5 h-5 text-amber-500 animate-bounce" />
        <div>
          <h3 className="text-sm font-bold text-white uppercase tracking-wider">交互微课中心</h3>
          <p className="text-[10px] text-gray-500 mt-0.5">点击切换教学模式，一键优化视角比例</p>
        </div>
      </div>

      {/* 2. Lessons Selection list */}
      <div className="grid grid-cols-1 gap-2.5">
        {TEACHING_LESSONS.map((lesson) => {
          const isSelected = lesson.id === currentLessonId;
          return (
            <button
              key={lesson.id}
              onClick={() => handleApplyLesson(lesson)}
              className={`w-full text-left p-3 rounded-xl border transition-all text-xs flex gap-3 group items-start ${
                isSelected 
                  ? 'bg-gradient-to-r from-cyan-950/40 to-blue-950/40 border-cyan-800 shadow-md shadow-cyan-950/20' 
                  : 'bg-gray-950/40 border-gray-850 hover:bg-gray-850/60 hover:border-gray-700'
              }`}
            >
              <div className={`p-2 rounded-lg shrink-0 mt-0.5 transition-colors ${
                isSelected ? 'bg-cyan-950/80 border border-cyan-800' : 'bg-gray-900 border border-gray-800'
              }`}>
                {getLessonIcon(lesson.icon)}
              </div>

              <div className="flex-1 space-y-1">
                <div className="flex items-center justify-between">
                  <span className={`font-bold transition-colors ${isSelected ? 'text-cyan-400' : 'text-gray-200 group-hover:text-white'}`}>
                    {lesson.title}
                  </span>
                  {isSelected && (
                    <span className="text-[8px] bg-cyan-950 text-cyan-400 px-1.5 py-0.5 rounded border border-cyan-800/60 font-mono tracking-wider">
                      教学中
                    </span>
                  )}
                </div>
                <p className="text-[10px] text-gray-400 leading-relaxed font-normal">
                  {lesson.description}
                </p>
              </div>

              <ArrowRight className={`w-3.5 h-3.5 text-gray-600 transition-transform ${
                isSelected ? 'translate-x-1 text-cyan-400' : 'group-hover:translate-x-1 group-hover:text-gray-400'
              } self-center`} />
            </button>
          );
        })}
      </div>

      {/* 3. Lesson Explanation Highlights */}
      {currentLesson ? (
        <div className="bg-gray-950/60 rounded-xl p-3.5 border border-gray-850/60 text-xs mt-3.5 space-y-2.5 animate-fadeIn">
          <div className="flex items-center justify-between border-b border-gray-800 pb-1.5">
            <span className="font-bold text-gray-300 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              学法解析 (Lesson Points)
            </span>
            <span className="text-[9px] text-gray-500 font-mono">
              第 {TEACHING_LESSONS.indexOf(currentLesson) + 1} 课
            </span>
          </div>

          <div className="space-y-2">
            {currentLesson.explanationPoints.map((point, idx) => (
              <div key={idx} className="flex gap-2 items-start text-[11px] leading-relaxed text-gray-300">
                <CheckCircle2 className="w-3.5 h-3.5 text-cyan-500 shrink-0 mt-0.5" />
                <span>{point}</span>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="text-center text-[10px] text-gray-500 py-3 italic">
          提示：点击上方课程快速切换到探索大纲
        </div>
      )}
    </div>
  );
}

import { QUIZ_OPTION_THEMES, QuizOptionShape } from "./QuizOptionShape";
import type { QuizOptionKey } from "./QuizOptionShape";

interface PlayerQuestionViewProps {
  questionNumber: number;
  nickname: string;
  score: number;
  hasAnswered: boolean;
  submitting?: boolean;
  error?: string;
  onSelectOption: (optionKey: QuizOptionKey) => void;
}

export default function PlayerQuestionView({
  questionNumber,
  nickname,
  score,
  hasAnswered,
  submitting = false,
  error = "",
  onSelectOption,
}: PlayerQuestionViewProps) {
  let errorNode = null;
  if (error) {
    errorNode = <div className="mx-6 mb-2 px-4 py-2 rounded bg-red-600/90 text-white text-xs font-bold text-center">{error}</div>;
  }

  let mainContent = (
    <div className="flex-1 p-4 sm:p-6 grid grid-cols-2 grid-rows-2 gap-3 sm:gap-4">
      {QUIZ_OPTION_THEMES.map((theme) => (
        <button key={theme.key} type="button" onClick={() => onSelectOption(theme.key)} disabled={submitting} aria-label={`Select ${theme.label} option ${theme.key}`} className={`${theme.bgClass} ${theme.hoverClass} disabled:opacity-60 rounded-md shadow-lg flex items-center justify-center transition-transform active:scale-[0.98]`}><QuizOptionShape optionKey={theme.key} className="w-20 h-20 sm:w-28 sm:h-28" /></button>
      ))}
    </div>
  );

  if (hasAnswered) {
    mainContent = (
      <div className="flex-1 flex flex-col items-center justify-center px-4 text-center">
        <div className="w-16 h-16 rounded-full bg-white/20 flex items-center justify-center mb-4"><i className="fa-solid fa-check text-3xl text-white" /></div>
        <h2 className="text-3xl font-extrabold text-white">Answer submitted!</h2>
        <p className="text-base font-semibold text-white/90 mt-2">Waiting for the next question...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black/30 flex flex-col justify-between text-white">
      <header className="px-5 pt-4 flex items-center justify-between">
        <div className="w-8 h-8 rounded-full bg-white text-gray-900 text-sm font-extrabold flex items-center justify-center shadow">{questionNumber}</div>
        <div className="px-3.5 py-1 rounded-full bg-white text-gray-900 text-xs font-extrabold shadow flex items-center gap-1.5"><span>Quiz</span></div>
        <div className="w-8" />
      </header>

      {errorNode}
      {mainContent}

      <footer className="w-full bg-black/45 px-6 py-3 flex items-center justify-between">
        <div>
          <p className="text-sm font-bold text-white leading-tight">{nickname}</p>
          <p className="text-xs font-semibold text-white/80 leading-tight">{score}</p>
        </div>
        <div />
      </footer>
    </div>
  );
}

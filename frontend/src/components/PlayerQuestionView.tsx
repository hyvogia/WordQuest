import { QUIZ_OPTION_THEMES, QuizOptionShape } from "./QuizOptionShape";
import type { QuizOptionKey } from "./QuizOptionShape";

export interface PlayerAnswerResult {
  is_correct: number;
  points_awarded: number;
}

interface PlayerQuestionViewProps {
  questionNumber: number;
  questionPhase: "QUESTION" | "RESULTS" | "SCOREBOARD";
  nickname: string;
  score: number;
  streak: number;
  rank: number;
  answerResult: PlayerAnswerResult | null;
  submitting?: boolean;
  error?: string;
  onSelectOption: (optionKey: QuizOptionKey) => void;
}

export default function PlayerQuestionView({
  questionNumber,
  questionPhase,
  nickname,
  score,
  streak: _streak,
  rank: _rank,
  answerResult,
  submitting = false,
  error = "",
  onSelectOption,
}: PlayerQuestionViewProps) {
  let errorNode = null;
  if (error) {
    errorNode = <div className="mx-6 mb-2 px-4 py-2 rounded bg-red-600/90 text-white text-xs font-bold text-center">{error}</div>;
  }

  let mainContent = (
    <div className="flex-1 min-h-0 p-3 sm:p-6 grid grid-cols-2 grid-rows-2 gap-2.5 sm:gap-4">
      {QUIZ_OPTION_THEMES.map((theme) => (
        <button key={theme.key} type="button" onClick={() => onSelectOption(theme.key)} disabled={submitting} aria-label={`Select ${theme.label} option ${theme.key}`} className={`${theme.bgClass} ${theme.hoverClass} disabled:opacity-60 min-h-0 min-w-0 h-full w-full rounded-md shadow-lg flex items-center justify-center p-2 transition-transform active:scale-[0.98]`}><QuizOptionShape optionKey={theme.key} className="w-14 h-14 sm:w-28 sm:h-28 max-h-full max-w-full" /></button>
      ))}
    </div>
  );

  if (questionPhase === "QUESTION" && answerResult) {
    mainContent = (
      <div className="flex-1 min-h-0 flex flex-col items-center justify-center px-4 text-center">
        <div className="w-24 h-24 rounded-full bg-white/15 border-2 border-white/30 flex items-center justify-center mb-5 shadow-lg"><i className="fa-solid fa-rotate-right animate-spin text-4xl text-white" /></div>
        <h2 className="text-3xl font-extrabold text-white">Answer submitted</h2>
        <p className="text-base font-semibold text-white/90 mt-2">Waiting for results...</p>
      </div>
    );
  } else if (questionPhase !== "QUESTION" && answerResult) {
    const isCorrect = answerResult.is_correct === 1;
    let heading = "Incorrect";
    let badgeBg = "bg-[#e21b3c]";
    let badgeIcon = "fa-solid fa-xmark";

    if (isCorrect) {
      heading = "Correct";
      badgeBg = "bg-[#26890c]";
      badgeIcon = "fa-solid fa-check";
    }

    mainContent = (
      <div className="flex-1 min-h-0 flex flex-col items-center justify-center px-4 text-center">
        <h2 className="text-4xl font-extrabold text-white mb-4">{heading}</h2>
        <div className={`w-20 h-20 rounded-full ${badgeBg} border-4 border-white flex items-center justify-center shadow-lg`}><i className={`${badgeIcon} text-3xl text-white`} /></div>
        {/* Answer Streak, points (+points), and podium/rank message hidden */}
      </div>
    );
  } else if (questionPhase !== "QUESTION") {
    mainContent = (
      <div className="flex-1 min-h-0 flex flex-col items-center justify-center px-4 text-center">
        <h2 className="text-4xl font-extrabold text-white mb-4">Time&apos;s up!</h2>
        <div className="w-20 h-20 rounded-full bg-[#e21b3c] border-4 border-white flex items-center justify-center shadow-lg"><i className="fa-solid fa-xmark text-3xl text-white" /></div>
      </div>
    );
  }

  return (
    <div className="h-dvh overflow-hidden bg-black/30 flex flex-col justify-between text-white">
      <header className="px-5 pt-3 sm:pt-4 flex items-center justify-between shrink-0">
        <div className="w-8 h-8 rounded-full bg-white text-gray-900 text-sm font-extrabold flex items-center justify-center shadow">{questionNumber}</div>
        <div className="px-3.5 py-1 rounded-full bg-white text-gray-900 text-xs font-extrabold shadow flex items-center gap-1.5"><span>Quiz</span></div>
        <div className="w-8" />
      </header>

      {errorNode}
      {mainContent}

      <footer className="w-full bg-black/45 px-6 py-2.5 sm:py-3 flex items-center justify-between shrink-0">
        <div>
          <p className="text-sm font-bold text-white leading-tight">{nickname}</p>
          <p className="text-xs font-semibold text-white/80 leading-tight">{score}</p>
        </div>
        <div />
      </footer>
    </div>
  );
}

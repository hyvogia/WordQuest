import { useEffect, useState } from "react";
import { QUIZ_OPTION_THEMES, QuizOptionShape } from "./QuizOptionShape";
import type { QuizOptionKey } from "./QuizOptionShape";

export interface HostQuestionData {
  question_id: number;
  quiz_id: number;
  prompt_word: string;
  question_order: number;
  time_limit_sec: number;
  base_points: number;
  image_data: string | null;
}

export interface HostOptionData {
  option_id: number;
  question_id: number;
  option_key: QuizOptionKey;
  option_text: string;
  is_correct: number;
}

interface HostQuestionViewProps {
  formattedPin: string;
  playerCount: number;
  questionIndex: number;
  totalQuestions: number;
  questionStartedAt: string | null;
  question: HostQuestionData;
  options: HostOptionData[];
  answerCount: number;
  advancing?: boolean;
  onNextQuestion: () => void;
}

function computeSecondsLeft(startedAt: string | null, timeLimitSec: number): number {
  if (!startedAt) return timeLimitSec;
  const parsed = Date.parse(startedAt);
  if (Number.isNaN(parsed)) return timeLimitSec;
  const elapsedSec = Math.floor((Date.now() - parsed) / 1000);
  return Math.max(0, timeLimitSec - elapsedSec);
}

export default function HostQuestionView({
  formattedPin,
  playerCount,
  questionIndex,
  totalQuestions,
  questionStartedAt,
  question,
  options,
  answerCount,
  advancing = false,
  onNextQuestion,
}: HostQuestionViewProps) {
  const [secondsLeft, setSecondsLeft] = useState<number>(() =>
    computeSecondsLeft(questionStartedAt, question.time_limit_sec)
  );

  useEffect(() => {
    setSecondsLeft(computeSecondsLeft(questionStartedAt, question.time_limit_sec));
    const timer = window.setInterval(() => {
      setSecondsLeft(computeSecondsLeft(questionStartedAt, question.time_limit_sec));
    }, 500);
    return () => window.clearInterval(timer);
  }, [question.question_id, question.time_limit_sec, questionStartedAt]);

  let promptDisplay = "Question";
  if (question.prompt_word.trim().length > 0) {
    promptDisplay = question.prompt_word;
  }

  let nextButtonLabel = "Next question";
  if (questionIndex + 1 >= totalQuestions) {
    nextButtonLabel = "End quiz";
  }
  if (advancing) {
    nextButtonLabel = "Loading...";
  }

  let imageNode = <div className="w-full max-w-lg h-56 rounded-lg bg-black/30 border border-white/15 flex items-center justify-center text-white/70 text-sm font-semibold">WordQuest Question {questionIndex + 1} of {totalQuestions}</div>;
  if (question.image_data) {
    imageNode = <img src={question.image_data} alt={promptDisplay} className="max-h-72 rounded-md shadow-xl object-contain" />;
  }

  return (
    <div className="min-h-screen bg-black/35 flex flex-col">
      <header className="w-full h-12 bg-black/80 px-6 flex items-center justify-between text-white">
        <span className="text-xs sm:text-sm font-bold">Join PIN: {formattedPin}</span>
        <span className="text-base font-extrabold tracking-tight">WordQuest <span className="text-xs font-semibold text-white/75 ml-2">{questionIndex + 1} / {totalQuestions}</span></span>
        <div className="flex items-center gap-1.5 text-sm font-semibold"><i className="fa-regular fa-user" /><span>{playerCount}</span></div>
      </header>

      <main className="flex-1 flex flex-col justify-between px-4 sm:px-6 py-4 gap-4">
        <div className="relative w-full flex items-center justify-center">
          <div className="w-full max-w-3xl bg-white rounded-md shadow-lg px-8 py-4 text-center"><h2 className="text-xl sm:text-3xl font-extrabold text-gray-900">{promptDisplay}</h2></div>

          <button type="button" onClick={onNextQuestion} disabled={advancing} className="hidden sm:inline-flex items-center gap-1.5 absolute right-0 top-0 px-3.5 py-2 rounded bg-black/75 hover:bg-black disabled:opacity-50 text-white text-xs font-bold border border-white/20"><span>{nextButtonLabel}</span><i className="fa-solid fa-forward-step text-[11px]" /></button>
        </div>

        <div className="flex-1 flex items-center justify-between gap-4 max-w-6xl w-full mx-auto">
          <div className="w-20 h-20 rounded-full bg-[#46178f] text-white text-3xl font-extrabold flex items-center justify-center shadow-lg shrink-0">{secondsLeft}</div>

          <div className="flex-1 flex items-center justify-center min-w-0">{imageNode}</div>

          <div className="flex flex-col items-center shrink-0">
            <div className="w-16 h-16 rounded-full bg-[#46178f] text-white text-2xl font-extrabold flex items-center justify-center shadow-lg">{answerCount}</div>
            <span className="mt-1.5 px-2.5 py-0.5 rounded bg-[#46178f] text-white text-xs font-bold shadow">Answers</span>
          </div>
        </div>

        <div className="sm:hidden flex justify-end"><button type="button" onClick={onNextQuestion} disabled={advancing} className="px-4 py-2 rounded bg-black/75 hover:bg-black disabled:opacity-50 text-white text-xs font-bold border border-white/20">{nextButtonLabel}</button></div>

        <div className="w-full grid grid-cols-1 md:grid-cols-2 gap-3">
          {QUIZ_OPTION_THEMES.map((theme) => {
            const matched = options.find((opt) => opt.option_key === theme.key);
            let optionText = `Option ${theme.key}`;
            if (matched && matched.option_text.trim().length > 0) {
              optionText = matched.option_text;
            }

            return (
              <div key={theme.key} className={`${theme.bgClass} rounded-md shadow-md px-5 py-5 flex items-center gap-4 text-white`}>
                <QuizOptionShape optionKey={theme.key} className="w-6 h-6 shrink-0" />
                <span className="text-lg sm:text-xl font-bold leading-snug">{optionText}</span>
              </div>
            );
          })}
        </div>
      </main>
    </div>
  );
}

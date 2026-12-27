import { useEffect, useRef, useState } from 'react';

const OPTION_LABELS = ['A', 'B', 'C', 'D'];

function formatTime(seconds) {
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;
  if (hrs > 0) {
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export default function QuizQuestions({ questions, totalSeconds, fileName, onSubmit }) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [secondsLeft, setSecondsLeft] = useState(totalSeconds);

  const answersRef = useRef(answers);
  const submittedRef = useRef(false);

  useEffect(() => {
    answersRef.current = answers;
  }, [answers]);

  useEffect(() => {
    const interval = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          if (!submittedRef.current) {
            submittedRef.current = true;
            onSubmit(answersRef.current, {
              timedOut: true,
              timeUsedSeconds: totalSeconds,
            });
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [onSubmit, totalSeconds]);

  const currentQuestion = questions[currentIndex];
  const answeredCount = Object.keys(answers).length;
  const marksEach = Math.round((100 / questions.length) * 100) / 100;
  const isLowTime = secondsLeft <= Math.min(60, Math.ceil(totalSeconds * 0.2));

  function handleSelectOption(optionIndex) {
    setAnswers((prev) => ({
      ...prev,
      [currentIndex]: optionIndex,
    }));
  }

  function handleManualSubmit() {
    if (submittedRef.current) return;
    submittedRef.current = true;
    onSubmit(answersRef.current, {
      timedOut: false,
      timeUsedSeconds: totalSeconds - secondsLeft,
    });
  }

  return (
    <div className="w-full max-w-2xl mx-auto">
      {/* Top status bar: file, question count, timer */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5 px-4 py-3 rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-sm">
        <div className="min-w-0">
          <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400 truncate max-w-[220px]">
            {fileName}
          </p>
          <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            Question {currentIndex + 1} of {questions.length}
            <span className="ml-2 text-xs font-normal text-zinc-500 dark:text-zinc-400">
              ({marksEach} marks each · Total 100)
            </span>
          </p>
        </div>

        <div
          className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl font-mono text-sm font-bold border ${
            isLowTime
              ? 'bg-red-50 text-red-600 border-red-200 dark:bg-red-950/50 dark:text-red-400 dark:border-red-900 animate-pulse'
              : 'bg-zinc-100 text-zinc-800 border-zinc-200 dark:bg-zinc-800 dark:text-zinc-100 dark:border-zinc-700'
          }`}
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <span>{formatTime(secondsLeft)}</span>
        </div>
      </div>

      {/* Progress bar */}
      <div className="w-full h-1.5 rounded-full bg-zinc-200 dark:bg-zinc-800 mb-6 overflow-hidden">
        <div
          className="h-full bg-indigo-600 dark:bg-indigo-500 transition-all duration-300"
          style={{ width: `${(answeredCount / questions.length) * 100}%` }}
        />
      </div>

      {/* Question Card */}
      <div className="p-6 sm:p-8 rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-sm">
        <h2 className="text-lg sm:text-xl font-semibold text-zinc-900 dark:text-zinc-100 leading-snug mb-6">
          {currentIndex + 1}. {currentQuestion.question}
        </h2>

        <div className="space-y-3">
          {currentQuestion.options.map((option, optIdx) => {
            const isSelected = answers[currentIndex] === optIdx;
            return (
              <button
                key={optIdx}
                type="button"
                onClick={() => handleSelectOption(optIdx)}
                className={`w-full text-left flex items-start gap-3.5 p-4 rounded-xl border transition-all cursor-pointer ${
                  isSelected
                    ? 'border-indigo-600 bg-indigo-50/80 dark:border-indigo-500 dark:bg-indigo-950/40 ring-1 ring-indigo-600 dark:ring-indigo-500'
                    : 'border-zinc-200 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700 hover:bg-zinc-50 dark:hover:bg-zinc-800/50'
                }`}
              >
                <span
                  className={`shrink-0 w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold border ${
                    isSelected
                      ? 'bg-indigo-600 text-white border-indigo-600 dark:bg-indigo-500 dark:border-indigo-500'
                      : 'bg-zinc-100 text-zinc-600 border-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700'
                  }`}
                >
                  {OPTION_LABELS[optIdx]}
                </span>
                <span className="text-sm sm:text-base text-zinc-800 dark:text-zinc-200 pt-0.5">
                  {option}
                </span>
              </button>
            );
          })}
        </div>

        {/* Navigation */}
        <div className="flex items-center justify-between mt-8 pt-5 border-t border-zinc-100 dark:border-zinc-800">
          <button
            type="button"
            disabled={currentIndex === 0}
            onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
            className="px-4 py-2 rounded-xl text-sm font-medium border border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            Previous
          </button>

          <span className="text-xs text-zinc-500 dark:text-zinc-400">
            {answeredCount}/{questions.length} answered
          </span>

          {currentIndex < questions.length - 1 ? (
            <button
              type="button"
              onClick={() => setCurrentIndex((i) => Math.min(questions.length - 1, i + 1))}
              className="px-5 py-2 rounded-xl text-sm font-semibold bg-indigo-600 hover:bg-indigo-700 text-white cursor-pointer transition-colors"
            >
              Next
            </button>
          ) : (
            <button
              type="button"
              onClick={handleManualSubmit}
              className="px-5 py-2 rounded-xl text-sm font-semibold bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer transition-colors"
            >
              Submit Quiz
            </button>
          )}
        </div>
      </div>

      {/* Question number pills */}
      <div className="flex flex-wrap items-center justify-center gap-2 mt-5">
        {questions.map((q, idx) => {
          const isCurrent = idx === currentIndex;
          const isAnswered = answers[idx] !== undefined;
          return (
            <button
              key={q.id ?? idx}
              type="button"
              onClick={() => setCurrentIndex(idx)}
              className={`w-8 h-8 rounded-lg text-xs font-semibold transition-all cursor-pointer border ${
                isCurrent
                  ? 'bg-indigo-600 text-white border-indigo-600'
                  : isAnswered
                    ? 'bg-indigo-100 text-indigo-700 border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800'
                    : 'bg-white text-zinc-600 border-zinc-200 dark:bg-zinc-900 dark:text-zinc-400 dark:border-zinc-800'
              }`}
            >
              {idx + 1}
            </button>
          );
        })}
      </div>
    </div>
  );
}

const OPTION_LABELS = ['A', 'B', 'C', 'D'];

function formatDuration(seconds) {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  if (mins === 0) return `${secs}s`;
  return `${mins}m ${secs}s`;
}

export default function ScoreDisplay({ result, timedOut, timeUsedSeconds, fileName, onRestart }) {
  const { score, totalMarks, marksPerQuestion, correctCount, totalQuestions, answeredCount, breakdown } = result;

  const passed = score >= 50;

  return (
    <div className="w-full max-w-2xl mx-auto space-y-6">
      {/* Score Summary Card */}
      <div className="p-6 sm:p-8 rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-sm text-center">
        {timedOut && (
          <div className="inline-flex items-center gap-1.5 px-3 py-1 mb-4 rounded-full text-xs font-medium bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
            Time expired — quiz was automatically submitted
          </div>
        )}

        <p className="text-xs font-medium uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1">
          {fileName}
        </p>

        <div className="my-4">
          <span
            className={`text-5xl font-extrabold tracking-tight ${
              passed ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
            }`}
          >
            {score}
          </span>
          <span className="text-2xl font-semibold text-zinc-400 dark:text-zinc-500">
            {' '}
            / {totalMarks}
          </span>
        </div>

        <p className="text-sm text-zinc-600 dark:text-zinc-400 mb-6">
          {correctCount} of {totalQuestions} correct · {marksPerQuestion} marks per question
        </p>

        <div className="grid grid-cols-3 gap-3 text-center pt-5 border-t border-zinc-100 dark:border-zinc-800">
          <div className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-800/60">
            <p className="text-xs text-zinc-500 dark:text-zinc-400">Correct</p>
            <p className="text-base font-bold text-zinc-900 dark:text-zinc-100">
              {correctCount}/{totalQuestions}
            </p>
          </div>
          <div className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-800/60">
            <p className="text-xs text-zinc-500 dark:text-zinc-400">Answered</p>
            <p className="text-base font-bold text-zinc-900 dark:text-zinc-100">
              {answeredCount}/{totalQuestions}
            </p>
          </div>
          <div className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-800/60">
            <p className="text-xs text-zinc-500 dark:text-zinc-400">Time Used</p>
            <p className="text-base font-bold text-zinc-900 dark:text-zinc-100">
              {formatDuration(timeUsedSeconds)}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onRestart}
          className="mt-6 px-6 py-2.5 rounded-xl text-sm font-semibold bg-indigo-600 hover:bg-indigo-700 text-white cursor-pointer transition-colors"
        >
          Upload Another PDF
        </button>
      </div>

      {/* Answer Breakdown */}
      <div className="space-y-3">
        <h3 className="text-sm font-semibold text-zinc-700 dark:text-zinc-300 px-1">
          Answer Review
        </h3>
        {breakdown.map((item, idx) => (
          <div
            key={item.id ?? idx}
            className="p-5 rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-sm"
          >
            <div className="flex items-start justify-between gap-3 mb-3">
              <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                {idx + 1}. {item.question}
              </p>
              <span
                className={`shrink-0 px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                  item.isCorrect
                    ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                    : 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                }`}
              >
                {item.isCorrect ? `+${item.marksAwarded}` : '0'} / {marksPerQuestion}
              </span>
            </div>

            <div className="space-y-1.5 text-sm">
              {item.options.map((opt, optIdx) => {
                const isCorrectOpt = optIdx === item.correctIndex;
                const isUserOpt = optIdx === item.userAnswerIndex;

                let style = 'text-zinc-600 dark:text-zinc-400 bg-zinc-50 dark:bg-zinc-800/40 border-transparent';
                if (isCorrectOpt) {
                  style =
                    'text-emerald-800 dark:text-emerald-200 bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-800 font-medium';
                } else if (isUserOpt && !isCorrectOpt) {
                  style =
                    'text-rose-800 dark:text-rose-200 bg-rose-50 dark:bg-rose-950/40 border-rose-300 dark:border-rose-800';
                }

                return (
                  <div
                    key={optIdx}
                    className={`flex items-center justify-between px-3 py-2 rounded-lg border ${style}`}
                  >
                    <span>
                      <strong className="mr-2">{OPTION_LABELS[optIdx]}.</strong>
                      {opt}
                    </span>
                    {isCorrectOpt && <span className="text-xs font-semibold">Correct</span>}
                    {isUserOpt && !isCorrectOpt && <span className="text-xs font-semibold">Your answer</span>}
                  </div>
                );
              })}
            </div>

            {item.userAnswerIndex === null && (
              <p className="mt-2 text-xs text-amber-600 dark:text-amber-400">No answer selected</p>
            )}
            {item.explanation && (
              <p className="mt-3 text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">
                {item.explanation}
              </p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

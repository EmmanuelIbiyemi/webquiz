import { useCallback, useEffect, useRef, useState } from 'react';
import QuizQuestions from './pages/quiz_questions';
import ScoreDisplay from './pages/score_display';
import { AIprocessing } from './utils/ai_process';
import { calculateScore } from './utils/score_cal';

const TIMER_OPTIONS = [
  { value: 1, label: '1 min' },
  { value: 2, label: '2 mins' },
  { value: 5, label: '5 mins' },
  { value: 10, label: '10 mins' },
  { value: 15, label: '15 mins' },
  { value: 20, label: '20 mins' },
  { value: 30, label: '30 mins' },
  { value: 45, label: '45 mins' },
  { value: 60, label: '1 hr' },
  { value: 90, label: '1 hr 30 mins' },
  { value: 120, label: '2 hrs' },
];

export default function App() {
  const [darkMode, setDarkMode] = useState(() => {
    if (typeof window === 'undefined') return false;
    const saved = window.localStorage.getItem('webquiz_theme');
    if (saved) return saved === 'dark';
    return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
  });

  const [stage, setStage] = useState('upload'); // 'upload' | 'loading' | 'quiz' | 'score'
  const [pdfFile, setPdfFile] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const [numQuestions, setNumQuestions] = useState(10);
  const [timerMinutes, setTimerMinutes] = useState(5);
  const [loadingStatus, setLoadingStatus] = useState('Reading your PDF...');
  const [error, setError] = useState('');

  const [questions, setQuestions] = useState([]);
  const [quizMeta, setQuizMeta] = useState({ timedOut: false, timeUsedSeconds: 0 });
  const [scoreResult, setScoreResult] = useState(null);

  const fileInputRef = useRef(null);

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
      window.localStorage.setItem('webquiz_theme', 'dark');
    } else {
      root.classList.remove('dark');
      window.localStorage.setItem('webquiz_theme', 'light');
    }
  }, [darkMode]);

  function handleFileSelect(file) {
    setError('');
    if (!file) return;
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      setError('Please select a valid PDF file.');
      return;
    }
    setPdfFile(file);
  }

  function handleDrop(e) {
    e.preventDefault();
    setIsDragging(false);
    const droppedFile = e.dataTransfer?.files?.[0];
    handleFileSelect(droppedFile);
  }

  async function handleStartQuiz(e) {
    e.preventDefault();
    setError('');

    if (!pdfFile) {
      setError('Please upload your course PDF first.');
      return;
    }

    const count = Math.max(1, Math.min(50, Number(numQuestions) || 10));
    setNumQuestions(count);

    setStage('loading');
    setLoadingStatus('Reading your PDF...');

    try {
      const generated = await AIprocessing({
        file: pdfFile,
        numQuestions: count,
        onStatus: setLoadingStatus,
      });
      setQuestions(generated);
      setStage('quiz');
    } catch (err) {
      setError(err?.message || 'Failed to process PDF with AI.');
      setStage('upload');
    }
  }

  const handleQuizSubmit = useCallback(
    (userAnswers, meta) => {
      const result = calculateScore(questions, userAnswers);
      setScoreResult(result);
      setQuizMeta(meta);
      setStage('score');
    },
    [questions]
  );

  function handleRestart() {
    setStage('upload');
    setQuestions([]);
    setScoreResult(null);
    setError('');
  }

  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100 flex flex-col">
      {/* Minimal top-right dark/light toggle */}
      <header className="w-full px-5 py-4 flex items-center justify-end">
        <button
          type="button"
          onClick={() => setDarkMode((prev) => !prev)}
          aria-label="Toggle dark mode"
          className="p-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer transition-colors"
        >
          {darkMode ? (
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z"
              />
            </svg>
          ) : (
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z"
              />
            </svg>
          )}
        </button>
      </header>

      {/* Main Centered Content */}
      <main className="flex-1 flex items-center justify-center px-4 pb-12">
        {stage === 'upload' && (
          <form
            onSubmit={handleStartQuiz}
            className="w-full max-w-md p-6 sm:p-7 rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-sm space-y-5"
          >
            {/* PDF Dropzone */}
            <div
              onClick={() => fileInputRef.current?.click()}
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              className={`flex flex-col items-center justify-center text-center p-8 rounded-2xl border-2 border-dashed cursor-pointer transition-colors ${
                isDragging
                  ? 'border-indigo-500 bg-indigo-50/70 dark:bg-indigo-950/30'
                  : pdfFile
                    ? 'border-emerald-400 bg-emerald-50/40 dark:border-emerald-700 dark:bg-emerald-950/20'
                    : 'border-zinc-300 dark:border-zinc-700 hover:border-indigo-400 dark:hover:border-indigo-500 bg-zinc-50/60 dark:bg-zinc-800/30'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="application/pdf,.pdf"
                className="hidden"
                onChange={(e) => handleFileSelect(e.target.files?.[0])}
              />

              <svg
                className={`w-9 h-9 mb-3 ${
                  pdfFile ? 'text-emerald-600 dark:text-emerald-400' : 'text-zinc-400 dark:text-zinc-500'
                }`}
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={1.75}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
                />
              </svg>

              {pdfFile ? (
                <>
                  <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 truncate max-w-full px-2">
                    {pdfFile.name}
                  </p>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
                    {(pdfFile.size / (1024 * 1024)).toFixed(2)} MB · Click to change
                  </p>
                </>
              ) : (
                <p className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
                  Upload your course PDF here
                </p>
              )}
            </div>

            {/* Timer & Number of Questions */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="num-questions"
                  className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1.5"
                >
                  Questions
                </label>
                <input
                  id="num-questions"
                  type="number"
                  min={1}
                  max={50}
                  value={numQuestions}
                  onChange={(e) => setNumQuestions(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl text-sm font-medium bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label
                  htmlFor="timer-minutes"
                  className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1.5"
                >
                  Timer
                </label>
                <select
                  id="timer-minutes"
                  value={timerMinutes}
                  onChange={(e) => setTimerMinutes(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 rounded-xl text-sm font-medium bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer"
                >
                  {TIMER_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {error && (
              <p className="text-xs text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 rounded-xl px-3.5 py-2.5">
                {error}
              </p>
            )}

            <button
              type="submit"
              className="w-full py-3 rounded-xl text-sm font-semibold bg-indigo-600 hover:bg-indigo-700 text-white cursor-pointer transition-colors"
            >
              Start Quiz
            </button>
          </form>
        )}

        {stage === 'loading' && (
          <div className="w-full max-w-sm p-8 rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-sm text-center">
            <div className="w-12 h-12 mx-auto mb-5 rounded-full border-4 border-zinc-200 dark:border-zinc-800 border-t-indigo-600 dark:border-t-indigo-500 animate-spin" />
            <p className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
              {loadingStatus}
            </p>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1.5 truncate">
              {pdfFile?.name}
            </p>
          </div>
        )}

        {stage === 'quiz' && (
          <QuizQuestions
            questions={questions}
            totalSeconds={timerMinutes * 60}
            fileName={pdfFile?.name || 'Course PDF'}
            onSubmit={handleQuizSubmit}
          />
        )}

        {stage === 'score' && scoreResult && (
          <ScoreDisplay
            result={scoreResult}
            timedOut={quizMeta.timedOut}
            timeUsedSeconds={quizMeta.timeUsedSeconds}
            fileName={pdfFile?.name || 'Course PDF'}
            onRestart={handleRestart}
          />
        )}
      </main>
    </div>
  );
}

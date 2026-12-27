/**
 * Calculates the quiz score out of a static 100 marks.
 * Formula: each question is worth (100 / totalQuestions) marks.
 *
 * @param {Array<{id: number, question: string, options: string[], correctIndex: number, explanation?: string}>} questions
 * @param {Record<number, number>} userAnswers - Map of question index -> selected option index (0-3)
 * @returns {{
 *   score: number,
 *   totalMarks: number,
 *   marksPerQuestion: number,
 *   correctCount: number,
 *   answeredCount: number,
 *   totalQuestions: number,
 *   breakdown: Array<{
 *     id: number,
 *     question: string,
 *     options: string[],
 *     userAnswerIndex: number | null,
 *     correctIndex: number,
 *     isCorrect: boolean,
 *     marksAwarded: number,
 *     explanation: string
 *   }>
 * }}
 */
export function calculateScore(questions, userAnswers) {
  const totalQuestions = questions.length;
  const totalMarks = 100;
  const marksPerQuestion = totalQuestions > 0 ? totalMarks / totalQuestions : 0;

  let correctCount = 0;
  let answeredCount = 0;

  const breakdown = questions.map((q, index) => {
    const selected = userAnswers[index];
    const hasAnswered = selected !== undefined && selected !== null;
    if (hasAnswered) answeredCount += 1;

    const isCorrect = hasAnswered && selected === q.correctIndex;
    if (isCorrect) correctCount += 1;

    return {
      id: q.id ?? index + 1,
      question: q.question,
      options: q.options,
      userAnswerIndex: hasAnswered ? selected : null,
      correctIndex: q.correctIndex,
      isCorrect,
      marksAwarded: isCorrect ? roundTwo(marksPerQuestion) : 0,
      explanation: q.explanation || '',
    };
  });

  const score = roundTwo(correctCount * marksPerQuestion);

  return {
    score,
    totalMarks,
    marksPerQuestion: roundTwo(marksPerQuestion),
    correctCount,
    answeredCount,
    totalQuestions,
    breakdown,
  };
}

function roundTwo(value) {
  return Math.round(value * 100) / 100;
}

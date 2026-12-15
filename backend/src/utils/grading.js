'use strict';

/**
 * Exam grading, in one place.
 *
 * Every question is worth one mark.
 *   - mcq:     graded the moment the attempt is submitted - the picked option
 *              index is compared with `correctIndex`, read fresh from the DB.
 *   - written: stored with `isCorrect: null` (pending) until a staff member
 *              who may manage the course marks it right or wrong.
 *
 * The attempt's score/percentage are always recomputed from the review rows,
 * so a partly-marked attempt can never disagree with its own answers.
 */

const MCQ = 'mcq';
const WRITTEN = 'written';
const MAX_WRITTEN_LENGTH = 5000;

const STATUS = {
  GRADED: 'graded',
  PENDING: 'pending_review',
};

const questionType = (question) => (question?.type === WRITTEN ? WRITTEN : MCQ);

/** Builds the per-question review rows for a fresh submission. */
const gradeSubmission = (questions, submitted) =>
  questions.map((question, index) => {
    const raw = submitted[index];
    const type = questionType(question);

    if (type === WRITTEN) {
      const answerText = typeof raw === 'string' ? raw.trim().slice(0, MAX_WRITTEN_LENGTH) : '';
      return {
        questionIndex: index,
        type,
        prompt: question.prompt,
        options: [],
        selectedIndex: null,
        correctIndex: null,
        answerText,
        // An empty written answer needs no human: it is simply wrong.
        isCorrect: answerText ? null : false,
        feedback: answerText ? '' : 'No answer given.',
      };
    }

    // An unanswered MCQ counts as wrong rather than blocking the submission.
    const selectedIndex = Number.isInteger(raw) && raw >= 0 ? raw : null;
    return {
      questionIndex: index,
      type,
      prompt: question.prompt,
      options: question.options ?? [],
      selectedIndex,
      correctIndex: question.correctIndex,
      explanation: question.explanation ?? null,
      answerText: null,
      isCorrect: selectedIndex !== null && selectedIndex === question.correctIndex,
      feedback: '',
    };
  });

/** score / percentage / status derived from review rows. */
const summarise = (review) => {
  const totalQuestions = review.length;
  const score = review.filter((row) => row.isCorrect === true).length;
  const pending = review.filter((row) => row.isCorrect === null).length;

  return {
    score,
    totalQuestions,
    percentage: totalQuestions === 0 ? 0 : Math.round((score / totalQuestions) * 100),
    pendingCount: pending,
    status: pending > 0 ? STATUS.PENDING : STATUS.GRADED,
  };
};

/**
 * Applies staff marks to written rows. `grades` is
 * [{ questionIndex, correct: boolean, feedback?: string }]. MCQ rows are never
 * touched - their grade came from the answer key.
 */
const applyMarks = (review, grades) => {
  const byIndex = new Map(
    (Array.isArray(grades) ? grades : [])
      .filter((grade) => Number.isInteger(grade?.questionIndex) && typeof grade.correct === 'boolean')
      .map((grade) => [grade.questionIndex, grade])
  );

  return review.map((row) => {
    const grade = byIndex.get(row.questionIndex);
    if (!grade || row.type !== WRITTEN) return row;

    return {
      ...row,
      isCorrect: grade.correct,
      feedback: typeof grade.feedback === 'string' ? grade.feedback.trim().slice(0, 1000) : row.feedback,
    };
  });
};

module.exports = {
  MCQ,
  WRITTEN,
  STATUS,
  questionType,
  gradeSubmission,
  summarise,
  applyMarks,
};

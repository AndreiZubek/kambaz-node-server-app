import { v4 as uuidv4 } from "uuid";

const FACULTY_ROLES = ["FACULTY", "TA", "ADMIN"];

const normalizeText = (value) =>
  String(value ?? "")
    .trim()
    .toLowerCase();

const normalizeBoolean = (value) => {
  if (typeof value === "boolean") return value;
  return normalizeText(value) === "true";
};

const isQuizAvailable = (quiz, now = new Date()) => {
  const availableDate = quiz.availableDate
    ? new Date(quiz.availableDate)
    : null;
  const untilDate = quiz.availableUntilDate
    ? new Date(quiz.availableUntilDate)
    : null;

  if (availableDate && now < availableDate) return false;
  if (untilDate && now > untilDate) return false;
  return true;
};

const computeTotalPoints = (questions = []) =>
  questions.reduce((sum, question) => sum + Number(question.points || 0), 0);

const createQuestion = (question) => {
  const base = {
    _id: question._id || uuidv4(),
    type: question.type || "MULTIPLE_CHOICE",
    title: question.title || "New Question",
    question: question.question || "",
    points: Number(question.points || 0),
  };

  if (base.type === "MULTIPLE_CHOICE") {
    return {
      ...base,
      choices: (question.choices || []).map((choice) => ({
        _id: choice._id || uuidv4(),
        text: choice.text || "",
        isCorrect: Boolean(choice.isCorrect),
      })),
    };
  }

  if (base.type === "TRUE_FALSE") {
    return {
      ...base,
      correctAnswer: normalizeBoolean(question.correctAnswer),
    };
  }

  return {
    ...base,
    correctAnswers: (question.correctAnswers || []).map((answer) =>
      String(answer),
    ),
  };
};

const buildQuiz = (quiz, courseId) => {
  const questions = (quiz.questions || []).map(createQuestion);
  return {
    _id: quiz._id || uuidv4(),
    title: quiz.title || "Unnamed Quiz",
    description: quiz.description || "",
    course: courseId || quiz.course,
    published: Boolean(quiz.published),
    quizType: quiz.quizType || "GRADED_QUIZ",
    assignmentGroup: quiz.assignmentGroup || "QUIZZES",
    shuffleAnswers:
      quiz.shuffleAnswers === undefined ? true : Boolean(quiz.shuffleAnswers),
    timeLimit: Number(quiz.timeLimit ?? 20),
    multipleAttempts: Boolean(quiz.multipleAttempts),
    howManyAttempts: Number(quiz.howManyAttempts ?? 1),
    showCorrectAnswers: quiz.showCorrectAnswers || "AFTER_SUBMISSION",
    accessCode: quiz.accessCode || "",
    oneQuestionAtATime:
      quiz.oneQuestionAtATime === undefined
        ? true
        : Boolean(quiz.oneQuestionAtATime),
    webcamRequired: Boolean(quiz.webcamRequired),
    lockQuestionsAfterAnswering: Boolean(quiz.lockQuestionsAfterAnswering),
    dueDate: quiz.dueDate || "",
    availableDate: quiz.availableDate || "",
    availableUntilDate: quiz.availableUntilDate || "",
    questions,
    points: computeTotalPoints(questions),
  };
};

const gradeQuestion = (question, answerValue) => {
  let isCorrect = false;

  if (question.type === "MULTIPLE_CHOICE") {
    const correctChoice = (question.choices || []).find(
      (choice) => choice.isCorrect,
    );
    const submitted = normalizeText(answerValue);
    isCorrect = Boolean(
      correctChoice &&
      (submitted === normalizeText(correctChoice._id) ||
        submitted === normalizeText(correctChoice.text)),
    );
  } else if (question.type === "TRUE_FALSE") {
    isCorrect =
      normalizeBoolean(answerValue) ===
      normalizeBoolean(question.correctAnswer);
  } else if (question.type === "FILL_BLANK") {
    const submitted = normalizeText(answerValue);
    isCorrect = (question.correctAnswers || []).some(
      (answer) => normalizeText(answer) === submitted,
    );
  }

  const pointsPossible = Number(question.points || 0);
  return {
    questionId: question._id,
    correct: isCorrect,
    pointsPossible,
    pointsEarned: isCorrect ? pointsPossible : 0,
    submittedAnswer: answerValue,
  };
};

export default function QuizzesDao(db) {
  function findQuizzesForCourse(courseId, role) {
    return db.quizzes
      .filter((quiz) => quiz.course === courseId)
      .filter((quiz) => {
        if (FACULTY_ROLES.includes(role)) return true;
        return quiz.published;
      });
  }

  function findQuizById(quizId) {
    return db.quizzes.find((quiz) => quiz._id === quizId);
  }

  function createQuiz(courseId, quiz) {
    const newQuiz = buildQuiz(quiz, courseId);
    db.quizzes = [...db.quizzes, newQuiz];
    return newQuiz;
  }

  function updateQuiz(quizId, updates) {
    const quiz = findQuizById(quizId);
    if (!quiz) {
      return null;
    }

    const newQuiz = buildQuiz({ ...quiz, ...updates }, quiz.course);
    Object.assign(quiz, newQuiz, { _id: quiz._id, course: quiz.course });
    return quiz;
  }

  function deleteQuiz(quizId) {
    const exists = db.quizzes.some((quiz) => quiz._id === quizId);
    db.quizzes = db.quizzes.filter((quiz) => quiz._id !== quizId);
    db.quizAttempts = db.quizAttempts.filter(
      (attempt) => attempt.quiz !== quizId,
    );
    return exists;
  }

  function addQuestion(quizId, question) {
    const quiz = findQuizById(quizId);
    if (!quiz) {
      return null;
    }
    const newQuestion = createQuestion(question);
    quiz.questions = [...(quiz.questions || []), newQuestion];
    quiz.points = computeTotalPoints(quiz.questions);
    return newQuestion;
  }

  function updateQuestion(quizId, questionId, updates) {
    const quiz = findQuizById(quizId);
    if (!quiz) {
      return null;
    }
    const existing = (quiz.questions || []).find((q) => q._id === questionId);
    if (!existing) {
      return null;
    }
    const nextQuestion = createQuestion({
      ...existing,
      ...updates,
      _id: questionId,
    });
    quiz.questions = (quiz.questions || []).map((q) =>
      q._id === questionId ? nextQuestion : q,
    );
    quiz.points = computeTotalPoints(quiz.questions);
    return nextQuestion;
  }

  function deleteQuestion(quizId, questionId) {
    const quiz = findQuizById(quizId);
    if (!quiz) {
      return false;
    }
    const exists = (quiz.questions || []).some(
      (question) => question._id === questionId,
    );
    quiz.questions = (quiz.questions || []).filter(
      (question) => question._id !== questionId,
    );
    quiz.points = computeTotalPoints(quiz.questions);
    return exists;
  }

  function setPublished(quizId, published) {
    const quiz = findQuizById(quizId);
    if (!quiz) {
      return null;
    }
    quiz.published = Boolean(published);
    return quiz;
  }

  function findAttemptsForUser(quizId, userId) {
    return db.quizAttempts
      .filter((attempt) => attempt.quiz === quizId && attempt.user === userId)
      .sort(
        (a, b) =>
          new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime(),
      );
  }

  function findLastAttemptForUser(quizId, userId) {
    return findAttemptsForUser(quizId, userId)[0] || null;
  }

  function canSubmitAttempt(quiz, userId) {
    const attempts = findAttemptsForUser(quiz._id, userId);
    const maxAttempts = quiz.multipleAttempts
      ? Number(quiz.howManyAttempts || 1)
      : 1;
    return attempts.length < maxAttempts;
  }

  function gradeQuizAttempt(quiz, answers = []) {
    const answerMap = new Map(
      answers.map((answer) => [answer.questionId, answer.value]),
    );

    const questionResults = (quiz.questions || []).map((question) =>
      gradeQuestion(question, answerMap.get(question._id)),
    );

    const pointsEarned = questionResults.reduce(
      (sum, result) => sum + result.pointsEarned,
      0,
    );
    const pointsPossible = questionResults.reduce(
      (sum, result) => sum + result.pointsPossible,
      0,
    );

    return {
      questionResults,
      score: pointsEarned,
      pointsPossible,
    };
  }

  function submitAttempt(quizId, userId, answers = []) {
    const quiz = findQuizById(quizId);
    if (!quiz) {
      return { error: "QUIZ_NOT_FOUND" };
    }
    if (!quiz.published) {
      return { error: "QUIZ_UNPUBLISHED" };
    }
    if (!isQuizAvailable(quiz)) {
      return { error: "QUIZ_UNAVAILABLE" };
    }
    if (!canSubmitAttempt(quiz, userId)) {
      return { error: "ATTEMPTS_EXHAUSTED" };
    }

    const graded = gradeQuizAttempt(quiz, answers);
    const existingAttempts = findAttemptsForUser(quizId, userId);
    const attemptNumber = existingAttempts.length + 1;

    const attempt = {
      _id: uuidv4(),
      quiz: quizId,
      user: userId,
      attemptNumber,
      answers,
      questionResults: graded.questionResults,
      score: graded.score,
      pointsPossible: graded.pointsPossible,
      submittedAt: new Date().toISOString(),
    };

    db.quizAttempts = [...db.quizAttempts, attempt];
    return {
      attempt,
      remainingAttempts: Math.max(
        (quiz.multipleAttempts ? Number(quiz.howManyAttempts || 1) : 1) -
          attemptNumber,
        0,
      ),
    };
  }

  function previewAttempt(quizId, answers = []) {
    const quiz = findQuizById(quizId);
    if (!quiz) {
      return { error: "QUIZ_NOT_FOUND" };
    }
    const graded = gradeQuizAttempt(quiz, answers);
    return {
      attempt: {
        _id: "preview",
        quiz: quizId,
        answers,
        questionResults: graded.questionResults,
        score: graded.score,
        pointsPossible: graded.pointsPossible,
        submittedAt: new Date().toISOString(),
      },
    };
  }

  return {
    findQuizzesForCourse,
    findQuizById,
    createQuiz,
    updateQuiz,
    deleteQuiz,
    addQuestion,
    updateQuestion,
    deleteQuestion,
    setPublished,
    findLastAttemptForUser,
    submitAttempt,
    previewAttempt,
  };
}

import QuizzesDao from "./dao.js";

const FACULTY_ROLES = ["FACULTY", "TA", "ADMIN"];

const isFaculty = (currentUser) =>
  FACULTY_ROLES.includes(currentUser?.role || "");

const ensureSignedIn = (req, res) => {
  const currentUser = req.session["currentUser"];
  if (!currentUser) {
    res.sendStatus(401);
    return null;
  }
  return currentUser;
};

const ensureFaculty = (req, res) => {
  const currentUser = ensureSignedIn(req, res);
  if (!currentUser) {
    return null;
  }
  if (!isFaculty(currentUser)) {
    res.sendStatus(403);
    return null;
  }
  return currentUser;
};

export default function QuizzesRoutes(app, db) {
  const dao = QuizzesDao(db);

  const findQuizzesForCourse = (req, res) => {
    const currentUser = req.session["currentUser"];
    const role = currentUser?.role || "";
    const { courseId } = req.params;
    const quizzes = dao.findQuizzesForCourse(courseId, role);
    res.json(quizzes);
  };

  const findQuizById = (req, res) => {
    const currentUser = req.session["currentUser"];
    const { quizId } = req.params;
    const quiz = dao.findQuizById(quizId);
    if (!quiz) {
      res.sendStatus(404);
      return;
    }

    if (!quiz.published && !isFaculty(currentUser)) {
      res.sendStatus(403);
      return;
    }

    res.json(quiz);
  };

  const createQuizForCourse = (req, res) => {
    const user = ensureFaculty(req, res);
    if (!user) {
      return;
    }
    const { courseId } = req.params;
    const newQuiz = dao.createQuiz(courseId, req.body);
    res.json(newQuiz);
  };

  const updateQuiz = (req, res) => {
    const user = ensureFaculty(req, res);
    if (!user) {
      return;
    }
    const { quizId } = req.params;
    const updatedQuiz = dao.updateQuiz(quizId, req.body);
    if (!updatedQuiz) {
      res.sendStatus(404);
      return;
    }
    res.json(updatedQuiz);
  };

  const deleteQuiz = (req, res) => {
    const user = ensureFaculty(req, res);
    if (!user) {
      return;
    }
    const { quizId } = req.params;
    const deleted = dao.deleteQuiz(quizId);
    if (!deleted) {
      res.sendStatus(404);
      return;
    }
    res.sendStatus(200);
  };

  const publishQuiz = (req, res) => {
    const user = ensureFaculty(req, res);
    if (!user) {
      return;
    }
    const { quizId } = req.params;
    const updated = dao.setPublished(quizId, req.body?.published);
    if (!updated) {
      res.sendStatus(404);
      return;
    }
    res.json(updated);
  };

  const addQuestion = (req, res) => {
    const user = ensureFaculty(req, res);
    if (!user) {
      return;
    }
    const { quizId } = req.params;
    const question = dao.addQuestion(quizId, req.body);
    if (!question) {
      res.sendStatus(404);
      return;
    }
    res.json(question);
  };

  const updateQuestion = (req, res) => {
    const user = ensureFaculty(req, res);
    if (!user) {
      return;
    }
    const { quizId, questionId } = req.params;
    const question = dao.updateQuestion(quizId, questionId, req.body);
    if (!question) {
      res.sendStatus(404);
      return;
    }
    res.json(question);
  };

  const deleteQuestion = (req, res) => {
    const user = ensureFaculty(req, res);
    if (!user) {
      return;
    }
    const { quizId, questionId } = req.params;
    const deleted = dao.deleteQuestion(quizId, questionId);
    if (!deleted) {
      res.sendStatus(404);
      return;
    }
    res.sendStatus(200);
  };

  const submitAttempt = (req, res) => {
    const currentUser = ensureSignedIn(req, res);
    if (!currentUser) {
      return;
    }

    const { quizId } = req.params;
    const { answers = [], preview = false } = req.body || {};

    if (preview) {
      if (!isFaculty(currentUser)) {
        res.sendStatus(403);
        return;
      }
      const previewResult = dao.previewAttempt(quizId, answers);
      if (previewResult.error === "QUIZ_NOT_FOUND") {
        res.sendStatus(404);
        return;
      }
      res.json(previewResult);
      return;
    }

    const result = dao.submitAttempt(quizId, currentUser._id, answers);

    if (result.error === "QUIZ_NOT_FOUND") {
      res.sendStatus(404);
      return;
    }

    if (result.error === "QUIZ_UNPUBLISHED") {
      res.status(403).json({ message: "Quiz is not published" });
      return;
    }

    if (result.error === "QUIZ_UNAVAILABLE") {
      res.status(403).json({ message: "Quiz is not currently available" });
      return;
    }

    if (result.error === "ATTEMPTS_EXHAUSTED") {
      res.status(409).json({ message: "No attempts remaining" });
      return;
    }

    res.json(result);
  };

  const findLastAttempt = (req, res) => {
    const currentUser = ensureSignedIn(req, res);
    if (!currentUser) {
      return;
    }

    const { quizId } = req.params;
    const attempt = dao.findLastAttemptForUser(quizId, currentUser._id);
    if (!attempt) {
      res.sendStatus(404);
      return;
    }
    res.json(attempt);
  };

  app.get("/api/courses/:courseId/quizzes", findQuizzesForCourse);
  app.get("/api/quizzes/:quizId", findQuizById);
  app.post("/api/courses/:courseId/quizzes", createQuizForCourse);
  app.put("/api/quizzes/:quizId", updateQuiz);
  app.delete("/api/quizzes/:quizId", deleteQuiz);
  app.patch("/api/quizzes/:quizId/publish", publishQuiz);

  app.post("/api/quizzes/:quizId/questions", addQuestion);
  app.put("/api/quizzes/:quizId/questions/:questionId", updateQuestion);
  app.delete("/api/quizzes/:quizId/questions/:questionId", deleteQuestion);

  app.post("/api/quizzes/:quizId/attempts", submitAttempt);
  app.get("/api/quizzes/:quizId/last-attempt", findLastAttempt);
}

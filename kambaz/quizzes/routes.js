import QuizzesDao from "./dao.js";

const FACULTY_ROLES = ["FACULTY", "TA", "ADMIN"];
const isFaculty = (user) => FACULTY_ROLES.includes(user?.role || "");

export default function QuizzesRoutes(app) {
  const dao = QuizzesDao();

  const findQuizzesForCourse = async (req, res) => {
    const currentUser = req.session["currentUser"];
    const role = currentUser?.role || "";
    const { courseId } = req.params;
    const quizzes = await dao.findQuizzesForCourse(courseId, role);
    res.json(quizzes);
  };

  const findQuizById = async (req, res) => {
    const currentUser = req.session["currentUser"];
    const { quizId } = req.params;
    const quiz = await dao.findQuizById(quizId);
    if (!quiz) return res.sendStatus(404);
    if (!quiz.published && !isFaculty(currentUser)) return res.sendStatus(403);
    res.json(quiz);
  };

  const createQuiz = async (req, res) => {
    const currentUser = req.session["currentUser"];
    if (!isFaculty(currentUser)) return res.sendStatus(403);
    const { courseId } = req.params;
    const quiz = await dao.createQuiz(courseId, req.body);
    res.json(quiz);
  };

  const updateQuiz = async (req, res) => {
    const currentUser = req.session["currentUser"];
    if (!isFaculty(currentUser)) return res.sendStatus(403);
    const { quizId } = req.params;
    const quiz = await dao.updateQuiz(quizId, req.body);
    if (!quiz) return res.sendStatus(404);
    res.json(quiz);
  };

  const deleteQuiz = async (req, res) => {
    const currentUser = req.session["currentUser"];
    if (!isFaculty(currentUser)) return res.sendStatus(403);
    const { quizId } = req.params;
    await dao.deleteQuiz(quizId);
    res.sendStatus(200);
  };

  const publishQuiz = async (req, res) => {
    const currentUser = req.session["currentUser"];
    if (!isFaculty(currentUser)) return res.sendStatus(403);
    const { quizId } = req.params;
    const quiz = await dao.setPublished(quizId, req.body?.published);
    if (!quiz) return res.sendStatus(404);
    res.json(quiz);
  };

  const addQuestion = async (req, res) => {
    const currentUser = req.session["currentUser"];
    if (!isFaculty(currentUser)) return res.sendStatus(403);
    const { quizId } = req.params;
    const question = await dao.addQuestion(quizId, req.body);
    if (!question) return res.sendStatus(404);
    res.json(question);
  };

  const updateQuestion = async (req, res) => {
    const currentUser = req.session["currentUser"];
    if (!isFaculty(currentUser)) return res.sendStatus(403);
    const { quizId, questionId } = req.params;
    const question = await dao.updateQuestion(quizId, questionId, req.body);
    if (!question) return res.sendStatus(404);
    res.json(question);
  };

  const deleteQuestion = async (req, res) => {
    const currentUser = req.session["currentUser"];
    if (!isFaculty(currentUser)) return res.sendStatus(403);
    const { quizId, questionId } = req.params;
    const deleted = await dao.deleteQuestion(quizId, questionId);
    if (!deleted) return res.sendStatus(404);
    res.sendStatus(200);
  };

  const submitAttempt = async (req, res) => {
    const currentUser = req.session["currentUser"];
    if (!currentUser) return res.sendStatus(401);

    const { quizId } = req.params;
    const { answers = [], preview = false } = req.body || {};

    if (preview) {
      if (!isFaculty(currentUser)) return res.sendStatus(403);
      const result = await dao.previewAttempt(quizId, answers);
      if (result.error === "QUIZ_NOT_FOUND") return res.sendStatus(404);
      return res.json(result);
    }

    const result = await dao.submitAttempt(quizId, currentUser._id, answers);
    if (result.error === "QUIZ_NOT_FOUND") return res.sendStatus(404);
    if (result.error === "QUIZ_UNPUBLISHED") return res.status(403).json({ message: "Quiz is not published" });
    if (result.error === "QUIZ_UNAVAILABLE") return res.status(403).json({ message: "Quiz is not currently available" });
    if (result.error === "ATTEMPTS_EXHAUSTED") return res.status(409).json({ message: "No attempts remaining" });
    res.json(result);
  };

  const findLastAttempt = async (req, res) => {
    const currentUser = req.session["currentUser"];
    if (!currentUser) return res.sendStatus(401);
    const { quizId } = req.params;
    const attempt = await dao.findLastAttemptForUser(quizId, currentUser._id);
    if (!attempt) return res.sendStatus(404);
    res.json(attempt);
  };

  app.get("/api/courses/:courseId/quizzes", findQuizzesForCourse);
  app.post("/api/courses/:courseId/quizzes", createQuiz);
  app.get("/api/quizzes/:quizId", findQuizById);
  app.put("/api/quizzes/:quizId", updateQuiz);
  app.delete("/api/quizzes/:quizId", deleteQuiz);
  app.patch("/api/quizzes/:quizId/publish", publishQuiz);
  app.post("/api/quizzes/:quizId/questions", addQuestion);
  app.put("/api/quizzes/:quizId/questions/:questionId", updateQuestion);
  app.delete("/api/quizzes/:quizId/questions/:questionId", deleteQuestion);
  app.post("/api/quizzes/:quizId/attempts", submitAttempt);
  app.get("/api/quizzes/:quizId/last-attempt", findLastAttempt);
}

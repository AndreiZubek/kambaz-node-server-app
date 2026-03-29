import { v4 as uuidv4 } from "uuid";
export default function EnrollmentsDao(db) {
  function enrollUserInCourse(userId, courseId) {
    const existing = db.enrollments.find(
      (enrollment) =>
        enrollment.user === userId && enrollment.course === courseId,
    );
    if (existing) {
      return existing;
    }
    const newEnrollment = { _id: uuidv4(), user: userId, course: courseId };
    db.enrollments = [...db.enrollments, newEnrollment];
    return newEnrollment;
  }

  function unenrollUserFromCourse(userId, courseId) {
    const exists = db.enrollments.some(
      (enrollment) =>
        enrollment.user === userId && enrollment.course === courseId,
    );
    db.enrollments = db.enrollments.filter(
      (enrollment) =>
        !(enrollment.user === userId && enrollment.course === courseId),
    );
    return exists;
  }

  function findEnrollmentsForUser(userId) {
    return db.enrollments.filter((enrollment) => enrollment.user === userId);
  }

  function findEnrollmentsForCourse(courseId) {
    return db.enrollments.filter(
      (enrollment) => enrollment.course === courseId,
    );
  }

  function findEnrollment(userId, courseId) {
    return db.enrollments.find(
      (enrollment) =>
        enrollment.user === userId && enrollment.course === courseId,
    );
  }

  return {
    enrollUserInCourse,
    unenrollUserFromCourse,
    findEnrollmentsForUser,
    findEnrollmentsForCourse,
    findEnrollment,
  };
}

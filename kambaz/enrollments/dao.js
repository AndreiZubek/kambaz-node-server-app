import model from "./model.js";
export default function EnrollmentsDao(db) {
  async function findEnrollmentsForUser(userId) {
    return model.find({ user: userId });
  }

  async function findEnrollmentsForCourse(courseId) {
    return model.find({ course: courseId });
  }

  async function findCoursesForUser(userId) {
    const enrollments = await model.find({ user: userId }).populate("course");
    return enrollments.map((enrollment) => enrollment.course);
  }
  async function findUsersForCourse(courseId) {
    const enrollments = await model.find({ course: courseId }).populate("user");
    return enrollments.map((enrollment) => enrollment.user);
  }
  async function enrollUserInCourse(userId, courseId) {
    const enrollmentId = `${userId}-${courseId}`;
    await model.updateOne(
      { _id: enrollmentId },
      {
        $setOnInsert: {
          _id: enrollmentId,
          user: userId,
          course: courseId,
          enrollmentDate: new Date(),
          status: "ENROLLED",
        },
      },
      { upsert: true },
    );
    return model.findById(enrollmentId);
  }

  async function unenrollUserFromCourse(user, course) {
    return model.deleteOne({ user, course });
  }

  function unenrollAllUsersFromCourse(courseId) {
    return model.deleteMany({ course: courseId });
  }

  return {
    findEnrollmentsForUser,
    findEnrollmentsForCourse,
    findCoursesForUser,
    findUsersForCourse,
    enrollUserInCourse,
    unenrollUserFromCourse,
    unenrollAllUsersFromCourse,
  };
}

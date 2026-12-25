import type { LessonPageProps } from "./types";

// Default page, used for lesson types that have no page of their own yet
export default function UnderDevelopedPage({ lesson }: LessonPageProps) {
  return (
    <article className="under-developed">
      <h2>
        Lesson {lesson.number}: {lesson.title.pt}
        <small>{lesson.title.en}</small>
      </h2>
      <p role="status" className="under-developed-label">Under Developed</p>
      <p className="lesson-type">Lesson type: {lesson.type}</p>
    </article>
  );
}

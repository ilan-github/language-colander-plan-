import type { ComponentType } from "react";
import MissionPage from "./MissionPage";
import ReadingPage from "./ReadingPage";
import ReviewPage from "./ReviewPage";
import ShadowingPage from "./ShadowingPage";
import UnderDevelopedPage from "./UnderDevelopedPage";
import WritingPage from "./WritingPage";
import type { LessonPageProps } from "./types";

// One page per lesson type. Keys match the `type` field of the lesson files.
const lessonPages: Record<string, ComponentType<LessonPageProps>> = {
  shadowing: ShadowingPage,
  reading: ReadingPage,
  writing: WritingPage,
  mission: MissionPage,
  review: ReviewPage,
};

export function getLessonPage(type: string): ComponentType<LessonPageProps> {
  return lessonPages[type] ?? UnderDevelopedPage;
}

export type { LessonPageProps };

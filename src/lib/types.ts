export type Subject = { id: string; name: string; slug: string; description: string | null; icon: string | null; category?: string };
export type Topic = { id: string; name: string; description: string | null; difficulty_level: number | string | null; time_estimate_minutes: number | null };
export type Chapter = { id: string; name: string; form: number; order_index: number; topics?: Topic[] };
export type Quiz = { id: string; name: string; verified: boolean; topic_id: string; questionCount?: number; created_at?: string; subject_slug?: string; topic_title?: string; difficulty?: string | null };
export type Option = { id: string; text: string };
export type Question = { id: string; text: string; type: 'radio' | 'checkbox'; answers: Option[] };
export type QuizData = {
  quiz: { id: string; name: string; verified: boolean; topic_id: string; timeLimit: number | null };
  questions: Question[];
  topicContext: { topicTitle: string; chapterTitle: string; subjectName: string; form?: number };
};
export type AttemptResult = { score: number; correctAnswers: number; totalQuestions: number; xpAwarded: boolean; questions?: { questionId: string; correct: boolean; correctAnswerIds: string[] }[] };
export type Profile = {
  id: string; display_name: string | null; avatar_url: string | null; xp: number; level: number; streak: number | null; last_quiz_date: string | null; created_at: string;
  school_id?: string | null; is_school_visible?: boolean | null; isGuest?: boolean; school?: { id: string; name: string; type: string; district: string; state: string } | null;
};
export type Achievement = { id: string; title: string; description: string; icon: string; earned_at: string; progress?: number; max_progress?: number };
export type School = { id: string; name: string; type: string; district: string; state: string; averageScore: number; participationRate: number; activeStudents: number };
export type SchoolDetail = School & {
  code: string | null; address: string | null; website: string | null; phone: string | null; principalName: string | null; totalStudents: number | null;
  stats: { totalQuizzesTaken: number; totalQuestionsAnswered: number; correctAnswers: number } | null;
};

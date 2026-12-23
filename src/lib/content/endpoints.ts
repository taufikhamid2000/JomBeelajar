/** [method, path, description]. The last group is planned; the rest serve the web app today. */
export const ENDPOINTS: { tag: string; live: boolean; list: [string, string, string][] }[] = [
  {
    tag: "Subjects and topics",
    live: true,
    list: [
      ["GET","/api/subjects","List subjects."],
      ["GET","/api/subjects/{slug}","Get one subject."],
      ["GET","/api/subjects/{slug}/chapters","List a subject's chapters."],
      ["GET","/api/subjects/{slug}/chapters-with-topics","List a subject's chapters with their topics."],
      ["GET","/api/topics/{topicId}","Get one topic."],
      ["GET","/api/topics/random","Get a random topic."],
    ],
  },
  {
    tag: "Quizzes",
    live: true,
    list: [
      ["GET","/api/quizzes-list","List quizzes. Optional ?topicId filters by topic."],
      ["GET","/api/quizzes/random","Get a random quiz."],
      ["GET","/api/quiz/{quizId}","Get a quiz."],
      ["POST","/api/quiz/{quizId}/submit","Submit answers for a quiz attempt."],
      ["GET","/api/quiz/{quizId}/comments","List comments on a quiz."],
      ["POST","/api/quiz/{quizId}/comments","Comment on a quiz."],
    ],
  },
  {
    tag: "Leaderboard and schools",
    live: true,
    list: [
      ["GET","/api/leaderboard","Student leaderboard. ?timeFrame=daily|weekly|allTime."],
      ["GET","/api/leaderboard/schools","School leaderboard."],
      ["GET","/api/schools","List schools."],
      ["GET","/api/schools/{id}","Get one school."],
    ],
  },
  {
    tag: "Profile and progress",
    live: true,
    list: [
      ["GET","/api/profile/{userId}","Get a user's public profile."],
      ["GET","/api/profile/{userId}/achievements","List a user's achievements."],
      ["GET","/api/dashboard","Dashboard data for the signed-in user."],
      ["GET","/api/me/progress","The signed-in user's learning progress."],
      ["PATCH","/api/me","Update the signed-in user's profile."],
    ],
  },
  {
    tag: "Planned",
    live: false,
    list: [
      ["GET","/api/v1/subjects","Versioned, API-key-authenticated list of subjects."],
      ["GET","/api/v1/quizzes","Versioned, API-key-authenticated list of quizzes."],
      ["GET","/api/v1/me/progress","Your progress, readable with an API key."],
      ["GET","/api/keys","List your API keys (without their secret values)."],
      ["POST","/api/keys","Create a new API key."],
      ["DELETE","/api/keys/{id}","Revoke an API key."],
    ],
  },
];

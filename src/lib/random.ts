import { router } from 'expo-router';
import { useAction } from './action';
import { api } from './api';

/** Opens a random quiz or topic, for guests and members alike. */
export function useRandom() {
  const { busy, act } = useAction();
  const open = (kind: 'quizzes' | 'topics') =>
    act(async () => {
      const r = await api<{ subject_slug: string; topic_id: string; quiz_id?: string }>(`/api/${kind}/random`);
      router.navigate(`/quiz/${r.subject_slug}/${r.topic_id}${r.quiz_id ? `/play/${r.quiz_id}` : ''}` as never);
    });
  return { busy, open };
}

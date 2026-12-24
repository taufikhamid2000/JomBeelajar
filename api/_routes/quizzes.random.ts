import { logger } from '../_lib/logger.js';
import { NextResponse } from '../_lib/http.js';
import { supabase } from '../_lib/supabase.js';

type Row = { id: string; topic_id: string; topics: { chapters: { subjects: { slug: string } } } };

// Only quizzes everyone can open: the quiz server hides unverified and private ones from guests.
export async function GET() {
  const { data, error } = await supabase
    .from('quizzes')
    .select('id, topic_id, topics!inner(chapters!inner(subjects!inner(slug))), questions!inner(id)')
    .eq('verified', true)
    .eq('is_public', true);

  if (error) {
    logger.error('Error fetching random quiz:', error);
    return NextResponse.json({ error: 'Failed to fetch random quiz' }, { status: 500 });
  }

  const quizzes = data as unknown as Row[];
  if (!quizzes.length) return NextResponse.json({ error: 'No quizzes found in database' }, { status: 404 });

  const quiz = quizzes[Math.floor(Math.random() * quizzes.length)];
  return NextResponse.json({ subject_slug: quiz.topics.chapters.subjects.slug, topic_id: quiz.topic_id, quiz_id: quiz.id });
}

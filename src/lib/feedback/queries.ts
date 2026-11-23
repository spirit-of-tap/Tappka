import { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/lib/supabase/database.types';
import type { FeedbackWithAuthor } from './types';

const FEEDBACK_SELECT = `
  *,
  author:profiles!author_profile_id(id, name, picture, role)
`;

/**
 * All notes, newest first. The board splits them into active/done using the
 * live GitHub status, so the split cannot happen in SQL.
 */
export async function listFeedback(
  supabase: SupabaseClient<Database>,
): Promise<FeedbackWithAuthor[]> {
  const { data, error } = await supabase
    .from('feedback')
    .select(FEEDBACK_SELECT)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return (data ?? []) as unknown as FeedbackWithAuthor[];
}

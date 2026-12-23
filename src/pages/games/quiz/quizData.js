// The family's own quiz questions (quiz_questions, see
// _reference/online-games-migration.sql). A copy is kept on the device so the
// quiz still has them with no signal.

import { supabase } from '../../../supabaseClient'
import { readSaved, save } from '../lib/saved'

const KEY = 'qz-family'

export const cachedQuestions = () => readSaved(KEY, Array.isArray) ?? []

export async function fetchQuestions() {
  const { data, error } = await supabase.from('quiz_questions').select('*').order('created_at', { ascending: false })
  if (error) throw error
  save(KEY, data)
  return data
}

export async function addQuestion({ question, answer, wrong }) {
  const { error } = await supabase.from('quiz_questions').insert({ question, answer, wrong })
  if (error) throw error
}

export async function deleteQuestion(id) {
  const { data, error } = await supabase.from('quiz_questions').delete().eq('id', id).select('id')
  if (error) throw error
  if (!data.length) throw new Error('Only the person who wrote it can delete that.')
}

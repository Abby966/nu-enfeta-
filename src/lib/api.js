import { supabase, isDemo } from './supabase';
import { seedQenes, seedSolutions } from './seed';

// ---- Demo-mode in-memory store ----
let dQenes = seedQenes.map((q) => ({ ...q }));
let dSolutions = seedSolutions.map((s) => ({ ...s }));
const dVotes = new Set(); // `${solutionId}:${userId}`
const newId = () => crypto.randomUUID();
const now = () => new Date().toISOString();
const byNewest = (a, b) => new Date(b.created_at) - new Date(a.created_at);

export async function listQenes() {
  if (isDemo) {
    return dQenes
      .map((q) => ({ ...q, solutionCount: dSolutions.filter((s) => s.qene_id === q.id).length }))
      .sort(byNewest);
  }
  const { data, error } = await supabase
    .from('qenes')
    .select('*, profiles!qenes_author_id_fkey(display_name), solutions(count)')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data.map((q) => ({ ...q, author: q.profiles?.display_name, solutionCount: q.solutions?.[0]?.count ?? 0 }));
}

export async function getQene(id) {
  if (isDemo) return dQenes.find((q) => q.id === id);
  
  if (error) throw error;
  return { ...data, author: data.profiles?.display_name };
}

export async function createQene(user, f) {
  const row = {
    mezmur_title: f.title.trim(), artist: f.artist.trim() || null,
    verse: f.verse.trim(), context: f.context.trim() || null,
  };
  if (isDemo) {
    const q = { id: newId(), author_id: user.id, author: user.name, created_at: now(), is_solved: false, ...row };
    dQenes = [q, ...dQenes];
    return q;
  }
  const { data, error } = await supabase.from('qenes').insert({ ...row, author_id: user.id }).select().single();
  if (error) throw error;
  return data;
}

export async function listSolutions(qeneId, user) {
  let list;
  if (isDemo) {
    list = dSolutions.filter((s) => s.qene_id === qeneId).map((s) => ({ ...s, voted: !!user && dVotes.has(`${s.id}:${user.id}`) }));
  } else {
    const { data, error } = await supabase.from('solutions').select('*, profiles(display_name)').eq('qene_id', qeneId);
    if (error) throw error;
    let mine = new Set();
    if (user && data.length) {
      const { data: v } = await supabase.from('solution_votes').select('solution_id').eq('user_id', user.id).in('solution_id', data.map((s) => s.id));
      mine = new Set((v || []).map((x) => x.solution_id));
    }
    list = data.map((s) => ({ ...s, author: s.profiles?.display_name, voted: mine.has(s.id) }));
  }
  // Accepted solution is pinned first, then by votes
  return list.sort((a, b) => b.is_accepted - a.is_accepted || b.upvotes_count - a.upvotes_count || byNewest(a, b));
}

export async function createSolution(user, qeneId, f) {
  const row = { sem: f.sem.trim(), werq: f.werq.trim(), context: f.context.trim() || null };
  if (isDemo) {
    dSolutions.push({ id: newId(), qene_id: qeneId, author_id: user.id, author: user.name, created_at: now(), upvotes_count: 0, is_accepted: false, ...row });
    return;
  }
  const { error } = await supabase.from('solutions').insert({ ...row, qene_id: qeneId, author_id: user.id });
  if (error) throw error;
}

export async function toggleVote(user, sol) {
  if (isDemo) {
    const key = `${sol.id}:${user.id}`;
    const s = dSolutions.find((x) => x.id === sol.id);
    if (dVotes.has(key)) { dVotes.delete(key); s.upvotes_count--; } else { dVotes.add(key); s.upvotes_count++; }
    return;
  }
  const q = sol.voted
    ? supabase.from('solution_votes').delete().eq('solution_id', sol.id).eq('user_id', user.id)
    : supabase.from('solution_votes').insert({ solution_id: sol.id, user_id: user.id });
  const { error } = await q;
  if (error) throw error;
}

export async function acceptSolution(qeneId, solId) {
  if (isDemo) {
    dSolutions.forEach((s) => { if (s.qene_id === qeneId) s.is_accepted = s.id === solId; });
    dQenes.find((q) => q.id === qeneId).is_solved = true;
    return;
  }
  // Only one accepted solution per qene: clear others, then accept this one (DB trigger updates is_solved)
  const clear = await supabase.from('solutions').update({ is_accepted: false }).eq('qene_id', qeneId).neq('id', solId);
  if (clear.error) throw clear.error;
  const { error } = await supabase.from('solutions').update({ is_accepted: true }).eq('id', solId);
  if (error) throw error;
}

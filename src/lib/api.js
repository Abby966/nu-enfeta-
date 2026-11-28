import { supabase, isDemo } from './supabase';
import { seedQenes, seedSolutions } from './seed';

// ---- Demo-mode in-memory store ----
let dQenes = seedQenes.map((q) => ({ ...q }));
let dSolutions = seedSolutions.map((s) => ({ ...s }));
const dVotes = new Set(); // `${solutionId}:${userId}`
const dLikes = new Set(); // `${qeneId}:${userId}`
const dRatings = new Map(); // `${raterId}:${ratedId}` -> stars
const newId = () => crypto.randomUUID();
const now = () => new Date().toISOString();
const byNewest = (a, b) => new Date(b.created_at) - new Date(a.created_at);
const ratingOf = (id) => {
  const v = [...dRatings].filter(([k]) => k.endsWith(`:${id}`)).map(([, s]) => s);
  return { avg: v.length ? v.reduce((a, b) => a + b, 0) / v.length : 0, count: v.length };
};

export async function listQenes(user) {
  if (isDemo) {
    return dQenes
      .map((q) => ({ ...q, likes_count: q.likes_count || 0, liked: !!user && dLikes.has(`${q.id}:${user.id}`), solutionCount: dSolutions.filter((s) => s.qene_id === q.id).length }))
      .sort(byNewest);
  }
  const { data, error } = await supabase
    .from('qenes')
    .select('*, profiles!qenes_author_id_fkey(display_name), solutions(count)')
    .order('created_at', { ascending: false });
  if (error) throw error;
  let likedSet = new Set();
  if (user) {
    const { data: l } = await supabase.from('qene_likes').select('qene_id').eq('user_id', user.id);
    likedSet = new Set((l || []).map((x) => x.qene_id));
  }
  return data.map((q) => ({ ...q, author: q.profiles?.display_name, liked: likedSet.has(q.id), solutionCount: q.solutions?.[0]?.count ?? 0 }));
}

export async function getQene(id, user) {
  if (isDemo) {
    const q = dQenes.find((x) => x.id === id);
    return q && { ...q, likes_count: q.likes_count || 0, liked: !!user && dLikes.has(`${id}:${user.id}`) };
  }
  const { data, error } = await supabase
    .from('qenes')
    .select('*, profiles!qenes_author_id_fkey(display_name)')
    .eq('id', id)
    .single();
  if (error) throw error;
  let liked = false;
  if (user) {
    const { data: l } = await supabase.from('qene_likes').select('qene_id').eq('qene_id', id).eq('user_id', user.id).maybeSingle();
    liked = !!l;
  }
  return { ...data, author: data.profiles?.display_name, liked };
}

export async function createQene(user, f) {
  const row = {
    mezmur_title: f.title.trim(), artist: f.artist.trim() || null,
    verse: f.verse.trim(), context: f.context.trim() || null,
  };
  if (isDemo) {
    const q = { id: newId(), author_id: user.id, author: user.name, created_at: now(), is_solved: false, likes_count: 0, ...row };
    dQenes = [q, ...dQenes];
    return q;
  }
  const { data, error } = await supabase.from('qenes').insert({ ...row, author_id: user.id }).select().single();
  if (error) throw error;
  return data;
}

export async function deleteQene(id) {
  if (isDemo) {
    dQenes = dQenes.filter((q) => q.id !== id);
    dSolutions = dSolutions.filter((s) => s.qene_id !== id);
    return;
  }
  const { error } = await supabase.from('qenes').delete().eq('id', id);
  if (error) throw error;
}

export async function toggleLike(user, q) {
  if (isDemo) {
    const key = `${q.id}:${user.id}`;
    const t = dQenes.find((x) => x.id === q.id);
    if (dLikes.has(key)) { dLikes.delete(key); t.likes_count = (t.likes_count || 1) - 1; }
    else { dLikes.add(key); t.likes_count = (t.likes_count || 0) + 1; }
    return;
  }
  const req = q.liked
    ? supabase.from('qene_likes').delete().eq('qene_id', q.id).eq('user_id', user.id)
    : supabase.from('qene_likes').insert({ qene_id: q.id, user_id: user.id });
  const { error } = await req;
  if (error) throw error;
}

export async function listSolutions(qeneId, user) {
  let list;
  if (isDemo) {
    list = dSolutions.filter((s) => s.qene_id === qeneId).map((s) => ({
      ...s,
      voted: !!user && dVotes.has(`${s.id}:${user.id}`),
      author_rating: ratingOf(s.author_id),
      my_rating: (user && dRatings.get(`${user.id}:${s.author_id}`)) || 0,
    }));
  } else {
    const { data, error } = await supabase
      .from('solutions')
      .select('*, profiles!solutions_author_id_fkey(display_name, rating_avg, rating_count)')
      .eq('qene_id', qeneId);
    if (error) throw error;
    let mine = new Set();
    const myRatings = {};
    if (user && data.length) {
      const [v, r] = await Promise.all([
        supabase.from('solution_votes').select('solution_id').eq('user_id', user.id).in('solution_id', data.map((s) => s.id)),
        supabase.from('user_ratings').select('rated_id, stars').eq('rater_id', user.id).in('rated_id', [...new Set(data.map((s) => s.author_id))]),
      ]);
      mine = new Set((v.data || []).map((x) => x.solution_id));
      (r.data || []).forEach((x) => { myRatings[x.rated_id] = x.stars; });
    }
    list = data.map((s) => ({
      ...s,
      author: s.profiles?.display_name,
      voted: mine.has(s.id),
      author_rating: { avg: Number(s.profiles?.rating_avg || 0), count: s.profiles?.rating_count || 0 },
      my_rating: myRatings[s.author_id] || 0,
    }));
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

export async function rateUser(user, ratedId, stars) {
  if (isDemo) { dRatings.set(`${user.id}:${ratedId}`, stars); return; }
  const { error } = await supabase
    .from('user_ratings')
    .upsert({ rater_id: user.id, rated_id: ratedId, stars, updated_at: now() }, { onConflict: 'rater_id,rated_id' });
  if (error) throw error;
}

export async function listLeaderboard() {
  if (isDemo) {
    const by = {};
    dSolutions.forEach((s) => {
      const q = dQenes.find((x) => x.id === s.qene_id);
      const r = by[s.author_id] || (by[s.author_id] = { id: s.author_id, display_name: s.author, solved_count: 0, solutions_count: 0, upvotes: 0 });
      r.solutions_count++;
      r.upvotes += s.upvotes_count;
      if (s.is_accepted && q && q.author_id !== s.author_id) r.solved_count++;
    });
    return Object.values(by)
      .map((r) => ({ ...r, rating_avg: ratingOf(r.id).avg, rating_count: ratingOf(r.id).count }))
      .sort((a, b) => b.solved_count - a.solved_count || b.upvotes - a.upvotes);
  }
  const { data, error } = await supabase
    .from('leaderboard')
    .select('*')
    .order('solved_count', { ascending: false })
    .order('upvotes', { ascending: false })
    .limit(50);
  if (error) throw error;
  return data.map((r) => ({ ...r, rating_avg: Number(r.rating_avg) }));
}

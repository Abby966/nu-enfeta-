import { supabase, isDemo } from './supabase';
import { seedQenes, seedSolutions } from './seed';

// ---- Demo-mode in-memory store ----
let dQenes = seedQenes.map((q) => ({ ...q }));
let dSolutions = seedSolutions.map((s) => ({ ...s }));

const dVotes = new Set();
const dLikes = new Set();
const dRatings = new Map(); // Author ratings: `${raterId}:${ratedId}`
const dSolutionRatings = new Map(); // Interpretation ratings: `${raterId}:${solutionId}`
let dComments = [];

const newId = () => crypto.randomUUID();
const now = () => new Date().toISOString();
const byNewest = (a, b) => new Date(b.created_at) - new Date(a.created_at);

const ratingOf = (id) => {
  const v = [...dRatings]
    .filter(([k]) => k.endsWith(`:${id}`))
    .map(([, s]) => s);

  return {
    avg: v.length ? v.reduce((a, b) => a + b, 0) / v.length : 0,
    count: v.length,
  };
};

const solutionRatingOf = (id) => {
  const v = [...dSolutionRatings]
    .filter(([k]) => k.endsWith(`:${id}`))
    .map(([, s]) => s);

  return {
    avg: v.length ? v.reduce((a, b) => a + b, 0) / v.length : 0,
    count: v.length,
  };
};

// ---- Audio upload ----

export async function uploadQeneAudio(user, file) {
  if (!file) return null;

  if (isDemo) {
    return URL.createObjectURL(file);
  }

  const extension = file.name.split('.').pop()?.toLowerCase() || 'webm';
  const safeExtension = /^[a-z0-9]+$/.test(extension) ? extension : 'webm';
  const path = `${user.id}/${newId()}.${safeExtension}`;

  const { error } = await supabase.storage
    .from('qene-audio')
    .upload(path, file, {
      cacheControl: '3600',
      upsert: false,
      contentType: file.type || 'audio/webm',
    });

  if (error) throw error;

  const { data } = supabase.storage
    .from('qene-audio')
    .getPublicUrl(path);

  return data.publicUrl;
}

// ---- Qene functions ----

export async function listQenes(user) {
  if (isDemo) {
    return dQenes
      .map((q) => ({
        ...q,
        likes_count: q.likes_count || 0,
        liked: !!user && dLikes.has(`${q.id}:${user.id}`),
        solutionCount: dSolutions.filter((s) => s.qene_id === q.id).length,
      }))
      .sort(byNewest);
  }

  const { data, error } = await supabase
    .from('qenes')
    .select('*, profiles!qenes_author_id_fkey(display_name), solutions(count)')
    .order('created_at', { ascending: false });

  if (error) throw error;

  let likedSet = new Set();

  if (user) {
    const { data: likes, error: likeError } = await supabase
      .from('qene_likes')
      .select('qene_id')
      .eq('user_id', user.id);

    if (likeError) throw likeError;

    likedSet = new Set((likes || []).map((x) => x.qene_id));
  }

  return data.map((q) => ({
    ...q,
    author: q.profiles?.display_name,
    liked: likedSet.has(q.id),
    solutionCount: q.solutions?.[0]?.count ?? 0,
  }));
}

export async function getQene(id, user) {
  if (isDemo) {
    const q = dQenes.find((x) => x.id === id);

    return q && {
      ...q,
      likes_count: q.likes_count || 0,
      liked: !!user && dLikes.has(`${id}:${user.id}`),
    };
  }

  const { data, error } = await supabase
    .from('qenes')
    .select('*, profiles!qenes_author_id_fkey(display_name)')
    .eq('id', id)
    .single();

  if (error) throw error;

  let liked = false;

  if (user) {
    const { data: like, error: likeError } = await supabase
      .from('qene_likes')
      .select('qene_id')
      .eq('qene_id', id)
      .eq('user_id', user.id)
      .maybeSingle();

    if (likeError) throw likeError;
    liked = !!like;
  }

  return {
    ...data,
    author: data.profiles?.display_name,
    liked,
  };
}

export async function createQene(user, f) {
  const audioUrl = f.audioFile
    ? await uploadQeneAudio(user, f.audioFile)
    : null;

  const row = {
    mezmur_title: f.title.trim(),
    artist: f.artist.trim() || null,
    verse: f.verse.trim(),
    context: f.context.trim() || null,
    ...(audioUrl ? { audio_url: audioUrl } : {}),
  };

  if (isDemo) {
    const q = {
      id: newId(),
      author_id: user.id,
      author: user.name,
      created_at: now(),
      is_solved: false,
      likes_count: 0,
      ...row,
    };

    dQenes = [q, ...dQenes];
    return q;
  }

  const { data, error } = await supabase
    .from('qenes')
    .insert({ ...row, author_id: user.id })
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function deleteQene(id) {
  if (isDemo) {
    dQenes = dQenes.filter((q) => q.id !== id);
    dSolutions = dSolutions.filter((s) => s.qene_id !== id);
    dComments = dComments.filter((c) => c.qene_id !== id);
    return;
  }

  const { error } = await supabase
    .from('qenes')
    .delete()
    .eq('id', id);

  if (error) throw error;
}
export async function deleteSolution(solutionId, user) {
  if (isDemo) {
    dSolutions = dSolutions.filter(
      (s) => !(s.id === solutionId && s.author_id === user.id)
    );
    return;
  }

  const { error } = await supabase
    .from('solutions')
    .delete()
    .eq('id', solutionId)
    .eq('author_id', user.id);

  if (error) throw error;
}
export async function toggleLike(user, q) {
  if (isDemo) {
    const key = `${q.id}:${user.id}`;
    const target = dQenes.find((x) => x.id === q.id);

    if (dLikes.has(key)) {
      dLikes.delete(key);
      target.likes_count = (target.likes_count || 1) - 1;
    } else {
      dLikes.add(key);
      target.likes_count = (target.likes_count || 0) + 1;
    }

    return;
  }

  const request = q.liked
    ? supabase.from('qene_likes').delete()
        .eq('qene_id', q.id).eq('user_id', user.id)
    : supabase.from('qene_likes').insert({
        qene_id: q.id,
        user_id: user.id,
      });

  const { error } = await request;
  if (error) throw error;
}

// ---- Interpretation functions ----

export async function listSolutions(qeneId, user) {
  let list;

  if (isDemo) {
    list = dSolutions
      .filter((s) => s.qene_id === qeneId)
      .map((s) => ({
        ...s,
        voted: !!user && dVotes.has(`${s.id}:${user.id}`),
        author_rating: ratingOf(s.author_id),
        my_rating: (user && dRatings.get(`${user.id}:${s.author_id}`)) || 0,
        solution_rating: solutionRatingOf(s.id),
        my_solution_rating:
          (user && dSolutionRatings.get(`${user.id}:${s.id}`)) || 0,
      }));
  } else {
    const { data, error } = await supabase
      .from('solutions')
      .select('*, profiles!solutions_author_id_fkey(display_name, rating_avg, rating_count)')
      .eq('qene_id', qeneId);

    if (error) throw error;

    let mine = new Set();
    const myRatings = {};
    const mySolutionRatings = {};
    const solutionRatings = {};

    if (user && data.length) {
      const solutionIds = data.map((s) => s.id);
      const authorIds = [...new Set(data.map((s) => s.author_id))];

      const [votes, authorRatings, ratings] = await Promise.all([
        supabase
          .from('solution_votes')
          .select('solution_id')
          .eq('user_id', user.id)
          .in('solution_id', solutionIds),

        supabase
          .from('user_ratings')
          .select('rated_id, stars')
          .eq('rater_id', user.id)
          .in('rated_id', authorIds),

        supabase
          .from('solution_ratings')
          .select('solution_id, rater_id, stars')
          .in('solution_id', solutionIds),
      ]);

      if (votes.error) throw votes.error;
      if (authorRatings.error) throw authorRatings.error;
      if (ratings.error) throw ratings.error;

      mine = new Set((votes.data || []).map((x) => x.solution_id));

      (authorRatings.data || []).forEach((x) => {
        myRatings[x.rated_id] = x.stars;
      });

      (ratings.data || []).forEach((x) => {
        if (!solutionRatings[x.solution_id]) {
          solutionRatings[x.solution_id] = [];
        }

        solutionRatings[x.solution_id].push(x.stars);

        if (x.rater_id === user.id) {
          mySolutionRatings[x.solution_id] = x.stars;
        }
      });
    } else if (data.length) {
      const ratings = await supabase
        .from('solution_ratings')
        .select('solution_id, stars')
        .in('solution_id', data.map((s) => s.id));

      if (ratings.error) throw ratings.error;

      (ratings.data || []).forEach((x) => {
        if (!solutionRatings[x.solution_id]) {
          solutionRatings[x.solution_id] = [];
        }

        solutionRatings[x.solution_id].push(x.stars);
      });
    }

    list = data.map((s) => {
      const values = solutionRatings[s.id] || [];

      return {
        ...s,
        author: s.profiles?.display_name,
        voted: mine.has(s.id),

        // Rating of the interpretation's author
        author_rating: {
          avg: Number(s.profiles?.rating_avg || 0),
          count: s.profiles?.rating_count || 0,
        },
        my_rating: myRatings[s.author_id] || 0,

        // Rating of this interpretation itself
        solution_rating: {
          avg: values.length
            ? values.reduce((total, value) => total + value, 0) / values.length
            : 0,
          count: values.length,
        },
        my_solution_rating: mySolutionRatings[s.id] || 0,
      };
    });
  }

  return list.sort(
    (a, b) =>
      Number(b.is_accepted) - Number(a.is_accepted) ||
      b.upvotes_count - a.upvotes_count ||
      byNewest(a, b)
  );
}

export async function createSolution(user, qeneId, f) {
  const row = {
    sem: f.sem.trim(),
    werq: f.werq.trim(),
    context: f.context.trim() || null,
  };

  if (isDemo) {
    dSolutions.push({
      id: newId(),
      qene_id: qeneId,
      author_id: user.id,
      author: user.name,
      created_at: now(),
      upvotes_count: 0,
      is_accepted: false,
      ...row,
    });

    return;
  }

  const { error } = await supabase
    .from('solutions')
    .insert({
      ...row,
      qene_id: qeneId,
      author_id: user.id,
    });

  if (error) throw error;
}

export async function toggleVote(user, sol) {
  if (isDemo) {
    const key = `${sol.id}:${user.id}`;
    const s = dSolutions.find((x) => x.id === sol.id);

    if (dVotes.has(key)) {
      dVotes.delete(key);
      s.upvotes_count--;
    } else {
      dVotes.add(key);
      s.upvotes_count++;
    }

    return;
  }

  const request = sol.voted
    ? supabase.from('solution_votes').delete()
        .eq('solution_id', sol.id).eq('user_id', user.id)
    : supabase.from('solution_votes').insert({
        solution_id: sol.id,
        user_id: user.id,
      });

  const { error } = await request;
  if (error) throw error;
}

export async function acceptSolution(qeneId, solId) {
  if (isDemo) {
    dSolutions.forEach((s) => {
      if (s.qene_id === qeneId) {
        s.is_accepted = s.id === solId;
      }
    });

    const qene = dQenes.find((q) => q.id === qeneId);
    if (qene) qene.is_solved = true;

    return;
  }

  const clear = await supabase
    .from('solutions')
    .update({ is_accepted: false })
    .eq('qene_id', qeneId)
    .neq('id', solId);

  if (clear.error) throw clear.error;

  const { error } = await supabase
    .from('solutions')
    .update({ is_accepted: true })
    .eq('id', solId);

  if (error) throw error;
}

// ---- Author ratings ----

export async function rateUser(user, ratedId, stars) {
  if (isDemo) {
    dRatings.set(`${user.id}:${ratedId}`, stars);
    return;
  }

  const { error } = await supabase
    .from('user_ratings')
    .upsert(
      {
        rater_id: user.id,
        rated_id: ratedId,
        stars,
        updated_at: now(),
      },
      { onConflict: 'rater_id,rated_id' }
    );

  if (error) throw error;
}

// ---- Interpretation ratings ----

export async function rateSolution(user, solutionId, stars) {
  if (!Number.isInteger(stars) || stars < 1 || stars > 5) {
    throw new Error('Rating must be between 1 and 5 stars.');
  }

  if (isDemo) {
    dSolutionRatings.set(`${user.id}:${solutionId}`, stars);
    return;
  }

  const { error } = await supabase
    .from('solution_ratings')
    .upsert(
      {
        rater_id: user.id,
        solution_id: solutionId,
        stars,
        updated_at: now(),
      },
      { onConflict: 'rater_id,solution_id' }
    );

  if (error) throw error;
}

// ---- Comments ----
// Pass either { qeneId } or { solutionId }.

export async function listComments({ qeneId, solutionId }) {
  if (!qeneId && !solutionId) {
    throw new Error('A poem ID or interpretation ID is required.');
  }

  if (isDemo) {
    return dComments
      .filter((c) =>
        qeneId
          ? c.qene_id === qeneId && !c.solution_id
          : c.solution_id === solutionId
      )
      .map((c) => ({
        ...c,
        author: c.author || 'User',
      }))
      .sort(byNewest);
  }

  let query = supabase
    .from('comments')
    .select('*')
    .order('created_at', { ascending: true });

  query = qeneId
    ? query.eq('qene_id', qeneId).is('solution_id', null)
    : query.eq('solution_id', solutionId);

  const { data, error } = await query;
  if (error) throw error;

  const authorIds = [...new Set((data || []).map((c) => c.author_id))];

  let profilesById = {};

  if (authorIds.length) {
    const { data: profiles, error: profileError } = await supabase
      .from('profiles')
      .select('id, display_name')
      .in('id', authorIds);

    if (profileError) throw profileError;

    profilesById = Object.fromEntries(
      (profiles || []).map((p) => [p.id, p.display_name])
    );
  }

  return (data || []).map((c) => ({
    ...c,
    author: profilesById[c.author_id] || 'User',
  }));
}

export async function createComment(user, { qeneId, solutionId, content }) {
  const text = content?.trim();

  if (!text) {
    throw new Error('Comment cannot be empty.');
  }

  if ((!qeneId && !solutionId) || (qeneId && solutionId)) {
    throw new Error('Choose either a poem or an interpretation.');
  }

  if (isDemo) {
    const comment = {
      id: newId(),
      qene_id: qeneId || null,
      solution_id: solutionId || null,
      author_id: user.id,
      author: user.name,
      content: text,
      created_at: now(),
    };

    dComments.push(comment);
    return comment;
  }

  const { data, error } = await supabase
    .from('comments')
    .insert({
      qene_id: qeneId || null,
      solution_id: solutionId || null,
      author_id: user.id,
      content: text,
    })
    .select()
    .single();

  if (error) throw error;

  return {
    ...data,
    author: user.name,
  };
}

export async function deleteComment(commentId, user) {
  if (isDemo) {
    dComments = dComments.filter(
      (c) => !(c.id === commentId && c.author_id === user.id)
    );
    return;
  }

  const { error } = await supabase
    .from('comments')
    .delete()
    .eq('id', commentId)
    .eq('author_id', user.id);

  if (error) {
    throw new Error(`Comment deletion failed: ${error.message}`);
  }
}

// ---- Leaderboard ----

export async function listLeaderboard() {
  if (isDemo) {
    const by = {};

    dSolutions.forEach((s) => {
      const q = dQenes.find((x) => x.id === s.qene_id);

      const r = by[s.author_id] || (by[s.author_id] = {
        id: s.author_id,
        display_name: s.author,
        solved_count: 0,
        solutions_count: 0,
        upvotes: 0,
      });

      r.solutions_count++;
      r.upvotes += s.upvotes_count;

      if (s.is_accepted && q && q.author_id !== s.author_id) {
        r.solved_count++;
      }
    });

    return Object.values(by)
      .map((r) => ({
        ...r,
        rating_avg: ratingOf(r.id).avg,
        rating_count: ratingOf(r.id).count,
      }))
      .sort(
        (a, b) =>
          b.solved_count - a.solved_count ||
          b.upvotes - a.upvotes
      );
  }

  const { data, error } = await supabase
    .from('leaderboard')
    .select('*')
    .order('solved_count', { ascending: false })
    .order('upvotes', { ascending: false })
    .limit(50);

  if (error) throw error;

  return data.map((r) => ({
    ...r,
    rating_avg: Number(r.rating_avg),
  }));
}
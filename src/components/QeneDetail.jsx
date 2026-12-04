
import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../lib/auth.jsx';
import {
  getQene,
  listSolutions,
  createSolution,
  toggleVote,
  acceptSolution,
  deleteQene,
  deleteSolution,
  toggleLike,
  rateUser,
  rateSolution,
  listComments,
  createComment,
  deleteComment,
} from '../lib/api.js';

import StatusBadge from './StatusBadge.jsx';
import Stars from './Stars.jsx';
import Heart from './Heart.jsx';
import { timeAgo } from '../lib/utils.js';

// ---- Comments section ----

function CommentsPanel({ qeneId, solutionId }) {
  const { user, requireAuth } = useAuth();
  const [comments, setComments] = useState([]);
  const [content, setContent] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const loadComments = useCallback(async () => {
    try {
      const result = await listComments({ qeneId, solutionId });
      setComments(result);
      setError('');
    } catch (e) {
      setError(e.message);
    }
  }, [qeneId, solutionId]);

  useEffect(() => {
    loadComments();
  }, [loadComments]);

  const submit = requireAuth(async () => {
    if (!content.trim()) return;

    setBusy(true);
    setError('');

    try {
      await createComment(user, {
        qeneId,
        solutionId,
        content,
      });

      setContent('');
      await loadComments();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  });

  const remove = async (commentId) => {
    if (!user) return;

    if (!window.confirm('ይህን አስተያየት ማጥፋት ይፈልጋሉ?')) {
      return;
    }

    try {
      await deleteComment(commentId, user);
      await loadComments();
    } catch (e) {
      setError(e.message);
    }
  };

  return (
    <div className="mt-4 border-t border-ink/10 pt-3">
      <h4 className="mb-3 text-sm font-bold text-umber">
        አስተያየቶች ({comments.length})
      </h4>

      {error && (
        <p className="mb-2 text-sm text-umber">{error}</p>
      )}

      {comments.length === 0 && (
        <p className="mb-3 text-sm text-ink/50">
          እስካሁን አስተያየት የለም።
        </p>
      )}

      <div className="space-y-3">
        {comments.map((comment) => (
          <div
            key={comment.id}
            className="rounded-lg bg-branna/50 p-3"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-sm font-semibold text-umber">
                  {comment.author || 'ስም የለሽ'}
                </p>

                <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed">
                  {comment.content}
                </p>

                <p className="mt-1 text-xs text-ink/50">
                  {timeAgo(comment.created_at)}
                </p>
              </div>

              {user?.id === comment.author_id && (
                <button
                  type="button"
                  onClick={() => remove(comment.id)}
                  className="shrink-0 text-xs text-umber underline"
                >
                  ሰርዝ
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
        className="mt-3 flex gap-2"
      >
        <input
          className="field min-w-0 flex-1"
          placeholder="አስተያየት ይጻፉ..."
          value={content}
          onChange={(e) => setContent(e.target.value)}
          maxLength={1000}
        />

        <button
          type="submit"
          className="btn shrink-0 !px-4"
          disabled={busy || !content.trim()}
        >
          {busy ? '...' : 'ላክ'}
        </button>
      </form>
    </div>
  );
}

// ---- Main Qene detail component ----

export default function QeneDetail({ id, onBack, inline = false }) {
  const { user, requireAuth } = useAuth();

  const [q, setQ] = useState(null);
  const [sols, setSols] = useState([]);
  const [form, setForm] = useState({
    sem: '',
    werq: '',
    context: '',
  });

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      const [qq, ss] = await Promise.all([
        getQene(id, user),
        listSolutions(id, user),
      ]);

      setQ(qq);
      setSols(ss);
      setError('');
    } catch (e) {
      setError(e.message);
    }
  }, [id, user]);

  useEffect(() => {
    load();
  }, [load]);

  const act = (fn) =>
    requireAuth(async (...args) => {
      try {
        await fn(...args);
        await load();
      } catch (e) {
        setError(e.message);
      }
    });

  const vote = act((s) => toggleVote(user, s));

  const accept = act((s) => acceptSolution(id, s.id));

  const like = act(() => toggleLike(user, q));

  const rateAuthor = act((authorId, stars) =>
    rateUser(user, authorId, stars)
  );

  const rateInterpretation = act((solutionId, stars) =>
    rateSolution(user, solutionId, stars)
  );

  const submit = act(async () => {
    setBusy(true);

    try {
      await createSolution(user, id, form);

      setForm({
        sem: '',
        werq: '',
        context: '',
      });
    } finally {
      setBusy(false);
    }
  });

  const removeQene = async () => {
    if (!window.confirm('ይህ ቅኔ እና ሁሉም ፍቺዎቹ ይሰረዛሉ። እርግጠኛ ነዎት?')) {
      return;
    }

    try {
      await deleteQene(id);
      onBack?.();
    } catch (e) {
      setError(e.message);
    }
  };

  // Delete an interpretation
  const removeInterpretation = async (solutionId) => {
    if (!user) return;

    if (!window.confirm('ይህን ፍቺ ማጥፋት ይፈልጋሉ?')) {
      return;
    }

    try {
      await deleteSolution(solutionId, user);

      // Remove it immediately from the displayed list
      setSols((current) =>
        current.filter((s) => s.id !== solutionId)
      );

      setError('');
    } catch (e) {
      setError(e.message);
    }
  };

  if (!q) {
    return (
      <p className="py-10 text-center text-ink/60">
        {error || 'በመጫን ላይ…'}
      </p>
    );
  }

  const isOwner = user?.id === q.author_id;

  const set = (key) => (e) =>
    setForm({ ...form, [key]: e.target.value });

  return (
    <article>
      {onBack && (
        <button
          onClick={onBack}
          className="mb-3 text-sm text-umber"
        >
          ← ወደ ቅኔዎች
        </button>
      )}

      {/* Poem details: hidden in inline feed mode */}
      {!inline ? (
        <div className="rounded-xl border border-ink/10 bg-branna/60 p-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-umber">
                {q.mezmur_title}
              </h2>

              {q.artist && (
                <p className="text-sm text-ink/70">
                  {q.artist}
                </p>
              )}
            </div>

            <StatusBadge solved={q.is_solved} />
          </div>

          <p className="verse mt-4 text-2xl">
            {q.verse}
          </p>

          {q.context && (
            <p className="mt-3 border-t border-ink/10 pt-3 text-ink/80">
              {q.context}
            </p>
          )}

          {q.audio_url && (
            <div className="mt-4 rounded-lg bg-white/70 p-3">
              <p className="mb-2 text-sm font-semibold text-umber">
                የመዝሙር ድምፅ
              </p>

              <audio
                controls
                preload="metadata"
                src={q.audio_url}
                className="w-full"
              >
                የድምፅ ፋይሉን ማጫወት አልተቻለም።
              </audio>
            </div>
          )}

          <p className="mt-3 text-sm text-ink/60">
            {q.author || 'ስም የለሽ'} · {timeAgo(q.created_at)}
          </p>

          <div className="mt-3 flex items-center gap-4">
            <button
              onClick={() => like()}
              aria-pressed={q.liked}
              aria-label="ወድጄዋለሁ"
              className={`flex items-center gap-1.5 text-sm ${
                q.liked ? 'text-umber' : 'text-ink/50'
              }`}
            >
              <Heart
                filled={q.liked}
                className="h-6 w-6"
              />
              {q.likes_count}
            </button>

            {isOwner && (
              <button
                onClick={removeQene}
                className="text-sm font-medium text-umber underline"
              >
                ቅኔውን ሰርዝ
              </button>
            )}
          </div>
        </div>
      ) : (
        // In inline mode, show poem comments without repeating the poem
        <CommentsPanel qeneId={id} />
      )}

      {/* Comments on poem in normal detail mode */}
      {!inline && <CommentsPanel qeneId={id} />}

      {/* Interpretations */}
      <h3 className="mb-2 mt-6 font-serif text-xl font-bold">
        ፍቺዎች ({sols.length})
      </h3>

      {error && (
        <p className="mb-2 text-umber">{error}</p>
      )}

      {!sols.length && (
        <p className="text-ink/60">
          ገና ፍቺ አልተሰጠም። የመጀመሪያውን ፍቺ ይስጡ።
        </p>
      )}

      <div className="space-y-3">
        {sols.map((s) => (
          <div
            key={s.id}
            className={`rounded-xl p-4 ${
              s.is_accepted
                ? 'border-2 border-gold bg-gold/10'
                : 'border border-ink/10 bg-white/50'
            }`}
          >
            {s.is_accepted && (
              <p className="mb-2 text-sm font-bold text-umber">
                ትክክለኛ ፍቺ
              </p>
            )}

            <p className="text-sm font-bold text-ink/70">
              ሰም
            </p>

            <p className="mb-3 leading-relaxed">
              {s.sem}
            </p>

            <p className="text-sm font-bold text-gold">
              ወርቅ
            </p>

            <p className="mb-3 leading-relaxed">
              {s.werq}
            </p>

            {s.context && (
              <p className="mb-3 text-sm text-ink/70">
                ማብራሪያ፦ {s.context}
              </p>
            )}

            {/* Author rating */}
            <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-ink/10 pt-3 text-sm">
              <span className="font-medium">
                {s.author || 'ስም የለሽ'}
              </span>

              <div className="flex flex-wrap items-center gap-1 text-ink/60">
                <span>የደራሲው ደረጃ፦</span>

                <Stars
                  value={s.author_rating?.avg || 0}
                  size="text-sm"
                />

                <span>
                  {s.author_rating?.count
                    ? `${s.author_rating.avg.toFixed(1)} (${s.author_rating.count})`
                    : 'ደረጃ የለም'}
                </span>
              </div>

              {user?.id && user.id !== s.author_id && (
                <div className="flex items-center gap-1 text-ink/60">
                  <span>የደራሲውን ደረጃ ስጥ፦</span>

                  <Stars
                    value={s.my_rating || 0}
                    onRate={(n) => rateAuthor(s.author_id, n)}
                  />
                </div>
              )}
            </div>

            {/* Interpretation rating */}
            <div className="mb-3 rounded-lg bg-branna/60 p-3">
              <p className="mb-1 text-sm font-bold text-umber">
                የፍቺው ጥራት ደረጃ
              </p>

              <div className="flex flex-wrap items-center gap-2">
                <Stars
                  value={s.solution_rating?.avg || 0}
                  size="text-lg"
                />

                <span className="text-sm text-ink/60">
                  {s.solution_rating?.count
                    ? `${s.solution_rating.avg.toFixed(1)} / 5 (${s.solution_rating.count} ድምፆች)`
                    : 'ገና ደረጃ አልተሰጠውም'}
                </span>
              </div>

              {user?.id && user.id !== s.author_id && (
                <div className="mt-2">
                  <p className="mb-1 text-xs text-ink/60">
                    ለዚህ ፍቺ ደረጃ ይስጡ (1–5)
                  </p>

                  <Stars
                    value={s.my_solution_rating || 0}
                    onRate={(n) => rateInterpretation(s.id, n)}
                  />
                </div>
              )}

              {user?.id === s.author_id && (
                <p className="mt-2 text-xs text-ink/50">
                  የራስዎን ፍቺ መመዘን አይችሉም።
                </p>
              )}
            </div>

            {/* Interpretation actions */}
            <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
              <span className="text-ink/60">
                {timeAgo(s.created_at)}
              </span>

              <div className="flex flex-wrap gap-2">
                {isOwner && !s.is_accepted && (
                  <button
                    type="button"
                    className="btn-ghost !py-1.5 text-sm"
                    onClick={() => accept(s)}
                  >
                    ትክክለኛ ፍቺ አድርግ
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => vote(s)}
                  aria-pressed={s.voted}
                  className={`rounded-lg border px-3 py-1.5 ${
                    s.voted
                      ? 'border-umber bg-umber text-parchment'
                      : 'border-umber text-umber'
                  }`}
                >
                  ድጋፍ ▲ {s.upvotes_count}
                </button>

                {user?.id === s.author_id && (
                  <button
                    type="button"
                    onClick={() => removeInterpretation(s.id)}
                    className="rounded-lg border border-red-700 px-3 py-1.5 text-red-700 hover:bg-red-50"
                  >
                    ፍቺውን ሰርዝ
                  </button>
                )}
              </div>
            </div>

            {/* Comments on this interpretation */}
            <CommentsPanel solutionId={s.id} />
          </div>
        ))}
      </div>

      {/* Add interpretation form */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
        className="mt-6 space-y-3 rounded-xl border border-umber/30 p-4"
      >
        <h3 className="font-serif text-xl font-bold">
          ፍቺ ስጥ
        </h3>

        <label className="block">
          <span className="mb-1 block text-sm">
            ሰም (ቀጥተኛ ትርጉም)
          </span>

          <textarea
            required
            rows={3}
            className="field"
            value={form.sem}
            onChange={set('sem')}
          />
        </label>

        <label className="block">
          <span className="mb-1 block text-sm font-bold text-gold">
            ወርቅ (ሚስጥራዊ / መንፈሳዊ ትርጉም)
          </span>

          <textarea
            required
            rows={3}
            className="field"
            value={form.werq}
            onChange={set('werq')}
          />
        </label>

        <label className="block">
          <span className="mb-1 block text-sm">
            ማብራሪያ (መጽሐፍ ቅዱሳዊ / ታሪካዊ፤ አማራጭ)
          </span>

          <textarea
            rows={2}
            className="field"
            value={form.context}
            onChange={set('context')}
          />
        </label>

        <button
          className="btn w-full"
          disabled={busy}
        >
          {busy
            ? 'በመላክ ላይ…'
            : 'ፍቺ ስጥ'}
        </button>
      </form>
    </article>
  );
}

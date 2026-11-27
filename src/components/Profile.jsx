import { useEffect, useState } from 'react';
import { useAuth } from '../lib/auth.jsx';
import { listQenes } from '../lib/api.js';
import QeneCard from './QeneCard.jsx';

export default function Profile({ onOpen }) {
  const { user, setAuthOpen, signOut } = useAuth();
  const [mine, setMine] = useState([]);
  useEffect(() => { if (user) listQenes().then((l) => setMine(l.filter((q) => q.author_id === user.id))); }, [user]);

  if (!user) {
    return (
      <div className="py-12 text-center">
        <p className="mb-4">ቅኔ ለመጠየቅ፣ ፍቺ ለመስጠት እና ድምፅ ለመስጠት ይግቡ።</p>
        <button className="btn" onClick={() => setAuthOpen(true)}>ግባ</button>
      </div>
    );
  }
  return (
    <section>
      <div className="mb-5 rounded-xl border border-ink/10 bg-branna/60 p-4">
        <p className="font-serif text-xl font-bold">{user.name}</p>
        <p className="text-sm text-ink/70">{user.email}</p>
        <button className="btn-ghost mt-3" onClick={signOut}>ውጣ</button>
      </div>
      <h3 className="mb-2 font-serif text-xl font-bold">የእኔ ቅኔዎች</h3>
      {!mine.length && <p className="text-ink/60">ገና ቅኔ አልጠየቁም።</p>}
      <div className="space-y-3">{mine.map((q) => <QeneCard key={q.id} q={q} onOpen={onOpen} />)}</div>
    </section>
  );
}

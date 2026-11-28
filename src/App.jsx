import { useState } from 'react';
import { useAuth } from './lib/auth.jsx';
import { isDemo } from './lib/supabase';
import Feed from './components/Feed.jsx';
import PostQene from './components/PostQene.jsx';
import QeneDetail from './components/QeneDetail.jsx';
import Profile from './components/Profile.jsx';
import Leaderboard from './components/Leaderboard.jsx';
import BottomNav from './components/BottomNav.jsx';
import AuthModal from './components/AuthModal.jsx';

export default function App() {
  const { authOpen } = useAuth();
  const [view, setView] = useState({ name: 'feed' });
  const go = (name, id) => { setView({ name, id }); window.scrollTo(0, 0); };
  const tab = view.name === 'detail' ? 'feed' : view.name;

  return (
    <div className="mx-auto min-h-screen max-w-2xl pb-28">
      <header className="pt-safe sticky top-0 z-20 border-b border-gold/40 bg-umber text-parchment">
        <div className="flex items-center justify-between px-4 py-3">
          <h1 className="font-serif text-xl font-bold">ኑ እንፍታ</h1>
          {isDemo && <span className="rounded bg-gold px-2 py-0.5 text-xs font-medium text-ink">ናሙና ሁነታ</span>}
        </div>
      </header>
      <main className="px-4 pt-4">
        {view.name === 'feed' && <Feed onOpen={(id) => go('detail', id)} />}
        {view.name === 'post' && <PostQene onDone={(id) => go('detail', id)} />}
        {view.name === 'detail' && <QeneDetail id={view.id} onBack={() => go('feed')} />}
        {view.name === 'leaderboard' && <Leaderboard />}
        {view.name === 'profile' && <Profile onOpen={(id) => go('detail', id)} />}
      </main>
      <BottomNav active={tab} onChange={go} />
      {authOpen && <AuthModal />}
    </div>
  );
}

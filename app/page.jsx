'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function Home() {
  const router = useRouter();
  const [joinCode, setJoinCode] = useState('');
  const [showJoin, setShowJoin] = useState(false);
  const [hasProfile, setHasProfile] = useState(false);
  const [profileName, setProfileName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const raw = localStorage.getItem('foodmate_user');
    if (raw) {
      try {
        const p = JSON.parse(raw);
        setHasProfile(true);
        setProfileName(p.name);
      } catch {}
    }
    const params = new URLSearchParams(window.location.search);
    if (params.get('error') === 'room-not-found') {
      setError('该房间已过期，请创建新群组。');
    }
  }, []);

  async function handleCreateGroup() {
    if (!hasProfile) {
      router.push('/setup?next=create');
      return;
    }
    setLoading(true);
    const profile = JSON.parse(localStorage.getItem('foodmate_user'));
    const res = await fetch('/api/rooms', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(profile),
    });
    const room = await res.json();
    router.push(`/room/${room.id}`);
  }

  function handleSolo() {
    if (!hasProfile) {
      router.push('/setup?next=solo');
    } else {
      router.push('/solo');
    }
  }

  function handleJoin() {
    const code = joinCode.trim().toUpperCase();
    if (!code) return;
    if (!hasProfile) {
      router.push(`/setup?join=${code}`);
    } else {
      router.push(`/room/${code}`);
    }
  }

  return (
    <div className="min-h-screen flex flex-col">
      {/* Header */}
      <header className="px-6 pt-8 pb-2 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-3xl">🍽️</span>
          <span className="text-2xl font-bold text-orange-600 tracking-tight">FoodMate</span>
        </div>
        {hasProfile && (
          <button
            onClick={() => router.push('/setup')}
            className="text-sm text-gray-500 underline-offset-2 hover:underline"
          >
            ✏️ 编辑档案
          </button>
        )}
      </header>

      <main className="flex-1 px-6 pb-10 max-w-md mx-auto w-full">
        {/* Hero */}
        <div className="text-center py-10">
          <div className="text-7xl mb-4 animate-bounce">🥘</div>
          <h1 className="text-3xl font-extrabold text-gray-800 leading-tight mb-3">
            一起吃饭，<br />让AI来选地方
          </h1>
          <p className="text-gray-500 text-base">
            AI综合全组人口味，推荐最适合的新加坡餐厅
          </p>
        </div>

        {/* Profile greeting */}
        {hasProfile && (
          <div className="card px-4 py-3 mb-5 flex items-center gap-3 bg-orange-50 border-orange-100">
            <span className="text-2xl">👋</span>
            <div>
              <div className="text-sm text-orange-700 font-semibold">欢迎回来，{profileName}！</div>
              <div className="text-xs text-orange-500">你的口味档案已保存</div>
            </div>
          </div>
        )}

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 rounded-2xl mb-4">
            {error}
          </div>
        )}

        {/* CTAs */}
        <div className="flex flex-col gap-3 mb-8">
          <button
            onClick={handleCreateGroup}
            disabled={loading}
            className="btn-primary text-lg py-4"
          >
            {loading ? '创建中...' : '🍜 创建群组'}
          </button>

          {!showJoin ? (
            <button
              onClick={() => setShowJoin(true)}
              className="btn-outline text-lg py-4"
            >
              👥 加入房间
            </button>
          ) : (
            <div className="card p-4 flex flex-col gap-3">
              <p className="text-sm text-gray-500 font-medium">输入房间码</p>
              <input
                type="text"
                value={joinCode}
                onChange={e => setJoinCode(e.target.value.toUpperCase())}
                onKeyDown={e => e.key === 'Enter' && handleJoin()}
                placeholder="例如：ABC123"
                maxLength={8}
                className="border-2 border-orange-200 rounded-xl px-4 py-3 text-center text-xl font-mono tracking-widest focus:outline-none focus:border-orange-400 uppercase"
                autoFocus
              />
              <div className="flex gap-2">
                <button onClick={() => setShowJoin(false)} className="btn-outline flex-1 py-3">
                  取消
                </button>
                <button
                  onClick={handleJoin}
                  disabled={joinCode.trim().length < 4}
                  className="btn-primary flex-1 py-3"
                >
                  加入 →
                </button>
              </div>
            </div>
          )}

          {/* Divider */}
          <div className="flex items-center gap-3 py-1">
            <div className="flex-1 h-px bg-gray-200" />
            <span className="text-xs text-gray-400 font-medium">或者</span>
            <div className="flex-1 h-px bg-gray-200" />
          </div>

          {/* Solo mode — always visible */}
          <button
            onClick={handleSolo}
            className="btn-outline text-base py-3.5 flex items-center justify-center gap-2"
          >
            🍴 <span>只有我一个人 <span className="text-gray-400 font-normal text-sm">· 直接AI推荐</span></span>
          </button>
        </div>

        {/* How it works */}
        <div className="card p-5">
          <h2 className="font-bold text-gray-700 mb-4 text-center">使用方法</h2>
          <div className="flex flex-col gap-4">
            {[
              { emoji: '📝', title: '填口味档案', desc: '告诉我们你的口味偏好和忌口' },
              { emoji: '🔗', title: '创建群组', desc: '分享邀请链接给朋友' },
              { emoji: '🤖', title: 'AI推荐餐厅', desc: '综合全组口味，推荐5家餐厅' },
              { emoji: '🗳️', title: '投票决定', desc: '大家投票，民主决定去哪吃' },
            ].map((s, i) => (
              <div key={i} className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-full bg-orange-100 flex items-center justify-center text-lg flex-shrink-0">
                  {s.emoji}
                </div>
                <div>
                  <div className="font-semibold text-gray-800 text-sm">{s.title}</div>
                  <div className="text-gray-500 text-sm">{s.desc}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}

'use client';
import { useEffect, useState, useCallback } from 'react';
import { useRouter, useParams } from 'next/navigation';
import MealPicker from '@/components/MealPicker';
import LocationInput from '@/components/LocationInput';

const CUISINE_LABELS = {
  chinese: '中餐', japanese: '日料', korean: '韩餐', indian: '印度菜',
  malay: '马来菜', western: '西餐', thai: '泰国菜', vietnamese: '越南菜',
  hawker: '小贩中心', italian: '意大利', mexican: '墨西哥', 'middle-eastern': '中东菜',
};
const RESTRICTION_LABELS = {
  vegetarian: '素食', vegan: 'Vegan', halal: 'Halal', 'no-pork': '不吃猪肉',
  'no-beef': '不吃牛肉', 'no-seafood': '不吃海鲜', 'gluten-free': '无麸质',
  'nut-allergy': '坚果过敏', 'dairy-free': '无乳制品',
};

/* ── Small reusable pieces ─────────────────────────────────── */

function CopyButton({ text, label = '📋 复制链接' }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }
  return (
    <button
      onClick={copy}
      className={`text-xs px-3 py-1.5 rounded-lg font-medium transition-all active:scale-95 ${
        copied ? 'bg-green-100 text-green-700' : 'bg-orange-100 text-orange-700'
      }`}
    >
      {copied ? '✓ 已复制' : label}
    </button>
  );
}

function MemberCard({ member, isMe, isReady }) {
  const cuisines     = (member.cuisines ?? []).slice(0, 3);
  const restrictions = (member.restrictions ?? []).slice(0, 2);
  return (
    <div className={`card p-3 flex items-start gap-3 ${isMe ? 'border-orange-200 bg-orange-50' : ''}`}>
      <div className="relative flex-shrink-0">
        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-orange-400 to-rose-500 flex items-center justify-center text-white font-bold text-base">
          {member.name[0]?.toUpperCase()}
        </div>
        {isReady && (
          <span className="absolute -bottom-0.5 -right-0.5 text-sm leading-none">✅</span>
        )}
      </div>
      <div className="flex-1 min-w-0">
        <div className="font-semibold text-gray-800 flex items-center gap-1.5 flex-wrap">
          {member.name}
          {isMe && <span className="text-xs bg-orange-100 text-orange-600 px-1.5 py-0.5 rounded-full">你</span>}
          {isReady && <span className="text-xs text-green-600 font-normal">准备好了</span>}
        </div>
        <div className="flex flex-wrap gap-1 mt-1">
          {cuisines.map(c => (
            <span key={c} className="chip bg-amber-100 text-amber-700 text-xs py-0.5">{CUISINE_LABELS[c] ?? c}</span>
          ))}
          {restrictions.map(r => (
            <span key={r} className="chip bg-red-50 text-red-600 text-xs py-0.5">🚫{RESTRICTION_LABELS[r] ?? r}</span>
          ))}
        </div>
        <div className="text-xs text-gray-400 mt-0.5">💰 {member.budget}</div>
      </div>
    </div>
  );
}

function RestaurantCard({ restaurant, index, votes, myUserId, onVote, isWinner }) {
  const voteList   = votes[index] ?? [];
  const myVoted    = voteList.includes(myUserId);
  const totalVotes = Object.values(votes).flat().length;
  return (
    <div className={`card p-5 ${isWinner ? 'ring-2 ring-orange-400 shadow-lg' : ''}`}>
      {isWinner && (
        <div className="text-center mb-3">
          <span className="bg-gradient-to-r from-orange-400 to-rose-500 text-white text-xs font-bold px-3 py-1 rounded-full">
            🏆 最多票数
          </span>
        </div>
      )}
      <div className="flex items-start gap-3 mb-3">
        <span className="text-4xl">{restaurant.emoji}</span>
        <div className="flex-1 min-w-0">
          <h3 className="font-bold text-gray-800 text-lg leading-tight">{restaurant.name}</h3>
          <p className="text-orange-600 text-sm font-medium">{restaurant.cuisine}</p>
        </div>
      </div>
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-gray-600 mb-3">
        <span>📍 {restaurant.location}</span>
        <span>💰 {restaurant.priceRange}</span>
      </div>
      {restaurant.dishes?.length > 0 && (
        <div className="mb-3">
          <p className="text-xs text-gray-500 font-medium mb-1.5">招牌菜</p>
          <div className="flex flex-wrap gap-1.5">
            {restaurant.dishes.map((d, i) => (
              <span key={i} className="chip bg-gray-100 text-gray-700 text-xs py-0.5">{d}</span>
            ))}
          </div>
        </div>
      )}
      <div className="bg-amber-50 border border-amber-100 rounded-xl px-3 py-2.5 mb-4">
        <p className="text-xs text-amber-800 leading-relaxed">✨ {restaurant.whyPerfect}</p>
      </div>
      <div className="flex items-center gap-3">
        <button
          onClick={() => onVote(index)}
          className={`flex-1 py-2.5 rounded-xl font-semibold text-sm transition-all active:scale-95 ${
            myVoted ? 'bg-orange-500 text-white' : 'border-2 border-orange-300 text-orange-600 bg-white'
          }`}
        >
          {myVoted ? '✓ 已投票' : '👍 投这家'}
        </button>
        <div className="text-right">
          <div className="text-2xl font-bold text-gray-800">{voteList.length}</div>
          <div className="text-xs text-gray-400">票</div>
        </div>
      </div>
      {totalVotes > 0 && (
        <div className="mt-2 h-1.5 bg-gray-100 rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-orange-400 to-rose-500 rounded-full transition-all duration-500"
            style={{ width: `${(voteList.length / totalVotes) * 100}%` }}
          />
        </div>
      )}
    </div>
  );
}

/* ── Main page ─────────────────────────────────────────────── */

export default function RoomPage() {
  const router  = useRouter();
  const params  = useParams();
  const roomId  = params.id;

  const [room,        setRoom]        = useState(null);
  const [myProfile,   setMyProfile]   = useState(null);
  const [status,      setStatus]      = useState('loading');
  const [recommending,setRecommending]= useState(false);
  const [error,       setError]       = useState('');
  const [showQr,      setShowQr]      = useState(false);
  const [myReady,     setMyReady]     = useState(false);

  // Recommendation context (set by whoever triggers the request)
  const [location,    setLocation]    = useState(null);
  const [mealType,    setMealType]    = useState(null);
  const [diningStyle, setDiningStyle] = useState(null);

  const roomUrl = typeof window !== 'undefined' ? `${window.location.origin}/room/${roomId}` : '';

  /* join on mount */
  useEffect(() => {
    const raw = localStorage.getItem('foodmate_user');
    if (!raw) { router.push(`/setup?join=${roomId}`); return; }
    const profile = JSON.parse(raw);
    setMyProfile(profile);
    // Restore location from session
    try {
      const saved = sessionStorage.getItem('foodmate_location');
      if (saved) setLocation(JSON.parse(saved));
    } catch {}
    fetch(`/api/rooms/${roomId}/join`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(profile),
    })
      .then(r => r.json())
      .then(data => {
        if (data.error) { setStatus('not-found'); return; }
        setRoom(data);
        setStatus('joined');
        if (data.ready?.includes(profile.userId)) setMyReady(true);
      })
      .catch(() => setStatus('not-found'));
  }, [roomId, router]);

  // Persist location for the session
  useEffect(() => {
    if (location) sessionStorage.setItem('foodmate_location', JSON.stringify(location));
    else sessionStorage.removeItem('foodmate_location');
  }, [location]);

  /* poll every 5 s */
  const fetchRoom = useCallback(() => {
    fetch(`/api/rooms/${roomId}`)
      .then(r => r.json())
      .then(data => { if (!data.error) setRoom(data); })
      .catch(() => {});
  }, [roomId]);

  useEffect(() => {
    if (status !== 'joined') return;
    const t = setInterval(fetchRoom, 5000);
    return () => clearInterval(t);
  }, [status, fetchRoom]);

  async function handleReady() {
    if (!myProfile || myReady) return;
    setMyReady(true);
    await fetch(`/api/rooms/${roomId}/ready`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId: myProfile.userId }),
    });
    fetchRoom();
  }

  async function getRecommendations() {
    setRecommending(true);
    setError('');
    const res = await fetch(`/api/rooms/${roomId}/recommend`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ location, mealType, diningStyle }),
    });
    const data = await res.json();
    if (data.error) {
      setError(data.error === 'AI recommendation failed' ? 'AI推荐失败，请检查 ANTHROPIC_API_KEY' : data.error);
    } else {
      setRoom(r => ({ ...r, recommendations: data.recommendations }));
    }
    setRecommending(false);
  }

  async function handleVote(restaurantIndex) {
    if (!myProfile) return;
    const res = await fetch(`/api/rooms/${roomId}/vote`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ restaurantIndex, userId: myProfile.userId }),
    });
    const data = await res.json();
    if (!data.error) setRoom(r => ({ ...r, votes: data.votes }));
  }

  /* derived */
  const members         = room?.members ?? [];
  const recommendations = room?.recommendations ?? null;
  const votes           = room?.votes ?? {};
  const readyList       = room?.ready ?? [];
  const readyCount      = readyList.length;
  const allReady        = members.length > 1 && readyCount === members.length;

  const winnerIndex = recommendations
    ? Object.entries(votes).reduce(
        (best, [idx, users]) => (users.length > (votes[best]?.length ?? 0) ? Number(idx) : best),
        -1
      )
    : -1;

  /* ── Loading / not-found screens ── */
  if (status === 'loading') {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="text-5xl mb-4 animate-spin">🍽️</div>
          <p className="text-gray-500">正在加入房间...</p>
        </div>
      </div>
    );
  }
  if (status === 'not-found') {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <div className="card p-8 text-center max-w-sm w-full">
          <div className="text-5xl mb-4">😢</div>
          <h2 className="text-xl font-bold text-gray-800 mb-2">房间不存在</h2>
          <p className="text-gray-500 mb-6 text-sm">该房间已过期或链接有误。</p>
          <button onClick={() => router.push('/')} className="btn-primary">回到首页</button>
        </div>
      </div>
    );
  }

  /* ── Main render ── */
  return (
    <div className="min-h-screen bg-amber-50">
      <header className="bg-white border-b border-gray-100 px-5 py-4 flex items-center justify-between sticky top-0 z-10">
        <button onClick={() => router.push('/')} className="text-gray-400 text-xl">←</button>
        <div className="flex items-center gap-2">
          <span className="text-xl">🍽️</span>
          <span className="font-bold text-orange-600">FoodMate</span>
        </div>
        <div className="w-8" />
      </header>

      <main className="px-5 py-5 max-w-md mx-auto flex flex-col gap-5 pb-10">

        {/* ── Room info card ── */}
        <div className="card p-4">
          <div className="flex items-center justify-between mb-2">
            <div>
              <p className="text-xs text-gray-400 font-medium uppercase tracking-wide">房间码</p>
              <p className="text-2xl font-mono font-bold text-gray-800 tracking-widest">{roomId}</p>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setShowQr(q => !q)}
                className="text-xs px-3 py-1.5 rounded-lg font-medium bg-gray-100 text-gray-600 active:scale-95 transition-transform"
              >
                {showQr ? '关闭' : '🔲 二维码'}
              </button>
              <CopyButton text={roomUrl} />
            </div>
          </div>

          {/* QR code */}
          {showQr && (
            <div className="flex flex-col items-center gap-2 pt-3 border-t border-gray-100 mt-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={`https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(roomUrl)}`}
                alt="扫码加入群组"
                width={180}
                height={180}
                className="rounded-xl"
              />
              <p className="text-xs text-gray-500">扫码加入群组</p>
            </div>
          )}

          <p className="text-xs text-gray-400 mt-2 truncate">{roomUrl}</p>
        </div>

        {/* ── Members ── */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-bold text-gray-700">
              成员 ({members.length})
              {readyCount > 0 && (
                <span className="ml-2 text-xs font-normal text-green-600">
                  {readyCount}/{members.length} 准备好了
                </span>
              )}
            </h2>
            <CopyButton text={roomUrl} label="📤 邀请" />
          </div>

          <div className="flex flex-col gap-2">
            {members.map(m => (
              <MemberCard
                key={m.userId}
                member={m}
                isMe={m.userId === myProfile?.userId}
                isReady={readyList.includes(m.userId)}
              />
            ))}
            {members.length < 2 && (
              <div className="border-2 border-dashed border-gray-200 rounded-2xl p-4 text-center text-gray-400 text-sm">
                📤 分享链接或二维码邀请朋友加入
              </div>
            )}
          </div>

          {/* Ready button */}
          {members.length >= 1 && !recommendations && (
            <button
              onClick={handleReady}
              disabled={myReady}
              className={`w-full mt-3 py-2.5 rounded-2xl text-sm font-semibold border-2 transition-all active:scale-95 ${
                myReady
                  ? 'border-green-200 bg-green-50 text-green-700'
                  : 'border-gray-200 text-gray-600 bg-white'
              }`}
            >
              {myReady ? '✅ 你已准备好' : '✋ 我已准备好'}
            </button>
          )}

          {/* All-ready banner */}
          {allReady && !recommendations && (
            <div className="mt-2 text-center text-sm text-green-700 bg-green-50 border border-green-100 rounded-2xl py-2.5 font-medium">
              🎉 全员准备好了！快获取推荐吧
            </div>
          )}
        </div>

        {/* ── Error ── */}
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 rounded-2xl">
            {error}
          </div>
        )}

        {/* ── Pre-recommendation: location + meal + CTA ── */}
        {!recommendations && (
          <div className="card p-4 flex flex-col gap-4">
            <div className="text-center">
              <div className="text-3xl mb-1">🤖</div>
              <h3 className="font-bold text-gray-800">选好了吗？</h3>
              {members.length < 2 && (
                <p className="text-xs text-gray-400 mt-1">建议等朋友加入后再推荐，效果更好</p>
              )}
            </div>

            <LocationInput value={location} onChange={setLocation} />

            <div className="h-px bg-gray-100" />

            <MealPicker
              mealType={mealType}
              diningStyle={diningStyle}
              onMealType={setMealType}
              onDiningStyle={setDiningStyle}
            />

            <button
              onClick={getRecommendations}
              disabled={!mealType || recommending}
              className="btn-primary"
            >
              {recommending
                ? <span className="flex items-center justify-center gap-2"><span className="animate-pulse">✨</span>AI 正在分析口味...</span>
                : !mealType
                  ? '↑ 先选这顿是什么'
                  : `✨ 获取AI推荐（${members.length}人口味综合）`}
            </button>
          </div>
        )}

        {/* ── Recommendations ── */}
        {recommendations && (
          <>
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-gray-700">AI推荐 ({recommendations.length}家)</h2>
              <button
                onClick={getRecommendations}
                disabled={recommending}
                className="text-xs text-orange-500 font-medium active:scale-95 transition-transform"
              >
                {recommending ? '刷新中...' : '🔄 重新推荐'}
              </button>
            </div>

            {winnerIndex >= 0 && (votes[winnerIndex]?.length ?? 0) > 0 && (
              <div className="bg-gradient-to-r from-orange-400 to-rose-500 rounded-2xl p-4 text-white text-center">
                <div className="text-2xl mb-1">{recommendations[winnerIndex]?.emoji}</div>
                <div className="font-bold">{recommendations[winnerIndex]?.name}</div>
                <div className="text-orange-100 text-sm">目前领先 · {votes[winnerIndex]?.length} 票</div>
              </div>
            )}

            <div className="flex flex-col gap-4">
              {recommendations.map((r, i) => (
                <RestaurantCard
                  key={i}
                  restaurant={r}
                  index={i}
                  votes={votes}
                  myUserId={myProfile?.userId}
                  onVote={handleVote}
                  isWinner={i === winnerIndex && (votes[winnerIndex]?.length ?? 0) > 0}
                />
              ))}
            </div>
          </>
        )}
      </main>
    </div>
  );
}

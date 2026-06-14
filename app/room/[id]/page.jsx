'use client';
import { useEffect, useState, useCallback } from 'react';
import { useRouter, useParams } from 'next/navigation';
import MealPicker from '@/components/MealPicker';
import { getCurrentPosition, reverseGeocode } from '@/lib/location';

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

function CopyButton({ text }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }
  return (
    <button
      onClick={copy}
      className={`text-xs px-3 py-1.5 rounded-lg font-medium transition-all ${
        copied ? 'bg-green-100 text-green-700' : 'bg-orange-100 text-orange-700 active:scale-95'
      }`}
    >
      {copied ? '✓ 已复制' : '📋 复制链接'}
    </button>
  );
}

function MemberCard({ member, isMe }) {
  const cuisines = (member.cuisines ?? []).slice(0, 3);
  const restrictions = member.restrictions ?? [];
  return (
    <div className={`card p-3 flex items-start gap-3 ${isMe ? 'border-orange-200 bg-orange-50' : ''}`}>
      <div className="w-10 h-10 rounded-full bg-gradient-to-br from-orange-400 to-rose-500 flex items-center justify-center text-white font-bold text-base flex-shrink-0">
        {member.name[0]?.toUpperCase()}
      </div>
      <div className="flex-1 min-w-0">
        <div className="font-semibold text-gray-800 flex items-center gap-1.5">
          {member.name}
          {isMe && <span className="text-xs bg-orange-100 text-orange-600 px-1.5 py-0.5 rounded-full font-medium">你</span>}
        </div>
        <div className="flex flex-wrap gap-1 mt-1">
          {cuisines.map(c => (
            <span key={c} className="chip bg-amber-100 text-amber-700 text-xs py-0.5">{CUISINE_LABELS[c] ?? c}</span>
          ))}
          {restrictions.slice(0, 2).map(r => (
            <span key={r} className="chip bg-red-50 text-red-600 text-xs py-0.5">🚫{RESTRICTION_LABELS[r] ?? r}</span>
          ))}
        </div>
        <div className="text-xs text-gray-400 mt-0.5">💰 {member.budget}</div>
      </div>
    </div>
  );
}

function RestaurantCard({ restaurant, index, votes, myUserId, onVote, isWinner }) {
  const voteList = votes[index] ?? [];
  const myVoted = voteList.includes(myUserId);
  const totalVotes = Object.values(votes).flat().length;
  return (
    <div className={`card p-5 transition-all ${isWinner ? 'ring-2 ring-orange-400 shadow-lg' : ''}`}>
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
      <div className="flex flex-wrap gap-2 text-sm text-gray-600 mb-3">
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
            className="h-full bg-gradient-to-r from-orange-400 to-rose-500 rounded-full transition-all"
            style={{ width: `${(voteList.length / totalVotes) * 100}%` }}
          />
        </div>
      )}
    </div>
  );
}

function LocationCard({ state, location, onRequest, onSkip }) {
  if (state === 'granted') {
    return (
      <div className="flex items-center gap-3 px-4 py-3 bg-green-50 border border-green-100 rounded-2xl">
        <span className="text-xl">📍</span>
        <div className="flex-1 min-w-0">
          <div className="text-sm font-semibold text-green-800 truncate">{location.area}</div>
          <div className="text-xs text-green-600">已定位 · 推荐附近步行可达的餐厅</div>
        </div>
      </div>
    );
  }
  if (state === 'requesting') {
    return (
      <div className="flex items-center gap-3 px-4 py-3 bg-amber-50 border border-amber-100 rounded-2xl">
        <span className="text-xl animate-pulse">⏳</span>
        <p className="text-sm text-amber-700 font-medium">正在获取位置...</p>
      </div>
    );
  }
  if (state === 'denied' || state === 'skipped') {
    return (
      <div className="flex items-center gap-3 px-4 py-3 bg-gray-50 border border-gray-200 rounded-2xl">
        <span className="text-xl text-gray-400">📍</span>
        <div>
          <div className="text-sm text-gray-500">未获取位置</div>
          <div className="text-xs text-gray-400">将推荐新加坡各区热门餐厅</div>
        </div>
      </div>
    );
  }
  return (
    <div className="flex items-start gap-3 px-4 py-3 bg-blue-50 border border-blue-100 rounded-2xl">
      <span className="text-xl mt-0.5">📍</span>
      <div className="flex-1">
        <p className="text-sm font-semibold text-blue-800">获取群组位置</p>
        <p className="text-xs text-blue-600 mb-2">推荐你们附近步行距离内的餐厅</p>
        <div className="flex gap-2">
          <button
            onClick={onRequest}
            className="flex-1 bg-blue-500 text-white text-xs py-1.5 rounded-lg font-semibold active:scale-95 transition-transform"
          >
            允许定位
          </button>
          <button
            onClick={onSkip}
            className="flex-1 border border-blue-200 text-blue-500 text-xs py-1.5 rounded-lg active:scale-95 transition-transform"
          >
            跳过
          </button>
        </div>
      </div>
    </div>
  );
}

export default function RoomPage() {
  const router = useRouter();
  const params = useParams();
  const roomId = params.id;

  const [room, setRoom] = useState(null);
  const [myProfile, setMyProfile] = useState(null);
  const [status, setStatus] = useState('loading');
  const [recommending, setRecommending] = useState(false);
  const [error, setError] = useState('');

  // Location
  const [locationState, setLocationState] = useState('idle');
  const [location, setLocation] = useState(null);

  // Meal context
  const [mealType, setMealType] = useState(null);
  const [diningStyle, setDiningStyle] = useState(null);

  const roomUrl = typeof window !== 'undefined' ? `${window.location.origin}/room/${roomId}` : '';

  useEffect(() => {
    const raw = localStorage.getItem('foodmate_user');
    if (!raw) { router.push(`/setup?join=${roomId}`); return; }
    const profile = JSON.parse(raw);
    setMyProfile(profile);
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
      })
      .catch(() => setStatus('not-found'));
  }, [roomId, router]);

  const fetchRoom = useCallback(() => {
    fetch(`/api/rooms/${roomId}`)
      .then(r => r.json())
      .then(data => { if (!data.error) setRoom(data); })
      .catch(() => {});
  }, [roomId]);

  useEffect(() => {
    if (status !== 'joined') return;
    const timer = setInterval(fetchRoom, 5000);
    return () => clearInterval(timer);
  }, [status, fetchRoom]);

  async function handleRequestLocation() {
    setLocationState('requesting');
    try {
      const pos = await getCurrentPosition();
      const { latitude: lat, longitude: lng } = pos.coords;
      const area = await reverseGeocode(lat, lng);
      setLocation({ lat, lng, area });
      setLocationState('granted');
    } catch {
      setLocationState('denied');
    }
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
      setError(data.error === 'AI recommendation failed' ? 'AI推荐失败，请检查ANTHROPIC_API_KEY' : data.error);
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

  const winnerIndex = room?.votes && room.recommendations
    ? Object.entries(room.votes).reduce(
        (best, [idx, users]) => (users.length > (room.votes[best]?.length ?? 0) ? Number(idx) : best),
        -1
      )
    : -1;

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
          <p className="text-gray-500 mb-6 text-sm">该房间已过期或链接有误，服务器重启后房间数据会重置。</p>
          <button onClick={() => router.push('/')} className="btn-primary">回到首页</button>
        </div>
      </div>
    );
  }

  const members = room?.members ?? [];
  const recommendations = room?.recommendations ?? null;
  const votes = room?.votes ?? {};
  const locationReady = locationState !== 'idle' && locationState !== 'requesting';
  const canRecommend = locationReady && mealType !== null && !recommending;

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
        {/* Room info */}
        <div className="card p-4">
          <div className="flex items-center justify-between mb-1">
            <div>
              <p className="text-xs text-gray-400 font-medium uppercase tracking-wide">房间码</p>
              <p className="text-2xl font-mono font-bold text-gray-800 tracking-widest">{roomId}</p>
            </div>
            <CopyButton text={roomUrl} />
          </div>
          <p className="text-xs text-gray-400 mt-2 truncate">{roomUrl}</p>
        </div>

        {/* Members */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-bold text-gray-700">成员 ({members.length})</h2>
            <CopyButton text={roomUrl} />
          </div>
          <div className="flex flex-col gap-2">
            {members.map(m => (
              <MemberCard key={m.userId} member={m} isMe={m.userId === myProfile?.userId} />
            ))}
            {members.length < 2 && (
              <div className="border-2 border-dashed border-gray-200 rounded-2xl p-4 text-center text-gray-400 text-sm">
                📤 分享链接邀请朋友加入
              </div>
            )}
          </div>
        </div>

        {/* Error */}
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 rounded-2xl">
            {error}
          </div>
        )}

        {/* Pre-recommendation flow: location + meal picker + CTA */}
        {!recommendations && (
          <div className="card p-4 flex flex-col gap-4">
            <div className="text-center">
              <div className="text-3xl mb-1">🤖</div>
              <h3 className="font-bold text-gray-800">准备好了吗？</h3>
              {members.length < 2 && (
                <p className="text-gray-400 text-xs mt-1">建议等朋友都进来后再推荐，效果更好</p>
              )}
            </div>

            {/* Step 1: Location */}
            <LocationCard
              state={locationState}
              location={location}
              onRequest={handleRequestLocation}
              onSkip={() => setLocationState('skipped')}
            />

            {/* Step 2: Meal type + dining style */}
            {locationReady && (
              <MealPicker
                mealType={mealType}
                diningStyle={diningStyle}
                onMealType={setMealType}
                onDiningStyle={setDiningStyle}
              />
            )}

            {/* CTA */}
            {locationReady && (
              <button
                onClick={getRecommendations}
                disabled={!canRecommend}
                className="btn-primary"
              >
                {recommending ? (
                  <span className="flex items-center justify-center gap-2">
                    <span className="animate-pulse">✨</span> AI正在分析口味...
                  </span>
                ) : !mealType ? (
                  '↑ 先选这顿是什么'
                ) : (
                  `✨ 获取AI推荐餐厅`
                )}
              </button>
            )}
          </div>
        )}

        {/* Recommendations */}
        {recommendations && (
          <>
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-gray-700">AI推荐 ({recommendations.length}家)</h2>
              <button
                onClick={getRecommendations}
                disabled={recommending}
                className="text-xs text-orange-500 font-medium"
              >
                {recommending ? '刷新中...' : '🔄 重新推荐'}
              </button>
            </div>

            {winnerIndex >= 0 && votes[winnerIndex]?.length > 0 && (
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

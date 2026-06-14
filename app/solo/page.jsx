'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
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
  // idle
  return (
    <div className="card p-4">
      <div className="flex items-start gap-3">
        <span className="text-2xl">📍</span>
        <div className="flex-1">
          <p className="font-semibold text-gray-800 text-sm">使用你的位置</p>
          <p className="text-xs text-gray-500 mt-0.5 mb-3">推荐步行距离内的餐厅，体验更好</p>
          <div className="flex gap-2">
            <button
              onClick={onRequest}
              className="flex-1 bg-orange-500 text-white text-sm py-2 rounded-xl font-semibold active:scale-95 transition-transform"
            >
              允许定位
            </button>
            <button
              onClick={onSkip}
              className="flex-1 border border-gray-200 text-gray-500 text-sm py-2 rounded-xl active:scale-95 transition-transform"
            >
              跳过
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function RestaurantCard({ restaurant }) {
  return (
    <div className="card p-5">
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
      <div className="bg-amber-50 border border-amber-100 rounded-xl px-3 py-2.5">
        <p className="text-xs text-amber-800 leading-relaxed">✨ {restaurant.whyPerfect}</p>
      </div>
    </div>
  );
}

export default function SoloPage() {
  const router = useRouter();
  const [profile, setProfile] = useState(null);

  // Location
  const [locationState, setLocationState] = useState('idle'); // idle | requesting | granted | denied | skipped
  const [location, setLocation] = useState(null);

  // Meal context
  const [mealType, setMealType] = useState(null);
  const [diningStyle, setDiningStyle] = useState(null);

  // Results
  const [recommendations, setRecommendations] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const raw = localStorage.getItem('foodmate_user');
    if (!raw) { router.push('/setup?next=solo'); return; }
    setProfile(JSON.parse(raw));
  }, [router]);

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
    setLoading(true);
    setError('');
    setRecommendations(null);
    try {
      const res = await fetch('/api/recommend', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ profile, location, mealType, diningStyle }),
      });
      const data = await res.json();
      if (data.error) {
        setError(data.error === 'AI recommendation failed'
          ? 'AI推荐失败，请检查 ANTHROPIC_API_KEY 配置'
          : data.error);
      } else {
        setRecommendations(data.recommendations);
      }
    } catch {
      setError('网络错误，请重试');
    }
    setLoading(false);
  }

  if (!profile) return null;

  const cuisines = (profile.cuisines ?? []).slice(0, 4);
  const restrictions = profile.restrictions ?? [];
  const locationReady = locationState !== 'idle' && locationState !== 'requesting';
  const canRecommend = locationReady && mealType !== null && !loading;

  return (
    <div className="min-h-screen bg-amber-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-100 px-5 py-4 flex items-center justify-between sticky top-0 z-10">
        <button onClick={() => router.push('/')} className="text-gray-400 text-xl">←</button>
        <div className="flex items-center gap-2">
          <span className="text-xl">🍽️</span>
          <span className="font-bold text-orange-600">FoodMate</span>
        </div>
        <button onClick={() => router.push('/setup?next=solo')} className="text-xs text-gray-400 font-medium">
          ✏️ 编辑
        </button>
      </header>

      <main className="px-5 py-5 max-w-md mx-auto flex flex-col gap-4 pb-10">
        {/* Profile chip */}
        <div className="flex items-center gap-3 card px-4 py-3">
          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-orange-400 to-rose-500 flex items-center justify-center text-white font-bold text-base flex-shrink-0">
            {profile.name[0]?.toUpperCase()}
          </div>
          <div className="flex-1 min-w-0">
            <div className="font-semibold text-gray-800">{profile.name}</div>
            <div className="flex flex-wrap gap-1 mt-0.5">
              {cuisines.map(c => (
                <span key={c} className="chip bg-amber-100 text-amber-700 text-xs py-0">{CUISINE_LABELS[c] ?? c}</span>
              ))}
              {restrictions.slice(0, 2).map(r => (
                <span key={r} className="chip bg-red-50 text-red-600 text-xs py-0">🚫{RESTRICTION_LABELS[r] ?? r}</span>
              ))}
            </div>
          </div>
          <div className="text-xs text-gray-400 whitespace-nowrap">💰 {profile.budget}</div>
        </div>

        {/* Step 1 — Location */}
        <LocationCard
          state={locationState}
          location={location}
          onRequest={handleRequestLocation}
          onSkip={() => setLocationState('skipped')}
        />

        {/* Step 2 — Meal type + dining style */}
        {locationReady && (
          <div className="card p-4">
            <MealPicker
              mealType={mealType}
              diningStyle={diningStyle}
              onMealType={setMealType}
              onDiningStyle={setDiningStyle}
            />
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 rounded-2xl">
            {error}
          </div>
        )}

        {/* CTA */}
        {locationReady && !recommendations && (
          <button
            onClick={getRecommendations}
            disabled={!canRecommend}
            className="btn-primary py-4 text-base"
          >
            {loading ? (
              <span className="flex items-center justify-center gap-2">
                <span className="animate-pulse">✨</span> AI 正在选餐厅...
              </span>
            ) : !mealType ? (
              '↑ 先选这顿是什么'
            ) : (
              '✨ 帮我选餐厅'
            )}
          </button>
        )}

        {/* Loading */}
        {loading && (
          <div className="card p-6 text-center">
            <div className="text-5xl mb-3 animate-pulse">🍽️</div>
            <p className="font-semibold text-gray-700 mb-1">AI 正在分析你的口味...</p>
            <p className="text-gray-400 text-sm">
              {location ? `在 ${location.area} 附近找最合适的` : '为你推荐新加坡餐厅'}
            </p>
          </div>
        )}

        {/* Results */}
        {recommendations && (
          <>
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-gray-700">为你推荐（{recommendations.length}家）</h2>
              <button
                onClick={getRecommendations}
                disabled={loading}
                className="text-xs text-orange-500 font-medium active:scale-95 transition-transform"
              >
                🔄 换一批
              </button>
            </div>
            <div className="flex flex-col gap-4">
              {recommendations.map((r, i) => (
                <RestaurantCard key={i} restaurant={r} />
              ))}
            </div>
            <button onClick={() => router.push('/')} className="btn-outline mt-2">
              👥 和朋友一起选 →
            </button>
          </>
        )}
      </main>
    </div>
  );
}

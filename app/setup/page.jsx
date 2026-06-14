'use client';
import { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';

const RESTRICTIONS = [
  { id: 'vegetarian', label: '素食', emoji: '🥗' },
  { id: 'vegan', label: 'Vegan', emoji: '🌱' },
  { id: 'halal', label: 'Halal', emoji: '✅' },
  { id: 'no-pork', label: '不吃猪肉', emoji: '🐷' },
  { id: 'no-beef', label: '不吃牛肉', emoji: '🐄' },
  { id: 'no-seafood', label: '不吃海鲜', emoji: '🦞' },
  { id: 'gluten-free', label: '无麸质', emoji: '🌾' },
  { id: 'nut-allergy', label: '坚果过敏', emoji: '🥜' },
  { id: 'dairy-free', label: '不吃乳制品', emoji: '🥛' },
];

const CUISINES = [
  { id: 'chinese', label: '中餐', emoji: '🥟' },
  { id: 'japanese', label: '日料', emoji: '🍣' },
  { id: 'korean', label: '韩餐', emoji: '🍱' },
  { id: 'indian', label: '印度菜', emoji: '🍛' },
  { id: 'malay', label: '马来菜', emoji: '🥘' },
  { id: 'western', label: '西餐', emoji: '🥩' },
  { id: 'thai', label: '泰国菜', emoji: '🌶️' },
  { id: 'vietnamese', label: '越南菜', emoji: '🍜' },
  { id: 'hawker', label: '小贩中心', emoji: '🍚' },
  { id: 'italian', label: '意大利菜', emoji: '🍝' },
  { id: 'mexican', label: '墨西哥菜', emoji: '🌮' },
  { id: 'middle-eastern', label: '中东菜', emoji: '🧆' },
];

const BUDGETS = [
  { id: 'Budget', label: '省钱模式', sub: '人均 < SGD 15', emoji: '💚' },
  { id: 'Mid-range', label: '适中', sub: '人均 SGD 15–35', emoji: '💛' },
  { id: 'Premium', label: '高档一点', sub: '人均 SGD 35–70', emoji: '🧡' },
  { id: 'Splurge', label: '今天放纵', sub: '人均 SGD 70+', emoji: '❤️' },
];

function SetupForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const joinRoom = searchParams.get('join');
  const nextAction = searchParams.get('next');

  const [step, setStep] = useState(0);
  const [form, setForm] = useState({ name: '', restrictions: [], cuisines: [], budget: 'Mid-range' });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const raw = localStorage.getItem('foodmate_user');
    if (raw) {
      try {
        const p = JSON.parse(raw);
        setForm({ name: p.name, restrictions: p.restrictions ?? [], cuisines: p.cuisines ?? [], budget: p.budget ?? 'Mid-range' });
      } catch {}
    }
  }, []);

  function toggle(field, value) {
    setForm(f => ({
      ...f,
      [field]: f[field].includes(value) ? f[field].filter(v => v !== value) : [...f[field], value],
    }));
  }

  async function handleSubmit() {
    setLoading(true);
    let userId = localStorage.getItem('foodmate_userId');
    if (!userId) {
      userId = Math.random().toString(36).substring(2, 9);
      localStorage.setItem('foodmate_userId', userId);
    }
    const profile = { userId, name: form.name.trim(), restrictions: form.restrictions, cuisines: form.cuisines, budget: form.budget };
    localStorage.setItem('foodmate_user', JSON.stringify(profile));

    try {
      if (joinRoom) {
        const res = await fetch(`/api/rooms/${joinRoom}/join`, {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(profile),
        });
        if (res.ok) { router.push(`/room/${joinRoom}`); return; }
        router.push('/?error=room-not-found');
      } else if (nextAction === 'create') {
        const res = await fetch('/api/rooms', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(profile),
        });
        const room = await res.json();
        router.push(`/room/${room.id}`);
      } else if (nextAction === 'solo') {
        router.push('/solo');
      } else {
        router.push('/');
      }
    } catch {
      setLoading(false);
    }
  }

  const progress = ((step + 1) / 4) * 100;

  return (
    <div className="min-h-screen flex flex-col bg-amber-50">
      {/* Header */}
      <header className="px-6 pt-6 pb-2 flex items-center gap-2">
        <button onClick={() => step > 0 ? setStep(s => s - 1) : router.back()} className="text-gray-400 text-2xl">←</button>
        <span className="text-xl font-bold text-orange-600 ml-1">🍽️ FoodMate</span>
      </header>

      {/* Progress bar */}
      <div className="px-6 pb-6 pt-2">
        <div className="h-1.5 bg-gray-200 rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-orange-400 to-rose-500 rounded-full transition-all duration-300"
            style={{ width: `${progress}%` }}
          />
        </div>
        <div className="flex justify-between mt-1.5">
          {['姓名', '忌口', '喜好', '预算'].map((label, i) => (
            <span key={i} className={`text-xs ${i <= step ? 'text-orange-500 font-medium' : 'text-gray-400'}`}>
              {label}
            </span>
          ))}
        </div>
      </div>

      <main className="flex-1 px-6 pb-10 max-w-md mx-auto w-full">
        {/* Step 0: Name */}
        {step === 0 && (
          <div className="flex flex-col gap-6">
            <div className="text-center">
              <div className="text-6xl mb-3">👤</div>
              <h2 className="text-2xl font-bold text-gray-800 mb-1">你叫什么名字？</h2>
              <p className="text-gray-500">朋友们会看到你的名字</p>
            </div>
            <input
              type="text"
              value={form.name}
              onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
              onKeyDown={e => e.key === 'Enter' && form.name.trim() && setStep(1)}
              placeholder="输入你的名字"
              className="border-2 border-orange-200 rounded-2xl px-4 py-4 text-lg text-center focus:outline-none focus:border-orange-400 bg-white"
              autoFocus
            />
            <button onClick={() => setStep(1)} disabled={!form.name.trim()} className="btn-primary">
              继续 →
            </button>
          </div>
        )}

        {/* Step 1: Restrictions */}
        {step === 1 && (
          <div className="flex flex-col gap-5">
            <div className="text-center">
              <div className="text-5xl mb-3">🚫</div>
              <h2 className="text-2xl font-bold text-gray-800 mb-1">有什么不吃的吗？</h2>
              <p className="text-gray-500">可以多选，没有可直接跳过</p>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {RESTRICTIONS.map(r => (
                <button
                  key={r.id}
                  onClick={() => toggle('restrictions', r.id)}
                  className={`flex flex-col items-center gap-1 py-3 px-1 rounded-2xl border-2 text-xs font-medium transition-all ${
                    form.restrictions.includes(r.id)
                      ? 'border-orange-400 bg-orange-50 text-orange-700'
                      : 'border-gray-200 bg-white text-gray-600'
                  }`}
                >
                  <span className="text-xl">{r.emoji}</span>
                  <span className="text-center leading-tight">{r.label}</span>
                </button>
              ))}
            </div>
            <button onClick={() => setStep(2)} className="btn-primary">
              {form.restrictions.length === 0 ? '跳过' : `已选 ${form.restrictions.length} 项，继续 →`}
            </button>
          </div>
        )}

        {/* Step 2: Cuisines */}
        {step === 2 && (
          <div className="flex flex-col gap-5">
            <div className="text-center">
              <div className="text-5xl mb-3">❤️</div>
              <h2 className="text-2xl font-bold text-gray-800 mb-1">你喜欢吃什么？</h2>
              <p className="text-gray-500">选择你喜欢的菜系（至少选1个）</p>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {CUISINES.map(c => (
                <button
                  key={c.id}
                  onClick={() => toggle('cuisines', c.id)}
                  className={`flex flex-col items-center gap-1 py-3 px-1 rounded-2xl border-2 text-xs font-medium transition-all ${
                    form.cuisines.includes(c.id)
                      ? 'border-orange-400 bg-orange-50 text-orange-700'
                      : 'border-gray-200 bg-white text-gray-600'
                  }`}
                >
                  <span className="text-xl">{c.emoji}</span>
                  <span className="text-center leading-tight">{c.label}</span>
                </button>
              ))}
            </div>
            <button onClick={() => setStep(3)} disabled={form.cuisines.length === 0} className="btn-primary">
              {form.cuisines.length === 0 ? '请至少选一个' : `已选 ${form.cuisines.length} 种，继续 →`}
            </button>
          </div>
        )}

        {/* Step 3: Budget */}
        {step === 3 && (
          <div className="flex flex-col gap-5">
            <div className="text-center">
              <div className="text-5xl mb-3">💰</div>
              <h2 className="text-2xl font-bold text-gray-800 mb-1">人均预算是多少？</h2>
              <p className="text-gray-500">AI会按最低预算推荐</p>
            </div>
            <div className="flex flex-col gap-3">
              {BUDGETS.map(b => (
                <button
                  key={b.id}
                  onClick={() => setForm(f => ({ ...f, budget: b.id }))}
                  className={`flex items-center gap-4 px-4 py-4 rounded-2xl border-2 text-left transition-all bg-white ${
                    form.budget === b.id ? 'border-orange-400 bg-orange-50' : 'border-gray-200'
                  }`}
                >
                  <span className="text-2xl">{b.emoji}</span>
                  <div className="flex-1">
                    <div className="font-semibold text-gray-800">{b.label}</div>
                    <div className="text-sm text-gray-500">{b.sub}</div>
                  </div>
                  {form.budget === b.id && <span className="text-orange-500 text-lg">✓</span>}
                </button>
              ))}
            </div>
            <button onClick={handleSubmit} disabled={loading} className="btn-primary">
              {loading ? '保存中...' : '✓ 保存我的口味档案'}
            </button>
            {(joinRoom || nextAction === 'create' || nextAction === 'solo') && (
              <p className="text-center text-xs text-gray-400">
                {joinRoom ? `保存后自动加入房间 ${joinRoom}` : nextAction === 'solo' ? '保存后直接获取AI推荐' : '保存后自动创建新群组'}
              </p>
            )}
          </div>
        )}
      </main>
    </div>
  );
}

export default function SetupPage() {
  return (
    <Suspense>
      <SetupForm />
    </Suspense>
  );
}

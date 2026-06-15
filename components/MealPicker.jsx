'use client';

export const MEAL_TYPES = [
  { id: 'breakfast', label: '早餐', sub: 'Breakfast · 7–10am',  emoji: '☀️' },
  { id: 'lunch',     label: '午餐', sub: 'Lunch · 11am–2pm',    emoji: '🌤️' },
  { id: 'dinner',    label: '晚餐', sub: 'Dinner · 6–10pm',     emoji: '🌙' },
  { id: 'coffee',    label: 'Coffee', sub: '& Drinks',          emoji: '☕' },
  { id: 'dessert',   label: '甜品', sub: 'Dessert',             emoji: '🍰' },
  { id: 'supper',    label: '宵夜', sub: 'Supper',              emoji: '🌃' },
];

export const DINING_STYLES = [
  { id: 'casual',     label: '随便吃', sub: 'Casual',     emoji: '😌' },
  { id: 'sit-down',   label: '正餐',   sub: 'Sit-down',   emoji: '🍷' },
  { id: 'fast-food',  label: '快餐',   sub: 'Fast food',  emoji: '⚡' },
  { id: 'takeaway',   label: '外带',   sub: 'Takeaway',   emoji: '📦' },
];

export default function MealPicker({ mealType, diningStyle, onMealType, onDiningStyle }) {
  return (
    <div className="flex flex-col gap-4">
      {/* Meal type */}
      <div>
        <p className="text-sm font-semibold text-gray-700 mb-2.5">这顿是？</p>
        <div className="grid grid-cols-3 gap-2">
          {MEAL_TYPES.map(m => (
            <button
              key={m.id}
              onClick={() => onMealType(m.id === mealType ? null : m.id)}
              className={`flex flex-col items-center gap-0.5 py-3 px-1 rounded-2xl border-2 transition-all active:scale-95 ${
                mealType === m.id
                  ? 'border-orange-400 bg-orange-50 text-orange-700'
                  : 'border-gray-200 bg-white text-gray-600'
              }`}
            >
              <span className="text-2xl leading-tight">{m.emoji}</span>
              <span className="text-xs font-semibold leading-tight">{m.label}</span>
              <span className="text-xs text-gray-400 leading-tight text-center">{m.sub}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Dining style — appears after meal type is chosen */}
      {mealType && (
        <div>
          <p className="text-sm font-semibold text-gray-700 mb-2.5">用餐方式</p>
          <div className="grid grid-cols-2 gap-2">
            {DINING_STYLES.map(s => (
              <button
                key={s.id}
                onClick={() => onDiningStyle(s.id === diningStyle ? null : s.id)}
                className={`flex items-center gap-3 py-3 px-4 rounded-2xl border-2 transition-all active:scale-95 ${
                  diningStyle === s.id
                    ? 'border-orange-400 bg-orange-50 text-orange-700'
                    : 'border-gray-200 bg-white text-gray-600'
                }`}
              >
                <span className="text-xl">{s.emoji}</span>
                <div className="text-left">
                  <div className="text-xs font-semibold">{s.label}</div>
                  <div className="text-xs text-gray-400">{s.sub}</div>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

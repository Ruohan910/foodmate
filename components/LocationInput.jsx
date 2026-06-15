'use client';
import { useState, useMemo } from 'react';

const MRT_GROUPS = [
  {
    region: 'CBD', emoji: '🏙️',
    stations: ['Raffles Place', 'Tanjong Pagar', 'City Hall', 'Bugis', 'Chinatown', 'Marina Bay'],
  },
  {
    region: 'Central', emoji: '🌳',
    stations: ['Orchard', 'Novena', 'Toa Payoh', 'Bishan', 'Dhoby Ghaut', 'Holland Village'],
  },
  {
    region: 'East', emoji: '🌊',
    stations: ['Tampines', 'Bedok', 'Ubi', 'Kembangan', 'Pasir Ris', 'Paya Lebar'],
  },
  {
    region: 'West', emoji: '🌅',
    stations: ['Jurong East', 'Clementi', 'Buona Vista', 'Boon Lay', 'Dover', 'Lakeside'],
  },
  {
    region: 'North', emoji: '🌲',
    stations: ['Woodlands', 'Yishun', 'Ang Mo Kio', 'Sembawang', 'Admiralty'],
  },
  {
    region: 'Northeast', emoji: '🏘️',
    stations: ['Punggol', 'Sengkang', 'Hougang', 'Serangoon', 'Kovan'],
  },
];

const ALL_STATIONS = MRT_GROUPS.flatMap(g => g.stations);

export default function LocationInput({ value, onChange }) {
  const [search,   setSearch]   = useState('');
  const [expanded, setExpanded] = useState(false);

  const showPicker = !value?.text || expanded;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return null;
    return ALL_STATIONS.filter(s => s.toLowerCase().includes(q));
  }, [search]);

  function select(station) {
    onChange({ text: station });
    setSearch('');
    setExpanded(false);
  }

  /* ── Compact selected view ── */
  if (!showPicker) {
    return (
      <div className="flex items-center gap-3 px-4 py-3 bg-orange-50 border-2 border-orange-200 rounded-2xl">
        <span className="text-xl">📍</span>
        <div className="flex-1 min-w-0">
          <div className="font-semibold text-orange-800">{value.text} MRT</div>
          <div className="text-xs text-orange-500">推荐500m–1km步行范围内的餐厅</div>
        </div>
        <button
          onClick={() => setExpanded(true)}
          className="text-xs text-orange-600 border border-orange-300 bg-white px-2.5 py-1 rounded-lg font-medium active:scale-95 transition-transform flex-shrink-0"
        >
          更改
        </button>
      </div>
    );
  }

  /* ── Full picker ── */
  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm font-semibold text-gray-700">📍 你们在哪里？</p>

      {/* Search input */}
      <div className="relative">
        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">🔍</span>
        <input
          type="text"
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="搜索MRT站或地区..."
          className="w-full border-2 border-gray-200 rounded-2xl pl-9 pr-8 py-2.5 text-sm focus:outline-none focus:border-orange-400 bg-white"
        />
        {search && (
          <button
            onClick={() => setSearch('')}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm"
          >
            ✕
          </button>
        )}
      </div>

      {/* Search results */}
      {filtered !== null && (
        <div className="flex flex-wrap gap-1.5">
          {filtered.length > 0
            ? filtered.map(s => (
                <button key={s} onClick={() => select(s)}
                  className="text-xs px-3 py-1.5 rounded-full border-2 border-orange-300 bg-orange-50 text-orange-700 font-medium active:scale-95 transition-transform">
                  {s}
                </button>
              ))
            : (
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-sm text-gray-400">找不到，直接使用：</span>
                <button
                  onClick={() => { onChange({ text: search.trim() }); setSearch(''); setExpanded(false); }}
                  className="text-xs px-3 py-1.5 rounded-full border-2 border-gray-300 text-gray-600 font-medium active:scale-95"
                >
                  "{search.trim()}"
                </button>
              </div>
            )
          }
        </div>
      )}

      {/* Grouped stations (only when not searching) */}
      {filtered === null && (
        <div className="flex flex-col gap-3.5">
          {MRT_GROUPS.map(g => (
            <div key={g.region}>
              <p className="text-xs font-semibold text-gray-500 mb-1.5 uppercase tracking-wide">
                {g.emoji} {g.region}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {g.stations.map(s => (
                  <button
                    key={s}
                    onClick={() => select(s)}
                    className={`text-xs px-2.5 py-1.5 rounded-full border transition-all active:scale-95 ${
                      value?.text === s
                        ? 'border-orange-400 bg-orange-50 text-orange-700 font-medium'
                        : 'border-gray-200 bg-white text-gray-700 hover:border-orange-300'
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

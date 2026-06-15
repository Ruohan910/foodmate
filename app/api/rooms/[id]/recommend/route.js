import { NextResponse } from 'next/server';
import Anthropic from '@anthropic-ai/sdk';
import { getRoom, setRecommendations } from '@/lib/store';

const anthropic = new Anthropic();

const BUDGET_ORDER = ['Budget', 'Mid-range', 'Premium', 'Splurge'];
const MEAL_LABELS = {
  breakfast: 'Breakfast (早餐, typically served 7–10 am)',
  lunch:     'Lunch (午餐, typically served 11 am–2 pm)',
  dinner:    'Dinner (晚餐, typically served 6–10 pm)',
  coffee:    'Coffee & Drinks (咖啡/饮料)',
  dessert:   'Dessert (甜品)',
  supper:    'Supper / Late-night food (宵夜)',
};
const STYLE_LABELS = {
  casual:      'Casual dining (随便吃)',
  'sit-down':  'Sit-down restaurant (正餐)',
  'fast-food': 'Fast food (快餐)',
  takeaway:    'Takeaway / To-go (外带)',
};
const BUDGET_GUIDE = {
  Budget:      'under SGD 15 per person',
  'Mid-range': 'SGD 15–35 per person',
  Premium:     'SGD 35–70 per person',
  Splurge:     'SGD 70+ per person',
};

function sgTime() {
  return new Date().toLocaleString('en-SG', {
    timeZone: 'Asia/Singapore',
    weekday: 'long', hour: '2-digit', minute: '2-digit', hour12: true,
  });
}

export async function POST(request, { params }) {
  const { id } = await params;
  const room = getRoom(id);
  if (!room) return NextResponse.json({ error: 'Room not found' }, { status: 404 });

  const body = await request.json().catch(() => ({}));
  const { location, mealType, diningStyle } = body;

  const { members } = room;
  if (!members.length) return NextResponse.json({ error: 'No members in room' }, { status: 400 });

  const memberLines = members.map(m => {
    const parts = [`**${m.name}**`];
    if (m.restrictions?.length) parts.push(`avoids: ${m.restrictions.join(', ')}`);
    if (m.cuisines?.length)     parts.push(`loves: ${m.cuisines.join(', ')}`);
    parts.push(`budget: ${m.budget}`);
    return '• ' + parts.join(' | ');
  });

  const allRestrictions = [...new Set(members.flatMap(m => m.restrictions ?? []))];
  const lowestIdx = members.reduce((min, m) => {
    const i = BUDGET_ORDER.indexOf(m.budget); return i < min ? i : min;
  }, BUDGET_ORDER.length - 1);
  const groupBudget = BUDGET_ORDER[lowestIdx];
  const mealLabel   = MEAL_LABELS[mealType]    ?? null;
  const styleLabel  = STYLE_LABELS[diningStyle] ?? null;
  const locationLine = location?.text ? `${location.text} MRT Station` : null;

  const locationSection = locationLine
    ? `LOCATION: The group is at or near **${locationLine}** in Singapore.
- Recommend restaurants within 500 metres to 1 km walking distance from ${locationLine}.
- For each restaurant, state the specific street name, mall, or landmark it is in, and the approximate walking time from ${locationLine}.
- Do NOT recommend restaurants that require taking transport from ${locationLine}.`
    : `LOCATION: Not specified. Recommend well-known restaurants spread across different Singapore neighbourhoods.`;

  const prompt = `You are an expert Singapore food guide with comprehensive, up-to-date knowledge of the local dining scene.

GROUP SIZE: ${members.length} people
CURRENT TIME: ${sgTime()} (Singapore)
MEAL TYPE: ${mealLabel ?? 'Any meal'}
DINING STYLE: ${styleLabel ?? 'No strong preference'}

GROUP MEMBERS:
${memberLines.join('\n')}

${locationSection}

HARD CONSTRAINTS (non-negotiable):
1. ALL dietary restrictions must be respected: ${allRestrictions.length ? allRestrictions.join(', ') : 'None'}
2. Budget ceiling: ${BUDGET_GUIDE[groupBudget]} — set by the most budget-conscious member (${groupBudget})
3. ${mealLabel ? `ALL picks must serve ${mealLabel}. Do not suggest places that do not offer this meal.` : 'Pick places appropriate for the current time of day.'}
4. ${styleLabel ? `Atmosphere and format must match: ${styleLabel}.` : 'Vary the atmosphere.'}
5. No two picks should share the same cuisine type.
6. ${locationLine ? `All picks must be within walking distance of ${locationLine} — no MRT or taxi required.` : 'Spread picks across different Singapore areas.'}
7. Every recommendation must be a real, currently-operating restaurant.

TASK: Recommend exactly 5 restaurants that satisfy every member in the group.

OUTPUT FORMAT — return ONLY a valid JSON array, no markdown, no commentary:
[
  {
    "name": "Exact restaurant name",
    "emoji": "single relevant emoji",
    "cuisine": "Specific cuisine type",
    "priceRange": "SGD X–Y per person",
    "location": "${locationLine ? `Street/mall name · X min walk from ${location?.text} MRT` : 'Neighbourhood · nearest MRT station'}",
    "dishes": ["Signature dish 1", "Signature dish 2", "Signature dish 3"],
    "whyPerfect": "1–2 sentences on why this works for the entire group, referencing specific members' needs."
  }
]`;

  try {
    const msg = await anthropic.messages.create({
      model: 'claude-haiku-4-5-20251001',
      max_tokens: 2000,
      messages: [{ role: 'user', content: prompt }],
    });

    let text = msg.content[0].text.trim();
    let recs;
    try { recs = JSON.parse(text); }
    catch {
      const match = text.match(/\[[\s\S]*\]/);
      if (!match) throw new Error('No JSON array found');
      recs = JSON.parse(match[0]);
    }
    setRecommendations(id, recs);
    return NextResponse.json({ recommendations: recs });
  } catch (err) {
    console.error('Group recommendation error:', err);
    return NextResponse.json({ error: 'AI recommendation failed' }, { status: 500 });
  }
}

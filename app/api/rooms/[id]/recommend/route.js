import { NextResponse } from 'next/server';
import Anthropic from '@anthropic-ai/sdk';
import { getRoom, setRecommendations } from '@/lib/store';

const anthropic = new Anthropic();

const BUDGET_ORDER = ['Budget', 'Mid-range', 'Premium', 'Splurge'];

const MEAL_LABELS = {
  breakfast: 'Breakfast (早餐)',
  lunch:     'Lunch (午餐)',
  dinner:    'Dinner (晚餐)',
  coffee:    'Coffee & Tea (咖啡/下午茶)',
  dessert:   'Dessert (甜品)',
  supper:    'Supper / Late-night (宵夜)',
};

const STYLE_LABELS = {
  casual:      'Casual dining (随便吃)',
  'sit-down':  'Sit-down restaurant (正餐)',
  'fast-food': 'Fast food (快餐)',
  takeaway:    'Takeaway (外带)',
};

const BUDGET_GUIDE = {
  Budget:      'under SGD 15 per person',
  'Mid-range': 'SGD 15–35 per person',
  Premium:     'SGD 35–70 per person',
  Splurge:     'SGD 70+ per person',
};

export async function POST(request, { params }) {
  const { id } = await params;
  const room = getRoom(id);
  if (!room) return NextResponse.json({ error: 'Room not found' }, { status: 404 });

  // location / mealType / diningStyle are optional — sent by whoever triggers the request
  const body = await request.json().catch(() => ({}));
  const { location, mealType, diningStyle } = body;

  const { members } = room;
  if (members.length === 0) return NextResponse.json({ error: 'No members in room' }, { status: 400 });

  const memberLines = members.map(m => {
    const parts = [`**${m.name}**`];
    if (m.restrictions?.length) parts.push(`Avoids: ${m.restrictions.join(', ')}`);
    if (m.cuisines?.length)     parts.push(`Loves: ${m.cuisines.join(', ')}`);
    parts.push(`Budget: ${m.budget}`);
    return parts.join(' | ');
  });

  const allRestrictions = [...new Set(members.flatMap(m => m.restrictions ?? []))];
  const lowestBudgetIdx = members.reduce((min, m) => {
    const idx = BUDGET_ORDER.indexOf(m.budget);
    return idx < min ? idx : min;
  }, BUDGET_ORDER.length - 1);
  const groupBudget = BUDGET_ORDER[lowestBudgetIdx];
  const budgetGuide = BUDGET_GUIDE[groupBudget];

  const mealLabel  = MEAL_LABELS[mealType]    ?? null;
  const styleLabel = STYLE_LABELS[diningStyle] ?? null;

  const locationBlock = location
    ? `Location: The group is near **${location.area}**, Singapore (${Number(location.lat).toFixed(4)}°N, ${Number(location.lng).toFixed(4)}°E).
Prioritise restaurants within approximately 1–2 km walking distance from ${location.area}. Mention the nearest MRT station or landmark for each pick.`
    : `Location: Not provided. Recommend well-known restaurants spread across Singapore.`;

  const prompt = `You are an expert Singapore dining guide. A group of ${members.length} friends want to eat together.

${mealLabel ? `Meal type: **${mealLabel}**` : ''}${styleLabel ? `\nDining style: **${styleLabel}**` : ''}

${locationBlock}

Group members and their preferences:
${memberLines.join('\n')}

Key constraints:
- ALL dietary restrictions must be respected: ${allRestrictions.length ? allRestrictions.join(', ') : 'None'}
- Budget ceiling: ${budgetGuide} (${groupBudget})${mealLabel ? `\n- All picks must serve ${mealLabel}` : ''}${styleLabel ? `\n- Atmosphere must suit ${styleLabel}` : ''}

Recommend exactly 5 real, currently-operating Singapore restaurants that satisfy every member. Vary the cuisine types.

Return ONLY a valid JSON array — no markdown, no explanation. Each object:
{
  "name": "Restaurant Name",
  "emoji": "🍜",
  "cuisine": "Cuisine type",
  "priceRange": "SGD X–Y per person",
  "location": "Neighbourhood · e.g. 3 min walk from Tanjong Pagar MRT",
  "dishes": ["Dish 1", "Dish 2", "Dish 3"],
  "whyPerfect": "1–2 sentences on why this suits the whole group."
}`;

  try {
    const msg = await anthropic.messages.create({
      model: 'claude-haiku-4-5-20251001',
      max_tokens: 2000,
      messages: [{ role: 'user', content: prompt }],
    });

    let text = msg.content[0].text.trim();
    let recs;
    try {
      recs = JSON.parse(text);
    } catch {
      const match = text.match(/\[[\s\S]*\]/);
      if (!match) throw new Error('No JSON array found in response');
      recs = JSON.parse(match[0]);
    }

    setRecommendations(id, recs);
    return NextResponse.json({ recommendations: recs });
  } catch (err) {
    console.error('Group recommendation error:', err);
    return NextResponse.json({ error: 'AI recommendation failed' }, { status: 500 });
  }
}

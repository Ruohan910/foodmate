import { NextResponse } from 'next/server';
import Anthropic from '@anthropic-ai/sdk';

const anthropic = new Anthropic();

const MEAL_LABELS = {
  breakfast: 'Breakfast (早餐)',
  lunch:     'Lunch (午餐)',
  dinner:    'Dinner (晚餐)',
  coffee:    'Coffee & Tea (咖啡/下午茶)',
  dessert:   'Dessert (甜品)',
  supper:    'Supper / Late-night (宵夜)',
};

const STYLE_LABELS = {
  casual:     'Casual dining (随便吃)',
  'sit-down': 'Sit-down restaurant (正餐)',
  'fast-food': 'Fast food (快餐)',
  takeaway:   'Takeaway (外带)',
};

const BUDGET_GUIDE = {
  Budget:     'under SGD 15 per person',
  'Mid-range': 'SGD 15–35 per person',
  Premium:    'SGD 35–70 per person',
  Splurge:    'SGD 70+ per person',
};

export async function POST(request) {
  const body = await request.json();
  const { profile, location, mealType, diningStyle } = body;

  // Support legacy callers that pass profile at the top level
  const p = profile ?? body;
  if (!p?.name) return NextResponse.json({ error: 'Invalid profile' }, { status: 400 });

  const restrictions = p.restrictions ?? [];
  const cuisines = p.cuisines ?? [];
  const budgetGuide = BUDGET_GUIDE[p.budget] ?? 'SGD 15–35 per person';
  const mealLabel = MEAL_LABELS[mealType] ?? null;
  const styleLabel = STYLE_LABELS[diningStyle] ?? null;

  const locationBlock = location
    ? `Location: ${p.name} is currently near **${location.area}**, Singapore (${Number(location.lat).toFixed(4)}°N, ${Number(location.lng).toFixed(4)}°E).
Prioritise restaurants within approximately 1–2 km walking distance from ${location.area}. Mention the nearest MRT station or landmark for each one.`
    : `Location: Not provided. Recommend well-known restaurants spread across Singapore.`;

  const prompt = `You are an expert Singapore dining guide.

${p.name} is looking for${mealLabel ? ` **${mealLabel}**` : ' a meal'}${styleLabel ? ` with a **${styleLabel}** vibe` : ''}.

${locationBlock}

Taste profile:
- Dietary restrictions: ${restrictions.length ? restrictions.join(', ') : 'None'}
- Favourite cuisines: ${cuisines.length ? cuisines.join(', ') : 'No strong preference'}
- Budget: ${p.budget} (${budgetGuide})

Recommend exactly 5 real, currently-operating Singapore restaurants that match all of the above. Vary the cuisine types. Respect ALL dietary restrictions.${mealLabel ? ` All picks must serve ${mealLabel}.` : ''}${styleLabel ? ` Atmosphere should suit ${styleLabel}.` : ''}

Return ONLY a valid JSON array — no markdown, no explanation. Each object:
{
  "name": "Restaurant Name",
  "emoji": "🍜",
  "cuisine": "Cuisine type",
  "priceRange": "SGD X–Y per person",
  "location": "Neighbourhood · e.g. 3 min walk from Tanjong Pagar MRT",
  "dishes": ["Dish 1", "Dish 2", "Dish 3"],
  "whyPerfect": "1–2 sentences on why this suits ${p.name}'s preferences."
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
      if (!match) throw new Error('No JSON array in response');
      recs = JSON.parse(match[0]);
    }

    return NextResponse.json({ recommendations: recs });
  } catch (err) {
    console.error('Solo recommendation error:', err);
    return NextResponse.json({ error: 'AI recommendation failed' }, { status: 500 });
  }
}

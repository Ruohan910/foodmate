import { NextResponse } from 'next/server';
import Anthropic from '@anthropic-ai/sdk';

const anthropic = new Anthropic();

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

function buildLocationLine(location) {
  if (!location?.text) return null;
  return `${location.text} MRT Station`;
}

export async function POST(request) {
  const body = await request.json();
  const { profile: p = body, location, mealType, diningStyle } = body;
  if (!p?.name) return NextResponse.json({ error: 'Invalid profile' }, { status: 400 });

  const restrictions = p.restrictions ?? [];
  const cuisines     = p.cuisines ?? [];
  const budget       = p.budget ?? 'Mid-range';
  const mealLabel    = MEAL_LABELS[mealType] ?? null;
  const styleLabel   = STYLE_LABELS[diningStyle] ?? null;
  const locationLine = buildLocationLine(location);

  const locationSection = locationLine
    ? `LOCATION: The diner is at or near **${locationLine}** in Singapore.
- Recommend restaurants within 500 metres to 1 km walking distance from ${locationLine}.
- For each restaurant, state the specific street name, mall, or landmark it is in, and the approximate walking time from ${locationLine}.
- Do NOT recommend restaurants that require taking transport from ${locationLine}.`
    : `LOCATION: Not specified. Recommend well-known restaurants spread across different Singapore neighbourhoods.`;

  const prompt = `You are an expert Singapore food guide with comprehensive, up-to-date knowledge of the local dining scene.

DINER: ${p.name}
CURRENT TIME: ${sgTime()} (Singapore)
MEAL TYPE: ${mealLabel ?? 'Any meal'}
DINING STYLE: ${styleLabel ?? 'No strong preference'}
BUDGET: ${budget} (${BUDGET_GUIDE[budget] ?? 'SGD 15–35 per person'})
DIETARY RESTRICTIONS: ${restrictions.length ? restrictions.join(', ') : 'None'}
FAVOURITE CUISINES: ${cuisines.length ? cuisines.join(', ') : 'No strong preference'}

${locationSection}

TASK: Recommend exactly 5 real, currently-operating Singapore restaurants for ${p.name}.

RULES (follow strictly):
1. Every recommendation MUST be a real restaurant that exists and is currently operating.
2. NEVER suggest a restaurant that conflicts with any dietary restriction.
3. ${mealLabel ? `ALL picks must serve ${mealLabel}. Do not suggest places that do not offer this meal.` : 'Pick places appropriate for the current time of day.'}
4. ${styleLabel ? `Atmosphere and format must match: ${styleLabel}.` : 'Vary the atmosphere across the 5 picks.'}
5. No two picks should be the same cuisine type.
6. ${locationLine ? `All picks must be within walking distance of ${locationLine} — no MRT or taxi required.` : 'Spread picks across different Singapore areas.'}

OUTPUT FORMAT — return ONLY a valid JSON array, no markdown, no commentary:
[
  {
    "name": "Exact restaurant name",
    "emoji": "single relevant emoji",
    "cuisine": "Specific cuisine type",
    "priceRange": "SGD X–Y per person",
    "location": "${locationLine ? `Street/mall name · X min walk from ${location?.text} MRT` : 'Neighbourhood · nearest MRT station'}",
    "dishes": ["Signature dish 1", "Signature dish 2", "Signature dish 3"],
    "whyPerfect": "1–2 sentences on why this specifically suits ${p.name}'s preferences."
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
      if (!match) throw new Error('No JSON array in response');
      recs = JSON.parse(match[0]);
    }
    return NextResponse.json({ recommendations: recs });
  } catch (err) {
    console.error('Solo recommendation error:', err);
    return NextResponse.json({ error: 'AI recommendation failed' }, { status: 500 });
  }
}

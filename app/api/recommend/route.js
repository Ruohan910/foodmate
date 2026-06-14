import { NextResponse } from 'next/server';
import Anthropic from '@anthropic-ai/sdk';

const anthropic = new Anthropic();

export async function POST(request) {
  const profile = await request.json();
  if (!profile?.name) {
    return NextResponse.json({ error: 'Invalid profile' }, { status: 400 });
  }

  const restrictions = profile.restrictions ?? [];
  const cuisines = profile.cuisines ?? [];
  const budgetGuide = {
    Budget: 'under SGD 15 per person',
    'Mid-range': 'SGD 15–35 per person',
    Premium: 'SGD 35–70 per person',
    Splurge: 'SGD 70+ per person',
  }[profile.budget] ?? 'SGD 15–35 per person';

  const prompt = `You are a Singapore dining expert. ${profile.name} is looking for a restaurant.

Their preferences:
- Dietary restrictions: ${restrictions.length ? restrictions.join(', ') : 'None'}
- Favourite cuisines: ${cuisines.length ? cuisines.join(', ') : 'No strong preference'}
- Budget: ${profile.budget} (${budgetGuide})

Recommend exactly 5 real, well-known Singapore restaurants that match these preferences. Vary the cuisines and areas.

Return ONLY a valid JSON array — no markdown, no explanation. Each object:
{
  "name": "Restaurant Name",
  "emoji": "🍜",
  "cuisine": "Cuisine Type",
  "priceRange": "SGD X–Y per person",
  "location": "Area · nearest MRT station",
  "dishes": ["Dish 1", "Dish 2", "Dish 3"],
  "whyPerfect": "1–2 sentences on why this suits ${profile.name}."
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

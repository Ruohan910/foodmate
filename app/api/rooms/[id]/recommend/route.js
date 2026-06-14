import { NextResponse } from 'next/server';
import Anthropic from '@anthropic-ai/sdk';
import { getRoom, setRecommendations } from '@/lib/store';

const anthropic = new Anthropic();

const BUDGET_ORDER = ['Budget', 'Mid-range', 'Premium', 'Splurge'];

export async function POST(_request, { params }) {
  const { id } = await params;
  const room = getRoom(id);
  if (!room) return NextResponse.json({ error: 'Room not found' }, { status: 404 });

  const { members } = room;
  if (members.length === 0) {
    return NextResponse.json({ error: 'No members in room' }, { status: 400 });
  }

  const memberLines = members.map(m => {
    const parts = [`**${m.name}**`];
    if (m.restrictions?.length) parts.push(`Avoids: ${m.restrictions.join(', ')}`);
    if (m.cuisines?.length) parts.push(`Loves: ${m.cuisines.join(', ')}`);
    parts.push(`Budget: ${m.budget}`);
    return parts.join(' | ');
  });

  const allRestrictions = [...new Set(members.flatMap(m => m.restrictions ?? []))];
  const lowestBudgetIdx = members.reduce((min, m) => {
    const idx = BUDGET_ORDER.indexOf(m.budget);
    return idx < min ? idx : min;
  }, BUDGET_ORDER.length - 1);
  const groupBudget = BUDGET_ORDER[lowestBudgetIdx];

  const budgetGuide = {
    Budget: 'under SGD 15 per person',
    'Mid-range': 'SGD 15–35 per person',
    Premium: 'SGD 35–70 per person',
    Splurge: 'SGD 70+ per person',
  }[groupBudget];

  const prompt = `You are a Singapore dining expert. A group of ${members.length} friend(s) want to eat together.

Their profiles:
${memberLines.join('\n')}

Constraints:
- ALL dietary restrictions must be satisfied: ${allRestrictions.length ? allRestrictions.join(', ') : 'None'}
- Budget ceiling: ${budgetGuide} (${groupBudget})

Recommend exactly 5 real Singapore restaurants that work for this entire group. Prioritise variety of cuisines. Focus on popular, well-reviewed places.

Return ONLY a valid JSON array — no markdown, no explanation. Each object:
{
  "name": "Restaurant Name",
  "emoji": "🍜",
  "cuisine": "Cuisine Type",
  "priceRange": "SGD X–Y per person",
  "location": "Area · nearest MRT station",
  "dishes": ["Dish 1", "Dish 2", "Dish 3"],
  "whyPerfect": "1–2 sentences explaining why this suits the group."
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
    console.error('Recommendation error:', err);
    return NextResponse.json({ error: 'AI recommendation failed' }, { status: 500 });
  }
}

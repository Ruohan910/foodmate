import { NextResponse } from 'next/server';
import { recordVote } from '@/lib/store';

export async function POST(request, { params }) {
  const { id } = await params;
  const { restaurantIndex, userId } = await request.json();
  const room = recordVote(id, restaurantIndex, userId);
  if (!room) return NextResponse.json({ error: 'Room not found' }, { status: 404 });
  return NextResponse.json({ votes: room.votes });
}

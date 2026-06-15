import { NextResponse } from 'next/server';
import { markReady } from '@/lib/store';

export async function POST(request, { params }) {
  const { id } = await params;
  const { userId } = await request.json();
  const room = markReady(id, userId);
  if (!room) return NextResponse.json({ error: 'Room not found' }, { status: 404 });
  return NextResponse.json({ ready: room.ready });
}

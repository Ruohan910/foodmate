import { NextResponse } from 'next/server';
import { joinRoom } from '@/lib/store';

export async function POST(request, { params }) {
  const { id } = await params;
  const profile = await request.json();
  const room = joinRoom(id, profile);
  if (!room) return NextResponse.json({ error: 'Room not found' }, { status: 404 });
  return NextResponse.json(room);
}

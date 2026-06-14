import { NextResponse } from 'next/server';
import { getRoom } from '@/lib/store';

export async function GET(_request, { params }) {
  const { id } = await params;
  const room = getRoom(id);
  if (!room) return NextResponse.json({ error: 'Room not found' }, { status: 404 });
  return NextResponse.json(room);
}

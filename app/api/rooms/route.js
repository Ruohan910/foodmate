import { NextResponse } from 'next/server';
import { createRoom } from '@/lib/store';

export async function POST(request) {
  const profile = await request.json();
  if (!profile?.userId || !profile?.name) {
    return NextResponse.json({ error: 'Invalid profile' }, { status: 400 });
  }
  const room = createRoom(profile);
  return NextResponse.json(room);
}

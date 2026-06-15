const rooms = global._fmRooms ?? (global._fmRooms = new Map());

function uid(len = 6) {
  return Math.random().toString(36).substring(2, 2 + len).toUpperCase();
}

export function createRoom(creatorProfile) {
  const id = uid();
  const room = {
    id,
    createdAt: Date.now(),
    members: [{ ...creatorProfile, joinedAt: Date.now() }],
    recommendations: null,
    votes: {},
    ready: [],
  };
  rooms.set(id, room);
  return room;
}

export function getRoom(id) {
  return rooms.get(id) ?? null;
}

export function joinRoom(id, profile) {
  const room = rooms.get(id);
  if (!room) return null;
  const idx = room.members.findIndex(m => m.userId === profile.userId);
  if (idx >= 0) {
    room.members[idx] = { ...profile, joinedAt: room.members[idx].joinedAt };
  } else {
    room.members.push({ ...profile, joinedAt: Date.now() });
  }
  return room;
}

export function setRecommendations(id, recs) {
  const room = rooms.get(id);
  if (!room) return null;
  room.recommendations = recs;
  return room;
}

export function recordVote(id, restaurantIndex, userId) {
  const room = rooms.get(id);
  if (!room) return null;
  for (const k of Object.keys(room.votes)) {
    room.votes[k] = room.votes[k].filter(u => u !== userId);
  }
  if (!room.votes[restaurantIndex]) room.votes[restaurantIndex] = [];
  room.votes[restaurantIndex].push(userId);
  return room;
}

export function markReady(id, userId) {
  const room = rooms.get(id);
  if (!room) return null;
  if (!room.ready.includes(userId)) room.ready.push(userId);
  return room;
}

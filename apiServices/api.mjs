'use client'
// API services - No longer needed as we use PeerJS for all communication
// This file is kept for potential future API needs

export function createRoom() {
  // Room creation is now client-side using generateRoomId() from dataChannel.mjs
  return Promise.resolve({ data: null });
}

export function joinRoom(roomId) {
  // Room joining is now handled directly by PeerJS
  return Promise.resolve({ data: roomId });
}
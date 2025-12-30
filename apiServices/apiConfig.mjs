'use client'
// API configuration - No longer needed as we use PeerJS for all communication
// This file is kept for potential future API needs

export const BACKEND_URL = '';

export function send(method, url, data) {
  // No backend calls needed - all communication via PeerJS
  return Promise.resolve({ data: null });
}
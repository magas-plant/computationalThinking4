import type { WSContext } from 'hono/ws'
import type { Member } from './storage.js'

// Who has a board open right now. One peer per window, even if the same person is there twice:
// every window has its own color, cursor and selection.
// The name comes from the login on the server, never from the browser.
export type Viewport = { x: number; y: number; scale: number }
export type Peer = Member & {
  peerId: string
  color: string
  selectedId: string | null
  // The center of what this window shows, in canvas coordinates. Others need it to follow.
  viewport: Viewport | null
}

const COLORS = ['#e11d48', '#2563eb', '#16a34a', '#d97706', '#9333ea', '#0891b2', '#db2777', '#65a30d']

// One room per board.
const rooms = new Map<string, Map<WSContext, Peer>>()

export function broadcast(boardId: string, message: object, except?: WSContext) {
  for (const ws of rooms.get(boardId)?.keys() ?? []) {
    if (ws !== except) ws.send(JSON.stringify(message))
  }
}

// The newcomer learns who is already there; everyone else learns who came.
export function join(boardId: string, ws: WSContext, user: Member) {
  if (!rooms.has(boardId)) rooms.set(boardId, new Map())
  const room = rooms.get(boardId)!
  const others = [...room.values()]
  const color = COLORS.find(c => !others.some(peer => peer.color === c)) ?? COLORS[room.size % COLORS.length]
  const peer: Peer = { ...user, peerId: crypto.randomUUID(), color, selectedId: null, viewport: null }
  ws.send(JSON.stringify({ type: 'welcome', you: peer, peers: others }))
  broadcast(boardId, { type: 'join', peer })
  room.set(ws, peer)
}

export function leave(boardId: string, ws: WSContext) {
  const room = rooms.get(boardId)
  const peer = room?.get(ws)
  if (!room || !peer) return
  room.delete(ws)
  if (room.size === 0) rooms.delete(boardId)
  broadcast(boardId, { type: 'leave', peerId: peer.peerId })
}

export function peerOf(boardId: string, ws: WSContext) {
  return rooms.get(boardId)?.get(ws)
}

// An object someone else has selected is locked: only one person edits an object at a time.
export function isLockedByOther(boardId: string, ws: WSContext, objectId: string) {
  return [...(rooms.get(boardId) ?? [])].some(([other, peer]) => other !== ws && peer.selectedId === objectId)
}

// For the overview: which members have the board open, each person once.
export function onlineUserIds(boardId: string) {
  return [...new Set([...(rooms.get(boardId)?.values() ?? [])].map(peer => peer.id))]
}

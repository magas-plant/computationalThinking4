import type { Member } from './board'
import type { BoardObject, Rect, StyleChanges } from './canvas-object'

export type ObjectChanges = Partial<Rect> & StyleChanges & { text?: string }

// A command is a small object that describes what happened on the board.
// The same commands go over the WebSocket in both directions.
export type Command =
  | { type: 'create', object: BoardObject }
  | { type: 'update', id: string, changes: ObjectChanges }
  | { type: 'delete', id: string }

// The center of what a window shows, in canvas coordinates, and its zoom.
export type Viewport = { x: number, y: number, scale: number }

// An action shows what someone is doing right now. It goes to the others, but is never saved.
export type Action =
  | { type: 'cursor', x: number, y: number }
  | { type: 'cursor-hide' }
  | ({ type: 'viewport' } & Viewport)
  | { type: 'select', id: string | null }

// One open window on the board. The same person in two windows is two peers.
export interface Peer extends Member {
  peerId: string
  color: string
  selectedId: string | null
  viewport: Viewport | null
}

// Everything the server sends: the commands and actions of the others ("from" says whose),
// and who is there, who comes and who goes.
export type ServerMessage =
  | Command
  | (Action & { from: string })
  | { type: 'welcome', you: Peer, peers: Peer[] }
  | { type: 'join', peer: Peer }
  | { type: 'leave', peerId: string }

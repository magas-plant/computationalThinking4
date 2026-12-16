import type { Context } from 'hono'
import type { WSContext } from 'hono/ws'
import type { Env } from './middleware.js'
import { broadcast, isLockedByOther, join, leave, peerOf } from './presence.js'
import { type BoardObject, deleteObject, findBoardIdOfObject, insertObject, updateObject } from './storage.js'

// Live changes to the objects of a board, over a WebSocket.
// A command is a small JSON object that describes what happened, always with a "type".
type Command =
  | { type: 'create', object: BoardObject }
  | { type: 'update', id: string, changes: Record<string, unknown> }
  | { type: 'delete', id: string }

// An action shows what someone is doing right now. It goes to the others, but is never saved.
type Action =
  | { type: 'cursor', x: number, y: number }
  | { type: 'cursor-hide' }
  | { type: 'viewport', x: number, y: number, scale: number }
  | { type: 'select', id: string | null }

// Only these fields may be changed. Everything else in an update is ignored,
// otherwise an update with "board_id" would move the object onto another board.
const EDITABLE = ['x', 'y', 'width', 'height', 'text', 'fontSize', 'bold', 'color']

// Dragging sends a command for every move. The others get each one right away,
// but the database only gets the collected changes once nothing changed for SAVE_DELAY.
const SAVE_DELAY = 300
const pendingSaves = new Map<string, { changes: Record<string, unknown>; timer: ReturnType<typeof setTimeout> }>()

// An object id comes from the browser: only touch objects that really lie on this board.
async function isOnBoard(objectId: string, boardId: string) {
  return (await findBoardIdOfObject(objectId)) === boardId
}

function scheduleSave(boardId: string, id: string, changes: Record<string, unknown>) {
  const pending = pendingSaves.get(id)
  clearTimeout(pending?.timer)
  const merged = { ...pending?.changes, ...changes }
  const timer = setTimeout(async () => {
    pendingSaves.delete(id)
    if (await isOnBoard(id, boardId)) await updateObject(id, merged)
  }, SAVE_DELAY)
  pendingSaves.set(id, { changes: merged, timer })
}

async function save(boardId: string, command: Command) {
  if (command.type === 'create') {
    await insertObject(boardId, command.object)
  }
  else if (command.type === 'update') {
    scheduleSave(boardId, command.id, command.changes)
  }
  else {
    clearTimeout(pendingSaves.get(command.id)?.timer)
    pendingSaves.delete(command.id)
    if (await isOnBoard(command.id, boardId)) await deleteObject(command.id)
  }
}

const isNumber = (value: unknown) => typeof value === 'number' && Number.isFinite(value)

// Turns a message into a command or an action, or undefined if it is not one we know.
function parse(data: unknown): Command | Action | undefined {
  let message
  try {
    message = JSON.parse(String(data))
  }
  catch {
    return undefined
  }
  if (message?.type === 'create' && typeof message.object?.id === 'string') return { type: 'create', object: message.object }
  if (message?.type === 'delete' && typeof message.id === 'string') return { type: 'delete', id: message.id }
  if (message?.type === 'update' && typeof message.id === 'string' && typeof message.changes === 'object') {
    const changes = Object.fromEntries(Object.entries(message.changes ?? {}).filter(([key]) => EDITABLE.includes(key)))
    return { type: 'update', id: message.id, changes }
  }
  if (message?.type === 'cursor' && isNumber(message.x) && isNumber(message.y)) return { type: 'cursor', x: message.x, y: message.y }
  if (message?.type === 'cursor-hide') return { type: 'cursor-hide' }
  if (message?.type === 'viewport' && isNumber(message.x) && isNumber(message.y) && isNumber(message.scale)) {
    return { type: 'viewport', x: message.x, y: message.y, scale: message.scale }
  }
  if (message?.type === 'select' && (typeof message.id === 'string' || message.id === null)) return { type: 'select', id: message.id }
  return undefined
}

// The handlers for one connection. The middleware has already checked the handshake:
// whoever gets here is logged in and a member of the board.
export function live(c: Context<Env>) {
  const boardId = c.req.param('id')!
  const user = c.get('user')
  return {
    onOpen(_event: Event, ws: WSContext) {
      join(boardId, ws, user)
    },
    async onMessage(event: MessageEvent, ws: WSContext) {
      const message = parse(event.data)
      const peer = peerOf(boardId, ws)
      if (!message || !peer) return
      if (message.type === 'create' || message.type === 'update' || message.type === 'delete') {
        // Someone else has this object selected: it is locked, the change is dropped.
        if (message.type !== 'create' && isLockedByOther(boardId, ws, message.id)) return
        // Right away to everyone else in the room; the sender already applied it.
        broadcast(boardId, message, ws)
        await save(boardId, message).catch(error => console.error('Saving a command failed:', error))
        return
      }
      if (message.type === 'select') {
        if (message.id && isLockedByOther(boardId, ws, message.id)) return
        peer.selectedId = message.id
      }
      if (message.type === 'viewport') peer.viewport = { x: message.x, y: message.y, scale: message.scale }
      // "from" says whose cursor, view or selection it is.
      broadcast(boardId, { ...message, from: peer.peerId }, ws)
    },
    onClose(_event: CloseEvent, ws: WSContext) {
      leave(boardId, ws)
    },
  }
}

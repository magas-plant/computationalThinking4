import type { Action, Command, ServerMessage } from '~/types/command'

// The open WebSocket of the board that is open right now; there is only ever one.
let socket: WebSocket | null = null

// The only place in the frontend that knows the WebSocket.
// The browser sends the login cookies along with the handshake, so the backend knows who connects.
export function useLive() {
  const { apiBase } = useRuntimeConfig().public

  // onMessage gets everything the server sends: the commands and actions of the others, and who is there.
  function connect(boardId: string, onMessage: (message: ServerMessage) => void) {
    disconnect()
    socket = new WebSocket(`${apiBase.replace(/^http/, 'ws')}/boards/${boardId}/live`)
    socket.onmessage = event => onMessage(JSON.parse(event.data))
  }

  // Messages from before the connection is open are sent as soon as it is.
  function send(command: Command | Action) {
    if (!socket) return
    const message = JSON.stringify(command)
    if (socket.readyState === WebSocket.OPEN) socket.send(message)
    else socket.addEventListener('open', () => socket?.send(message), { once: true })
  }

  function disconnect() {
    socket?.close()
    socket = null
  }

  return { connect, send, disconnect }
}

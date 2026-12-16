import type { Peer, ServerMessage } from '~/types/command'

// Who else has this board open, where their cursors are and whom I follow.
// Nothing here is saved: it only lives as long as the windows are open.
export function usePresence() {
  const live = useLive()
  const me = useState<Peer | null>('presence-me', () => null)
  const peers = useState<Peer[]>('presence-peers', () => [])
  const cursors = useState<Record<string, { x: number, y: number }>>('presence-cursors', () => ({}))
  const following = useState<string | null>('presence-following', () => null)

  function changePeer(peerId: string, changes: Partial<Peer>) {
    peers.value = peers.value.map(peer => (peer.peerId === peerId ? { ...peer, ...changes } : peer))
  }

  // Everything the server sends that is not a command about objects.
  function receive(message: Exclude<ServerMessage, { type: 'create' | 'update' | 'delete' }>) {
    if (message.type === 'welcome') {
      reset()
      me.value = message.you
      peers.value = message.peers
    }
    else if (message.type === 'join') {
      peers.value = [...peers.value, message.peer]
    }
    else if (message.type === 'leave') {
      peers.value = peers.value.filter(peer => peer.peerId !== message.peerId)
      const { [message.peerId]: _gone, ...rest } = cursors.value
      cursors.value = rest
      if (following.value === message.peerId) following.value = null
    }
    else if (message.type === 'cursor') {
      cursors.value = { ...cursors.value, [message.from]: { x: message.x, y: message.y } }
    }
    else if (message.type === 'cursor-hide') {
      const { [message.from]: _hidden, ...rest } = cursors.value
      cursors.value = rest
    }
    else if (message.type === 'viewport') {
      changePeer(message.from, { viewport: { x: message.x, y: message.y, scale: message.scale } })
    }
    else {
      changePeer(message.from, { selectedId: message.id })
    }
  }

  function reset() {
    me.value = null
    peers.value = []
    cursors.value = {}
    following.value = null
  }

  // Someone else has this object selected: then it is locked for me.
  function lockedBy(objectId: string) {
    return peers.value.find(peer => peer.selectedId === objectId)
  }

  // The view of the peer I follow, or null.
  const followedViewport = computed(() => peers.value.find(peer => peer.peerId === following.value)?.viewport ?? null)

  return {
    me: readonly(me),
    peers: readonly(peers),
    cursors: readonly(cursors),
    following: readonly(following),
    followedViewport,
    receive,
    reset,
    lockedBy,
    follow: (peerId: string | null) => (following.value = peerId),
    moveCursor: (x: number, y: number) => live.send({ type: 'cursor', x, y }),
    hideCursor: () => live.send({ type: 'cursor-hide' }),
    select: (id: string | null) => live.send({ type: 'select', id }),
    showViewport: (x: number, y: number, scale: number) => live.send({ type: 'viewport', x, y, scale }),
  }
}

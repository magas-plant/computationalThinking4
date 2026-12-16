<script setup lang="ts">
import type { Peer } from '~/types/command'

// Who is on the board right now, top right. Every window is one avatar in its own color.
// A click on someone follows them; a second click, or scrolling yourself, stops following.
const { me, peers, following, follow } = usePresence()

function ring(peer: Peer) {
  const width = following.value === peer.peerId ? 4 : 2
  return { boxShadow: `0 0 0 2px white, 0 0 0 ${2 + width}px ${peer.color}` }
}
</script>

<template>
  <div class="fixed right-6 top-6 flex items-center gap-3">
    <span v-if="following" class="rounded-lg bg-white px-2 py-1 text-xs shadow">
      Du folgst {{ peers.find(peer => peer.peerId === following)?.name }}
    </span>
    <button
      v-for="peer in peers"
      :key="peer.peerId"
      type="button"
      :title="`${peer.name} folgen`"
      class="size-8 shrink-0 cursor-pointer overflow-hidden rounded-full bg-muted text-sm"
      :style="ring(peer)"
      @click="follow(following === peer.peerId ? null : peer.peerId)"
    >
      <img v-if="peer.avatarUrl" referrerpolicy="no-referrer" :src="peer.avatarUrl" :alt="peer.name" class="size-full">
      <span v-else>{{ peer.name[0] }}</span>
    </button>
    <span v-if="me" title="Du" class="size-8 shrink-0 overflow-hidden rounded-full bg-muted text-center text-sm leading-8" :style="ring(me)">
      <img v-if="me.avatarUrl" referrerpolicy="no-referrer" :src="me.avatarUrl" alt="Du" class="size-full">
      <span v-else>{{ me.name[0] }}</span>
    </span>
  </div>
</template>

<script setup lang="ts">
// What the others are doing, drawn on the canvas: their selection frames and their cursors.
// Lives inside the canvas, so everything is in canvas coordinates.
// Frame lines and cursors divide by the zoom, so they keep the same size on screen.
const props = defineProps<{ scale: number }>()
const { objects } = useBoard()
const { peers, cursors } = usePresence()

const selections = computed(() => peers.value.flatMap((peer) => {
  const object = objects.value.find(object => object.id === peer.selectedId)
  return object ? [{ peer, object }] : []
}))

const cursorList = computed(() => peers.value.flatMap(peer => (cursors.value[peer.peerId] ? [{ peer, ...cursors.value[peer.peerId]! }] : [])))
</script>

<template>
  <div class="pointer-events-none">
    <div
      v-for="{ peer, object } in selections"
      :key="peer.peerId"
      class="absolute"
      :style="{
        left: `${object.x}px`,
        top: `${object.y}px`,
        width: `${object.width}px`,
        height: `${object.height}px`,
        outline: `${2 / props.scale}px solid ${peer.color}`,
      }"
    >
      <span
        class="absolute bottom-full left-0 origin-bottom-left whitespace-nowrap rounded px-1.5 py-0.5 text-xs text-white"
        :style="{ background: peer.color, transform: `scale(${1 / props.scale})` }"
      >{{ peer.name }}</span>
    </div>

    <div
      v-for="cursor in cursorList"
      :key="cursor.peer.peerId"
      class="absolute origin-top-left"
      :style="{ left: `${cursor.x}px`, top: `${cursor.y}px`, transform: `scale(${1 / props.scale})` }"
    >
      <svg width="18" height="18" viewBox="0 0 18 18">
        <path d="M1 1 L1 15 L5 11 L8 17 L10.5 16 L7.5 10 L13 10 Z" :fill="cursor.peer.color" stroke="white" stroke-width="1.5" />
      </svg>
      <span class="ml-3 whitespace-nowrap rounded px-1.5 py-0.5 text-xs text-white" :style="{ background: cursor.peer.color }">
        {{ cursor.peer.name }}
      </span>
    </div>
  </div>
</template>

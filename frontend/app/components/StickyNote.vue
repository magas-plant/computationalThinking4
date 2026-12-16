<script setup lang="ts">
import type { CanvasObjectEmits, StickyNoteObject } from '~/types/canvas-object'
import { ContextMenuContent, ContextMenuItem, ContextMenuPortal, ContextMenuRoot, ContextMenuTrigger } from 'reka-ui'

const props = defineProps<{ object: StickyNoteObject; selected: boolean; editing: boolean }>()
const emit = defineEmits<CanvasObjectEmits & { summarize: [] }>()

// A sticky note only grows downwards when its text needs more room.
function onOverflow(height: number) {
  const { x, y, width } = props.object
  emit('resize', { x, y, width, height })
}
</script>

<template>
  <ContextMenuRoot>
    <!-- While editing, a right click opens the browser's own menu, e.g. to paste -->
    <ContextMenuTrigger as-child :disabled="editing">
      <CanvasObjectFrame
        :object="object"
        :selected="selected"
        :editing="editing"
        :class="STICKY_NOTE_COLORS[object.color]"
        class="shadow-md"
        @grab="(event, mode) => emit('grab', event, mode)"
        @edit="emit('edit')"
      >
        <EditableText
          :text="object.text"
          :editing="editing"
          :font-size="object.fontSize"
          :bold="object.bold"
          class="p-4"
          @text="text => emit('text', text)"
          @edit-end="emit('editEnd')"
          @overflow="onOverflow"
        />
      </CanvasObjectFrame>
    </ContextMenuTrigger>
    <ContextMenuPortal>
      <ContextMenuContent class="z-20 min-w-40 rounded-xl border bg-white p-1 shadow-lg">
        <ContextMenuItem
          :disabled="!object.text.trim()"
          class="cursor-pointer rounded-lg px-3 py-2 text-sm outline-none data-[disabled]:pointer-events-none data-[disabled]:opacity-50 data-[highlighted]:bg-muted"
          @select="emit('summarize')"
        >
          Zusammenfassen
        </ContextMenuItem>
      </ContextMenuContent>
    </ContextMenuPortal>
  </ContextMenuRoot>
</template>

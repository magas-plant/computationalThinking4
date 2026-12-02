<script setup lang="ts">
import type { Board } from '~/types/board'
import { Pencil as PencilIcon, Plus as PlusIcon, Trash2 as TrashIcon, UserPlus as UserPlusIcon } from '@lucide/vue'

// Overview of my boards: open, create, share, rename and delete them.
const { user, load: loadUser } = useAuth()
const { boards, load, addBoard, addMember, renameBoard, removeBoard } = useBoards()
await loadUser()
if (user.value) await load()

async function onAdd() {
  const name = window.prompt('Wie soll das Board heißen?', 'Neues Board')
  if (name) await navigateTo(`/boards/${await addBoard(name)}`)
}

async function onAddMember(board: Board) {
  const email = window.prompt(`Mit wem möchtest du „${board.name}“ teilen? (E-Mail)`)?.trim()
  if (email && !(await addMember(board.id, email))) window.alert(`${email} hat sich hier noch nie angemeldet.`)
}

function onRename(board: Board) {
  const name = window.prompt('Neuer Name', board.name)
  if (name && name !== board.name) renameBoard(board.id, name)
}

// Deleting a board also deletes every object on it, so ask first.
function onRemove(board: Board) {
  if (window.confirm(`„${board.name}“ und alles darauf löschen?`)) removeBoard(board.id)
}
</script>

<template>
  <main class="mx-auto max-w-5xl p-8">
    <div class="mb-8 flex flex-wrap items-center gap-4">
      <h1 class="mr-auto text-2xl font-semibold">
        Boards
      </h1>
      <LoginStatus />
      <Button v-if="user" @click="onAdd">
        <PlusIcon />
        Neues Board
      </Button>
    </div>

    <p v-if="user && !boards.length" class="text-muted-foreground">
      Noch keine Boards – leg das erste an.
    </p>

    <ul v-if="user" class="flex flex-col gap-3">
      <li
        v-for="board in boards"
        :key="board.id"
        class="group relative rounded-xl border bg-white shadow-sm transition-shadow hover:shadow-md"
      >
        <NuxtLink :to="`/boards/${board.id}`" class="flex items-center gap-4 py-4 pl-5 pr-32">
          <span class="truncate font-medium">{{ board.name }}</span>
          <span class="hidden shrink-0 text-sm text-muted-foreground sm:inline">{{ new Date(board.createdAt).toLocaleDateString('de-DE') }}</span>
          <span class="ml-auto flex shrink-0 -space-x-2">
            <UserAvatar v-for="member in board.members" :key="member.id" :name="member.name" :avatar-url="member.avatarUrl" class="ring-2 ring-white" />
          </span>
        </NuxtLink>
        <div class="absolute right-3 top-1/2 flex -translate-y-1/2 opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
          <Button variant="ghost" size="icon-sm" aria-label="Add member" @click="onAddMember(board)">
            <UserPlusIcon />
          </Button>
          <Button variant="ghost" size="icon-sm" aria-label="Rename board" @click="onRename(board)">
            <PencilIcon />
          </Button>
          <Button variant="ghost" size="icon-sm" aria-label="Delete board" @click="onRemove(board)">
            <TrashIcon />
          </Button>
        </div>
      </li>
    </ul>
  </main>
</template>

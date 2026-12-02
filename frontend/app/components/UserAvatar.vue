<script setup lang="ts">
defineProps<{ name: string; avatarUrl?: string }>()
</script>

<template>
  <!-- Google refuses to deliver some avatars when it sees which page asks for them. -->
  <img
    v-if="avatarUrl"
    :src="avatarUrl"
    :alt="name"
    :title="name"
    referrerpolicy="no-referrer"
    class="size-8 shrink-0 rounded-full object-cover"
  >
  <!-- Without a picture: the first letter of the name. -->
  <span
    v-else
    :title="name"
    class="flex size-8 shrink-0 items-center justify-center rounded-full bg-red-500 text-sm font-medium text-white"
  >
    {{ name.charAt(0).toUpperCase() }}
  </span>
</template>

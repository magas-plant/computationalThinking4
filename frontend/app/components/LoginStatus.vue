<script setup lang="ts">
import { LogIn as LogInIcon, LogOut as LogOutIcon } from '@lucide/vue'

const { user, loginUrl, logout } = useAuth()
</script>

<template>
  <div v-if="user" class="flex min-w-0 items-center gap-2">
    <UserAvatar :name="user.name" :avatar-url="user.avatarUrl" />
    <span class="truncate text-sm font-medium">{{ user.name }}</span>
    <Button variant="ghost" size="icon" aria-label="Logout" title="Logout" @click="logout">
      <LogOutIcon />
    </Button>
  </div>
  <Button v-else as-child variant="outline">
    <a :href="loginUrl">
      <LogInIcon />
      Mit Google anmelden
    </a>
  </Button>
</template>

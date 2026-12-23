<script setup lang="ts">
import { CourierInbox } from '@trycourier/courier-vue';
</script>

<template>
  <div class="home">
    <header>
      <h1>Courier Vue</h1>
      <p>
        The inbox for the user in your <code>.env</code>.
        <router-link to="/examples">Browse all examples →</router-link>
      </p>
    </header>
    <CourierInbox height="70vh" />
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted } from 'vue';
import { useRoute } from 'vue-router';
import { useCourier } from '@trycourier/courier-vue';
import { examples, sourceUrl } from './catalog';
import { missingEnv, signInProps } from './courier';

// Wraps every page: signs in, shows a notice while .env is incomplete, then the demo's header.
const { shared } = useCourier();
const route = useRoute();
const example = computed(() => examples.find(e => e.path === route.path));

// Sign in once for every page. Components that mount first pick up the session
// as soon as it starts.
onMounted(() => {
  if (signInProps) shared.signIn(signInProps);
});
</script>

<template>
  <div v-if="missingEnv.length" class="setup-notice" role="status">
    <strong>Not signed in.</strong> Add
    <template v-for="(name, i) in missingEnv" :key="name">
      <template v-if="i > 0"> and </template><code>{{ name }}</code>
    </template>
    to <code>examples/web-js/.env</code> and restart the dev server. Until then, the components
    render without any messages.
  </div>
  <header v-if="example" class="page-header">
    <nav>
      <router-link to="/examples">← All examples</router-link>
      <a :href="sourceUrl(example.file)" target="_blank" rel="noreferrer">View source</a>
    </nav>
    <h1>{{ example.title }}</h1>
    <p>{{ example.description }}</p>
  </header>
  <main :class="{ demo: example }">
    <router-view />
  </main>
</template>

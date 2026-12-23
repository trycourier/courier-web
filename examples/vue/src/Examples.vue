<script setup lang="ts">
import { catalog } from './catalog';
</script>

<template>
  <div class="catalog">
    <header>
      <h1>Courier Vue examples</h1>
      <p>
        Inbox, popup menu, toast, and preferences demos built with
        <code>@trycourier/courier-vue</code>. Each page links to its source.
      </p>
    </header>

    <section v-for="section in catalog" :key="section.title">
      <h2>{{ section.title }}</h2>
      <div class="cards">
        <router-link v-for="example in section.examples" :key="example.path" :to="example.path" class="card">
          <strong>{{ example.title }}</strong>
          <span>{{ example.description }}</span>
        </router-link>
      </div>
    </section>
  </div>
</template>

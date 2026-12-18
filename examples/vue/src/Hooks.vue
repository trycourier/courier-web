<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { defaultFeeds, useCourier, type CourierUserPreferencesTopic } from '@trycourier/courier-vue';

// Your own UI on top of Courier's data: no inbox or preferences component.
const { auth, inbox, preferences } = useCourier();
const topics = ref<CourierUserPreferencesTopic[]>([]);
const preferencesError = ref<string>();

// Wait for sign-in, then load once per signed-in user.
watch(
  () => auth.value.userId,
  userId => {
    if (!userId) return;

    inbox.value.registerFeeds(defaultFeeds());
    inbox.value.listenForUpdates().then(() => inbox.value.load());

    preferences
      .getUserPreferences()
      .then(result => (topics.value = result.items))
      .catch((error: Error) => (preferencesError.value = error.message));
  },
  { immediate: true },
);

const messages = computed(() => inbox.value.feeds['all_messages']);

// A topic the user hasn't changed reports UNKNOWN. Show its default instead, the
// same way the preferences component does.
const statusLabels: Record<string, string> = { OPTED_IN: 'on', OPTED_OUT: 'off', REQUIRED: 'required' };
const statusLabel = (topic: CourierUserPreferencesTopic) =>
  statusLabels[topic.status === 'UNKNOWN' ? topic.defaultStatus : topic.status] ?? 'not set';
</script>

<template>
  <div :style="{ display: 'grid', gap: '24px', maxWidth: '560px', fontSize: '14px' }">
    <section>
      <h2 :style="{ fontSize: '16px' }">Messages · {{ inbox.totalUnreadCount ?? 0 }} unread</h2>
      <p v-if="inbox.error" :style="{ color: '#dc2626' }">{{ inbox.error.message }}</p>
      <ul :style="{ margin: 0, padding: 0, listStyle: 'none' }">
        <li
          v-for="message in messages?.messages ?? []"
          :key="message.messageId"
          :style="{ padding: '10px 0', borderBottom: '1px solid rgb(127 127 127 / 0.15)', fontWeight: message.read ? 400 : 600 }"
        >
          {{ message.title }}
          <button v-if="!message.read" type="button" :style="{ marginLeft: '12px' }" @click="inbox.readMessage(message)">
            Mark read
          </button>
        </li>
      </ul>
      <button
        v-if="messages?.canPaginate"
        type="button"
        :style="{ marginTop: '12px' }"
        @click="inbox.fetchNextPageOfMessages({ datasetId: 'all_messages' })"
      >
        Load more
      </button>
    </section>

    <section>
      <h2 :style="{ fontSize: '16px' }">Preferences</h2>
      <p v-if="preferencesError" :style="{ color: '#dc2626' }">{{ preferencesError }}</p>
      <ul :style="{ margin: 0, paddingLeft: '18px' }">
        <li v-for="topic in topics" :key="topic.topicId">
          {{ topic.topicName }}: {{ statusLabel(topic) }}
        </li>
      </ul>
    </section>
  </div>
</template>

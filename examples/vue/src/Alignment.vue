<script setup lang="ts">
import { CourierInboxPopupMenu } from '@trycourier/courier-vue';
</script>

<template>
  <div :style="{ display: 'flex', justifyContent: 'center', padding: '24px 0 480px' }">
    <!-- popup-alignment: top-, center-, or bottom- followed by left, center, or right.
         top and right offset the popup from its button. -->
    <CourierInboxPopupMenu
      popup-alignment="top-right"
      popup-width="340px"
      popup-height="400px"
      top="44px"
      right="44px"
    />
  </div>
</template>

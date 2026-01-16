<template>
  <div class="app-container">
    <AbacusCanvas />
  </div>
</template>

<script setup lang="ts">
import AbacusCanvas from './components/AbacusCanvas.vue'
</script>

<style scoped>
.app-container {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-start;
  padding-top: 4px;
}
</style>

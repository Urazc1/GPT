<script setup lang="ts">
const props = defineProps<{
  sprite: string;
  label: string;
  rect: [number, number, number, number];
  on?: boolean;
}>();
const images = import.meta.glob<string>("./assets/tt/*.png", {
  eager: true,
  query: "?url",
  import: "default",
});
</script>
<template>
  <button
    type="button"
    class="tt-key"
    :aria-label="label"
    :title="label"
    :aria-pressed="props.on"
    :style="{
      left: rect[0] + 'px',
      top: rect[1] + 'px',
      width: rect[2] + 'px',
      height: rect[3] + 'px',
      backgroundImage: 'url(' + images['./assets/tt/' + sprite + '.png'] + ')',
    }"
  ></button>
</template>
<style scoped>
.tt-key {
  position: absolute;
  padding: 0;
  background-size: 400% 100%;
  background-repeat: no-repeat;
}
.tt-key:hover {
  background-position: 33.3333% 0;
}
.tt-key[aria-pressed="true"],
.tt-key:active {
  background-position: 66.6667% 0;
}
.tt-key:disabled {
  background-position: 100% 0;
  opacity: 1;
}
.tt-key:focus-visible {
  outline: 1px dotted white;
}
</style>

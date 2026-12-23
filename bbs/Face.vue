<script setup lang="ts">
defineProps<{n:number}>()
</script>
<template><svg class="face" width="22" height="22" viewBox="0 0 24 24">
<circle cx="12" cy="12" r="10.7" stroke="#bd7c0e" fill="url(#gold)"/>
<ellipse cx="10" cy="5" rx="5" ry="2" fill="white" opacity=".65"/>
<g fill="#582a0a" stroke="#582a0a" stroke-width="1.5" stroke-linecap="round">
<path v-if="[1,2,6,10].includes(n)" d="M5 11l3-3 2 3m4 0 2-3 3 3" fill="none"/>
<path v-else-if="n===5" d="M4 8h16l-2 4h-4l-2-3-2 3H6Z"/>
<path v-else-if="n===7" fill="#eb3950" stroke="none" d="M8 13L4 9q0-4 4-2 4-2 4 2Zm8 0-4-4q0-4 4-2 4-2 4 2Z"/>
<path v-else d="M8 9v2m8-2v2" stroke-width="2.5"/>
<path v-if="n===1||n===10" fill="white" d="M5 13q7 2 14 0-7 13-14 0Z"/>
<ellipse v-else-if="n===3" cx="12" cy="16" rx="2" ry="3"/>
<path v-else-if="[4,8,9,11].includes(n)" fill="none" d="M8 18q4-5 8 0"/>
<path v-else fill="none" d="M7 14q5 7 10 0"/>
<path v-if="n===6" fill="#f35c66" d="M10 17v2q2 4 4 0v-2"/>
<path v-if="n===9" d="M5 6l5 2m4 0 5-2"/>
</g>
<path v-if="n===8||n===11" d="M6 12q-6 9 1 8t-1-8" fill="#6cd6ff" stroke="#329fdd"/>
<path v-if="n===11" d="M18 12q-6 9 1 8t-1-8" fill="#6cd6ff" stroke="#329fdd"/>
<path v-if="n===2||n===7" d="M4 14h3m10 0h3" stroke="#ff8481" stroke-width="3"/>
<path v-if="n===4" d="M19 1q-6 10 0 9t0-9" stroke="#439eee" fill="#a7eeff"/>
</svg></template>

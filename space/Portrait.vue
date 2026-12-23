<script setup>
import Avatar from './Avatar.vue'
defineProps({p:Object})
</script>
<template><img class="avatar" v-if="p?.portrait" :src="p.portrait" :alt="p.name"><Avatar v-else :n="p?.avatar||0"/></template>

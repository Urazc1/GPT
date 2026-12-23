<script setup lang="ts">
defineProps<{n:number,medal?:boolean}>()
</script>
<template>
<svg v-if="medal" width="23" height="25" viewBox="0 0 24 27" class="medal">
<title>{{['宽街元老','优秀版主','热心会员','摄影达人','新人报到','原创音乐'][n]}}</title>
<path d="M3 1h18l-6 13H9Z" :fill="['#e23a23','#6154ad','#198c45','#128fd3','#1c91bd','#db519a'][n]" stroke="#456682"/><path d="M7 1l5 10 5-10" fill="none" stroke="#fff" stroke-width="2"/>
<circle cx="12" cy="17" r="9" stroke="#bb7920" fill="url(#gold)"/><circle cx="12" cy="17" r="7" fill="none" stroke="#fff8a0"/>
<path d="M12 10l2 5 5 .2-4 3 1 5-4-3-4 3 1-5-4-3 5-.2Z" fill="#fffbc5" stroke="#ca8523"/>
</svg>
<svg v-else width="44" height="42" viewBox="0 0 48 44" stroke-linejoin="round" stroke="#375f87" stroke-width="1.3">
<ellipse cx="24" cy="39" rx="19" ry="3" fill="#5680a0" opacity=".2" stroke="none"/>
<g v-if="n===0">
<path fill="url(#mint)" d="M16 28a14 11 0 1 1 20 7l3 6-10-4q-10 0-13-9Z"/>
<path fill="url(#blue)" d="M10 27C-4 17 5 4 21 4c22 0 25 26-1 26L6 36Z"/>
<path stroke="white" stroke-width="2.5" d="M10 13h20M10 18h15M10 23h10"/></g>
<g v-if="n===1"><path d="M6 11h9l3-5h12l3 5h9v24H6Z" fill="url(#silver)"/><path d="M6 18h36v14H6Z" fill="#365170"/><circle cx="25" cy="24" r="13" fill="url(#silver)"/><circle cx="25" cy="24" r="9" fill="url(#blue)" stroke="#163958" stroke-width="3"/><circle cx="22" cy="21" r="3" fill="white"/><path stroke="#f60" stroke-width="3" d="M9 14h5"/></g>
<g v-if="n===2"><circle cx="18" cy="22" r="16" fill="url(#silver)"/><circle cx="18" cy="22" r="5" fill="white"/><path stroke="#fff" stroke-width="5" d="M7 14l5 4m12 9 5 4"/><path fill="url(#blue)" d="M21 10l21-6v25c0 8-14 9-14 2 0-4 5-6 10-6V13l-13 4v18c0 7-14 8-14 2 0-4 4-6 10-6Z"/></g>
<g v-if="n===3"><path fill="url(#silver)" d="M19 29h10l2 8h6v3H11v-3h6Z"/><rect x="4" y="4" width="40" height="29" rx="3" fill="url(#silver)"/><path fill="url(#blue)" d="M8 8h32v20H8Z"/><path fill="white" opacity=".45" stroke="none" d="M9 9h29L9 21Z"/></g>
<g v-if="n===4"><path fill="none" d="M22 18Q15 6 28 6t12-5"/><path fill="url(#silver)" d="M13 13h22c10 1 14 31 3 25l-9-9H19l-9 9C-1 44 3 14 13 13Z"/><path stroke-width="4" d="M9 22h12m-6-6v12"/><circle fill="red" cx="36" cy="20" r="3"/><circle fill="#83cc25" cx="29" cy="25" r="3"/></g>
<g v-if="n===5"><path d="M12 23l4 16h7l-4-16" fill="url(#blue)"/><path d="M6 15h10L36 5v30L16 25H6Z" fill="url(#gold)"/><ellipse cx="36" cy="20" rx="6" ry="15" fill="url(#silver)"/><ellipse cx="37" cy="20" rx="3" ry="10" fill="#425574"/><rect x="4" y="14" width="11" height="13" rx="3" fill="url(#blue)"/></g>
</svg></template>

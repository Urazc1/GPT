<script setup lang="ts">
import {computed} from 'vue'
const p=defineProps<{n:number}>()
const sky=computed(()=>['#4096d6','#d26d57','#29376c','#98b5c5'][p.n%4])
</script>
<template>
<svg viewBox="0 0 96 96" class="avatar">
<rect width="96" height="96" :fill="sky"/><rect width="96" height="94" fill="url(#mist)"/>
<circle :cx="n%2?25:70" cy="27" :r="n%2?15:10" fill="#fffacb"/>
<g v-if="n%4===2" fill="white"><circle v-for="i in 24" :cx="(i*47)%96" :cy="(i*i*7)%54" r=".7"/></g>
<path fill="#305874" opacity=".64" d="M0 59l19-23 16 15 14-8 21 14 26-20v59H0Z"/>
<g v-if="n<4"><path fill="#17456a" d="M0 70h8V44h12v26h4V51h8v15h7V36h14v35h11V57h11v12h9V49h12v47H0Z"/>
<path stroke="#ffe087" stroke-dasharray="3 2" stroke-width="2" d="M41 42h11m-11 6h11M10 50h9m-9 6h9m68 0h9"/>
<path fill="#172739" d="M0 80l96-8v24H0Z"/><path stroke="#172739" fill="none" d="M0 12Q57 33 96 23M0 19Q44 48 96 25M77 15v67m2-65v65M70 19h17"/></g>
<g v-else-if="n<8"><path fill="#b5dfea" d="M0 62h96v34H0Z"/><path stroke="white" d="M12 70h35m-23 5h18m1 9h46m-78 2h11"/><path fill="#173847" d="M48 71h27l-6 5H54Zm13-2V43L49 69Zm2-2h10L63 48Z"/></g>
<g v-else><path fill="#153e47" d="M0 71Q45 51 96 64v32H0Z"/><path v-for="i in 7" :transform="'translate('+(i*16-17)+' '+(i*i%7*4)+')'" d="M0 60l10-35 10 35h-4l7 11H-3l7-11Z" fill="#142e36"/></g>
<g v-if="[1,4,8].includes(n)" :transform="n%2?'translate(59 48)':'translate(9 48)'" :fill="n%2?'#18202a':'#fff6d8'" stroke="#283440" stroke-width="1.4"><path d="M4 48Q1 37 8 29Q0 25 5 4l9 8h9l8-8q4 21-4 25 7 11 4 19"/><path d="M9 21h5m8 0h5" :stroke="n%2?'#fff9ac':'#223043'" stroke-width="3"/><path d="M17 26h3" stroke="#eb8585" stroke-width="2"/><path d="M7 31q10 4 21 0" :stroke="n%2?'#e65d4d':'#128dc3'" stroke-width="4"/></g>
<g v-if="n===3||n===6" transform="rotate(-13 48 48)"><rect x="10" y="31" width="76" height="48" rx="4" fill="#171c27" stroke="#939ba3"/><rect x="14" y="35" width="68" height="33" rx="2" fill="#eee2c4"/><path stroke="#bb4733" stroke-width="6" d="M14 46h68"/><rect x="23" y="49" width="50" height="14" rx="7" fill="#1b2231"/><circle v-for="cx in [31,65]" :cx="cx" cy="56" r="5" stroke="white" stroke-width="3"/><text x="18" y="42" font-size="7">SIDE A　　STEREO</text></g>
<g v-if="n===2"><path fill="#152334" d="M0 96V61h13l4-9h18l4 9h9l7-13h21l7 13h13v35Z"/><circle cx="65" cy="79" r="24" fill="#162033" stroke="#929aac" stroke-width="3"/><circle cx="65" cy="79" r="17" fill="#285587" stroke="#0c0e14" stroke-width="6"/><circle cx="60" cy="73" r="5" fill="#aeedff"/><text x="9" y="77" fill="white" font-size="10">EOS</text></g>
<g v-if="n===9||n===11" fill="white"><circle v-for="i in 65" :cx="(i*53)%96" :cy="(i*i*17)%97" r="1"/><circle cx="56" cy="83" r="18"/><circle cx="56" cy="56" r="13"/><path fill="#3b3643" d="M39 47h34v4H39Zm6-15h21v15H45Z"/><path stroke="#d02f2f" stroke-width="6" d="M42 66h27l-5 16"/><path stroke="#252d38" stroke-width="3" d="M50 55h3m6 0h3"/><path fill="orange" d="M57 57l-13 4h13Z"/></g>
</svg></template>

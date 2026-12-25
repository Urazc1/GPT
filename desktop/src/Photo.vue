<script setup lang="ts">
defineProps<{ variant: string }>();
</script>
<template>
  <svg
    :viewBox="
      variant === 'raw1'
        ? '0 0 860 540'
        : variant === 'profile'
          ? '76 85 520 415'
          : '22 26 678 480'
    "
    role="img"
    :aria-label="
      variant === 'near'
        ? '相似的另一辆车'
        : '左下角黄色车票，窗玻璃上有弯月划痕'
    "
  >
    <defs>
      <linearGradient id="sky" x2="0" y2="1">
        <stop stop-color="#809ea3" />
        <stop offset="1" stop-color="#ffdaa2" />
      </linearGradient>
      <linearGradient id="glass" x2=".3" y2="1">
        <stop stop-color="#9cb9ba" />
        <stop offset=".67" stop-color="#26414a" />
        <stop offset="1" stop-color="#102737" />
      </linearGradient>
    </defs>
    <path fill="url(#sky)" d="M0 0h860v540H0z" />
    <path
      fill="#5d625b"
      d="M0 210L100 132V65h116v59h180v70h190v-60h180v60h94v346H0"
    />
    <path
      stroke="#454542"
      stroke-width="3"
      d="M0 0l850 128M0 80l860-44M598 0v260"
    />
    <g transform="rotate(-4 400 250)">
      <rect x="-64" y="70" width="780" height="600" rx="45" fill="#aaa18a" />
      <rect x="-48" y="90" width="750" height="500" rx="32" fill="#eee2bd" />
      <path
        :fill="variant === 'near' ? '#436f73' : '#a13526'"
        d="M0 376h702v200H0z"
      />
      <path stroke="#e6cc92" stroke-width="6" d="M0 403h702" />
      <g v-for="x in [-240, 94, 428]" :transform="'translate(' + x + ' 125)'">
        <rect
          width="246"
          height="228"
          rx="23"
          fill="url(#glass)"
          stroke="#303334"
          stroke-width="14"
        />
        <path d="M0 70h246" stroke="#d2b996" stroke-width="9" />
        <path
          d="M19 4h70L27 217H4v-98M121 4h18L78 220H60"
          fill="#fff"
          opacity=".13"
        />
        <path
          d="M14 202l36-33 66 14 36-68 85 30v73H14"
          opacity=".32"
          fill="#0e1820"
        />
      </g>
      <g v-if="variant !== 'near'">
        <path d="M121 346l7-45 81 12-8 33" fill="#ffc647" />
        <path stroke="#946025" stroke-width="2" d="M136 311l60 9m-61-1 35 6" />
        <path d="M267 222q-64 31-16 77-35-44 16-77" fill="#dae4eb" />
      </g>
      <text x="310" y="466" font-size="35" fill="#f9dcb1" font-family="Georgia">
        54　长 春
      </text>
    </g>
    <path stroke="#333" stroke-width="10" d="M771 129v415" />
    <rect x="734" y="134" width="74" height="180" fill="#22545f" />
    <text x="754" y="185" font-size="32" fill="white">
      湖
      <tspan x="754" dy="45">西</tspan>
      <tspan x="754" dy="45">路</tspan>
    </text>
    <text
      v-if="variant === 'print'"
      x="670"
      text-anchor="end"
      y="473"
      font-size="22"
      fill="#fff"
    >
      候车室·样例07
    </text>
  </svg>
</template>

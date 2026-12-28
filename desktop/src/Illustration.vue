<script setup lang="ts">
defineProps<{ art: string; caption: string }>();
</script>
<template>
  <svg viewBox="0 0 760 410" role="img" :aria-label="caption">
    <defs>
      <linearGradient id="spring" x2="0" y2="1">
        <stop stop-color="#89a8b5" />
        <stop offset="1" stop-color="#fff5db" />
      </linearGradient>
    </defs>
    <path fill="url(#spring)" d="M0 0h760v410H0z" />
    <g v-if="art === 'stop'">
      <path fill="#98a492" d="M0 146L180 104 260 148 450 110 760 180V350H0Z" />
      <path fill="#ded5ba" d="M0 112H170V290H0Z" />
      <g v-for="x in 4" fill="#606c69">
        <rect
          v-for="y in 4"
          :x="x * 40 - 36"
          :y="y * 39 + 84"
          width="25"
          height="29"
        />
      </g>
      <g v-for="n in 16">
        <circle
          :cx="n * 53"
          :cy="220 + 22 * Math.sin(n)"
          :r="44 + (n % 4) * 5"
          :fill="n % 2 ? '#627564' : '#829267'"
        />
      </g>
      <path
        stroke="#673d2b"
        stroke-width="9"
        d="M495 158v140m108-140v140m-78-140v140m49-140v140"
      />
      <path fill="#35494b" d="M440 146q48 20 109-62 56 78 109 62l-33 22H473Z" />
      <path fill="#bbb29d" d="M0 283H760V410H0Z" />
      <path
        stroke="#57565b"
        stroke-width="5"
        d="M0 328L760 318M0 375L760 347M0 68L760 42M0 20L760 79"
      />
      <path stroke="#524e40" stroke-width="12" d="M273 55V344" />
      <rect
        x="186"
        y="84"
        width="174"
        height="149"
        rx="6"
        fill="#faf2d7"
        stroke="#275948"
        stroke-width="6"
      />
      <text x="273" y="120" font-size="20" text-anchor="middle" fill="#31654f">
        有 轨 电 车
      </text>
      <text x="273" y="184" font-size="38" text-anchor="middle" fill="#383a35">
        春日街
      </text>
    </g>
    <g v-else>
      <path fill="#dbc2a5" d="M0 65H760V360H0Z" />
      <rect
        v-for="n in 13"
        :x="n * 61 - 73"
        y="92"
        width="48"
        height="116"
        fill="#516973"
        stroke="#f5ebcf"
        stroke-width="5"
      />
      <path fill="#87796e" d="M0 236H760V410H0Z" />
      <g
        v-for="n in 37"
        :transform="
          'translate(' +
          (n <= 13 ? (n - 1) * 56 + 46 : ((n - 14) % 12) * 56 + 73) +
          ' ' +
          (n <= 13 ? 165 : n <= 25 ? 238 : 311) +
          ')'
        "
      >
        <path
          :fill="n % 3 === 0 ? '#28415a' : '#385671'"
          d="M-25 78V40Q-24 21 0 21Q24 21 25 40V78Z"
        />
        <circle cy="3" r="19" :fill="n % 2 ? '#e6bd97' : '#d9ac89'" />
        <path fill="#2d3033" d="M-20 0Q-22-25 0-22Q22-23 20 1L7-9Q1-2-20 0" />
        <path stroke="#493b33" stroke-width="3" d="M-9 5h3M6 5h3" />
        <path stroke="#8b5643" fill="none" d="M-5 12q5 4 10 0" />
        <path
          v-if="n === 1 || n === 13"
          stroke="#c64332"
          stroke-width="9"
          fill="none"
          d="M-17 23Q0 30 17 23M7 26L11 56"
        />
        <path v-else fill="#eee" d="M-12 23L0 39 12 23 0 26Z" />
      </g>
    </g>
    <rect
      width="760"
      height="410"
      fill="none"
      stroke="#f6eddf"
      stroke-width="18"
    />
  </svg>
</template>

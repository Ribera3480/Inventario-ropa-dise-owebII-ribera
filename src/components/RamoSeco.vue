<script setup>
import { useId } from 'vue'

const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '')
const idCapullo = `capullo-${uid}`
</script>

<template>
  <svg
    class="ramo-seco"
    viewBox="0 0 240 300"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
    focusable="false"
  >
    <defs>
      <g :id="idCapullo">
        <circle r="2.6" fill="#c8b18a" stroke="#a58a64" stroke-width="0.6" />
        <ellipse
          cx="-3.2"
          cy="-1.2"
          rx="1.9"
          ry="1.15"
          transform="rotate(-28 -3.2 -1.2)"
          fill="#e6d8c1"
          stroke="#b9a17c"
          stroke-width="0.4"
        />
        <ellipse
          cx="3.2"
          cy="-1.4"
          rx="1.9"
          ry="1.15"
          transform="rotate(28 3.2 -1.4)"
          fill="#dbc8a9"
          stroke="#b9a17c"
          stroke-width="0.4"
        />
        <ellipse
          cx="0"
          cy="-4"
          rx="1.25"
          ry="1.8"
          fill="#f0e5d2"
          stroke="#b9a17c"
          stroke-width="0.4"
        />
        <ellipse
          cx="-2.3"
          cy="2.8"
          rx="1.4"
          ry="1"
          transform="rotate(36 -2.3 2.8)"
          fill="#d7c2a0"
          stroke="#b9a17c"
          stroke-width="0.4"
        />
        <ellipse
          cx="2.4"
          cy="2.7"
          rx="1.4"
          ry="1"
          transform="rotate(-36 2.4 2.7)"
          fill="#e6d8c1"
          stroke="#b9a17c"
          stroke-width="0.4"
        />
        <circle r="1.1" fill="#b79c73" />
      </g>
    </defs>

    <!-- Tallos principales -->
    <g stroke="#b49a78" stroke-width="1.5" stroke-linecap="round">
      <path d="M193 295C178 252 150 214 124 180 98 146 68 112 42 78" />
      <path d="M160 230C140 196 116 164 92 132 82 116 76 78 70 44" />
      <path d="M140 198C134 164 128 132 124 104 122 86 121 68 120 50" />
      <path d="M124 180C136 154 148 130 156 100 160 82 161 66 160 50" />
      <path d="M170 255C188 230 202 200 208 168 211 150 213 134 215 120" />
      <path d="M182 272C202 250 216 226 224 198 227 184 230 172 232 160" />
      <path d="M104 154C86 144 66 132 50 118 42 111 35 110 30 110" />
    </g>

    <!-- Ramitas secundarias -->
    <g stroke="#c6b08b" stroke-width="0.9" stroke-linecap="round">
      <path d="M124 180C114 166 102 152 96 138 92 128 90 120 90 114" />
      <path d="M150 214C164 204 178 194 190 180" />
      <path d="M98 146C88 132 80 120 74 108" />
      <path d="M188 233C202 226 214 216 222 204" />
      <path d="M160 100C168 88 176 78 186 70" />
      <path d="M70 92C58 86 50 80 44 74" />
      <path d="M208 168C216 158 222 150 228 142" />
    </g>

    <!-- Capullos grandes en las puntas -->
    <use :href="`#${idCapullo}`" transform="translate(42 78) scale(1.18)" />
    <use :href="`#${idCapullo}`" transform="translate(70 44) scale(1.02)" />
    <use :href="`#${idCapullo}`" transform="translate(120 50) scale(1.08)" />
    <use :href="`#${idCapullo}`" transform="translate(160 50) scale(0.98)" />
    <use :href="`#${idCapullo}`" transform="translate(215 120) scale(1.12)" />
    <use :href="`#${idCapullo}`" transform="translate(232 160) scale(0.96)" />
    <use :href="`#${idCapullo}`" transform="translate(30 110) scale(1.0)" />

    <!-- Capullos pequeños en las ramitas -->
    <use :href="`#${idCapullo}`" transform="translate(90 114) scale(0.74)" />
    <use :href="`#${idCapullo}`" transform="translate(190 180) scale(0.76)" />
    <use :href="`#${idCapullo}`" transform="translate(74 108) scale(0.68)" />
    <use :href="`#${idCapullo}`" transform="translate(222 204) scale(0.72)" />
    <use :href="`#${idCapullo}`" transform="translate(186 70) scale(0.72)" />
    <use :href="`#${idCapullo}`" transform="translate(44 74) scale(0.7)" />
    <use :href="`#${idCapullo}`" transform="translate(228 142) scale(0.66)" />
    <use :href="`#${idCapullo}`" transform="translate(102 160) scale(0.64)" />
  </svg>
</template>

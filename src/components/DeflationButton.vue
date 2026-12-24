<script setup lang="ts">
import type Decimal from 'break_eternity.js';
import { deflationReset } from '@/prestige';
import { getBuyableClassBinding, inputFunctions } from '@/ui';
import { CurrencyName } from '@/currency';
const props = defineProps<{deflation: string;deflatorGainOnDeflation: string; deflationCost: string, canBuy: boolean}>();

</script>
<template>
  <button class="o-prestige-button c-deflation-button" :class="getBuyableClassBinding(canBuy)" @click="inputFunctions.clickDeflationButton()">Deflate ({{ deflation }})<br/>Cost: {{ deflationCost }} {{ CurrencyName.matter }}
  <br>
  Get {{ deflatorGainOnDeflation }} deflators
  </button>
</template>
<style>
</style>
<script setup>
defineProps({
  elementos: {
    type: Array,
    required: true,
  },
  etiquetaAria: {
    type: String,
    default: 'Resumen',
  },
})
</script>

<template>
  <dl class="resumen" :aria-label="etiquetaAria">
    <template v-for="(elemento, indice) in elementos" :key="elemento.etiqueta">
      <span v-if="indice > 0" class="resumen__separador" aria-hidden="true"></span>
      <div class="resumen__item">
        <dt class="resumen__etiqueta">{{ elemento.etiqueta }}</dt>
        <dd class="resumen__valor">{{ elemento.valor }}</dd>
      </div>
    </template>
  </dl>
</template>

<style scoped>
.resumen {
  display: flex;
  align-items: stretch;
  justify-content: flex-end;
  gap: clamp(0.85rem, 2vw, 1.5rem);
  width: fit-content;
  max-width: 100%;
  margin: 0 0 1.1rem auto;
  padding: 0.8rem 1.35rem;
  border: 1px solid var(--borde);
  border-radius: 10px;
  background:
    linear-gradient(180deg, rgba(255, 253, 249, 0.78), rgba(250, 245, 236, 0.7));
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.7),
    0 10px 22px -22px rgba(74, 52, 36, 0.6);
}

.resumen__item {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  justify-content: center;
  gap: 0.05rem;
  min-width: 0;
}

.resumen__etiqueta {
  font-family: var(--fuente-texto);
  font-size: 0.68rem;
  font-weight: 500;
  letter-spacing: 0.14em;
  line-height: 1.35;
  color: #8b7157;
  text-transform: uppercase;
  white-space: nowrap;
}

.resumen__valor {
  font-family: var(--fuente-serif);
  font-size: 1.5rem;
  font-weight: 600;
  line-height: 1.15;
  color: var(--marron-oscuro);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.resumen__separador {
  width: 1px;
  background: linear-gradient(
    180deg,
    transparent,
    var(--borde) 22%,
    var(--borde) 78%,
    transparent
  );
}

@media (max-width: 620px) {
  .resumen {
    justify-content: space-between;
    gap: 0.6rem;
    width: 100%;
    margin-left: 0;
    padding: 0.75rem 0.85rem;
  }

  .resumen__item {
    align-items: center;
    flex: 1 1 0;
    text-align: center;
  }

  .resumen__etiqueta {
    font-size: 0.6rem;
    letter-spacing: 0.09em;
    white-space: normal;
  }

  .resumen__valor {
    font-size: 1.25rem;
  }
}
</style>

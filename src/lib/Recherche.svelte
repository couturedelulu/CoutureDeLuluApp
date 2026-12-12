<script>
  import { Search, X } from '@lucide/svelte';

  let { valeur = $bindable(''), placeholder = 'Rechercher...' } = $props();
</script>

<div class="recherche">
  <Search size={18} />
  <input bind:value={valeur} {placeholder} aria-label={placeholder} enterkeyhint="search" />
  {#if valeur}
    <button type="button" class="icone" onclick={() => (valeur = '')} aria-label="Effacer la recherche">
      <X size={18} />
    </button>
  {/if}
</div>

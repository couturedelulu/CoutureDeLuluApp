<script>
  import { dialogue, repondre } from './confirmation.svelte.js';

  let element;

  $effect(() => {
    if (dialogue.ouvert) {
      element.showModal();
    } else if (element.open) {
      element.close();
    }
  });
</script>

<dialog bind:this={element} class="confirmation" onclose={() => repondre(false)}>
  <h2>{dialogue.titre}</h2>
  {#if dialogue.message}
    <p>{dialogue.message}</p>
  {/if}
  <div class="actions">
    <button onclick={() => repondre(false)}>Annuler</button>
    <button
      class:primaire={!dialogue.danger}
      class:bouton-danger={dialogue.danger}
      onclick={() => repondre(true)}
    >
      {dialogue.libelleOk}
    </button>
  </div>
</dialog>

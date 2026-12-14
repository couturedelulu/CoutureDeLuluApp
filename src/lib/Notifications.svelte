<script>
  import { fly } from 'svelte/transition';
  import { Check, CircleAlert} from '@lucide/svelte';
  import { notifications, fermer } from './notifications.svelte.js';

  function cliquerAction(n) {
    n.action.executer();
    fermer(n.id);
  }
</script>

<div class="notifications" aria-live="polite">
  {#each notifications as n (n.id)}
    <div class="notification notification-{n.type}" transition:fly={{ y: 20, duration: 200}}>
      {#if n.type === 'erreur'}
        <CircleAlert size={18} />
      {:else}
        <Check size={18} />
      {/if}
      <span>{n.message}</span>
      {#if n.action}
        <button onclick={() => cliquerAction(n)}>{n.action.libelle}</button>
      {/if}
    </div>
  {/each}
</div>

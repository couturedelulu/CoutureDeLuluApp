<script>
  import Tissus from './lib/Tissus.svelte';
  import Projets from './lib/Projets.svelte';
  import ProjetDetail from './lib/ProjetDetail.svelte';
  import Sauvegarde from './lib/Sauvegarde.svelte';
  import { Scissors, Layers, Save, Package } from '@lucide/svelte';
  import Confirmation from './lib/Confirmation.svelte';
  import Notifications from './lib/Notifications.svelte';
  import { notifier } from './lib/notifications.svelte.js';
  import Fournitures from './lib/Fournitures.svelte';

  let hash = $state(location.hash);

  $effect(() => {
    const majHash = () => (hash = location.hash);
    window.addEventListener('hashchange', majHash);
    return () => window.removeEventListener('hashchange', majHash);
  });

  let route = $derived.by(() => {
    const [vue, id] = hash.replace(/^#\/?/, '').split('/');
    return { vue: vue || 'projets', id };
  });

  $effect(() => {
    navigator.storage?.persist?.();
  });

  $effect(() => {
    const surErreur = () =>
      notifier("Une erreur est survenue, l'action n'a peut-être pas été enregistrée.", {
        type: 'erreur',
      });
    window.addEventListener('unhandledrejection', surErreur);
    return () => window.removeEventListener('unhandledrejection', surErreur);
  });
</script>

<nav>
  <a href='#/projets' class:actif={route.vue === 'projets'}>
    <Scissors size={22} />
    <span>Projets</span>
  </a>
  <a href='#/tissus' class:actif={route.vue === 'tissus'}>
    <Layers size={22} />
    <span>Tissus</span>
  </a>
  <a href='#/fournitures' class:actif={route.vue === 'fournitures'}>
    <Package size={22} />
    <span>Fournitures</span>
  </a>
  <a href='#/sauvegarde' class:actif={route.vue === 'sauvegarde'}>
    <Save size={22} />
    <span>Sauvegarde</span>
  </a>
</nav>

<Confirmation />
<Notifications />

<main>
  {#if route.vue === 'tissus'}
    <Tissus />
  {:else if route.vue === 'fournitures'}
    <Fournitures />
  {:else if route.vue === 'sauvegarde'}
    <Sauvegarde />
  {:else if route.vue === 'projets' && route.id}
    {#key route.id}
      <ProjetDetail projetId={route.id} />
    {/key}
  {:else}
    <Projets />
  {/if}
</main>

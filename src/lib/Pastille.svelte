<script>
  import { normaliser } from './format.js';

  let { texte } = $props();

  let initiales = $derived.by(() => {
    const mots = texte.trim().split(/\s+/).filter((m) => m.length > 2);
    return (mots.length ? mots : [texte])
      .slice(0, 2)
      .map((m) => m[0])
      .join('')
      .toUpperCase();
  });

  let teinte = $derived.by(() => {
    let h = 0;
    for (const c of normaliser(texte)) h = (h * 31 + c.charCodeAt(0)) % 360;
    return h
  });
</script>

<span
  class="pastille"
  style:--teinte={teinte}
  aria-hidden="true"
>
  {initiales}
</span>

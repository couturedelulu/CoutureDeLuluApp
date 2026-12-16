<script>
  import { tick } from 'svelte';
  import { Plus, X } from '@lucide/svelte';
  import {
    modifierLigne,
    supprimerLigne,
    restaurerLigne,
    figerPrix,
    ajouterMorceau,
    modifierMorceau,
    modifierDimension,
    supprimerMorceau,
    restaurerMorceau,
  } from './db.js';
  import { coutLigne, surfaceLigne, surfaceMorceau, prixAuM2, prixDifferent } from './calcul.js';
  import { lireNombre, formatEuros, formatSurface } from './format.js';
  import { FORMES } from './formes.js';
  import { notifier } from './notifications.svelte.js';

  let { ligne, tissu, tissusDispo } = $props();

  let cout = $derived(coutLigne(ligne));
  let surface = $derived(surfaceLigne(ligne));

  const enTexte = (n) => String(n).replace('.', ',');

  

  function changerTissu(tissuId) {
    const nouveau = tissusDispo.find((t) => t.id === tissuId);
    if (nouveau) modifierLigne(ligne.id, { tissuId, prixFige: figerPrix(nouveau) });
  }

  async function changerChutes(e) {
    const avecChutes = e.currentTarget.checked;
    await modifierLigne(ligne.id, { compterChutes: avecChutes });
    notifier(avecChutes ? 'Chutes comptées' : 'Chutes non comptées');
  }

  async function retirer() {
    await supprimerLigne(ligne.id);
    notifier('Tissu retiré du projet', {
      action: { libelle: 'Annuler', executer: () => restaurerLigne(ligne.id) },
    });
  }



  async function renommerMorceau(morceau, e) {
    await modifierMorceau(ligne.id, morceau.id, { nom: e.currentTarget.value.trim() });
    notifier('Morceau enregistré');
  }

  async function changerDimension(morceau, champ, e) {
    const v = lireNombre(e.currentTarget.value);
    if (!v) {
      e.currentTarget.value = enTexte(morceau.dimensions[champ]);
      notifier('Dimension invalide: entre un nombre supérieur à 0 (exemple: 30).', { type: 'erreur' });
      return;
    }
    await modifierDimension(ligne.id, morceau.id, champ, v);
    notifier('Morceau enregistré');
  }

  async function changerNombre(morceau, e) {
    const n = lireNombre(e.currentTarget.value);
    if (!n || !Number.isInteger(n)) {
      e.currentTarget.value = morceau.nombre;
      notifier('Nombre invalide: entre un nombre entier (exemple: 2).', { type: 'erreur' });
      return;
    }
    await modifierMorceau(ligne.id, morceau.id, { nombre: n });
    notifier('Morceau enregistré');
  }

  async function retirerMorceau(morceau, position) {
    await supprimerMorceau(ligne.id, morceau.id);
    notifier('Morceau retiré', {
      action: { libelle: 'Annuler', executer: () => restaurerMorceau(ligne.id, morceau, position) }, 
    });
  }



  let champNom = $state();
  let forme = $state('rectangle');
  let nom = $state('');
  let valeurs = $state({});
  let nombre = $state('1');
  let erreur = $state('');

  let champs = $derived(FORMES[forme].champs);

  function changerForme(e) {
    forme = e.currentTarget.value;
    valeurs = {};
    erreur = '';
  }

  async function ajouter(e) {
    e.preventDefault();
    const dimensions = {};
    for (const champ of champs) {
      const v = lireNombre(valeurs[champ.nom]);
      if (!v) {
        erreur = `Indique: ${champs.map((c) => c.libelle.toLowerCase()).join(', ')} (en cm).`;
	return;
      }
      dimensions[champ.nom] = v;
    }
    const n = lireNombre(nombre || '1');
    if (!n || !Number.isInteger(n)) {
      erreur = 'Le nombre de morceaux doit être un nombre entier (exemple 2).';
      return;
    }
    await ajouterMorceau(ligne.id, { nom: nom.trim(), forme, dimensions, nombre: n });
    nom = '';
    valeurs = {};
    nombre = '1';
    erreur = '';
    await tick();
    champNom.focus();
  }
</script>

<li class="bloc-tissu">
  <div class="bloc-tissu-entete">
    <select
      class="ligne-tissu"
      value={ligne.tissuId}
      onchange={(e) => changerTissu(e.currentTarget.value)}
      aria-label="Tissu"
    >
      {#if tissu?.deleted}
        <option value={ligne.tissuId}>{tissu.nom} (supprimé)</option>
      {/if}
      {#each tissusDispo as t (t.id)}
        <option value={t.id}>{t.nom}</option>
      {/each}
    </select>

    <div class="ligne-cout">
      <strong class:incalculable={cout === null}>{formatEuros(cout)}</strong>
      <small>{formatSurface(surface)} × {formatEuros(prixAuM2(ligne.prixFige))}/m²</small>
      {#if prixDifferent(ligne.prixFige, tissu)}
        <small class="ancien-prix" title="Le prix de ce tissu a changé depuis son ajout">ancien prix</small>
      {/if}
    </div>

    <button class="icone fantome danger" onclick={retirer} aria-label="Retirer ce tissu" title="Retirer ce tissu">
      <X size={18} />
    </button>
  </div>

  <div class="morceaux">
    <ul>
      {#each ligne.morceaux as morceau, i (morceau.id)}
        {@const f = FORMES[morceau.forme]}
	<li class="morceau">
          <div class="morceau-nom">
            <span class="badge-forme" title={f?.libelle}>{f?.abrege ?? '?'}</span>
	    <input
	      value={morceau.nom}
	      placeholder="Morceau {i + 1}"
	      onchange={(e) => renommerMorceau(morceau, e)}
	      aria-label="Nom du morceau"
	    />
	  </div>
	  <div class="morceau-dimensions">
            {#each f?.champs ?? [] as champ (champ.nom)}
	      <label class="dimension" title={champ.libelle}>
                <span>{champ.court}</span>
		<input
		  value={enTexte(morceau.dimensions[champ.nom])}
		  inputmode="decimal"
		  onchange={(e) => changerDimension(morceau, champ.nom, e)}
		  aria-label={`${champ.libelle} en cm`}
		/>
	      </label>
	    {/each}
	    <label class="dimension" title="Nombre de morceaux identiques">
              <span>×</span>
	      <input
	        class="morceau-nombre"
		value={morceau.nombre}
		inputmode="numeric"
		onchange={(e) => changerNombre(morceau, e)}
		aria-label="Nombre de morceaux"
	      />
	    </label>
	  </div>
	  <span class="morceau-surface">{formatSurface(surfaceMorceau(morceau, ligne.compterChutes))}</span>
	  <button
	    class="icone fantome danger"
	    onclick={() => retirerMorceau(morceau, i)}
	    aria-label="Retirer ce morceau"
	    title="Retirer ce morceau"
	  >
	    <X size={16} />
	  </button>
	</li>
      {/each}
    </ul>

    <form class="morceau-ajout" onsubmit={ajouter}>
      <select class="morceau-choix-forme" value={forme} onchange={changerForme} aria-label="Forme">
        {#each Object.entries(FORMES) as [cle, f] (cle)}
	  <option value={cle}>{f.libelle}</option>
	{/each}
      </select>
      <input
        class="morceau-ajout-nom"
	bind:this={champNom}
	bind:value={nom}
	placeholder="Nom (ex. Devant)"
	aria-label="Nom du nouveau morceau"
      />
      <div class="morceau-dimensions">
        {#each champs as champ (champ.nom)}
	  <label class="dimension" title={champ.libelle}>
	    <span>{champ.court}</span>
	    <input
	      bind:value={valeurs[champ.nom]}
	      inputmode="decimal"
	      placeholder="cm"
	      aria-label={`${champ.libelle} en cm`}
	    />
	  </label>
	{/each}
	<label class="dimension" title="Nombre de morceaux identiques">
	  <span>×</span>
	  <input class="morceau-nombre" bind:value={nombre} inputmode="numeric" aria-label="Nombre de morceaux" />
	</label>
      </div>
      <button type="submit" class="icone" aria-label="Ajouter ce morceau" title="Ajouter ce morceau">
        <Plus size={16} />
      </button>
      {#if erreur}
        <p class="erreur">{erreur}</p>
      {/if}
    </form>

    <label class="option-chutes">
      <input type="checkbox" checked={ligne.compterChutes} onchange={changerChutes} />
      Compter les chutes (rectangle de découpe de chaque morceau)
    </label>
  </div>
</li>

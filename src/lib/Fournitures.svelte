<script>
  import { tick } from 'svelte';
  import { liveQuery } from 'dexie';
  import { Pencil, Trash2, Plus, Check, X } from '@lucide/svelte';
  import {
    listerFournitures,
    ajouterFourniture,
    modifierFourniture,
    supprimerFourniture,
    restaurerFourniture,
  } from './db.js';
  import { lireNombre, formatEuros, correspond } from './format.js';
  import { prixUnitaireFourniture } from './calcul.js';
  import { confirmer } from './confirmation.svelte.js';
  import { notifier } from './notifications.svelte.js';
  import Recherche from './Recherche.svelte';
  import Pastille from './Pastille.svelte';

  const fournitures = liveQuery(listerFournitures);

  let recherche = $state('');
  let fournituresFiltrees = $derived(
    ($fournitures ?? []).filter((f) => correspond(f.nom, recherche)),
  );

  let formulaireOuvert = $state(false);
  let champNom = $state();

  let nom = $state('');
  let prix = $state('');
  let unitePrix = $state('piece');
  let tailleLot = $state('');
  let erreur = $state('');
  let enEdition = $state(null);

  function libellePrix(f) {
    if (f.unitePrix === 'm') return 'le mètre';
    if (f.unitePrix === 'lot') return `le lot de ${f.tailleLot}`;
    return 'la pièce';
  }

  function details(f) {
    if (f.unitePrix === 'm') return 'Vendu le mètre';
    if (f.unitePrix === 'lot') return `Par lot · soit ${formatEuros(prixUnitaireFourniture(f))} pièce`;
    return 'Vendu à la pièce';
  }

  function reinitialiser() {
    nom = '';
    prix = '';
    unitePrix = 'piece';
    tailleLot = '';
    erreur = '';
    enEdition = null;
  }

  async function ouvrirFormulaire() {
    formulaireOuvert = true;
    await tick();
    champNom.focus();
    champNom.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  function fermerFormulaire() {
    reinitialiser();
    formulaireOuvert = false;
  }

  function nouvelle() {
    reinitialiser();
    ouvrirFormulaire();
  }

  function editer(f) {
    enEdition = f.id;
    nom = f.nom;
    prix = String(f.prix).replace('.', ',');
    unitePrix = f.unitePrix;
    tailleLot = f.tailleLot ? String(f.tailleLot) : '';
    erreur = '';
    ouvrirFormulaire();
  }

  async function enregistrer(e) {
    e.preventDefault();
    const p = lireNombre(prix);
    const t = lireNombre(tailleLot);

    if (!nom.trim()) {
      erreur = 'Fais les choses bien... Donne un nom à la fourniture.';
      return;
    }
    if (p === null) {
      erreur = 'Fais les choses bien... Rentre un nombre valide pour le prix (exemple: 1,50).';
      return;
    }
    if (unitePrix === 'lot' && (!t || !Number.isInteger(t))) {
      erreur = 'Fais les choses bien... Indique le nombre de pièces du lot (exemple: 10).';
      return;
    }

    const valeurs = {
      nom: nom.trim(),
      prix: p,
      unitePrix,
      tailleLot: unitePrix === 'lot' ? t : null,
    };
    if (enEdition) {
      await modifierFourniture(enEdition, valeurs);
      notifier('Fourniture modifiée');
    } else {
      await ajouterFourniture(valeurs);
      notifier('Fourniture ajoutée');
    }
    fermerFormulaire();
  }

  async function supprimer(f) {
    const ok = await confirmer({
      titre: `Supprimer " ${f.nom} "?`,
      message: 'Les projets qui utilisent cette fourniture garderont le prix enregistré.',
      libelleOk: 'Supprimer',
      danger: true,
    });
    if (!ok) return;
    if (f.id === enEdition) fermerFormulaire();
    await supprimerFourniture(f.id);
    notifier(`" ${f.nom} " supprimée`, {
      action: { libelle: 'Annuler', executer: () => restaurerFourniture(f.id) },
    });
  }
</script>

<div class="entete">
  <h1>Fournitures</h1>
  {#if !formulaireOuvert}
    <button class="primaire" onclick={nouvelle}><Plus size={18} /> Ajouter</button>
  {/if}
</div>

{#if formulaireOuvert}
  <form class="carte formulaire" onsubmit={enregistrer}>
    <div class="formulaire-entete">
      <h2>{enEdition ? 'Modifier la fourniture' : 'Nouvelle fourniture'}</h2>
      <button type="button" class="icone fantome" onclick={fermerFormulaire} aria-label="Fermer">
        <X size={18} />
      </button>
    </div>

    <label class="champ">
      Nom
      <input bind:this={champNom} bind:value={nom} placeholder="ex. Fermeture éclair 20 cm" />
    </label>

    <div class="rangee">
      <label class="champ">
        Prix (€)
	<input bind:value={prix} inputmode="decimal" placeholder="1,50" />
      </label>
      <label class="champ">
        Vendue
	<select bind:value={unitePrix}>
          <option value="piece">à la pièce</option>
	  <option value="m">au mètre</option>
	  <option value="lot">par lot</option>
	</select>
      </label>
      {#if unitePrix === 'lot'}
        <label class="champ">
          Pièces par lot
	  <input bind:value={tailleLot} inputmode="decimal" placeholder="10" />
	</label>
      {/if}
    </div>

    {#if erreur}
      <p class="erreur">{erreur}</p>
    {/if}

    <div class="actions">
      <button type="button" onclick={fermerFormulaire}>Annuler</button>
      <button type="submit">
        {#if enEdition}
	  <Check size={18} /> Enregistrer
	{:else}
	  <Plus size={18} /> Ajouter
	{/if}
      </button>
    </div>
  </form>
{/if}

{#if $fournitures?.length > 5 || recherche}
  <Recherche bind:valeur={recherche} placeholder="Rechercher une fourniture..." />
{/if}

{#if $fournitures?.length === 0 && !formulaireOuvert}
  <p class="vide">Aucune fourniture pour l'instant: fermetures éclair, boutons, rubans...</p>
{/if}

{#if recherche && fournituresFiltrees.length === 0}
  <p class="vide">Aucune fourniture ne correspond à " {recherche} ".</p> 
{/if}

<ul class="liste">
  {#each fournituresFiltrees as f (f.id)}
    <li class="element" class:en-edition={f.id === enEdition}>
      <Pastille texte={f.nom} />
      <div class="element-infos">
        <span class="element-titre">{f.nom}</span>
	<span class="element-sous-titre">{details(f)}</span>
      </div>
      <div class="element-prix">
        {formatEuros(f.prix)}
	<small>{libellePrix(f)}</small>
      </div>
      <div class="element-actions">
        <button class="icone fantome" onclick={() => editer(f)} aria-label="Modifier" title="Modifier">
	  <Pencil size={18} />
	</button>
	<button class="icone fantome danger" onclick={() => supprimer(f)} aria-label="Supprimer" title="Supprimer">
	  <Trash2 size={18} />
	</button>
      </div>
    </li>
  {/each}
</ul>

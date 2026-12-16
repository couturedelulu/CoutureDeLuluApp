<script>
  import { tick } from 'svelte';
  import { liveQuery } from 'dexie';
  import { 
    listerTissus,
    ajouterTissu,
    modifierTissu,
    supprimerTissu,
    restaurerTissu 
  } from './db.js';
  import { lireNombre, formatEuros, correspond } from './format.js';
  import { prixAuM2, prixAuMetre } from './calcul.js';
  import { Pencil, Trash2, Plus, Check, X } from '@lucide/svelte';
  import { confirmer } from './confirmation.svelte.js';
  import Recherche from './Recherche.svelte';
  import { notifier } from './notifications.svelte.js';
  import Pastille from './Pastille.svelte';

  const tissus = liveQuery(listerTissus);

  let recherche = $state('')
  let tissusFiltres = $derived(($tissus ?? []).filter((t) => correspond(t.nom, recherche)));

  let formulaireOuvert = $state(false);
  let champNom = $state();

  let nom = $state('');
  let prix = $state('');
  let unitePrix = $state('m');
  let laize = $state('');
  let erreur = $state('');
  let enEdition = $state(null);

  function details(tissu) {
    const morceaux = [];
    if (tissu.laize) morceaux.push(`Laize ${tissu.laize} cm`);
    if (tissu.unitePrix === 'm') morceaux.push(`${formatEuros(prixAuM2(tissu))}/m²`);
    else if (tissu.laize) morceaux.push(`${formatEuros(prixAuMetre(tissu))}/m`);
    return morceaux.join(' · ') || 'Laize non renseignée';
  }

  function reinitialiser() {
    nom = '',
    prix = '',
    unitePrix = 'm',
    laize = '';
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

  function nouveau() {
    reinitialiser();
    ouvrirFormulaire();
  }

  function editer(tissu) {
    enEdition = tissu.id;
    nom = tissu.nom;
    prix = String(tissu.prix).replace('.', ',');
    unitePrix = tissu.unitePrix;
    laize = tissu.laize ? String(tissu.laize) : '';
    erreur = '';
    ouvrirFormulaire();
  }

  async function enregistrer(e) {
    e.preventDefault();
    const p = lireNombre(prix);
    const l = lireNombre(laize);

    if (!nom.trim()) {
      erreur = 'Fais les choses bien... Donne un nom au tissu.';
      return;
    }
    if (p === null) {
      erreur = 'Fais les choses bien... Rentre un nombre valable pour le prix (exemple: 12,50).';
      return;
    }
    if (unitePrix === 'm' && !l) {
      erreur = 'Fais les choses bien... Pour un prix au mètre, indique la laize (largeur du tissu en cm).';
      return;
    }
    if (laize.trim() !== '' && !l) {
      erreur = 'Fais les choses bien... La laize doit être un nombre de centimètres (exemple: 140).';
      return;
    }

    const valeurs = { nom: nom.trim(), prix: p, unitePrix, laize: l };
    if (enEdition) {
      await modifierTissu(enEdition, valeurs);
      notifier('Tissu modifié');
    } else {
      await ajouterTissu(valeurs);
      notifier('Tissu ajouté');
    }
    fermerFormulaire();
  }

  async function supprimer(tissu) {
    const ok = await confirmer({
      titre: `Supprimer " ${tissu.nom} " ?`,
      message: "Les projets qui utilisent ce tissu garderont le prix enregistré.",
      libelleOk: 'Supprimer',
      danger: true,
    });
    if (!ok) return;
    if (tissu.id === enEdition) fermerFormulaire();
    await supprimerTissu(tissu.id);
    notifier(`" ${tissu.nom} " supprimé`, {
      action: { libelle: 'Annuler', executer: () => restaurerTissu(tissu.id) },
    });
  }
</script>

<div class="entete">
  <h1>Tissus</h1>
  {#if !formulaireOuvert}
    <button class="primaire" onclick={nouveau}><Plus size={18} /> Ajouter un tissu</button>
  {/if}
</div>

{#if formulaireOuvert}
  <form class="carte formulaire" onsubmit={enregistrer}>
    <div class="formulaire-entete">
      <h2>{enEdition ? 'Modifier le tissu' : 'Nouveau tissu'}</h2>
      <button type="button" class="icone fantome" onclick={fermerFormulaire} aria-label="Fermer">
        <X size={18} />
      </button>
    </div>

    <label class="champ">
      Nom
      <input bind:this={champNom} bind:value={nom} placeholder="ex. Lin lavé bleu" />
    </label>

    <div class="rangee">
      <label class="champ">
        Prix (€)
        <input bind:value={prix} inputmode="decimal" placeholder="12,50" />
      </label>
      <label class="champ">
        Vendu
        <select bind:value={unitePrix}>
          <option value="m">€ au mètre</option>
          <option value="m2">€ au m²</option>
        </select>
      </label>
      <label class="champ">
        <span>Laize (cm) {#if unitePrix === 'm2'}<span class="facultatif">facultatif</span>{/if}</span>
	<input bind:value={laize} inputmode="decimal" placeholder="140" />
      </label>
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

{#if $tissus?.length === 0 && !formulaireOuvert}
  <p class="vide">Aucun tissu pour l'instant. Commence par en ajouter un.</p>
{/if}

{#if $tissus?.length > 5 || recherche}
  <Recherche bind:valeur={recherche} placeholder="Rechercher un tissu..." />
{/if}

{#if recherche && tissusFiltres.length === 0}
  <p class="vide">Aucun tissu ne correspond à " {recherche} ".</p>
{/if}

<ul class="liste">
  {#each tissusFiltres as tissu (tissu.id)}
    <li class="element" class:en-edition={tissu.id === enEdition}>
      <Pastille texte={tissu.nom} />
      <div class="element-infos">
        <span class="element-titre">{tissu.nom}</span>
	<span class="element-sous-titre">{details(tissu)}</span>
      </div>
      <div class="element-prix">
        {formatEuros(tissu.prix)}
	<small>{tissu.unitePrix === 'm2' ? 'le m²' : 'le mètre'}</small>
      </div>
      <div class="element-actions">
        <button class="icone fantome" onclick={() => editer(tissu)} aria-label="Modifier" title="Modifier">
	  <Pencil size={18} />
	</button>
	<button
	  class="icone fantome danger"
	  onclick={() => supprimer(tissu)}
	  aria-label="Supprimer"
	  title="Supprimer"
	>
	  <Trash2 size={18} />
	</button>
      </div>
    </li>
  {/each}
</ul>

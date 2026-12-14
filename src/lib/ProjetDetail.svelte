<script>
  import { tick } from 'svelte';
  import { liveQuery } from 'dexie';
  import { 
    db,
    listerTissus,
    lignesDuProjet,
    modifierProjet,
    dupliquerProjet,
    ajouterLigne,
    modifierLigne,
    supprimerLigne,
    actualiserPrix,
    figerPrix,
    restaurerLigne,
    listerFournitures,
    lignesFournituresDuProjet,
    ajouterLigneFourniture,
    modifierLigneFourniture,
    supprimerLigneFourniture,
    restaurerLigneFourniture,
    figerPrixFourniture
  } from './db.js';
  import { coutLigne, totalProjet, prixDifferent, prixUnitaire, coutLigneFourniture, prixUnitaireFourniture, prixFournitureDifferent, enCentimetres } from './calcul.js';
  import { lireNombre, formatEuros, formatParUnite, pluriel } from './format.js';
  import { ArrowLeft, X, Plus, Check, Copy, RefreshCw } from '@lucide/svelte';
  import { notifier } from './notifications.svelte.js';

  let { projetId } = $props();

  let projet = liveQuery(async () => (await db.projets.get(projetId)) ?? null);
  let lignes = liveQuery(() => lignesDuProjet(projetId));
  let tissus = liveQuery(() => listerTissus({ inclureSupprimes: true }));
  let lignesF = liveQuery(() => lignesFournituresDuProjet(projetId));
  let fournitures = liveQuery(() => listerFournitures({ inclureSupprimes: true }));

  let tissusParId = $derived(new Map(($tissus ?? []).map((t) => [t.id, t])));
  let tissusDispo = $derived(($tissus ?? []).filter((t) => !t.deleted));
  let fournituresParId = $derived(new Map(($fournitures ?? []).map((f) => [f.id, f])));
  let fournituresDispo = $derived(($fournitures ?? []).filter((f) => !f.deleted))
  let total = $derived(totalProjet($lignes ?? [], $lignesF ?? []));
  let nbLignes = $derived(($lignes ?? []).length);
  let nbFournitures = $derived(($lignesF ?? []).length);
  let prixAJour = $derived(
    !($lignes ?? []).some((l) => prixDifferent(l.prixFige, tissusParId.get(l.tissuId))) &&
    !($lignesF ?? []).some((l) => prixFournitureDifferent(l.prixFige, fournituresParId.get(l.founitureId))
    ),
  );

  let ajoutOuvert = $state(false);
  let champTissu = $state();
  let tissuChoisi = $state('');
  let quantite = $state('');
  let unite = $state('m');
  let erreur = $state('');

  async function ajouter(e) {
    e.preventDefault();
    const tissu = tissusParId.get(tissuChoisi);
    const q = lireNombre(quantite);
    if (!tissu) {
      erreur = 'Fais les choses bien... Choisi un tissu.';
      return;
    }
    if (!q) {
      erreur = 'Fais les choses bien... La quantité doit être un nombre supérieur à 0 (par exemple 0,5).'
      return;
    }
    await ajouterLigne(projetId, tissu, q, unite);
    tissuChoisi = '';
    quantite = '';
    erreur = '';
    champTissu.focus();
  }

  async function renommer(e) {
    const nom = e.currentTarget.value.trim();
    if (!nom) {
      e.current.Target.value = $projet.nom;
      return;
    }
    await modifierProjet(projetId, { nom });
    notifier('Nom enregistré');
  }

  async function changerNotes(e) {
    await modifierProjet(projetId, { notes: e.currentTarget.value });
    notifier('Notes enregistrées');
  }

  async function changerQuantite(ligne, e) {
    const q = lireNombre(e.currentTarget.value);
    if (!q) {
      e.currentTarget.value = String(ligne.quantite).replace('.', ',');
      notifier('Quantité invalide : entre un nombre supérieur à 0, par exemple 0,5.', {
        type: 'erreur',
      });
      return;
    }
    await modifierLigne(ligne.id, { quantite: q });
    notifier('Quantité enregistrée');
  }

  async function changerUnite(ligne, e) {
    const u = e.currentTarget.value;
    if (!u) {
      e.currentTarget.value = ligne.unitePrix;
      return;
    }
    await modifierLigne(ligne.id, { unitePrix: u });
    notifier('Unité enregistrée');
  }

  async function retirer(ligne) {
    await supprimerLigne(ligne.id);
    notifier('Tissu retiré du projet', {
      action: { libelle: 'Annuler', executer: () => restaurerLigne(ligne.id) },
    });
  }

  async function mettreAJourPrix() {
    await actualiserPrix(projetId);
    notifier('Prix mis à jour');
  }

  async function changerTissu(ligne, tissuId) {
    const tissu = tissusParId.get(tissuId);
    if (!tissu) return;
    await modifierLigne(ligne.id, { tissuId, prixFige: figerPrix(tissu) });
    notifier('Le tissu a été modifié');
  }

  async function dupliquer() {
    const copie = await dupliquerProjet(projetId);
    location.hash = `#/projets/${copie.id}`;
    notifier('Projet dupliqué');
  }

  async function ouvrirAjout() {
    ajoutOuvert = true;
    await tick();
    champTissu.focus();
  }

  async function fermerAjout() {
    ajoutOuvert = false;
    tissuChoisi = '';
    quantite = '';
    erreur = '';
  }

  function uniteFourniture(prixFige, quantite = 2) {
    if (enCentimetres(prixFige)) return 'cm';
    return quantite > 1 ? 'pièces' : 'pièce';
  }

  function detailPrixFourniture(prixFige) {
    const p = prixUnitaireFourniture(prixFige);
    if (p === null) return '--';
    return `${formatEuros(p)}/${enCentimetres(prixFige) ? 'm' : 'pièce'}`;
  }

  function quantiteValide(q, prixFige) {
    return q && (enCentimetres(prixFige) || Number.isInteger(q));
  }

  async function changerQuantiteFourniture(ligne, e) {
    const q = lireNombre(e.currentTarget.value);
    if (!quantiteValide(q, ligne.prixFige)) {
      e.currentTarget.value = String(ligne.quantite).replace('.', ',');
      notifier(
        enCentimetres(ligne.prixFige)
	  ? 'Longueur invalide : entre un nombre de cm, par exemple 30.'
	  : 'Quantité invalide : entre un nombre entier de pièces, par exemple 2.',
	{ type: 'erreur' }
      );
      return;
    }
    await modifierLigneFourniture(ligne.id, { quantite: q });
    notifier('Quantité enregistrée');
  }

  async function changerFourniture(ligne, fournitureId) {
    const f = fournituresParId.get(fournitureId);
    if (f) {
      await modifierLigneFourniture(ligne.id, { fournitureId, prixFige: figerPrixFourniture(f) });
      notifier('Fourniture enregistrée');
    }
  }

  async function retirerFourniture(ligne) {
    await supprimerLigneFourniture(ligne.id);
    notifier('Fourniture retirée du projet', {
      action: { libelle: 'Annuler', executer: () => restaurerLigneFourniture(ligne.id) },
    });
  }

  let ajoutFournitureOuvert = $state(false);
  let champFourniture = $state();
  let fournitureChoisie = $state('');
  let quantiteFourniture = $state('');
  let erreurFourniture = $state('');
  let fournitureSelectionnee = $derived(fournituresParId.get(fournitureChoisie));

  async function ouvrirAjoutFourniture() {
    ajoutFournitureOuvert = true;
    await tick();
    champFourniture.focus();
  }

  function fermerAjoutFourniture() {
    ajoutFournitureOuvert = false;
    fournitureChoisie = '';
    quantiteFourniture = '';
    erreurFourniture = '';
  }

  async function ajouterFourniture(e) {
    e.preventDefault();
    const f = fournitureSelectionnee;
    const q = lireNombre(quantiteFourniture);
    if (!f) {
      erreurFourniture = 'Fais les choses bien... Choisis une fourniture.';
      return;
    }
    if (!quantiteValide(q, f)) {
      erreurFourniture = enCentimetres(f)
        ? 'La longueur doit être un nombre en cm supérieur à 0 (exemple: 30).'
	: 'Le nombre de pièces doit être un nombre entier (exemple: 2).'
      return;
    }
    await ajouterLigneFourniture(projetId, f, q);
    fournitureChoisie = '';
    quantiteFourniture = '';
    erreurFourniture = '';
    champFourniture.focus();
  }
</script>

<a class="retour" href="#/projets"><ArrowLeft size={18} /> Projets</a>

{#if $projet === null || $projet?.deleted}
  <p class="vide">Ce projet n'existe pas ou a été supprimé.</p>
{:else if $projet}
  <input class="titre-projet" value={$projet.nom} onchange={renommer} aria-label="Nom du projet" />

  <div class="carte resume">
    <div>
      <small>Coût des matières</small>
      <span class="montant">{formatEuros(total.total)}{total.incomplet ? ' *' : ''}</span>
    </div>
    <div class="resume-detail">
      <span>Tissus : {formatEuros(total.tissus)}</span>
      <span>Fournitures : {formatEuros(total.fournitures)}</span>
    </div>
  </div>

  {#if total.incomplet}
    <p class="avertissement">* Certaines lignes ne peuvent pas être calculées: il manque la laize du tissu.</p>
  {/if}

  {#if !prixAJour}
    <div class="avertissement">
      <span>Le prix de certains tissus a changé depuis leur ajout.</span>
      <button onclick={mettreAJourPrix}><RefreshCw size={18} /> Mettre à jour</button>
    </div>
  {/if}

  <h2>Tissus utilisés</h2>
  
  <div class="carte lignes">
    {#if nbLignes > 0}
      <div class="ligne ligne-entete" aria-hidden="true">
        <span>Tissu</span>
	<span>Quantité</span>
	<span>Coût</span>
	<span></span>
      </div>
    {:else if !ajoutOuvert}
      <p class="vide">Aucun tissu dans ce projet pour l'instant.</p>
    {/if}

    <ul>
      {#each $lignes ?? [] as ligne (ligne.id)}
        {@const tissu = tissusParId.get(ligne.tissuId)}
        {@const cout = coutLigne(ligne)}
        <li class="ligne">
          <select 
	    class="ligne-tissu"
	    value={ligne.tissuId} 
	    onchange={(e) => changerTissu(ligne, e.currentTarget.value)}
	    aria-label="Tissu"
	  >
	    {#if tissu?.deleted}
	      <option value={ligne.tissuId}>{tissu.nom} (supprimé)</option>
	    {/if}
	    {#each tissusDispo as t (t.id)}
	      <option value={t.id}>{t.nom}</option>
	    {/each}
	  </select>

	  <div class="ligne-qte">
	    <input
	      value={String(ligne.quantite).replace('.', ',')}
	      inputmode="decimal"
	      onchange={(e) => changerQuantite(ligne, e)}
	      aria-label="Quantité"
	    />
	    <select 
	      value={ligne.unite} 
	      onchange={(e) => changerUnite(ligne, e)}
	      aria-label="Unité"
	    >
	      <option value='m'>m</option>
	      <option value='m2'>m²</option>
	    </select>
	  </div>

	  <div class="ligne-cout">
	    <strong class:incalculable={cout === null}>{formatEuros(cout)}</strong>
	    <small>× {formatParUnite(prixUnitaire(ligne), ligne.unite)}</small>
	    {#if prixDifferent(ligne.prixFige, tissu)}
	      <small class="ancien-prix" title="Le prix de ce tissu a changé depuis son ajout">ancien prix</small>
	    {/if}
	  </div>

	  <button
            class="icone fantome danger"
	    onclick={() => retirer(ligne)}
	    aria-label="Retirer ce tissu"
	    title="Retirer ce tissu"
	  >
	    <X size={18} />
	  </button>
        </li>
      {/each}
    </ul>
    
    {#if ajoutOuvert}
      <form class="ligne-ajout" onsubmit={ajouter}>
        <select class="ligne-tissu" bind:this={champTissu} bind:value={tissuChoisi} aria-label="Tissu à ajouter">
	  <option value="" disabled>Choisir un tissu...</option>
	  {#each tissusDispo as t (t.id)}
	    <option value={t.id}>{t.nom}</option>
	  {/each}
	</select>
	<div class="ligne-qte">
	  <input bind:value={quantite} inputmode="decimal" placeholder="0,5" aria-label="Quantité" />
	  <select bind:value={unite} aria-label="Unité">
	    <option value="m">m</option>
	    <option value="m2">m²</option>
	  </select>
	</div>
	<button type="submit" class="icone" aria-label="Ajouter" title="Ajouter"><Check size={18} /></button>
	<button type="button" class="icone fantome" onclick={fermerAjout} aria-label="Fermer" title="Fermer">
	  <X size={18} />
	</button>
	{#if erreur}
	  <p class="erreur">{erreur}</p>
	{/if}
      </form>
    {:else if tissusDispo.length === 0}
      <p class="vide">Ajoute d'abord des tissus dans l'onglet <a href="#/tissus">Tissus</a>.</p>
    {:else}
      <button class="bouton-ajout-ligne" onclick={ouvrirAjout}><Plus size={18} /> Ajouter un tissu</button>
    {/if}
  </div>

  <h2>Fournitures utilisées</h2>

  <div class="carte lignes">
    {#if nbFournitures > 0}
      <div class="ligne ligne-entete" aria-hidden="true">
        <span>Fourniture</span>
	<span>Quantité</span>
	<span>Coût</span>
	<span></span>
      </div>
    {:else if !ajoutFournitureOuvert}
      <p class="vide">Aucune fourniture dans ce projet pour l'instant.</p>
    {/if}

    <ul>
      {#each $lignesF ?? [] as ligne (ligne.id)}
        {@const fourniture = fournituresParId.get(ligne.fournitureId)}
	{@const cout = coutLigneFourniture(ligne)}
	<li class="ligne">
          <select
	    class="ligne-tissu"
	    value={ligne.fournitureId}
	    onchange={(e) => changerFourniture(ligne, e.currentTarget.value)}
	    aria-label="Fourniture"
	  >
	    {#if fourniture?.deleted}
	      <option value={ligne.founitureId}>{fourniture.nom} (supprimée)</option>
	    {/if}
	    {#each fournituresDispo as f (f.id)}
	      <option value={f.id}>{f.nom}</option>
	    {/each}
	  </select>

	  <div class="ligne-qte">
	    <input
	      value={String(ligne.quantite).replace('.', ',')}
	      inputmode="decimal"
	      onchange={(e) => changerQuantiteFourniture(ligne, e)}
	      aria-label="Quantité"
	    />
	    <span class="unite">{uniteFourniture(ligne.prixFige, ligne.quantite)}</span>
	  </div>

	  <div class="ligne-cout">
            <strong class:incalculable={cout === null}>{formatEuros(cout)}</strong>
	    <small>× {detailPrixFourniture(ligne.prixFige)}</small>
	    {#if prixFournitureDifferent(ligne.prixFige, fourniture)}
	      <small class="ancien-prix" title="Le prix de cette fourniture a changé depuis son ajout">ancien prix</small>
	    {/if}
	  </div>

	  <button
	    class="icone fantome dange"
	    onclick={() => retirerFourniture(ligne)}
	    aria-label="Retirer cette fourniture"
	    title="Retirer cette fourniture"
	  >
	    <X size={18} />
	  </button>
	</li>
      {/each}
    </ul>

    {#if ajoutFournitureOuvert}
      <form class="ligne-ajout" onsubmit={ajouterFourniture}>
        <select
	  class="ligne-tissu"
	  bind:this={champFourniture}
	  bind:value={fournitureChoisie}
	  aria-label="Fourniture à ajouter"
	>
          <option value="" disabled>Choisir une fourniture...</option>
	  {#each fournituresDispo as f (f.id)}
	    <option value={f.id}>{f.nom}</option>
	  {/each}
	</select>
	<div class="ligne-qte">
          <input
	    bind:value={quantiteFourniture}
	    inputmode="decimal"
	    placeholder={fournitureSelectionnee && enCentimetres(fournitureSelectionnee) ? '30' : '1'}
	    aria-label="Quantité"
	  />
	  <span class="unite">
            {fournitureSelectionnee ? uniteFourniture(fournitureSelectionnee) : ''}
	  </span>
	</div>
	<button type="submit" class="icone" aria-label="Ajouter" title="Ajouter"><Check size={18} /></button>
	<button
	  type="button"
	  class="icone fantome"
	  onclick={fermerAjoutFourniture}
	  aria-label="Fermer"
	  title="Fermer"
	>
	  <X size={18} />
	</button>
	{#if erreurFourniture}
	  <p class="erreur">{erreurFourniture}</p>
	{/if}
      </form>
    {:else if fournituresDispo.length === 0}
      <p class="vide">Ajoute d'abord des fournitures dans l'onglet <a href="#/fournitures">Fournitures</a>.</p>
    {:else}
      <button class="bouton-ajout-ligne" onclick={ouvrirAjoutFourniture}>
        <Plus size={18} /> Ajouter une fourniture
      </button>
    {/if}
  </div>

  <h2>Notes</h2>
  <textarea
    class="notes"
    value={$projet.notes ?? ''}
    onchange={changerNotes}
    rows="3"
    placeholder="Patron, temps passé, client..."
  ></textarea>

  <div class="actions-bas">
    <button onclick={dupliquer}><Copy size={18} /> Dupliquer le projet</button>
  </div>
{/if}

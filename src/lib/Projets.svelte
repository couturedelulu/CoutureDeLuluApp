<script>
  import { liveQuery } from 'dexie';
  import { 
    listerProjets, 
    ajouterProjet, 
    supprimerProjet, 
    lignesActives, 
    restaurerProjet,
    lignesFournituresActives,
  } from './db.js';
  import { totalProjet} from './calcul.js';
  import { formatEuros, formatDateCourte, correspond, pluriel } from './format.js';
  import { Plus, Trash2 } from '@lucide/svelte';
  import { confirmer } from './confirmation.svelte.js';
  import Recherche from './Recherche.svelte';
  import { notifier } from './notifications.svelte.js';
  import Pastille from './Pastille.svelte';

  const projets = liveQuery(listerProjets);
  const lignes = liveQuery(lignesActives);
  const lignesFournitures = liveQuery(lignesFournituresActives);

  let nom = $state('');
  let recherche = $state('');

  let resumes = $derived(
    ($projets ?? [])
      .filter((p) => correspond(p.nom, recherche) || correspond(p.notes, recherche))
      .map((projet) => {
        const sesLignes = ($lignes ?? []).filter((l) => l.projetId === projet.id);
	const sesFournitures = ($lignesFournitures ?? []).filter((l) => l.projetId === projet.id)
        return { 
	  ...projet, 
	  nbTissus: sesLignes.length,
	  nbFournitures: sesFournitures.length,
	  modifieLe: Math.max(
	    projet.updatedAt,
	    ...sesLignes.map((l) => l.updatedAt),
	    ...sesFournitures.map((l) => l.updatedAt),
	  ),
	  ...totalProjet(sesLignes, sesFournitures) 
	};
      }),
  );

  async function creer(e) {
    e.preventDefault();
    if (!nom.trim()) return;
    const projet = await ajouterProjet(nom.trim());
    nom = '';
    location.hash = `#/projets/${projet.id}`;
  }

  async function supprimer(projet) {
    const ok =  await confirmer({
      titre: `Supprimer " ${projet.nom} " ?`,
      message: 'Le projet sera supprimé.',
      libelleOk: 'Supprimer',
      danger: true,
    });
    if (!ok) return;
    await supprimerProjet(projet.id);
    notifier(`" ${projet.nom} " supprimé`, {
      action: { libelle: 'Annuler', executer: () => restaurerProjet(projet.id) },
    });
  }
</script>

<h1>Projets</h1>

<form class="ajout-rapide" onsubmit={creer}>
  <input bind:value={nom} placeholder="Nom du nouveau projet (ex. Trousse zippée)" aria-label="Nom du nouveau projet" />
  <button type="submit" disabled={!nom.trim()}><Plus size={18} /> Créer</button>
</form>

{#if $projets?.length === 0}
  <p>Aucun projet pour l'instant. Donne un nom à ta première création ci-dessus.</p>
{/if}

{#if $projets?.length > 5 || recherche}
  <Recherche bind:valeur={recherche} placeholder="Rechercher un projet..." />
{/if}

{#if recherche && resumes.length === 0}
  <p class="vide">Aucun projet ne correspond à " {recherche} ".</p>
{/if}

<ul class="liste">
  {#each resumes as projet (projet.id)}
    <li class="element">
      <a class="element-lien" href="#/projets/{projet.id}">
        <Pastille texte={projet.nom} />
	<div class="element-infos">
	  <span class="element-titre">{projet.nom}</span>
	  <span class="element-sous-titre">
	    {pluriel(projet.nbTissus, 'tissu')}
	    {#if projet.nbFournitures > 0}· {pluriel(projet.nbFournitures, 'fourniture')}{/if}
	    · <span class="insecable"> modifié le {formatDateCourte(projet.modifieLe)}</span>
	  </span>
	</div>
	<div class="element-prix" title={projet.incomplet ? 'Total incomplet: laize manquante' : ''}>
	  {formatEuros(projet.total)}{projet.incomplet ? '*' : ''}
	  <small>de matières</small>
	</div>
      </a>
      <div class="element-actions">
        <button
	  class="icone fantome danger"
	  onclick={() => supprimer(projet)}
	  aria-label="Supprimer"
	  title="Supprimer"
	>
	  <Trash2 size={18} />
	</button>
      </div>
    </li>
  {/each}
</ul>


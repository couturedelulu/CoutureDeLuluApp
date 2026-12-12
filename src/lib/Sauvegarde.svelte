<script>
  import { telechargerSauvegarde, importerFichier, derniereSauvegarde } from './sauvegarde.js';
  import { Download, Upload } from '@lucide/svelte';

  let derniere = $state(derniereSauvegarde());
  let message = $state('');
  let erreur = $state('');

  async function exporter() {
    erreur = '';
    await telechargerSauvegarde();
    derniere = derniereSauvegarde();
    message = 'Sauvegarde téléchargée. Range le fichier en lieu sûr (clé USB, cloud,...).'
  }

  async function importer(e) {
    const fichier = e.currentTarget.files[0];
    e.currentTarget.value = '';
    if (!fichier) return;

    message = '';
    erreur = '';
    try {
      const b = await importerFichier(fichier);
      message = `Import terminé: ${b.ajoutes} ajouté(s), ${b.misAJour} mis à jour, ${b.inchanges} déjà à jour.`;
    } catch (err) {
      erreur = err.message;
    }
  }
</script>

<h1>Sauvegarde</h1>

<p>
  Les données sont enregistrés <strong>sur cet appareil</strong>, dans le navigateur.
  Pense à télécharger une sauvegarde régulièrement.
</p>
<p>
  Dernière sauvegarde:
  {derniere ? new Date(derniere).toLocaleString('fr-FR') : 'jamais'}
</p>
<button onclick={exporter}><Download size={18} /> Télécharger une sauvegarde</button>

<h2>Restaurer</h2>
<p>
  Les données du fichier sont <strong>fusionnées</strong> avec celles de l'appareil:
  rien n'est effacé, et pour chaque élément la version la plus récente est conservée.
</p>
<label class="bouton">
  <Upload size={18} /> Choisir un fichier...
  <input type="file" accept=".json,application/json" onchange={importer} hidden/>
</label>

{#if message}
  <p class="succes">{message}</p>
{/if}
{#if erreur}
  <p class="erreur">{erreur}</p>
{/if}

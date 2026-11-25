mod ajustements;
mod base;
mod bibliotheque;
mod courses;
mod edition;
#[cfg(test)]
mod essais;
mod etiquettes;
#[cfg(desktop)]
mod lien;
mod modification;
mod sauvegarde;
mod suppressions;
mod voyages;

use ajustements::{AjoutALaBibliotheque, AjoutAuVoyage};
use base::{ouvrir_ou_signaler, Base};
use bibliotheque::{Bibliotheque, CategorieModele, Etiquette, GroupeEtiquettes, ObjetModele};
use modification::ModificationDuVoyage;
use sauvegarde::ContenuComplet;
use std::fs;
use tauri::{AppHandle, Manager, State};
use voyages::{EtatObjet, Voyage, VoyageComplet};

fn chemin_de_la_base(app: &AppHandle) -> Result<std::path::PathBuf, String> {
    let dossier = app.path().app_data_dir().map_err(|e| e.to_string())?;
    fs::create_dir_all(&dossier).map_err(|e| e.to_string())?;
    Ok(dossier.join("baluchon.sqlite3"))
}

#[tauri::command]
fn lister_voyages(base: State<'_, Base>) -> Result<Vec<Voyage>, String> {
    base.lister_voyages()
}

#[tauri::command]
fn bibliotheque_installee(base: State<'_, Base>) -> Result<bool, String> {
    base.bibliotheque_installee()
}

#[tauri::command]
fn installer_bibliotheque(
    base: State<'_, Base>,
    bibliotheque: Bibliotheque,
    langue: String,
) -> Result<bool, String> {
    base.installer_bibliotheque(&bibliotheque, &langue)
}

#[tauri::command]
fn lire_bibliotheque(base: State<'_, Base>) -> Result<Bibliotheque, String> {
    base.lire_bibliotheque()
}

#[tauri::command]
fn lire_tout(base: State<'_, Base>) -> Result<ContenuComplet, String> {
    base.lire_tout()
}

#[tauri::command]
fn remplacer_tout(base: State<'_, Base>, contenu: ContenuComplet) -> Result<(), String> {
    base.remplacer_tout(&contenu)
}

// Ordinateur seulement : sur Android, la page passe par l'activité (window.BaluchonAndroid.deposer).
#[cfg(desktop)]
#[tauri::command]
fn deposer_dans_telechargements(
    app: AppHandle,
    nom: String,
    texte: String,
) -> Result<&'static str, String> {
    let dossier = app.path().download_dir().map_err(|e| e.to_string())?;
    sauvegarde::deposer(&dossier, &nom, &texte)
}

// Ordinateur seulement : sur Android, la page passe par l'activité (window.BaluchonAndroid.ouvrirLien).
#[cfg(desktop)]
#[tauri::command]
fn ouvrir_lien(adresse: String) -> Result<(), String> {
    lien::ouvrir(&adresse)
}

#[tauri::command]
fn enregistrer_categorie(base: State<'_, Base>, categorie: CategorieModele) -> Result<(), String> {
    base.enregistrer_categorie(&categorie)
}

#[tauri::command]
fn enregistrer_objet(base: State<'_, Base>, objet: ObjetModele) -> Result<(), String> {
    base.enregistrer_objet(&objet)
}

#[tauri::command]
fn ranger_categories(
    base: State<'_, Base>,
    ids: Vec<String>,
    modifie_le: String,
) -> Result<(), String> {
    base.ranger_categories(&ids, &modifie_le)
}

#[tauri::command]
fn enregistrer_groupe(base: State<'_, Base>, groupe: GroupeEtiquettes) -> Result<(), String> {
    base.enregistrer_groupe(&groupe)
}

#[tauri::command]
fn enregistrer_etiquette(base: State<'_, Base>, etiquette: Etiquette) -> Result<(), String> {
    base.enregistrer_etiquette(&etiquette)
}

#[tauri::command]
fn ranger_groupes(
    base: State<'_, Base>,
    ids: Vec<String>,
    modifie_le: String,
) -> Result<(), String> {
    base.ranger_groupes(&ids, &modifie_le)
}

#[tauri::command]
fn ranger_etiquettes(
    base: State<'_, Base>,
    groupe_id: String,
    ids: Vec<String>,
    modifie_le: String,
) -> Result<(), String> {
    base.ranger_etiquettes(&groupe_id, &ids, &modifie_le)
}

#[tauri::command]
fn supprimer_etiquette(base: State<'_, Base>, id: String) -> Result<(), String> {
    base.supprimer_etiquette(&id)
}

#[tauri::command]
fn supprimer_groupe(base: State<'_, Base>, id: String) -> Result<(), String> {
    base.supprimer_groupe(&id)
}

#[tauri::command]
fn supprimer_categorie(base: State<'_, Base>, id: String) -> Result<(), String> {
    base.supprimer_categorie(&id)
}

#[tauri::command]
fn supprimer_objet(base: State<'_, Base>, id: String) -> Result<(), String> {
    base.supprimer_objet(&id)
}

#[tauri::command]
fn retablir_bibliotheque(base: State<'_, Base>, extrait: Bibliotheque) -> Result<(), String> {
    base.retablir_bibliotheque(&extrait)
}

#[tauri::command]
fn creer_voyage(base: State<'_, Base>, contenu: VoyageComplet) -> Result<(), String> {
    base.creer_voyage(&contenu)
}

#[tauri::command]
fn supprimer_voyage(base: State<'_, Base>, id: String) -> Result<(), String> {
    base.supprimer_voyage(&id)
}

#[tauri::command]
fn lire_voyage(base: State<'_, Base>, id: String) -> Result<Option<VoyageComplet>, String> {
    base.lire_voyage(&id)
}

#[tauri::command]
fn regler_dans_le_sac(
    base: State<'_, Base>,
    id: String,
    dans_le_sac: i64,
    achetes: i64,
    modifie_le: String,
) -> Result<(), String> {
    base.regler_dans_le_sac(&id, dans_le_sac, achetes, &modifie_le)
}

#[tauri::command]
fn regler_achats(
    base: State<'_, Base>,
    id: String,
    a_acheter: bool,
    achetes: i64,
    modifie_le: String,
) -> Result<(), String> {
    base.regler_achats(&id, a_acheter, achetes, &modifie_le)
}

#[tauri::command]
fn etats_des_objets(base: State<'_, Base>) -> Result<Vec<EtatObjet>, String> {
    base.etats_des_objets()
}

#[tauri::command]
fn ajouter_au_voyage(base: State<'_, Base>, ajout: AjoutAuVoyage) -> Result<(), String> {
    base.ajouter_au_voyage(&ajout)
}

#[tauri::command]
fn retablir_dans_le_voyage(base: State<'_, Base>, ajout: AjoutAuVoyage) -> Result<(), String> {
    base.retablir_dans_le_voyage(&ajout)
}

#[tauri::command]
fn regler_quantite(
    base: State<'_, Base>,
    id: String,
    quantite: i64,
    dans_le_sac: i64,
    achetes: i64,
    modifie_le: String,
) -> Result<(), String> {
    base.regler_quantite(&id, quantite, dans_le_sac, achetes, &modifie_le)
}

#[tauri::command]
fn renommer_objet_du_voyage(
    base: State<'_, Base>,
    id: String,
    nom: String,
    modifie_le: String,
) -> Result<(), String> {
    base.renommer_objet_du_voyage(&id, &nom, &modifie_le)
}

#[tauri::command]
fn retirer_du_voyage(base: State<'_, Base>, id: String) -> Result<(), String> {
    base.retirer_du_voyage(&id)
}

#[tauri::command]
fn ajouter_a_la_bibliotheque(
    base: State<'_, Base>,
    ajout: AjoutALaBibliotheque,
) -> Result<(), String> {
    base.ajouter_a_la_bibliotheque(&ajout)
}

#[tauri::command]
fn modifier_voyage(
    base: State<'_, Base>,
    modification: ModificationDuVoyage,
) -> Result<(), String> {
    base.modifier_voyage(&modification)
}

#[tauri::command]
fn marquer_retire(base: State<'_, Base>, id: String, modifie_le: String) -> Result<(), String> {
    base.marquer_retire(&id, &modifie_le)
}

#[tauri::command]
fn garder_dans_le_voyage(
    base: State<'_, Base>,
    id: String,
    quantite: i64,
    quantite_manuelle: bool,
    achetes: i64,
    modifie_le: String,
) -> Result<(), String> {
    base.garder_dans_le_voyage(&id, quantite, quantite_manuelle, achetes, &modifie_le)
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let contexte = tauri::generate_context!();
    // Version de développement d'ordinateur : jamais sur les vraies données. Refusée avant de construire
    // l'appli, donc sans qu'aucune fenêtre (ni son stockage) ne s'ouvre.
    #[cfg(all(desktop, debug_assertions))]
    if !contexte.config().identifier.ends_with(".essai") {
        eprintln!(
            "Version de développement : lancer avec « pnpm bureau » pour ne pas toucher aux vraies données"
        );
        std::process::exit(1);
    }
    tauri::Builder::default()
        .setup(|app| {
            let base = match chemin_de_la_base(app.handle()) {
                Ok(chemin) => ouvrir_ou_signaler(|| Base::ouvrir(&chemin)),
                Err(cause) => {
                    let message = format!("La base locale n'a pas pu s'ouvrir : {cause}");
                    eprintln!("{message}");
                    Base::en_panne(message)
                }
            };
            app.manage(base);
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            lister_voyages,
            bibliotheque_installee,
            installer_bibliotheque,
            lire_bibliotheque,
            lire_tout,
            remplacer_tout,
            #[cfg(desktop)]
            deposer_dans_telechargements,
            #[cfg(desktop)]
            ouvrir_lien,
            enregistrer_categorie,
            enregistrer_objet,
            ranger_categories,
            enregistrer_groupe,
            enregistrer_etiquette,
            ranger_groupes,
            ranger_etiquettes,
            supprimer_etiquette,
            supprimer_groupe,
            supprimer_categorie,
            supprimer_objet,
            retablir_bibliotheque,
            creer_voyage,
            lire_voyage,
            supprimer_voyage,
            regler_dans_le_sac,
            regler_achats,
            etats_des_objets,
            ajouter_au_voyage,
            retablir_dans_le_voyage,
            regler_quantite,
            renommer_objet_du_voyage,
            retirer_du_voyage,
            ajouter_a_la_bibliotheque,
            modifier_voyage,
            marquer_retire,
            garder_dans_le_voyage
        ])
        .run(contexte)
        .expect("Zou Baluchon n'a pas pu démarrer");
}

// La base locale SQLite : ouverture et migrations. Les lectures et écritures vivent par sujet
// (bibliotheque.rs, voyages.rs) ; les commandes Tauri (lib.rs) ne font que relayer.
use rusqlite::{Connection, Params, Row};
use std::{
    ops::Deref,
    path::Path,
    sync::{Mutex, MutexGuard},
    time::Duration,
};

const MIGRATIONS: [&str; 8] = [
    include_str!("../migrations/001_initial.sql"),
    include_str!("../migrations/002_bibliotheque_et_voyages.sql"),
    include_str!("../migrations/003_dans_le_sac_en_pieces.sql"),
    include_str!("../migrations/004_etiquettes.sql"),
    include_str!("../migrations/005_achats_en_pieces.sql"),
    include_str!("../migrations/006_pieces_a_sortir.sql"),
    include_str!("../migrations/007_objets_ecartes.sql"),
    include_str!("../migrations/008_composition_et_semaine.sql"),
];

// Une base qui n'a pas pu s'ouvrir reste gérée par l'appli, avec sa cause : chaque lecture la rend
// à l'écran au lieu d'une erreur obscure d'état absent.
pub struct Base {
    connexion: Mutex<Option<Connection>>,
    panne: Option<String>,
}

pub struct Connexion<'a>(MutexGuard<'a, Option<Connection>>);

impl Deref for Connexion<'_> {
    type Target = Connection;
    fn deref(&self) -> &Connection {
        self.0.as_ref().expect("connexion présente hors panne")
    }
}

// Les erreurs SQLite remontent à l'écran sous forme de texte : les commandes Tauri renvoient String.
pub fn en_texte(erreur: rusqlite::Error) -> String {
    erreur.to_string()
}

// Toutes les lignes d'une requête, lues par `lire`.
pub fn lire_lignes<T, P: Params>(
    connexion: &Connection,
    sql: &str,
    parametres: P,
    lire: fn(&Row<'_>) -> rusqlite::Result<T>,
) -> Result<Vec<T>, String> {
    let mut requete = connexion.prepare(sql).map_err(en_texte)?;
    let lignes = requete.query_map(parametres, lire).map_err(en_texte)?;
    lignes.collect::<Result<_, _>>().map_err(en_texte)
}

// Version du schéma déjà appliquée ; 0 pour une base neuve, où la table n'existe pas encore (la
// requête échoue alors avec une erreur SQLite, pas seulement « aucune ligne »).
fn version_du_schema(connexion: &Connection) -> i64 {
    connexion
        .query_row(
            "SELECT COALESCE(MAX(version), 0) FROM schema_migrations",
            [],
            |r| r.get(0),
        )
        .unwrap_or(0)
}

// Chaque migration s'applique en une seule opération avec son numéro : interrompue, elle ne laisse
// rien de partiel, et elle sera rejouée entière au lancement suivant. Les clés étrangères sont suspendues
// pendant une migration (une table reconstruite ne doit pas emporter ses enfants par cascade), puis
// revérifiées avant de valider et toujours rétablies.
fn migrer(connexion: &Connection) -> Result<(), String> {
    for (indice, sql) in MIGRATIONS.iter().enumerate() {
        let version = indice as i64 + 1;
        if version_du_schema(connexion) >= version {
            continue;
        }
        connexion
            .execute_batch("PRAGMA foreign_keys = OFF;")
            .map_err(|e| e.to_string())?;
        let resultat = appliquer(connexion, sql, version);
        connexion
            .execute_batch("PRAGMA foreign_keys = ON;")
            .map_err(|e| e.to_string())?;
        resultat?;
    }
    Ok(())
}

fn appliquer(connexion: &Connection, sql: &str, version: i64) -> Result<(), String> {
    let tx = connexion
        .unchecked_transaction()
        .map_err(|e| e.to_string())?;
    tx.execute_batch(sql).map_err(|e| e.to_string())?;
    let orphelines: i64 = tx
        .query_row("SELECT COUNT(*) FROM pragma_foreign_key_check", [], |r| {
            r.get(0)
        })
        .map_err(|e| e.to_string())?;
    if orphelines > 0 {
        return Err(format!(
            "La migration {version} laisse {orphelines} ligne(s) sans parent."
        ));
    }
    tx.execute(
        "INSERT INTO schema_migrations (version) VALUES (?1)",
        [version],
    )
    .map_err(|e| e.to_string())?;
    tx.commit().map_err(|e| e.to_string())
}

impl Base {
    pub fn ouvrir(chemin: &Path) -> Result<Base, String> {
        let connexion = Connection::open(chemin).map_err(|e| e.to_string())?;
        connexion
            .execute_batch("PRAGMA foreign_keys = ON;")
            .map_err(|e| e.to_string())?;
        migrer(&connexion)?;
        Ok(Base {
            connexion: Mutex::new(Some(connexion)),
            panne: None,
        })
    }

    pub fn en_panne(cause: String) -> Base {
        Base {
            connexion: Mutex::new(None),
            panne: Some(cause),
        }
    }

    pub fn connexion(&self) -> Result<Connexion<'_>, String> {
        if let Some(cause) = &self.panne {
            return Err(cause.clone());
        }
        self.connexion
            .lock()
            .map(Connexion)
            .map_err(|_| "La base locale est verrouillée.".to_owned())
    }
}

// Essaie d'ouvrir la base, réessaie une fois après une courte pause ; après deux échecs, écrit la
// cause sur la sortie d'erreur et rend une base en panne ; sur Android, la cause n'arrive au journal que par
// l'erreur rendue à la page (console.error de src/main.js).
pub fn ouvrir_ou_signaler(ouvrir: impl Fn() -> Result<Base, String>) -> Base {
    match ouvrir() {
        Ok(base) => base,
        Err(_) => {
            std::thread::sleep(Duration::from_millis(300));
            ouvrir().unwrap_or_else(|cause| {
                let message = format!("La base locale n'a pas pu s'ouvrir : {cause}");
                eprintln!("{message}");
                Base::en_panne(message)
            })
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::essais::{base_jetable, Dossier};

    fn version(base: &Base) -> i64 {
        base.connexion()
            .unwrap()
            .query_row("SELECT MAX(version) FROM schema_migrations", [], |r| {
                r.get(0)
            })
            .unwrap()
    }

    #[test]
    fn une_base_neuve_est_a_la_derniere_version() {
        let (_dossier, base) = base_jetable();
        assert_eq!(version(&base), MIGRATIONS.len() as i64);
    }

    #[test]
    fn rouvrir_une_base_garde_ses_donnees_sans_rejouer_les_migrations() {
        let dossier = Dossier::nouveau();
        let chemin = dossier.chemin.join("essai.sqlite3");
        {
            let base = Base::ouvrir(&chemin).unwrap();
            base.connexion()
                .unwrap()
                .execute(
                    "INSERT INTO voyage (id, nom, depart, retour, femmes, hommes, enfants, modifie_le)
                     VALUES ('v1', 'Vercors', '2026-10-10', '2026-10-13', 1, 1, 0, '2026-10-06T09:00:00Z')",
                    [],
                )
                .unwrap();
        }
        let base = Base::ouvrir(&chemin).unwrap();
        assert_eq!(base.lister_voyages().unwrap().len(), 1);
        assert_eq!(version(&base), MIGRATIONS.len() as i64);
    }

    #[test]
    fn la_migration_002_garde_les_voyages_de_la_phase_1() {
        let dossier = Dossier::nouveau();
        let chemin = dossier.chemin.join("phase1.sqlite3");
        {
            let connexion = Connection::open(&chemin).unwrap();
            connexion.execute_batch(MIGRATIONS[0]).unwrap();
            connexion
                .execute("INSERT INTO schema_migrations (version) VALUES (1)", [])
                .unwrap();
            connexion
                .execute(
                    "INSERT INTO voyage (id, nom, destination, depart, retour, voyageurs, modifie_le)
                     VALUES ('v1', 'Vercors', 'Autrans', '2026-10-10', '2026-10-13', 2, 'x')",
                    [],
                )
                .unwrap();
        }
        let base = Base::ouvrir(&chemin).unwrap();
        assert_eq!(version(&base), MIGRATIONS.len() as i64);
        assert_eq!(base.lister_voyages().unwrap()[0].nom, "Vercors");
        assert!(!base.bibliotheque_installee().unwrap());
    }

    #[test]
    fn la_migration_003_convertit_les_coches_en_pieces() {
        let dossier = Dossier::nouveau();
        let chemin = dossier.chemin.join("phase2.sqlite3");
        {
            let connexion = Connection::open(&chemin).unwrap();
            connexion
                .execute_batch("PRAGMA foreign_keys = ON;")
                .unwrap();
            for (indice, sql) in MIGRATIONS[0..2].iter().enumerate() {
                connexion.execute_batch(sql).unwrap();
                connexion
                    .execute(
                        "INSERT INTO schema_migrations (version) VALUES (?1)",
                        [indice as i64 + 1],
                    )
                    .unwrap();
            }
            connexion
                .execute_batch(
                    "INSERT INTO voyage (id, nom, depart, retour, voyageurs, modifie_le)
                       VALUES ('v1', 'Vercors', '2026-10-10', '2026-10-13', 2, 'x');
                     INSERT INTO categorie_du_voyage (id, voyage_id, nom, icone, couleur, ordre, modifie_le)
                       VALUES ('c1', 'v1', 'Repas', 'i', 'c', 1, 'x');
                     INSERT INTO objet_du_voyage (id, voyage_id, categorie_id, nom, regle, valeur, par_personne,
                       consommable, quantite, dans_le_sac, modifie_le)
                       VALUES ('o1', 'v1', 'c1', 'Repas', 'fixe', 16, 0, 1, 16, 1, 'x'),
                              ('o2', 'v1', 'c1', 'Thé', 'fixe', 2, 0, 1, 2, 0, 'x');",
                )
                .unwrap();
        }
        let base = Base::ouvrir(&chemin).unwrap();
        assert_eq!(version(&base), MIGRATIONS.len() as i64);
        let voyage = base.lire_voyage("v1").unwrap().unwrap();
        assert_eq!(voyage.voyage.nom, "Vercors");
        assert_eq!(voyage.categories.len(), 1);
        let pieces: Vec<_> = voyage
            .objets
            .iter()
            .map(|o| (o.id.as_str(), o.dans_le_sac))
            .collect();
        assert_eq!(pieces, vec![("o1", 16), ("o2", 0)]);
    }

    #[test]
    fn la_migration_004_garde_bibliotheque_et_voyages() {
        let dossier = Dossier::nouveau();
        let chemin = dossier.chemin.join("phase3.sqlite3");
        {
            let connexion = Connection::open(&chemin).unwrap();
            connexion
                .execute_batch("PRAGMA foreign_keys = ON;")
                .unwrap();
            for (indice, sql) in MIGRATIONS[0..3].iter().enumerate() {
                connexion.execute_batch(sql).unwrap();
                connexion
                    .execute(
                        "INSERT INTO schema_migrations (version) VALUES (?1)",
                        [indice as i64 + 1],
                    )
                    .unwrap();
            }
            connexion
                .execute_batch(
                    "INSERT INTO categorie_modele (id, nom, icone, couleur, ordre, toujours_incluse, modifie_le)
                       VALUES ('cm1', 'Repas', 'i', 'c', 0, 1, 'x');
                     INSERT INTO objet_modele (id, categorie_id, nom, regle, valeur, plafond, par_personne,
                       consommable, toujours_inclus, note, modifie_le)
                       VALUES ('om1', 'cm1', 'Thé', 'fixe', 2, NULL, 0, 1, 1, '', 'x');
                     INSERT INTO meta (cle, valeur) VALUES ('bibliotheque_installee', '1');
                     INSERT INTO voyage (id, nom, depart, retour, voyageurs, modifie_le)
                       VALUES ('v1', 'Vercors', '2026-10-10', '2026-10-13', 2, 'x');",
                )
                .unwrap();
        }
        let base = Base::ouvrir(&chemin).unwrap();
        assert_eq!(version(&base), MIGRATIONS.len() as i64);
        let bibliotheque = base.lire_bibliotheque().unwrap();
        assert_eq!(bibliotheque.categories.len(), 1);
        assert_eq!(bibliotheque.objets.len(), 1);
        assert!(bibliotheque.categories[0].etiquettes.is_empty());
        assert!(bibliotheque.objets[0].etiquettes.is_empty());
        assert!(bibliotheque.groupes.is_empty());
        assert!(bibliotheque.etiquettes.is_empty());
        let voyage = base.lire_voyage("v1").unwrap().unwrap();
        assert_eq!(voyage.voyage.nom, "Vercors");
        assert!(voyage.etiquettes.is_empty());
    }

    // Phase 9 : « acheté » devient un nombre de pièces. Un objet coché acheté, ou marqué « à acheter » et
    // déjà tout entier dans le baluchon, l'est en entier ; les autres n'ont rien d'acheté.
    #[test]
    fn la_migration_005_compte_les_pieces_achetees() {
        let dossier = Dossier::nouveau();
        let chemin = dossier.chemin.join("phase8.sqlite3");
        {
            let connexion = Connection::open(&chemin).unwrap();
            connexion
                .execute_batch("PRAGMA foreign_keys = ON;")
                .unwrap();
            for (indice, sql) in MIGRATIONS[0..4].iter().enumerate() {
                connexion.execute_batch(sql).unwrap();
                connexion
                    .execute(
                        "INSERT INTO schema_migrations (version) VALUES (?1)",
                        [indice as i64 + 1],
                    )
                    .unwrap();
            }
            connexion
                .execute_batch(
                    "INSERT INTO voyage (id, nom, depart, retour, voyageurs, modifie_le)
                       VALUES ('v1', 'Vercors', '2026-10-10', '2026-10-13', 2, 'x');
                     INSERT INTO categorie_du_voyage (id, voyage_id, nom, icone, couleur, ordre, modifie_le)
                       VALUES ('c1', 'v1', 'Repas', 'i', 'c', 0, 'x');
                     INSERT INTO objet_du_voyage (id, voyage_id, categorie_id, nom, regle, valeur,
                       par_personne, consommable, quantite, dans_le_sac, a_acheter, achete, modifie_le)
                       VALUES ('plein', 'v1', 'c1', 'Pain', 'fixe', 4, 0, 1, 4, 4, 1, 0, 'x'),
                              ('vide', 'v1', 'c1', 'Café', 'fixe', 2, 0, 1, 2, 0, 1, 0, 'x'),
                              ('coche', 'v1', 'c1', 'Thé', 'fixe', 3, 0, 1, 3, 1, 1, 1, 'x'),
                              ('sans', 'v1', 'c1', 'Pull', 'fixe', 2, 0, 0, 2, 2, 0, 0, 'x');",
                )
                .unwrap();
        }
        let base = Base::ouvrir(&chemin).unwrap();
        assert_eq!(version(&base), MIGRATIONS.len() as i64);
        let voyage = base.lire_voyage("v1").unwrap().unwrap();
        let mut achats: Vec<_> = voyage
            .objets
            .iter()
            .map(|o| (o.id.as_str(), o.achetes, o.dans_le_sac))
            .collect();
        achats.sort();
        assert_eq!(
            achats,
            vec![
                ("coche", 3, 1),
                ("plein", 4, 4),
                ("sans", 0, 2),
                ("vide", 0, 0)
            ]
        );
    }

    // Phase 10 : une pièce de trop dans le baluchon attend sa sortie (dans_le_sac > quantite) ; la table ne
    // l'interdit plus. Les achats restent bornés par la quantité.
    #[test]
    fn la_migration_006_garde_les_objets_et_permet_un_excedent() {
        let dossier = Dossier::nouveau();
        let chemin = dossier.chemin.join("phase9.sqlite3");
        {
            let connexion = Connection::open(&chemin).unwrap();
            connexion
                .execute_batch("PRAGMA foreign_keys = ON;")
                .unwrap();
            for (indice, sql) in MIGRATIONS[0..5].iter().enumerate() {
                connexion.execute_batch(sql).unwrap();
                connexion
                    .execute(
                        "INSERT INTO schema_migrations (version) VALUES (?1)",
                        [indice as i64 + 1],
                    )
                    .unwrap();
            }
            connexion
                .execute_batch(
                    "INSERT INTO voyage (id, nom, depart, retour, voyageurs, modifie_le)
                       VALUES ('v1', 'Vercors', '2026-10-10', '2026-10-13', 2, 'x');
                     INSERT INTO categorie_du_voyage (id, voyage_id, nom, icone, couleur, ordre, modifie_le)
                       VALUES ('c1', 'v1', 'Vêtements', 'i', 'c', 0, 'x');
                     INSERT INTO objet_du_voyage (id, voyage_id, categorie_id, nom, regle, valeur,
                       par_personne, consommable, quantite, dans_le_sac, a_acheter, achetes, modifie_le)
                       VALUES ('o1', 'v1', 'c1', 'T-shirts', 'fixe', 4, 0, 1, 4, 4, 1, 2, 'x');",
                )
                .unwrap();
        }
        let base = Base::ouvrir(&chemin).unwrap();
        assert_eq!(version(&base), MIGRATIONS.len() as i64);
        let objet = base.lire_voyage("v1").unwrap().unwrap().objets.remove(0);
        assert_eq!(
            (objet.quantite, objet.dans_le_sac, objet.achetes),
            (4, 4, 2)
        );
        let connexion = base.connexion().unwrap();
        connexion
            .execute(
                "UPDATE objet_du_voyage SET quantite = 3 WHERE id = 'o1'",
                [],
            )
            .unwrap();
        assert!(connexion
            .execute("UPDATE objet_du_voyage SET achetes = 4 WHERE id = 'o1'", [])
            .is_err());
        assert!(connexion
            .execute(
                "UPDATE objet_du_voyage SET dans_le_sac = -1 WHERE id = 'o1'",
                []
            )
            .is_err());
    }

    // Phase 11 : la base retient les objets écartés d'un voyage. Rien n'est reconstruit pour les voyages
    // existants (décision 3 de la conception) : ils se relisent sans écartés.
    #[test]
    fn la_migration_007_garde_les_voyages_sans_ecartes() {
        let dossier = Dossier::nouveau();
        let chemin = dossier.chemin.join("phase10.sqlite3");
        {
            let connexion = Connection::open(&chemin).unwrap();
            connexion
                .execute_batch("PRAGMA foreign_keys = ON;")
                .unwrap();
            for (indice, sql) in MIGRATIONS[0..6].iter().enumerate() {
                connexion.execute_batch(sql).unwrap();
                connexion
                    .execute(
                        "INSERT INTO schema_migrations (version) VALUES (?1)",
                        [indice as i64 + 1],
                    )
                    .unwrap();
            }
            connexion
                .execute_batch(
                    "INSERT INTO voyage (id, nom, depart, retour, voyageurs, modifie_le)
                       VALUES ('v1', 'Vercors', '2026-10-10', '2026-10-13', 2, 'x');",
                )
                .unwrap();
        }
        let base = Base::ouvrir(&chemin).unwrap();
        assert_eq!(version(&base), MIGRATIONS.len() as i64);
        let voyage = base.lire_voyage("v1").unwrap().unwrap();
        assert_eq!(voyage.voyage.nom, "Vercors");
        assert_eq!(voyage.ecartes, Vec::<String>::new());
    }

    #[test]
    fn une_base_en_panne_rend_sa_cause_a_chaque_lecture() {
        let base = Base::en_panne("disque plein".to_owned());
        assert_eq!(base.lister_voyages().unwrap_err(), "disque plein");
    }

    #[test]
    fn l_ouverture_est_retentee_une_fois() {
        let dossier = Dossier::nouveau();
        let essais = std::cell::Cell::new(0);
        let base = ouvrir_ou_signaler(|| {
            essais.set(essais.get() + 1);
            if essais.get() == 1 {
                Err("verrou".to_owned())
            } else {
                Base::ouvrir(&dossier.chemin.join("b.sqlite3"))
            }
        });
        assert_eq!(essais.get(), 2);
        assert!(base.lister_voyages().is_ok());
    }

    #[test]
    fn deux_echecs_donnent_une_base_en_panne_avec_la_cause() {
        let base = ouvrir_ou_signaler(|| Err("fichier abîmé".to_owned()));
        let cause = base.lister_voyages().unwrap_err();
        assert!(cause.starts_with("La base locale n'a pas pu s'ouvrir"));
        assert!(cause.contains("fichier abîmé"));
    }
}

#[cfg(test)]
#[path = "base_essais_008.rs"]
mod essais_008;

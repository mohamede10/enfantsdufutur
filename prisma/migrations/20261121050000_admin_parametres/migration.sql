-- Paramètres généraux EIEF (identité, reçus, alertes, barème)
CREATE TABLE IF NOT EXISTS parametres_systeme (
    cle VARCHAR(100) PRIMARY KEY,
    valeur TEXT,
    description TEXT,
    categorie VARCHAR(50) NOT NULL DEFAULT 'general',
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    updated_by INTEGER
);

CREATE INDEX IF NOT EXISTS idx_parametres_systeme_categorie
    ON parametres_systeme(categorie);

INSERT INTO parametres_systeme (cle, valeur, description, categorie) VALUES
    ('etablissement_nom', 'École Internationale les Enfants du Futur', 'Nom complet de l''établissement', 'identite'),
    ('etablissement_sigle', 'EIEF', 'Sigle affiché dans l''interface', 'identite'),
    ('etablissement_logo', '/img/logo.jpg', 'Chemin ou URL du logo', 'identite'),
    ('etablissement_adresse', 'Coyah-Sanoyah, Conakry-Guinée', 'Adresse de l''établissement', 'identite'),
    ('etablissement_telephone', '628 84 84 37 — 611 24 24 92 — 628 52 73 57', 'Téléphones de contact', 'identite'),
    ('etablissement_email', 'contact@eief-guinee.com', 'Email de contact', 'identite'),
    ('devise', 'GNF', 'Devise utilisée dans l''application', 'identite'),
    ('recu_prefixe', 'REC', 'Préfixe de numérotation des reçus', 'recu'),
    ('recu_pied_page', 'Tout paiement effectué n''est ni remboursable ni échangeable.', 'Note affichée en bas des reçus', 'recu'),
    ('recu_signature', 'Basile Fara OUENDENO', 'Nom du signataire sur les reçus', 'recu'),
    ('notification_seuil_impaye', '100000', 'Seuil GNF déclenchant une alerte impayé', 'notification'),
    ('notification_jours_echeance', '7', 'Nombre de jours avant échéance pour alerter', 'notification'),
    ('frais_scolarite_defaut', '0', 'Frais de scolarité par défaut (GNF)', 'frais'),
    ('frais_cantine_defaut', '0', 'Frais de cantine par défaut (GNF)', 'frais'),
    ('frais_transport_defaut', '0', 'Frais de transport par défaut (GNF)', 'frais'),
    ('frais_fournitures_defaut', '660000', 'Frais de fournitures par défaut (GNF)', 'frais')
ON CONFLICT (cle) DO NOTHING;

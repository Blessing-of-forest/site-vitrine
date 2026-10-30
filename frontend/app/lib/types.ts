// Formes des réponses de l'API Django (voir backend/*/serializers.py).

export type Lang = "fr" | "en" | "es";

export type Page<T> = { count: number; next: string | null; previous: string | null; results: T[] };

export type Referentiel = { nom: string; slug: string };

/** Versions WebP allégées d'une image : {"480": url, "1200": url}. */
export type Variantes = Record<"480" | "1200", string> | null;

export type Chiffre = {
  id: number;
  libelle: string;
  prefixe: "" | "+" | "≈";
  valeur: string;
  unite: string;
  complement: string;
  rubrique: "accueil" | "plante" | "savoirs" | "plaidoyer" | "communautes" | "projets" | "rapports" | "boutique";
  /** Nom du pictogramme (fichier public/illustrations/<nom>.png), vide sans pictogramme. */
  illustration: string;
  source_libelle: string;
  source_url: string;
  date_source: string;
};

export type Lien = { titre: string; slug: string };

export type Jalon = {
  id: number;
  titre: string;
  description: string;
  date_jalon: string;
  precision_date: "jour" | "mois" | "annee";
  libelle_date: string;
  statut: "atteint" | "en_cours" | "a_obtenir";
  document: Lien | null;
  actualite: Lien | null;
  themes: string[];
};

export type TypeMarqueur = "association" | "temple" | "plantation" | "tournee";

export type AssociationResume = {
  id: number;
  nom: string;
  slug: string;
  logo: string | null;
  logo_variantes: Variantes;
  type_marqueur: TypeMarqueur;
  province: Referentiel | null;
  village: string;
  domaines: Referentiel[];
  rites: Referentiel[];
};

export type PhotoAssociation = {
  image: string;
  image_variantes: Variantes;
  legende: string;
  texte_alternatif: string;
  credit: string;
};

export type Association = AssociationResume & {
  presentation: string;
  statut_juridique: string;
  date_partenariat: string | null;
  departement: string;
  position: { longitude: number; latitude: number } | null;
  pieds_plantes: number | null;
  ruches: number | null;
  beneficiaires: number | null;
  activites_generatrices: number | null;
  site_web: string;
  photos: PhotoAssociation[];
  contact: { referent: string; email: string; telephone: string } | null;
};

export type PointCarte = {
  type: "Feature";
  geometry: { type: "Point"; coordinates: [number, number] };
  properties: { slug: string; nom: string; type_marqueur: TypeMarqueur; province: string | null; domaines: string[]; logo: string | null };
};

export type Carte = { type: "FeatureCollection"; features: PointCarte[] };

export type TypeActualite = "presse" | "evenement" | "production" | "actualite";

export type Actualite = {
  id: number;
  type: TypeActualite;
  titre: string;
  slug: string;
  resume: string;
  contenu?: string;
  image: string | null;
  image_variantes: Variantes;
  texte_alternatif: string;
  date_publication: string;
  langue_origine: string;
  media_nom: string;
  lien_externe: string;
  acteurs: string;
  enjeu: string;
  implication_gabon: string;
  date_debut: string | null;
  date_fin: string | null;
  lieu: string;
  role_botf: string;
  lien_inscription: string;
  format: string;
  auteur: string;
  url_media: string;
  fichier: string | null;
  droits_utilisation: string;
  themes: Referentiel[];
  associations: string[];
};

export type Temoignage = {
  id: number;
  titre: string;
  slug: string;
  nom_affiche: string;
  citation: string;
  type_media: "audio" | "video";
  media_fichier: string | null;
  media_url: string;
  sous_titres: string | null;
  langue_origine: string;
  transcription: string;
  traduction: string;
  date_recueil: string;
  lieu: string;
  province: Referentiel;
  rite: Referentiel | null;
  association: string | null;
  autorite_validation: string;
  date_validation: string | null;
  verifie: boolean;
};

export type CategorieDocument = "rapport" | "etude" | "guide" | "cadre_juridique" | "position" | "charte" | "kit_media";

export type Document = {
  id: number;
  titre: string;
  slug: string;
  resume: string;
  fichier: string;
  categorie: CategorieDocument;
  annee: number;
  langue: "fr" | "en" | "es" | "multi";
  themes: string[];
};

export type CategorieSignataire = "chercheurs" | "cliniques" | "entreprises" | "institutions" | "medias" | "bailleurs" | "autre";

export type Signataire = {
  organisation: string;
  pays: string;
  categorie: CategorieSignataire;
  site_web: string;
  date_validation: string | null;
};

export type ConfigurationDons = {
  devise: string;
  minimum: number;
  maximum: number;
  montants: { ponctuel: number[]; mensuel: number[] };
  cle_publique: string;
  portail_url: string;
};

export type Piste = { numero: number; titre: string; duree: string | null };

export type OeuvreResume = {
  titre: string;
  slug: string;
  type: "album" | "titre";
  pochette: string | null;
  pochette_variantes: Variantes;
  prix: string | null;
  en_vente: boolean;
  extrait: string | null;
  annee: number | null;
  lien_gstore: string;
  /** Boutique externe (ancien site, plateforme de l'artiste). */
  lien_achat: string;
};

export type Oeuvre = OeuvreResume & {
  artiste: { nom: string; slug: string; genre: "traditionnel" | "contemporain" };
  description: string;
  production: string;
  pistes: Piste[];
};

export type Artiste = {
  nom: string;
  slug: string;
  genre: "traditionnel" | "contemporain";
  instrument: string;
  rite: Referentiel | null;
  biographie: string;
  photo: string | null;
  photo_variantes: Variantes;
  oeuvres: OeuvreResume[];
};

export type SuiviAchat = {
  statut: "en_attente" | "paye" | "abandonne" | "rembourse" | "litige";
  oeuvre: OeuvreResume;
  montant: string;
  telechargement_url: string | null;
  expire_le: string | null;
  telechargements_restants: number | null;
};

export type ProduitArtisanal = {
  nom: string;
  slug: string;
  description: string;
  photo: string;
  photo_variantes: Variantes;
  texte_alternatif: string;
  artisan: string;
  prix: string | null;
  disponible: boolean;
  lien_achat: string;
};

export type Declaration = {
  titre: string;
  slug: string;
  intervenant: string;
  /** slug vide quand la fiche de l'organisation n'est pas publiée. */
  organisations: { nom: string; slug: string | null }[];
  resume: string;
  lieu: string;
  evenement: string;
  date: string | null;
  langues: string;
  url_video: string;
  url_video_fr: string;
};

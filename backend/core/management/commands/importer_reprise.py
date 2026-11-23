"""
Reprise des contenus de l'ancien site blessingsoftheforest.org (WordPress).

Les données, nettoyées et traduites, sont dans le dossier reprise/ (JSON). Tout est importé
non publié : l'équipe BOTF relit, complète et publie depuis l'admin. Les points à vérifier
de chaque contenu sont listés par --rapport.

    python manage.py importer_reprise                  # crée ce qui manque, sans fichiers
    python manage.py importer_reprise --medias         # télécharge aussi logos, images et PDF
    python manage.py importer_reprise --maj            # met aussi à jour les contenus déjà importés
    python manage.py importer_reprise --rapport A_VALIDER.md
"""

import datetime
import json
import os
import re
import ssl
from decimal import Decimal
from pathlib import Path
from urllib.parse import quote, unquote, urlsplit, urlunsplit
from urllib.request import Request, urlopen

import certifi
from django.conf import settings
from django.core.files.base import ContentFile
from django.core.management.base import BaseCommand
from django.db import transaction
from django.utils import timezone, translation

from actualites.models import Actualite
from boutique.models import Artiste, Oeuvre, ProduitArtisanal
from chiffres.models import ChiffreCle
from core.models import Domaine, Province, Rite, Theme
from plaidoyer.models import Jalon
from projets.models import Association, PhotoAssociation
from ressources.models import Document
from temoignages.models import Declaration

DOSSIER = Path(settings.BASE_DIR) / "reprise"
TAILLE_MAX = 100 * 1024 * 1024
TRONCATURE_DJANGO = 95
# Bundle certifi plutôt que le magasin du système : certains postes Windows ne connaissent pas
# encore la chaîne Let's Encrypt (YE2) du site actuel.
CONTEXTE_TLS = ssl.create_default_context(cafile=certifi.where())
# Noms validés par BOTF (réponses du 21/10/2026).
RITES = {
    "bwete-missoko": "Bwete Missoko",
    "bwete-dissumba": "Bwete Dissumba",
    "mimbiri-ziliang": "Mimbiri / Ziliang (Bwiti fang)",
    "babongo": "Babongo",
}


def lire(nom):
    with open(DOSSIER / nom, encoding="utf-8") as f:
        return json.load(f)


def date(valeur):
    return datetime.date.fromisoformat(valeur) if valeur else None


def moment(valeur):
    """Date ou date-heure ISO ; une date seule est placée à minuit, heure locale."""
    if not valeur:
        return None
    resultat = datetime.datetime.fromisoformat(valeur)
    return resultat if timezone.is_aware(resultat) else timezone.make_aware(resultat)


def racine(nom):
    """Nom de fichier sans aucune extension : Django place son suffixe avant le premier point (« x.JPG-1024x768.jpg »)."""
    return Path(nom).name.split(".")[0]


def meme_source(enregistre, source):
    """Vrai si le fichier enregistré provient de `source`, malgré le suffixe aléatoire et la troncature de Django."""
    base = re.sub(r"_[A-Za-z0-9]{7}$", "", racine(enregistre))
    if racine(source) == base:
        return True
    # Django tronque les noms au-delà de 100 caractères (chemin compris) : on compare alors le début.
    return len(enregistre) >= TRONCATURE_DJANGO and racine(source).startswith(base)


def decimal(valeur):
    return Decimal(str(valeur)) if valeur is not None else None


class Command(BaseCommand):
    help = "Importe (non publiés) les contenus repris de l'ancien site WordPress."

    def add_arguments(self, parser):
        parser.add_argument("--medias", action="store_true", help="Télécharge logos, images et PDF depuis l'ancien site.")
        parser.add_argument("--maj", action="store_true", help="Met à jour les contenus déjà présents avec les données de reprise.")
        parser.add_argument("--rapport", metavar="FICHIER", help="Écrit la liste des points à valider (Markdown) et s'arrête.")

    def handle(self, *args, **options):
        translation.activate("fr")
        if options["rapport"]:
            self.ecrire_rapport(options["rapport"])
            return
        self.medias, self.maj = options["medias"], options["maj"]
        self.bilan = {}
        with transaction.atomic():
            documents = self.importer_documents()
            associations = self.importer_associations()
            jalons = self.importer_jalons(documents)
            self.importer_actualites(associations, jalons)
            self.importer_chiffres()
            self.importer_boutique()
            self.importer_declarations(associations)
        for modele, (crees, maj, ignores) in self.bilan.items():
            self.stdout.write(f"{modele} : {crees} créé(s), {maj} mis à jour, {ignores} déjà présent(s)")
        self.stdout.write(self.style.SUCCESS("Reprise terminée. Tout est non publié : relire puis publier depuis l'admin."))

    # Outils

    def compter(self, modele, cree, mis_a_jour):
        crees, maj, ignores = self.bilan.get(modele, (0, 0, 0))
        self.bilan[modele] = (crees + cree, maj + (not cree and mis_a_jour), ignores + (not cree and not mis_a_jour))

    def enregistrer(self, modele, recherche, valeurs, nom_bilan):
        """Crée l'objet s'il manque ; avec --maj, réécrit ses champs. Renvoie (objet, créé, à remplir)."""
        objet = modele.objects.filter(**recherche).first()
        cree = objet is None
        if cree:
            objet = modele(**recherche)
        if cree or self.maj:
            for champ, valeur in valeurs.items():
                setattr(objet, champ, valeur)
        self.compter(nom_bilan, cree, self.maj)
        return objet, cree, cree or self.maj

    def telecharger(self, url, nom=None):
        """Contenu d'un fichier de l'ancien site, ou None (avertissement) en cas d'échec."""
        if not (self.medias and url):
            return None
        if not urlsplit(url).scheme:
            # Fichier transmis directement par BOTF, rangé dans reprise/fichiers/.
            chemin = DOSSIER / url
            if not chemin.is_file():
                self.stderr.write(self.style.WARNING(f"Fichier introuvable : {chemin}"))
                return None
            return ContentFile(chemin.read_bytes(), name=nom or chemin.name)
        parts = urlsplit(url)
        # Certains noms de fichiers de l'ancien site contiennent des tirets typographiques (–).
        url = urlunsplit(parts._replace(path=quote(unquote(parts.path))))
        try:
            requete = Request(url, headers={"User-Agent": "botf-reprise/1.0"})
            with urlopen(requete, timeout=60, context=CONTEXTE_TLS) as reponse:
                donnees = reponse.read(TAILLE_MAX + 1)
        except (OSError, ValueError) as erreur:
            self.stderr.write(self.style.WARNING(f"Téléchargement impossible : {url} ({erreur})"))
            return None
        if len(donnees) > TAILLE_MAX:
            self.stderr.write(self.style.WARNING(f"Fichier trop lourd, ignoré : {url}"))
            return None
        # Les liens Google Drive n'ont pas de nom de fichier : il est alors donné par les données.
        return ContentFile(donnees, name=nom or os.path.basename(unquote(urlsplit(url).path)))

    def joindre(self, objet, champ, url):
        actuel = getattr(objet, champ)
        if actuel and (not self.maj or not url or meme_source(actuel.name, os.path.basename(unquote(urlsplit(url).path)))):
            # Déjà là, et même source : rien à retélécharger.
            return
        fichier = self.telecharger(url)
        if fichier:
            if actuel:
                actuel.delete(save=False)  # pas de copie orpheline dans les médias
            getattr(objet, champ).save(fichier.name, fichier, save=False)

    # Imports

    def importer_documents(self):
        documents = {}
        for d in lire("documents.json"):
            # Diffusion suspendue (avis juridique attendu) : ni création, ni copie du PDF dans les médias publics.
            if d.get("diffusion_bloquee"):
                continue
            objet = Document.objects.filter(slug=d["slug"]).first()
            if objet is not None and not self.maj:
                self.compter("Documents", False, False)
                documents[d["slug"]] = objet
                continue
            cree = objet is None
            source = os.path.basename(unquote(urlsplit(d["fichier_url"]).path))
            if cree or (self.medias and not meme_source(objet.fichier.name, source)):
                # Le PDF est obligatoire : un document n'est créé qu'avec --medias. Avec --maj, un PDF
                # dont la source a changé (version allégée, par exemple) est remplacé.
                fichier = self.telecharger(d["fichier_url"])
                if fichier is None:
                    if cree:
                        continue
                else:
                    if cree:
                        objet = Document(slug=d["slug"])
                    else:
                        objet.fichier.delete(save=False)
                    objet.fichier.save(fichier.name, fichier, save=False)
            for champ, valeur in {
                "titre_fr": d["titre_fr"], "titre_en": d.get("titre_en", ""),
                "resume_fr": d.get("resume_fr", ""), "resume_en": d.get("resume_en", ""),
                "categorie": d["categorie"], "annee": d["annee"], "langue": d["langue"], "publie": False,
            }.items():
                setattr(objet, champ, valeur)
            objet.save()
            objet.themes.set(Theme.objects.filter(slug__in=d.get("themes", [])))
            self.compter("Documents", cree, True)
            documents[d["slug"]] = objet
        return documents

    def importer_associations(self):
        photos = lire("photos_associations.json")
        provinces = {p.slug: p for p in Province.objects.all()}
        rites = {}
        for ordre, (slug, nom) in enumerate(RITES.items()):
            rites[slug], _ = Rite.objects.get_or_create(slug=slug, defaults={"nom": nom, "ordre": ordre})
        associations = {}
        for ordre, a in enumerate(lire("associations.json")):
            objet, cree, a_remplir = self.enregistrer(Association, {"slug": a["slug"]}, {
                "nom": a["nom"],
                "province": provinces.get(a["province"]) if a.get("province") else None,
                "village": a.get("village", ""),
                "latitude": decimal(a.get("latitude")), "longitude": decimal(a.get("longitude")),
                "presentation_fr": a["presentation_fr"], "presentation_en": a.get("presentation_en", ""),
                "pieds_plantes": a.get("pieds_plantes"), "ruches": a.get("ruches"),
                "ordre": ordre, "publie": False,
            }, "Associations")
            if a_remplir or self.medias:
                self.joindre(objet, "logo", a.get("logo_url"))
                objet.save()
            if a_remplir:
                objet.domaines.set(Domaine.objects.filter(slug__in=a.get("domaines", [])))
                objet.rites.set([rites[s] for s in a.get("rites", [])])
            self.importer_photos(objet, photos.get(a["slug"], []))
            associations[a["slug"]] = objet
        return associations

    def importer_photos(self, association, photos):
        """Photos téléchargées une seule fois ; --maj met à jour légendes et autorisations."""
        def valeurs(photo):
            legende = photo["legende"][:250]
            return {
                "legende_fr": legende,
                "texte_alternatif_fr": photo.get("texte_alternatif", legende)[:250],
                # Une photo sans accord des personnes photographiées n'est jamais affichée.
                "autorisation_obtenue": photo.get("autorisation", False),
            }

        if self.medias:
            # Seules les photos absentes sont téléchargées : un envoi complémentaire de BOTF s'ajoute à la galerie.
            presentes = [p.image.name for p in association.photos.all()]
            for rang, photo in enumerate(photos):
                nom = photo.get("nom_fichier") or os.path.basename(unquote(urlsplit(photo["url"]).path))
                if any(meme_source(present, nom) for present in presentes):
                    continue
                fichier = self.telecharger(photo["url"], photo.get("nom_fichier"))
                if fichier is not None:
                    PhotoAssociation(association=association, ordre=rang, **valeurs(photo)).image.save(
                        fichier.name, fichier, save=True
                    )
        elif self.maj:
            for rang, photo in enumerate(photos):
                association.photos.filter(ordre=rang).update(**valeurs(photo))

    def importer_jalons(self, documents):
        jalons = {}
        for j in lire("jalons.json"):
            objet, cree, a_remplir = self.enregistrer(Jalon, {"titre_fr": j["titre_fr"]}, {
                "titre_en": j.get("titre_en", ""),
                "description_fr": j.get("description_fr", ""), "description_en": j.get("description_en", ""),
                "date_jalon": date(j["date_jalon"]), "precision_date": j["precision_date"],
                "libelle_date_fr": j.get("libelle_date_fr", ""), "libelle_date_en": j.get("libelle_date_en", ""),
                "statut": j["statut"], "document": documents.get(j.get("document")), "publie": False,
            }, "Jalons")
            if a_remplir:
                objet.save()
                objet.themes.set(Theme.objects.filter(slug__in=j.get("themes", [])))
            document = documents.get(j.get("document"))
            if document and objet.document_id is None:
                # Document téléchargé lors d'une relance avec --medias.
                objet.document = document
                objet.save(update_fields=["document"])
            jalons[j["cle"]] = objet
        return jalons

    def importer_actualites(self, associations, jalons):
        for a in lire("actualites.json")["actualites"]:
            valeurs = {
                "type": a["type"],
                "titre_fr": a["titre_fr"], "titre_en": a.get("titre_en", ""),
                "resume_fr": a.get("resume_fr", ""), "resume_en": a.get("resume_en", ""),
                "acteurs_fr": a.get("acteurs_fr", ""), "enjeu_fr": a.get("enjeu_fr", ""),
                "implication_gabon_fr": a.get("implication_gabon_fr", ""),
                "contenu_fr": a.get("contenu_fr", ""), "contenu_en": a.get("contenu_en", ""),
                "auteur": a.get("auteur", ""),
                "date_debut": moment(a.get("debut")), "date_fin": moment(a.get("fin")),
                "texte_alternatif_fr": a.get("texte_alternatif", "") if a.get("image_url") else "",
                "date_publication": date(a["date_publication"]),
                "langue_origine": a["langue_origine"],
                "media_nom": a.get("media_nom", ""),
                "lien_externe": a.get("lien_externe", ""),
                "lieu": a.get("lieu", ""), "role_botf_fr": a.get("role_botf", ""),
                "lien_inscription": a.get("lien_inscription", ""),
                "format": a.get("format", ""), "url_media": a.get("url_media", ""),
                "publie": False,
            }
            objet, cree, a_remplir = self.enregistrer(Actualite, {"slug": a["slug"]}, valeurs, "Actualités")
            if a_remplir or self.medias:
                self.joindre(objet, "image", a.get("image_url"))
                self.joindre(objet, "fichier", a.get("fichier_url"))
                objet.save()
            if a_remplir:
                objet.themes.set(Theme.objects.filter(slug__in=a.get("themes", [])))
                objet.associations.set([associations[s] for s in a.get("associations", []) if s in associations])
            jalon = jalons.get(a.get("jalon"))
            if jalon and jalon.actualite_id is None:
                jalon.actualite = objet
                jalon.save(update_fields=["actualite"])

    def importer_chiffres(self):
        donnees = lire("chiffres.json")
        commun = donnees["source_commune"]
        for ordre, c in enumerate(donnees["chiffres"]):
            objet, cree, a_remplir = self.enregistrer(
                ChiffreCle, {"rubrique": c["rubrique"], "libelle_fr": c["libelle_fr"]}, {
                    "libelle_en": c.get("libelle_en", ""),
                    "valeur": Decimal(c["valeur"]), "prefixe": c.get("prefixe", ""), "unite": c.get("unite", ""),
                    "illustration": c.get("illustration", ""),
                    "complement_fr": c.get("complement_fr", ""), "complement_en": c.get("complement_en", ""),
                    "source_libelle": c.get("source_libelle", commun["source_libelle"]),
                    "date_source": date(c.get("date_source", commun["date_source"])),
                    "ordre": ordre, "publie": False,
                }, "Chiffres clés")
            if a_remplir:
                objet.save()

    # Rapport

    def importer_boutique(self):
        donnees = lire("boutique.json")
        rites = {r.slug: r for r in Rite.objects.all()}
        artistes = {}
        for ordre, a in enumerate(donnees["artistes"]):
            artistes[a["slug"]], cree, a_remplir = self.enregistrer(Artiste, {"slug": a["slug"]}, {
                "nom": a["nom"], "genre": a["genre"], "rite": rites.get(a["rite"]) if a.get("rite") else None,
                "instrument_fr": a["instrument_fr"], "instrument_en": a["instrument_en"],
                "biographie_fr": a["biographie_fr"], "biographie_en": a["biographie_en"],
                "ordre": ordre, "publie": False,
            }, "Artistes")
            if a_remplir:
                artistes[a["slug"]].save()
        for ordre, o in enumerate(donnees["oeuvres"]):
            # Le fichier vendu n'est pas public sur l'ancien site : il sera déposé dans l'admin.
            objet, cree, a_remplir = self.enregistrer(Oeuvre, {"slug": o["slug"]}, {
                "artiste": artistes[o["artiste"]], "titre": o["titre"], "type": o["type"], "prix": decimal(o["prix"]),
                "annee": o.get("annee"), "production": o["production"], "lien_gstore": o["lien_gstore"], "lien_achat": o.get("lien_achat", ""),
                "description_fr": o["description_fr"], "description_en": o["description_en"],
                "ordre": ordre, "publie": False,
            }, "Œuvres")
            if a_remplir or self.medias:
                self.joindre(objet, "pochette", o.get("pochette"))
                self.joindre(objet, "extrait", o.get("extrait"))
                objet.save()
        for ordre, produit in enumerate(donnees.get("artisanat", [])):
            # La photo est obligatoire : un produit n'est créé qu'avec --medias.
            objet = ProduitArtisanal.objects.filter(slug=produit["slug"]).first()
            if objet is None and not self.medias:
                continue
            objet, cree, a_remplir = self.enregistrer(ProduitArtisanal, {"slug": produit["slug"]}, {
                "nom_fr": produit["nom_fr"], "nom_en": produit.get("nom_en", ""),
                "texte_alternatif_fr": produit.get("texte_alternatif_fr", ""), "texte_alternatif_en": produit.get("texte_alternatif_en", ""),
                "artisan": produit.get("artisan", ""), "ordre": ordre, "publie": False,
            }, "Produits artisanaux")
            if a_remplir or self.medias:
                self.joindre(objet, "photo", produit["photo"])
                if objet.photo:
                    objet.save()

    def importer_declarations(self, associations):
        for ordre, d in enumerate(lire("declarations.json")["declarations"]):
            objet, cree, a_remplir = self.enregistrer(Declaration, {"slug": d["slug"]}, {
                "titre": d["titre"], "intervenant": d["intervenant"], "evenement": d.get("evenement", ""),
                "resume_fr": d["resume_fr"], "resume_en": d.get("resume_en", ""),
                "lieu_fr": d.get("lieu_fr", ""), "lieu_en": d.get("lieu_en", ""),
                "langues_fr": d.get("langues_fr", ""), "langues_en": d.get("langues_en", ""),
                "date": date(d.get("date")), "url_video": d["url_video"], "url_video_fr": d.get("url_video_fr", ""),
                "ordre": ordre, "publie": False,
            }, "Déclarations")
            if a_remplir:
                objet.save()
                objet.organisations.set([associations[s] for s in d.get("organisations", []) if s in associations])

    def ecrire_rapport(self, chemin):
        lignes = [
            "# Reprise de l'ancien site : points à valider par BOTF",
            "",
            "Tous les contenus repris sont importés **non publiés**. Pour chacun, vérifier les points ci-dessous dans l'admin,"
            " compléter ce qui manque, puis cocher « publié ». L'admin refuse la publication tant qu'un champ obligatoire manque.",
            "",
            "## Associations et sites",
            "",
        ]
        provinces = dict(Province.objects.values_list("slug", "nom"))
        for a in lire("associations.json"):
            province = provinces.get(a.get("province")) or f"non renseignée. Piste : {a.get('province_suggeree', 'à préciser')}"
            position = "ancienne carte" if a.get("latitude") is not None else "à fournir"
            lignes += [
                f"### {a['nom']}", "", f"- Province : {province}, {a['village']}", f"- Position : {position}",
                f"- Ancienne page : {a['source']}",
            ]
            lignes += [f"- {p}" for p in a.get("a_valider", [])] + [""]
        lignes += [
            "Photos : l'accord de droit à l'image signé entre BOTF et chaque association les couvre toutes ; elles sont"
            " importées visibles, avec pour légende le nom de l'association et son village. Les positions sont arrondies"
            " à environ 1 km sur le site.",
            "",
            "## Chiffres clés",
            "",
            f"{lire('chiffres.json')['source_commune']['a_valider']}",
            "",
        ]
        lignes += [
            f"- {c['libelle_fr']} : {c.get('prefixe', '')}{c['valeur']} {c.get('unite', '')}".rstrip()
            + (f" (source : {c['source_libelle']})" if c.get("source_libelle") else "")
            for c in lire("chiffres.json")["chiffres"]
        ]
        lignes += ["", "## Frise du plaidoyer", ""]
        for j in lire("jalons.json"):
            points = " ".join(j.get("a_valider", [])) or "rien à signaler."
            lignes.append(f"- **{j['titre_fr']}** ({j.get('libelle_date_fr') or j['date_jalon']}) : {points}")
        lignes += ["", "## Bibliothèque", "", "Documents repris de l'ancien site (importés avec l'option --medias) :", ""]
        for d in lire("documents.json"):
            lignes.append(f"- {d['titre_fr']}" + (f" : {' '.join(d['a_valider'])}" if d.get("a_valider") else ""))
        lignes += [
            "",
            "Rapport annuel 2023 (versions française et anglaise) : fichiers annoncés par BOTF, à ajouter dès réception.",
            "",
            "## Actualités",
            "",
            "Chaque revue de presse a une fiche (ce qui s'est passé, acteurs clés, pourquoi c'est important, implication"
            " pour le Gabon) rédigée par Durabilis après relecture de l'article : à relire avant publication. Les"
            " versions anglaises seront traduites une fois les fiches validées.",
            "",
        ]
        actualites = lire("actualites.json")
        types = dict(Actualite.Type.choices)
        for a in actualites["actualites"]:
            points = [p for p in a["a_valider"] if not p.startswith("Résumé de quelques lignes")]
            if points:
                lignes.append(f"- **{a['titre_fr']}** ({types[a['type']]}, {a['date_publication']}) : " + " ".join(points))
        lignes += ["", "Contenus de l'ancienne page News non repris :", ""]
        lignes += [f"- {'carte ' + n if n.isdigit() else n} : {motif}" for n, motif in actualites["ecartees"].items()]
        boutique = lire("boutique.json")
        lignes += [
            "", "## Boutique musicale", "",
            "Catalogue repris de l'ancien site (prix, présentations, pochettes, extraits, liens GStore Media). Une œuvre ne"
            " peut être publiée qu'avec sa pochette et, sans lien d'achat externe, son prix et le fichier vendu.", "",
        ]
        lignes += [f"- {p}" for p in boutique["a_valider_commun"]] + [""]
        noms = {a["slug"]: a["nom"] for a in boutique["artistes"]}
        for a in boutique["artistes"]:
            lignes.append(f"- **{a['nom']}** (artiste) : " + " ".join(a["a_valider"]))
        for o in boutique["oeuvres"]:
            prix = o["prix"].replace(".", ",")
            lignes.append(f"- **{o['titre']}** ({noms[o['artiste']]}, {o['nb_titres']} titre(s), {prix} €) : " + " ".join(o["a_valider"]))
        declarations = lire("declarations.json")
        lignes += ["", "## La voix des communautés", "", declarations["source"], ""]
        for d in declarations["declarations"]:
            manque = [nom for nom, cle in (("langues", "langues_fr"), ("date", "date"), ("intervenant", "intervenant")) if not d.get(cle)]
            lignes.append(f"- **{d['titre']}** : " + (f"à compléter : {', '.join(manque)}." if manque else "rien à signaler."))
        Path(chemin).write_text("\n".join(lignes) + "\n", encoding="utf-8")
        self.stdout.write(self.style.SUCCESS(f"Rapport écrit : {chemin}"))

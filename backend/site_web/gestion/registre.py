"""
Modèles gérés dans l'interface de gestion.

La configuration de chaque modèle (colonnes, recherche, filtres, sections du formulaire, champs en
lecture seule, tableaux liés, actions groupées, droits) est lue dans l'admin Django existante :
une seule configuration à tenir à jour, et les mêmes règles des deux côtés.
"""

from django.conf import settings
from django.contrib import admin
from django.contrib.admin import SimpleListFilter
from django.db import models
from modeltranslation.translator import NotRegistered, translator

# Rubriques du menu de l'interface de gestion, dans l'ordre d'affichage.
MENU = [
    ("Contenus", "contenus", ["actualites.actualite", "plaidoyer.jalon", "plaidoyer.recommandation", "plaidoyer.acteur", "chiffres.chiffrecle", "ressources.document"]),
    ("Projets et communautés", "projets", ["projets.association", "temoignages.declaration", "temoignages.temoignage"]),
    ("Boutique", "boutique", ["boutique.artiste", "boutique.oeuvre", "boutique.produitartisanal", "boutique.achat"]),
    ("Contacts", "contacts", ["contacts.demandepartenariat", "plaidoyer.demandemiseenrelation", "contacts.inscriptionnewsletter", "charte.signataire"]),
    ("Espace membre", "membres", ["membres.membre", "forum.contribution", "forum.rubrique", "centres.candidature"]),
    ("Dons", "dons", ["dons.don", "dons.montantsuggere"]),
    ("Listes de référence", "referentiels", ["core.province", "core.rite", "core.domaine", "core.theme"]),
]
# Modèles édités dans le formulaire d'un autre (morceaux d'un album, photos d'une association…).
ENFANTS = ["boutique.piste", "projets.photoassociation", "dons.versement", "centres.piecejustificative"]
CLES = [cle for _, _, cles in MENU for cle in cles] + ENFANTS

LANGUES = [code for code, _ in settings.LANGUAGES]


def modele_de(cle):
    from django.apps import apps

    if cle not in CLES:
        return None
    try:
        return apps.get_model(cle)
    except LookupError:
        return None


def cle_de(modele):
    return modele._meta.label_lower


def admin_de(modele):
    """ModelAdmin enregistré ; pour un modèle édité en tableau lié, une configuration minimale."""
    existant = admin.site._registry.get(modele)
    if existant is not None:
        return existant
    for parent in admin.site._registry.values():
        for classe in parent.inlines:
            if classe.model is modele:
                configuration = type(f"Admin{modele.__name__}", (admin.ModelAdmin,), {
                    "fields": getattr(classe, "fields", None),
                    "readonly_fields": getattr(classe, "readonly_fields", ()),
                })
                return configuration(modele, admin.site)
    return admin.ModelAdmin(modele, admin.site)


def champs_traduits(modele):
    """{"titre": ["titre_fr", "titre_en", "titre_es"], …} pour les champs traduits du modèle."""
    try:
        options = translator.get_options_for_model(modele)
    except NotRegistered:
        return {}
    return {base: [f"{base}_{langue}" for langue in LANGUES] for base in options.fields}


def type_champ(champ):
    if isinstance(champ, models.ManyToManyField):
        return "relations"
    if isinstance(champ, models.ForeignKey):
        return "relation"
    if isinstance(champ, models.FileField):
        extensions = [ext for v in champ.validators for ext in getattr(v, "allowed_extensions", None) or []]
        return "image" if isinstance(champ, models.ImageField) or (extensions and set(extensions) <= {"jpg", "jpeg", "png", "webp"}) else "fichier"
    correspondances = [
        (models.BooleanField, "booleen"),
        (models.EmailField, "email"),
        (models.URLField, "url"),
        (models.SlugField, "slug"),
        (models.TextField, "texte_long"),
        (models.CharField, "texte"),
        (models.DecimalField, "decimal"),
        (models.FloatField, "decimal"),
        (models.IntegerField, "entier"),
        (models.DateTimeField, "date_heure"),
        (models.DateField, "date"),
        (models.DurationField, "duree"),
        (models.JSONField, "json"),
        (models.UUIDField, "texte"),
    ]
    for classe, nom in correspondances:
        if isinstance(champ, classe):
            return nom
    return "texte"


def champs_du_modele(modele):
    """Champs proposés dans la gestion : concrets ou plusieurs-à-plusieurs, sans les copies traduites."""
    traduits = champs_traduits(modele)
    copies = {nom for noms in traduits.values() for nom in noms}
    resultat = []
    for champ in [*modele._meta.concrete_fields, *modele._meta.many_to_many]:
        if champ.primary_key or champ.name in copies:
            continue
        resultat.append(champ)
    return resultat


def noms_formulaire(modele_admin, requete):
    """Sections du formulaire : celles de l'admin, les champs traduits ramenés à leur nom de base."""
    traduits = champs_traduits(modele_admin.model)
    vers_base = {copie: base for base, copies in traduits.items() for copie in copies}
    connus = {c.name for c in champs_du_modele(modele_admin.model)}
    sections, vus = [], set()
    for titre, options in modele_admin.get_fieldsets(requete):
        noms = []
        for element in options.get("fields", ()):
            for nom in element if isinstance(element, (list, tuple)) else [element]:
                nom = vers_base.get(nom, nom)
                if nom in connus and nom not in vus:
                    vus.add(nom)
                    noms.append(nom)
        if noms:
            sections.append({"titre": titre or "", "champs": noms, "aide": options.get("description") or ""})
    return sections


def decrire_champ(champ, traduits, lecture_seule, prepeuples):
    description = {
        "nom": champ.name,
        "libelle": str(champ.verbose_name)[:1].upper() + str(champ.verbose_name)[1:],
        "type": type_champ(champ),
        "aide": str(champ.help_text or ""),
        "requis": not champ.blank and not lecture_seule and champ.editable and not isinstance(champ, models.BooleanField),
        "lecture_seule": lecture_seule or not champ.editable,
        "traduit": champ.name in traduits,
    }
    if champ.choices:
        description["choix"] = [{"valeur": v, "libelle": str(l)} for v, l in champ.flatchoices]
    if getattr(champ, "max_length", None):
        description["longueur_max"] = champ.max_length
    if champ.is_relation and champ.related_model:
        description["relation"] = cle_de(champ.related_model)
    if isinstance(champ, models.DecimalField):
        description["decimales"] = champ.decimal_places
    if champ.name in prepeuples:
        description["source_slug"] = list(prepeuples[champ.name])
    if champ.has_default() and not callable(champ.default) and not champ.is_relation:
        description["defaut"] = champ.default
    return description


def filtres(modele_admin, requete):
    resultat = []
    for element in modele_admin.get_list_filter(requete):
        if isinstance(element, type) and issubclass(element, SimpleListFilter):
            filtre = element(requete, {}, modele_admin.model, modele_admin)
            resultat.append({
                "nom": filtre.parameter_name,
                "libelle": str(filtre.title)[:1].upper() + str(filtre.title)[1:],
                "choix": [{"valeur": str(v), "libelle": str(l)} for v, l in filtre.lookup_choices],
                "special": True,
            })
            continue
        nom = element[0] if isinstance(element, (list, tuple)) else element
        if not isinstance(nom, str) or "__" in nom:
            continue
        try:
            champ = modele_admin.model._meta.get_field(nom)
        except Exception:
            continue
        filtre = {"nom": nom, "libelle": str(champ.verbose_name)[:1].upper() + str(champ.verbose_name)[1:]}
        if isinstance(champ, models.BooleanField):
            filtre["choix"] = [{"valeur": "1", "libelle": "Oui"}, {"valeur": "0", "libelle": "Non"}]
        elif champ.choices:
            filtre["choix"] = [{"valeur": str(v), "libelle": str(l)} for v, l in champ.flatchoices]
        elif champ.is_relation:
            filtre["relation"] = cle_de(champ.related_model)
        elif isinstance(champ, (models.IntegerField, models.CharField)):
            valeurs = modele_admin.model.objects.order_by(nom).values_list(nom, flat=True).distinct()[:60]
            filtre["choix"] = [{"valeur": str(v), "libelle": str(v)} for v in valeurs if v not in (None, "")]
        else:
            continue
        resultat.append(filtre)
    return resultat


def colonnes(modele_admin, requete):
    resultat = []
    for nom in modele_admin.get_list_display(requete):
        if nom == "__str__":
            resultat.append({"nom": "__str__", "libelle": str(modele_admin.model._meta.verbose_name).capitalize()})
            continue
        try:
            champ = modele_admin.model._meta.get_field(nom)
            libelle, type_ = str(champ.verbose_name), type_champ(champ)
        except Exception:
            source = getattr(modele_admin, nom, None) or getattr(modele_admin.model, nom, None)
            libelle = getattr(source, "short_description", None) or nom.replace("_", " ")
            type_ = "calcule"
        resultat.append({"nom": nom, "libelle": str(libelle)[:1].upper() + str(libelle)[1:], "type": type_})
    return resultat


def decrire(modele, requete):
    """Description complète d'un modèle pour l'interface de gestion (formulaire, liste, droits)."""
    modele_admin = admin_de(modele)
    traduits = champs_traduits(modele)
    lecture_seule = set(modele_admin.get_readonly_fields(requete))
    prepeuples = dict(modele_admin.get_prepopulated_fields(requete))
    champs = [decrire_champ(c, traduits, c.name in lecture_seule, prepeuples) for c in champs_du_modele(modele)]
    connus = {c["nom"] for c in champs}
    sections = noms_formulaire(modele_admin, requete)
    if not sections:
        sections = [{"titre": "", "champs": [c["nom"] for c in champs if c["nom"] not in ("cree_le", "modifie_le")], "aide": ""}]
    liens = []
    for enfant in modele_admin.get_inline_instances(requete):
        if cle_de(enfant.model) in ENFANTS:
            cle_fk = next(f.name for f in enfant.model._meta.fields if f.is_relation and f.related_model is modele)
            liens.append({"modele": cle_de(enfant.model), "champ": cle_fk, "libelle": str(enfant.model._meta.verbose_name_plural).capitalize()})
    actions = [
        {"nom": nom, "libelle": str(libelle)}
        for nom, (fonction, nom_, libelle) in modele_admin.get_actions(requete).items()
        if nom != "delete_selected"
    ]
    return {
        "cle": cle_de(modele),
        "libelle": str(modele._meta.verbose_name)[:1].upper() + str(modele._meta.verbose_name)[1:],
        "libelle_pluriel": str(modele._meta.verbose_name_plural)[:1].upper() + str(modele._meta.verbose_name_plural)[1:],
        "champs": champs,
        "sections": [{**s, "champs": [n for n in s["champs"] if n in connus]} for s in sections],
        "colonnes": colonnes(modele_admin, requete),
        "recherche": bool(modele_admin.get_search_fields(requete)),
        "filtres": filtres(modele_admin, requete),
        "liens": liens,
        "actions": actions,
        "langues": LANGUES,
        "droits": {
            "voir": modele_admin.has_view_permission(requete),
            "ajouter": modele_admin.has_add_permission(requete),
            "modifier": modele_admin.has_change_permission(requete),
            "supprimer": modele_admin.has_delete_permission(requete),
        },
    }


def menu(requete):
    """Rubriques et modèles visibles pour l'utilisateur connecté."""
    rubriques = []
    for titre, identifiant, cles in MENU:
        elements = []
        for cle in cles:
            modele = modele_de(cle)
            if modele is None:
                continue
            modele_admin = admin_de(modele)
            if modele_admin.has_view_permission(requete) or modele_admin.has_change_permission(requete):
                elements.append({"cle": cle, "libelle": str(modele._meta.verbose_name_plural)[:1].upper() + str(modele._meta.verbose_name_plural)[1:]})
        if elements:
            rubriques.append({"titre": titre, "id": identifiant, "modeles": elements})
    return rubriques

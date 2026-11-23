from django.contrib.admin.utils import display_for_field, display_for_value, lookup_field
from django.core.exceptions import ValidationError as ErreurDjango
from django.db import models
from rest_framework import serializers

from core.images import CHAMPS, LARGEURS, chemin_variante

from ..models import Media
from .registre import admin_de, champs_du_modele, champs_traduits

AVEC_VARIANTES = {(etiquette.lower(), champ) for etiquette, champ in CHAMPS}


def url_fichier(fichier):
    """Adresse du fichier telle que le stockage la donne (relative en local) ; aucune pour un stockage privé."""
    try:
        return fichier.storage.url(fichier.name)
    except Exception:
        return None


class FichierGestion(serializers.FileField):
    """Fichier déposé : envoyé en multipart, décrit en retour par son nom et son adresse."""

    def __init__(self, *args, variantes=False, **kwargs):
        self.variantes = variantes
        super().__init__(*args, **kwargs)

    def to_representation(self, fichier):
        if not fichier:
            return None
        description = {"nom": fichier.name.rsplit("/", 1)[-1], "url": url_fichier(fichier)}
        if self.variantes:
            try:
                description["apercu"] = fichier.storage.url(chemin_variante(fichier.name, LARGEURS[0]))
            except Exception:
                pass
        return description


class SerialiseurGestion(serializers.ModelSerializer):
    """Applique aussi les règles du modèle (méthode clean), comme le formulaire de l'admin."""

    serializer_field_mapping = {**serializers.ModelSerializer.serializer_field_mapping, models.FileField: FichierGestion, models.ImageField: FichierGestion}

    def build_standard_field(self, nom, champ):
        classe, options = super().build_standard_field(nom, champ)
        if isinstance(champ, models.FileField):
            options["variantes"] = (self.Meta.model._meta.label_lower, nom) in AVEC_VARIANTES
            if champ.blank:
                options["allow_null"] = True
                options["required"] = False
        return classe, options

    def validate(self, attrs):
        modele = self.Meta.model
        plusieurs = {nom for nom in attrs if isinstance(modele._meta.get_field(nom), models.ManyToManyField)}
        instance = self.instance or modele()
        for nom, valeur in attrs.items():
            if nom not in plusieurs:
                setattr(instance, nom, valeur)
        try:
            instance.full_clean(exclude=[*plusieurs, *(c.name for c in modele._meta.many_to_many)], validate_unique=True)
        except ErreurDjango as erreur:
            if hasattr(erreur, "error_dict"):
                raise serializers.ValidationError({cle: [str(m) for e in val for m in e.messages] for cle, val in erreur.error_dict.items()})
            raise serializers.ValidationError({"detail": erreur.messages})
        return attrs


_CACHE = {}


def serialiseur_pour(modele, lecture_seule=()):
    cle = (modele, tuple(sorted(lecture_seule)))
    if cle not in _CACHE:
        traduits = champs_traduits(modele)
        noms = ["id"]
        for champ in champs_du_modele(modele):
            noms += traduits.get(champ.name, [champ.name])
        seuls = ["id", *[n for n in lecture_seule if n in noms]]
        seuls += [c.name for c in modele._meta.concrete_fields if not c.editable and c.name in noms]
        for base, copies in traduits.items():
            if base in lecture_seule:
                seuls += copies
        meta = type("Meta", (), {"model": modele, "fields": noms, "read_only_fields": sorted(set(seuls))})
        _CACHE[cle] = type(f"Gestion{modele.__name__}", (SerialiseurGestion,), {"Meta": meta})
    return _CACHE[cle]


def valeurs_colonnes(objet, modele_admin, colonnes):
    """Valeurs affichables des colonnes de la liste, comme dans l'admin (choix traduits, méthodes calculées)."""
    resultat = {}
    for colonne in colonnes:
        nom = colonne["nom"]
        try:
            champ, attribut, valeur = lookup_field(nom, objet, modele_admin)
        except Exception:
            resultat[nom] = ""
            continue
        if champ is None:
            texte = display_for_value(valeur, "", boolean=getattr(attribut, "boolean", False))
        elif isinstance(champ, models.BooleanField):
            texte = bool(valeur)
        elif isinstance(champ, (models.FileField,)):
            texte = url_fichier(valeur) if valeur else ""
        else:
            texte = display_for_field(valeur, champ, "")
        resultat[nom] = texte if isinstance(texte, bool) else str(texte)
    return resultat


class MediaSerialiseur(serializers.ModelSerializer):
    fichier = serializers.FileField(write_only=True, required=False)
    url = serializers.SerializerMethodField()
    variantes = serializers.SerializerMethodField()
    ajoute_par = serializers.SerializerMethodField()

    class Meta:
        model = Media
        fields = ("id", "fichier", "url", "variantes", "titre", "texte_alternatif", "legende", "credit", "type", "largeur", "hauteur", "taille", "cree_le", "ajoute_par")
        read_only_fields = ("type", "largeur", "hauteur", "taille", "cree_le")

    def get_url(self, media):
        return url_fichier(media.fichier)

    def get_variantes(self, media) -> dict | None:
        if media.type != Media.Type.IMAGE:
            return None
        return {str(l): media.fichier.storage.url(chemin_variante(media.fichier.name, l)) for l in LARGEURS}

    def get_ajoute_par(self, media) -> str:
        return media.ajoute_par.get_full_name() or media.ajoute_par.get_username() if media.ajoute_par else ""

    def validate(self, attrs):
        if self.instance is None and not attrs.get("fichier"):
            raise serializers.ValidationError({"fichier": ["Choisissez un fichier."]})
        instance = self.instance or Media()
        for nom, valeur in attrs.items():
            setattr(instance, nom, valeur)
        try:
            instance.full_clean()
        except ErreurDjango as erreur:
            raise serializers.ValidationError(erreur.message_dict)
        return attrs


__all__ = ["serialiseur_pour", "valeurs_colonnes", "MediaSerialiseur", "admin_de", "url_fichier"]

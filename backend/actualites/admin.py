from django.contrib import admin
from modeltranslation.admin import TranslationAdmin

from .models import Actualite


@admin.register(Actualite)
class ActualiteAdmin(TranslationAdmin):
    list_display = ("titre", "type", "date_publication", "media_nom", "publie")
    list_editable = ("publie",)
    list_filter = ("type", "publie", "langue_origine", "themes")
    search_fields = ("titre", "resume", "media_nom")
    date_hierarchy = "date_publication"
    prepopulated_fields = {"slug": ("titre",)}
    filter_horizontal = ("themes", "associations")
    fieldsets = (
        (None, {"fields": ("type", "titre", "slug", "date_publication", "langue_origine", "resume", "contenu", "image", "texte_alternatif")}),
        ("Revue de presse", {
            "fields": ("media_nom", "lien_externe", "acteurs", "enjeu", "implication_gabon"),
            "description": "Le résumé ci-dessus dit ce qui s'est passé ; aller au fait et faire ressortir le signal stratégique.",
            "classes": ("collapse",),
        }),
        ("Événement", {"fields": ("date_debut", "date_fin", "lieu", "role_botf", "lien_inscription"), "classes": ("collapse",)}),
        ("Production BOTF", {"fields": ("format", "auteur", "url_media", "fichier", "droits_utilisation"), "classes": ("collapse",)}),
        ("Classement", {"fields": ("themes", "associations")}),
        ("Publication", {"fields": ("publie",)}),
    )

from django.contrib import admin
from modeltranslation.admin import TranslationAdmin

from .models import Acteur, DemandeMiseEnRelation, Jalon, Recommandation


@admin.register(Jalon)
class JalonAdmin(TranslationAdmin):
    list_display = ("titre", "date_jalon", "precision_date", "statut", "publie")
    list_editable = ("publie",)
    list_filter = ("statut", "publie", "themes")
    search_fields = ("titre", "description")
    autocomplete_fields = ("document", "actualite")
    filter_horizontal = ("themes",)


@admin.register(Recommandation)
class RecommandationAdmin(TranslationAdmin):
    list_display = ("intitule", "partie", "statut", "ordre", "publie")
    list_editable = ("statut", "publie")
    list_filter = ("partie", "statut", "publie")
    search_fields = ("intitule", "situation", "action")
    fields = ("partie", "ordre", "intitule", "situation", "action", "statut", "precision_statut", "publie")


@admin.register(Acteur)
class ActeurAdmin(TranslationAdmin):
    list_display = ("nom", "sigle", "categorie", "zone", "pays", "a_confirmer", "verifie_le", "publie")
    list_editable = ("publie",)
    list_filter = ("zone", "categorie", "a_confirmer", "mise_en_relation", "publie")
    search_fields = ("nom", "sigle", "pays")
    fieldsets = (
        (None, {"fields": ("nom", "sigle", "categorie", "zone", "pays", "ordre")}),
        ("Contact", {"fields": ("site", "page_contact", "mise_en_relation"), "description": "Jamais de numéro ni d'e-mail : une page de contact officielle, ou la mise en relation par BOTF."}),
        ("Vérification", {"fields": ("source", "verifie_le", "reference_le", "a_confirmer", "publie")}),
    )


@admin.register(DemandeMiseEnRelation)
class DemandeMiseEnRelationAdmin(admin.ModelAdmin):
    list_display = ("nom", "acteur_nom", "organisation", "email", "statut", "cree_le")
    list_filter = ("statut", "langue")
    search_fields = ("nom", "organisation", "email", "acteur_nom")
    readonly_fields = ("acteur", "acteur_nom", "nom", "organisation", "email", "qui", "motif", "langue", "cree_le", "close_le")
    fields = ("acteur", "acteur_nom", "nom", "organisation", "email", "langue", "qui", "motif", "statut", "notes", "cree_le", "close_le")

    def has_add_permission(self, request):
        # Les demandes arrivent du site, jamais saisies à la main.
        return False

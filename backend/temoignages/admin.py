from django.contrib import admin
from modeltranslation.admin import TranslationAdmin

from .models import Declaration, Temoignage


@admin.register(Temoignage)
class TemoignageAdmin(TranslationAdmin):
    list_display = ("titre", "nom_affiche", "province", "rite", "statut", "date_validation")
    list_filter = ("statut", "province", "rite", "type_media", "contenu_sacre")
    search_fields = ("titre", "nom_affiche", "lieu", "reference_consentement")
    prepopulated_fields = {"slug": ("titre",)}
    autocomplete_fields = ("association",)
    fieldsets = (
        (None, {"fields": ("titre", "slug", "nom_affiche", "citation")}),
        ("Média original", {"fields": ("type_media", "media_fichier", "media_url", "sous_titres", "langue_origine", "transcription", "traduction")}),
        ("Fiche de traçabilité", {"fields": ("date_recueil", "lieu", "province", "rite", "association", "collecteur", "traducteur", "relecteur_traduction", "reference_consentement")}),
        ("Validation communautaire", {"fields": ("autorite_validation", "date_validation", "contenu_sacre", "accord_detenteurs_rite")}),
        ("Statut", {"fields": ("statut", "date_demande_retrait")}),
    )


@admin.register(Declaration)
class DeclarationAdmin(TranslationAdmin):
    list_display = ("titre", "intervenant", "lieu", "date", "publie", "ordre")
    list_editable = ("publie", "ordre")
    list_filter = ("publie", "organisations")
    search_fields = ("titre", "intervenant", "evenement")
    prepopulated_fields = {"slug": ("titre",)}
    autocomplete_fields = ("organisations",)

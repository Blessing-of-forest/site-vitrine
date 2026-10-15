from django.contrib import admin
from modeltranslation.admin import TranslationAdmin

from .models import ChiffreCle


@admin.register(ChiffreCle)
class ChiffreCleAdmin(TranslationAdmin):
    list_display = ("libelle", "prefixe", "valeur", "unite", "rubrique", "date_source", "publie", "ordre")
    list_editable = ("publie", "ordre")
    list_filter = ("rubrique", "publie")
    search_fields = ("libelle", "source_libelle")

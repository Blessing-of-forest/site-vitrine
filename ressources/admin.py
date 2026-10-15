from django.contrib import admin
from modeltranslation.admin import TranslationAdmin

from .models import Document


@admin.register(Document)
class DocumentAdmin(TranslationAdmin):
    list_display = ("titre", "categorie", "annee", "langue", "publie")
    list_editable = ("publie",)
    list_filter = ("categorie", "annee", "langue", "publie", "themes")
    search_fields = ("titre", "resume")
    prepopulated_fields = {"slug": ("titre",)}
    filter_horizontal = ("themes",)

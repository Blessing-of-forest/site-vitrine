from django.contrib import admin
from modeltranslation.admin import TranslationAdmin

from .models import Jalon


@admin.register(Jalon)
class JalonAdmin(TranslationAdmin):
    list_display = ("titre", "date_jalon", "precision_date", "statut", "publie")
    list_editable = ("publie",)
    list_filter = ("statut", "publie", "themes")
    search_fields = ("titre", "description")
    autocomplete_fields = ("document", "actualite")
    filter_horizontal = ("themes",)

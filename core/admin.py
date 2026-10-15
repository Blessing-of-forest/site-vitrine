from django.contrib import admin
from modeltranslation.admin import TranslationAdmin

from .models import Domaine, Province, Rite, Theme


@admin.register(Province, Rite)
class ReferentielAdmin(admin.ModelAdmin):
    list_display = ("nom", "slug", "ordre")
    list_editable = ("ordre",)
    search_fields = ("nom",)
    prepopulated_fields = {"slug": ("nom",)}


@admin.register(Domaine, Theme)
class ReferentielTraduitAdmin(TranslationAdmin):
    list_display = ("nom", "slug", "ordre")
    list_editable = ("ordre",)
    search_fields = ("nom",)

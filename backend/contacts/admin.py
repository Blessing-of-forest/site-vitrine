import csv

from django.contrib import admin
from django.http import HttpResponse
from django.utils import timezone

from boutique.releve import texte

from .models import DemandePartenariat, InscriptionNewsletter


@admin.register(DemandePartenariat)
class DemandePartenariatAdmin(admin.ModelAdmin):
    list_display = ("organisation", "type_partenariat", "pays", "email", "statut", "cree_le")
    list_filter = ("statut", "type_partenariat", "langue")
    search_fields = ("organisation", "nom", "email", "pays")
    readonly_fields = ("organisation", "type_partenariat", "pays", "nom", "email", "projet", "langue", "cree_le", "close_le")
    fields = ("organisation", "type_partenariat", "pays", "nom", "email", "langue", "projet", "statut", "notes", "cree_le", "close_le")

    def has_add_permission(self, request):
        # Les demandes arrivent du site, jamais saisies à la main.
        return False


class Confirmation(admin.SimpleListFilter):
    title = "confirmation"
    parameter_name = "confirmee"

    def lookups(self, request, model_admin):
        return (("oui", "Confirmées"), ("non", "En attente de confirmation"))

    def queryset(self, request, queryset):
        if self.value() == "oui":
            return queryset.confirmees()
        if self.value() == "non":
            return queryset.filter(confirmee_le__isnull=True)
        return queryset


@admin.register(InscriptionNewsletter)
class InscriptionNewsletterAdmin(admin.ModelAdmin):
    list_display = ("email", "langue", "inscrite_le", "confirmee_le")
    list_filter = (Confirmation, "langue")
    search_fields = ("email",)
    readonly_fields = ("email", "langue", "inscrite_le", "confirmee_le")
    actions = ("exporter",)

    def has_add_permission(self, request):
        # Une inscription n'est valable qu'après confirmation par l'abonné lui-même.
        return False

    @admin.action(description="Exporter les adresses confirmées (CSV)")
    def exporter(self, request, queryset):
        reponse = HttpResponse(content_type="text/csv; charset=utf-8")
        reponse["Content-Disposition"] = f'attachment; filename="newsletter-{timezone.localdate():%Y-%m-%d}.csv"'
        reponse.write("﻿")
        ecrire = csv.writer(reponse, delimiter=";").writerow
        ecrire(["E-mail", "Langue", "Confirmée le"])
        for inscription in queryset.confirmees().order_by("email"):
            ecrire([texte(inscription.email), inscription.langue, timezone.localtime(inscription.confirmee_le).strftime("%d/%m/%Y")])
        return reponse

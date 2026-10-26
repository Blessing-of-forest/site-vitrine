from django.contrib import admin
from django.utils import timezone

from .models import Signataire


@admin.register(Signataire)
class SignataireAdmin(admin.ModelAdmin):
    list_display = ("organisation", "pays", "categorie", "nom_contact", "statut", "date_signature")
    list_filter = ("statut", "categorie", "pays")
    search_fields = ("organisation", "nom_contact", "email", "pays")
    readonly_fields = ("date_signature", "date_validation", "date_refus", "valide_par")
    actions = ("valider", "refuser")

    @admin.action(description="Valider et afficher sur la liste publique")
    def valider(self, request, queryset):
        signataires = list(queryset.exclude(statut=Signataire.Statut.VALIDE))
        for signataire in signataires:
            signataire.valider(request.user)
        self.message_user(request, f"{len(signataires)} signataire(s) validé(s).")

    @admin.action(description="Refuser")
    def refuser(self, request, queryset):
        nombre = queryset.exclude(statut=Signataire.Statut.REFUSE).update(statut=Signataire.Statut.REFUSE, date_refus=timezone.now())
        self.message_user(request, f"{nombre} signataire(s) refusé(s).")

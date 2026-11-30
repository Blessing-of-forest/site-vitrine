from django.contrib import admin, messages
from django.urls import reverse
from django.utils import timezone
from django.utils.html import format_html

from .models import Candidature, PieceJustificative, un_an_apres


class PieceInline(admin.TabularInline):
    model = PieceJustificative
    fields = ("type_piece", "nom", "telecharger", "cree_le")
    readonly_fields = ("type_piece", "nom", "telecharger", "cree_le")
    extra = 0
    can_delete = False

    @admin.display(description="fichier")
    def telecharger(self, piece):
        # Stockage privé : le fichier passe par l'API, qui vérifie les droits.
        return format_html('<a href="{}">Télécharger</a>', reverse("centres-piece", args=[piece.pk])) if piece.pk else ""

    def has_add_permission(self, request, obj=None):
        return False


def changer_statut(statut, libelle):
    def action(modele_admin, requete, candidatures):
        nombre = 0
        for candidature in candidatures.exclude(statut=statut):
            candidature.statut = statut
            candidature.save()
            nombre += 1
        modele_admin.message_user(requete, f"{nombre} candidature(s) : {libelle.lower()}.", messages.SUCCESS)

    action.__name__ = f"passer_{statut}"
    action.short_description = libelle
    action.allowed_permissions = ("change",)
    return action


@admin.register(Candidature)
class CandidatureAdmin(admin.ModelAdmin):
    list_display = ("nom_centre", "pays", "statut", "cree_le", "acceptee_le", "renouvellement_le")
    list_filter = ("statut", "pays")
    search_fields = ("nom_centre", "pays", "responsables", "membre__nom")
    inlines = (PieceInline,)
    readonly_fields = (
        "membre", "nom_centre", "pays", "responsables", "site", "cadre_legal", "origine", "partage_avantages",
        "encadrement_medical", "charte_signee_le", "langue", "acteur", "cree_le",
    )
    fieldsets = (
        ("Le centre", {"fields": ("nom_centre", "pays", "responsables", "site", "membre", "langue", "cree_le")}),
        ("Engagements", {"fields": ("cadre_legal", "origine", "partage_avantages", "encadrement_medical", "charte_signee_le")}),
        (
            "Examen",
            {
                "fields": ("statut", "message", "notes", "acceptee_le", "renouvellement_le", "acteur"),
                "description": "Accepter publie le centre dans l'annuaire (catégorie « Centres », mention « Charte signée ») ; refuser ou retirer l'en enlève. "
                "Le centre reçoit un e-mail à chaque changement de statut, avec le message s'il y en a un.",
            },
        ),
    )
    actions = (
        changer_statut(Candidature.Statut.EN_EXAMEN, "Passer en examen"),
        changer_statut(Candidature.Statut.ACCEPTEE, "Accepter"),
        changer_statut(Candidature.Statut.REFUSEE, "Refuser"),
        "renouveler",
    )

    @admin.action(description="Renouveler pour un an", permissions=("change",))
    def renouveler(self, requete, candidatures):
        nombre = 0
        for candidature in candidatures.filter(statut=Candidature.Statut.ACCEPTEE):
            candidature.renouvellement_le = un_an_apres(candidature.renouvellement_le or candidature.acceptee_le)
            candidature.save(update_fields=["renouvellement_le"])
            if candidature.acteur_id:
                candidature.acteur.verifie_le = timezone.localdate()
                candidature.acteur.save(update_fields=["verifie_le"])
            nombre += 1
        self.message_user(requete, f"{nombre} référencement(s) renouvelé(s) pour un an.", messages.SUCCESS)

    def has_add_permission(self, request):
        return False

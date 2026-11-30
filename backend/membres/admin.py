from django.contrib import admin, messages

from .models import Membre


def changer_statut(statut, libelle):
    def action(modele_admin, requete, membres):
        # Un par un : chaque membre reçoit l'e-mail qui correspond à la décision.
        nombre = 0
        for membre in membres.exclude(statut=statut).exclude(statut=Membre.Statut.A_CONFIRMER):
            membre.statut = statut
            membre.save(update_fields=["statut"])
            nombre += 1
        modele_admin.message_user(requete, f"{nombre} compte(s) : {libelle.lower()}.", messages.SUCCESS)

    action.__name__ = f"passer_{statut}"
    action.short_description = libelle
    action.allowed_permissions = ("change",)
    return action


@admin.register(Membre)
class MembreAdmin(admin.ModelAdmin):
    list_display = ("nom", "organisation", "pays", "profil", "statut", "cree_le")
    list_filter = ("statut", "profil", "langue")
    search_fields = ("nom", "organisation", "pays", "utilisateur__email")
    readonly_fields = ("utilisateur", "consentement_le", "email_confirme_le", "statut_change_le", "cree_le")
    fieldsets = (
        (None, {"fields": ("nom", "organisation", "pays", "profil", "langue", "utilisateur")}),
        (
            "Validation",
            {
                "fields": ("statut", "message", "notes"),
                "description": "Passer le statut à « Validé », « Refusé » ou « Suspendu » envoie un e-mail au membre, avec le message s'il y en a un.",
            },
        ),
        ("Historique", {"fields": ("consentement_le", "email_confirme_le", "statut_change_le", "cree_le")}),
    )
    actions = (
        changer_statut(Membre.Statut.VALIDE, "Valider les comptes"),
        changer_statut(Membre.Statut.REFUSE, "Refuser les comptes"),
        changer_statut(Membre.Statut.SUSPENDU, "Suspendre les comptes"),
    )

    def has_add_permission(self, request):
        # Les comptes sont créés par les membres eux-mêmes, depuis le site.
        return False

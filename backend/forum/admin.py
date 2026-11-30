from django.contrib import admin, messages
from modeltranslation.admin import TranslationAdmin

from .models import Contribution, Rubrique


@admin.register(Rubrique)
class RubriqueAdmin(TranslationAdmin):
    list_display = ("titre", "ordre", "ouverte")
    list_editable = ("ordre", "ouverte")
    search_fields = ("titre", "question")
    prepopulated_fields = {"slug": ("titre",)}
    fields = ("titre", "slug", "question", "ordre", "ouverte")


def moderer(statut, libelle):
    def action(modele_admin, requete, contributions):
        # Une par une : chaque auteur reçoit l'e-mail correspondant.
        nombre = 0
        for contribution in contributions.exclude(statut=statut):
            contribution.statut = statut
            contribution.save()
            nombre += 1
        modele_admin.message_user(requete, f"{nombre} contribution(s) : {libelle.lower()}.", messages.SUCCESS)

    action.__name__ = f"passer_{statut}"
    action.short_description = libelle
    action.allowed_permissions = ("change",)
    return action


@admin.register(Contribution)
class ContributionAdmin(admin.ModelAdmin):
    list_display = ("rubrique", "membre", "statut", "cree_le", "publiee_le")
    list_filter = ("statut", "rubrique", "langue")
    search_fields = ("texte", "membre__nom", "membre__organisation")
    readonly_fields = ("rubrique", "membre", "texte", "document", "langue", "cree_le", "publiee_le")
    fieldsets = (
        (None, {"fields": ("rubrique", "membre", "langue", "texte", "document", "cree_le")}),
        (
            "Relecture",
            {
                "fields": ("statut", "message", "publiee_le"),
                "description": "Charte : respect des personnes, des traditions et des savoirs sacrés ; aucune annonce de vente, "
                "d'achat ou de traitement. Publier ou refuser envoie un e-mail à l'auteur.",
            },
        ),
    )
    actions = (moderer(Contribution.Statut.PUBLIEE, "Publier"), moderer(Contribution.Statut.REFUSEE, "Refuser"))

    def has_add_permission(self, request):
        return False

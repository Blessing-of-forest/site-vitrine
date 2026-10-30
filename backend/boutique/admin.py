import uuid

from django.contrib import admin
from django.db.models import Count, Q, Sum
from django.utils import timezone
from modeltranslation.admin import TranslationAdmin

from .emails import envoyer_lien
from .models import Achat, Artiste, Oeuvre, Piste, ProduitArtisanal
from .releve import bimestres_recents, libelle, releve_csv

PAYE = Q(achats__statut=Achat.Statut.PAYE)


@admin.register(Artiste)
class ArtisteAdmin(TranslationAdmin):
    list_display = ("nom", "genre", "instrument", "rite", "publie", "ordre")
    list_editable = ("publie", "ordre")
    list_filter = ("genre", "rite", "publie")
    search_fields = ("nom",)
    prepopulated_fields = {"slug": ("nom",)}


class PisteInline(admin.TabularInline):
    model = Piste
    extra = 1


@admin.register(Oeuvre)
class OeuvreAdmin(TranslationAdmin):
    """Les ventes reviennent entièrement aux artistes : la liste donne le total encaissé par œuvre pour les reversements."""

    list_display = ("titre", "artiste", "type", "prix", "publie", "ventes", "recette")
    list_editable = ("publie",)
    list_filter = ("type", "artiste", "publie")
    search_fields = ("titre", "artiste__nom")
    prepopulated_fields = {"slug": ("titre",)}
    autocomplete_fields = ("artiste",)
    inlines = (PisteInline,)
    fieldsets = (
        (None, {"fields": ("artiste", "titre", "slug", "type", "annee", "production", "description")}),
        ("Vente", {"fields": ("prix", "pochette", "extrait", "fichier", "lien_gstore", "lien_achat")}),
        ("Publication", {"fields": ("publie", "ordre")}),
    )

    def get_queryset(self, request):
        return super().get_queryset(request).annotate(nb_ventes=Count("achats", filter=PAYE), total=Sum("achats__montant", filter=PAYE))

    @admin.display(description="ventes", ordering="nb_ventes")
    def ventes(self, oeuvre):
        return oeuvre.nb_ventes

    @admin.display(description="recette (€)", ordering="total")
    def recette(self, oeuvre):
        return oeuvre.total or 0


@admin.register(ProduitArtisanal)
class ProduitArtisanalAdmin(TranslationAdmin):
    list_display = ("nom", "artisan", "prix", "disponible", "publie", "ordre")
    list_editable = ("disponible", "publie", "ordre")
    list_filter = ("disponible", "publie")
    search_fields = ("nom", "artisan")
    prepopulated_fields = {"slug": ("nom",)}


class BimestreFilter(admin.SimpleListFilter):
    """Période des relevés de reversement aux artistes (tous les deux mois), d'après la date de paiement."""

    title = "bimestre (date de paiement)"
    parameter_name = "bimestre"

    def lookups(self, request, model_admin):
        return [(debut.isoformat(), libelle(debut)) for debut, _ in bimestres_recents()]

    def queryset(self, request, achats):
        for debut, fin in bimestres_recents():
            if self.value() == debut.isoformat():
                return achats.filter(paye_le__date__gte=debut, paye_le__date__lt=fin)
        return achats


@admin.register(Achat)
class AchatAdmin(admin.ModelAdmin):
    """Créés et mis à jour par Stripe : l'admin sert à consulter et à renvoyer un lien, pas à saisir."""

    list_display = ("cree_le", "oeuvre", "artiste", "email", "montant", "statut", "telechargements")
    list_filter = (BimestreFilter, "statut", "oeuvre__artiste", "oeuvre", "langue", "newsletter")
    search_fields = ("email", "nom", "stripe_session_id", "stripe_payment_intent")
    date_hierarchy = "cree_le"
    actions = ("exporter_releve", "renvoyer_lien")
    readonly_fields = [f.name for f in Achat._meta.fields if f.name != "id"] + ["expire_le"]
    fieldsets = (
        ("Achat", {"fields": ("oeuvre", "montant", "devise", "statut", "paye_le", "renonciation_retractation_le")}),
        ("Acheteur", {"fields": ("nom", "email", "newsletter", "langue")}),
        ("Téléchargement", {"fields": ("jeton", "telechargements", "expire_le", "lien_envoye_le", "lien_renouvele_le")}),
        ("Stripe", {"classes": ("collapse",), "fields": ("stripe_session_id", "stripe_payment_intent", "cree_le", "modifie_le")}),
    )

    def has_add_permission(self, request):
        return False

    @admin.display(description="artiste", ordering="oeuvre__artiste__nom")
    def artiste(self, achat):
        return achat.oeuvre.artiste

    @admin.action(description="Relevé des ventes par artiste (CSV) : achats payés sélectionnés", permissions=("view",))
    def exporter_releve(self, request, achats):
        periode = request.GET.get("bimestre") or timezone.localdate().isoformat()
        return releve_csv(achats.filter(statut=Achat.Statut.PAYE), f"releve-ventes-{periode}.csv")

    @admin.action(description="Renvoyer un nouveau lien de téléchargement (7 jours, compteur remis à zéro)", permissions=("change",))
    def renvoyer_lien(self, request, achats):
        payes = achats.filter(statut=Achat.Statut.PAYE)
        for achat in payes:
            # Nouveau jeton : l'ancien lien, peut-être transmis ou divulgué, ne fonctionne plus.
            achat.jeton = uuid.uuid4()
            achat.lien_renouvele_le = timezone.now()
            achat.telechargements = 0
            achat.save(update_fields=["jeton", "lien_renouvele_le", "telechargements", "modifie_le"])
            envoyer_lien(achat)
        self.message_user(request, f"{payes.count()} lien(s) renvoyé(s).")

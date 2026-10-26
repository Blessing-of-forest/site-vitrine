from django.contrib import admin
from django.db.models import Sum

from .models import Don, MontantSuggere, Versement


@admin.register(MontantSuggere)
class MontantSuggereAdmin(admin.ModelAdmin):
    list_display = ("montant", "frequence", "ordre", "actif")
    list_editable = ("ordre", "actif")
    list_filter = ("frequence",)


class VersementInline(admin.TabularInline):
    model = Versement
    extra = 0
    can_delete = False
    readonly_fields = ("montant", "paye_le", "stripe_reference")

    def has_add_permission(self, request, obj=None):
        return False


@admin.register(Don)
class DonAdmin(admin.ModelAdmin):
    """Les dons sont créés et mis à jour par Stripe : l'admin sert à consulter, pas à saisir."""

    list_display = ("cree_le", "nom_affiche", "email", "frequence", "montant", "statut", "total_verse")
    list_filter = ("statut", "frequence", "newsletter", "anonyme", "langue")
    search_fields = ("nom", "email", "stripe_session_id", "stripe_customer_id", "stripe_subscription_id")
    date_hierarchy = "cree_le"
    inlines = (VersementInline,)
    readonly_fields = (
        "frequence", "montant", "devise", "statut", "nom", "email", "anonyme", "newsletter", "langue",
        "stripe_session_id", "stripe_customer_id", "stripe_subscription_id", "paye_le", "resilie_le", "cree_le", "modifie_le",
    )
    fieldsets = (
        ("Don", {"fields": ("frequence", "montant", "devise", "statut", "paye_le", "resilie_le")}),
        ("Donateur", {"fields": ("nom", "email", "anonyme", "newsletter", "langue")}),
        ("Stripe", {"classes": ("collapse",), "fields": ("stripe_session_id", "stripe_customer_id", "stripe_subscription_id", "cree_le", "modifie_le")}),
    )

    def get_queryset(self, request):
        return super().get_queryset(request).annotate(total=Sum("versements__montant"))

    def has_add_permission(self, request):
        return False

    @admin.display(description="donateur")
    def nom_affiche(self, don):
        return f"{don.nom or '—'}{' (anonyme)' if don.anonyme else ''}"

    @admin.display(description="total versé (€)", ordering="total")
    def total_verse(self, don):
        return don.total or 0

from django.contrib import admin
from modeltranslation.admin import TranslationAdmin, TranslationTabularInline

from .models import Association, PhotoAssociation


class PhotoAssociationInline(TranslationTabularInline):
    model = PhotoAssociation
    extra = 1


@admin.register(Association)
class AssociationAdmin(TranslationAdmin):
    list_display = ("nom", "type_marqueur", "province", "village", "publie", "ordre")
    list_editable = ("publie", "ordre")
    list_filter = ("type_marqueur", "province", "domaines", "rites", "publie")
    search_fields = ("nom", "village", "departement")
    prepopulated_fields = {"slug": ("nom",)}
    filter_horizontal = ("rites", "domaines")
    inlines = [PhotoAssociationInline]
    fieldsets = (
        (None, {"fields": ("nom", "slug", "type_marqueur", "logo", "presentation", "statut_juridique", "date_partenariat")}),
        ("Localisation", {
            "fields": ("province", "departement", "village", "latitude", "longitude"),
            "description": "Coordonnées du village. La carte publique les arrondit à environ 1 km.",
        }),
        ("Rites et activités", {"fields": ("rites", "domaines")}),
        ("Résultats chiffrés", {"fields": ("pieds_plantes", "ruches", "beneficiaires", "activites_generatrices")}),
        ("Contact", {"fields": ("referent", "contact_email", "contact_telephone", "contact_public", "site_web")}),
        ("Publication", {"fields": ("publie", "ordre")}),
    )

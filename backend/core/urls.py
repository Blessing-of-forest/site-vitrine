from django.urls import include, path
from rest_framework.routers import DefaultRouter

from actualites.views import ActualiteViewSet
from charte.views import SignataireViewSet
from chiffres.views import ChiffreCleViewSet
from plaidoyer.views import ActeurViewSet, JalonViewSet
from projets.views import AssociationViewSet
from ressources.views import DocumentViewSet
from temoignages.views import DeclarationViewSet, TemoignageViewSet

from . import views
from .webhook_stripe import webhook_stripe

router = DefaultRouter()
router.register("provinces", views.ProvinceViewSet)
router.register("rites", views.RiteViewSet)
router.register("domaines", views.DomaineViewSet)
router.register("themes", views.ThemeViewSet)
router.register("chiffres", ChiffreCleViewSet)
router.register("jalons", JalonViewSet)
router.register("acteurs", ActeurViewSet)
router.register("associations", AssociationViewSet)
router.register("actualites", ActualiteViewSet)
router.register("temoignages", TemoignageViewSet)
router.register("declarations", DeclarationViewSet)
router.register("documents", DocumentViewSet)
router.register("charte/signataires", SignataireViewSet, basename="signataire")

urlpatterns = [
    path("sante/", views.sante, name="sante"),
    path("stripe/webhook/", webhook_stripe, name="webhook-stripe"),
    path("", include("dons.urls")),
    path("", include("contacts.urls")),
    path("", include("plaidoyer.urls")),
    path("membres/", include("membres.urls")),
    path("forum/", include("forum.urls")),
    path("centres/", include("centres.urls")),
    path("boutique/", include("boutique.urls")),
    path("", include("site_web.urls")),
    path("", include(router.urls)),
]

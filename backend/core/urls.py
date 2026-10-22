from django.urls import include, path
from rest_framework.routers import DefaultRouter

from actualites.views import ActualiteViewSet
from charte.views import SignataireViewSet
from chiffres.views import ChiffreCleViewSet
from plaidoyer.views import JalonViewSet
from projets.views import AssociationViewSet
from ressources.views import DocumentViewSet
from temoignages.views import TemoignageViewSet

from . import views

router = DefaultRouter()
router.register("provinces", views.ProvinceViewSet)
router.register("rites", views.RiteViewSet)
router.register("domaines", views.DomaineViewSet)
router.register("themes", views.ThemeViewSet)
router.register("chiffres", ChiffreCleViewSet)
router.register("jalons", JalonViewSet)
router.register("associations", AssociationViewSet)
router.register("actualites", ActualiteViewSet)
router.register("temoignages", TemoignageViewSet)
router.register("documents", DocumentViewSet)
router.register("charte/signataires", SignataireViewSet, basename="signataire")

urlpatterns = [
    path("sante/", views.sante, name="sante"),
    path("", include(router.urls)),
]

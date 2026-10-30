from django.urls import include, path
from rest_framework.routers import DefaultRouter

from . import views

router = DefaultRouter()
router.register("artistes", views.ArtisteViewSet)
router.register("oeuvres", views.OeuvreViewSet)
router.register("artisanat", views.ProduitArtisanalViewSet)

urlpatterns = [
    path("achats/", views.CreerAchatView.as_view(), name="creer-achat"),
    path("achats/<str:session_id>/", views.SuiviAchatView.as_view(), name="suivi-achat"),
    path("telechargement/<uuid:jeton>/", views.telecharger, name="telechargement"),
    path("", include(router.urls)),
]

from django.urls import path

from . import views

urlpatterns = [
    path("partenariats/", views.CreerDemandePartenariatView.as_view(), name="creer-partenariat"),
    path("signalements/", views.SignalementView.as_view(), name="signalement"),
    path("newsletter/", views.InscriptionNewsletterView.as_view(), name="newsletter"),
    path("newsletter/confirmer/", views.ConfirmerNewsletterView.as_view(), name="newsletter-confirmer"),
    path("newsletter/desinscrire/", views.DesinscrireNewsletterView.as_view(), name="newsletter-desinscrire"),
]

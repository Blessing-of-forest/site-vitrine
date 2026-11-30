from django.urls import path

from . import views

urlpatterns = [
    path("rubriques/", views.RubriquesView.as_view(), name="forum-rubriques"),
    path("contributions/", views.ContributionsView.as_view(), name="forum-contributions"),
    path("contributions/miennes/", views.MesContributionsView.as_view(), name="forum-mes-contributions"),
    path("contributions/<int:pk>/document/", views.DocumentView.as_view(), name="forum-document"),
]

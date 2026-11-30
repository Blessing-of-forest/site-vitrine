from django.urls import path

from . import views

urlpatterns = [
    path("candidatures/", views.CandidaturesView.as_view(), name="centres-candidatures"),
    path("candidatures/<int:pk>/pieces/", views.PiecesView.as_view(), name="centres-pieces"),
    path("candidatures/<int:pk>/retirer/", views.RetraitView.as_view(), name="centres-retirer"),
    path("pieces/<int:pk>/", views.PieceView.as_view(), name="centres-piece"),
]

from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.urls import include, path
from drf_spectacular.views import SpectacularAPIView, SpectacularSwaggerSplitView

from core.admin_site import AdminDoubleAuth

if settings.ADMIN_DOUBLE_AUTH:
    # Connexion à l'admin : mot de passe + code à 6 chiffres de l'application d'authentification.
    # Activer un compte : python manage.py activer_double_auth <identifiant>
    admin.site.__class__ = AdminDoubleAuth

admin.site.site_header = "Administration Blessings of the Forest"
admin.site.site_title = "BOTF"
admin.site.index_title = "Contenus du site"

urlpatterns = [
    path(settings.ADMIN_URL, admin.site.urls),
    path("api/", include("core.urls")),
    path("api/schema/", SpectacularAPIView.as_view(), name="schema"),
    # Version « split » : le script de Swagger UI est servi à part, sans code en ligne (compatible CSP).
    path("api/docs/", SpectacularSwaggerSplitView.as_view(url_name="schema"), name="docs"),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)

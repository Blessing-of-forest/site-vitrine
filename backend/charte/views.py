from rest_framework import mixins, viewsets
from rest_framework.permissions import AllowAny
from rest_framework.throttling import ScopedRateThrottle

from .models import Signataire
from .serializers import SignataireAffichageSerializer, SignatureSerializer


class SignataireViewSet(mixins.ListModelMixin, mixins.CreateModelMixin, viewsets.GenericViewSet):
    """
    GET : signataires validés (liste publique).
    POST : nouvelle signature, enregistrée « en attente » jusqu'à validation par BOTF.
    """

    queryset = Signataire.objects.valides()
    permission_classes = [AllowAny]
    filterset_fields = ("categorie", "pays")
    pagination_class = None
    throttle_scope = "signature_charte"

    def get_serializer_class(self):
        return SignatureSerializer if self.action == "create" else SignataireAffichageSerializer

    def get_throttles(self):
        if self.action == "create":
            return [ScopedRateThrottle()]
        return super().get_throttles()

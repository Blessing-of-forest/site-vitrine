from rest_framework import serializers

from .models import ChiffreCle


class ChiffreCleSerializer(serializers.ModelSerializer):
    class Meta:
        model = ChiffreCle
        fields = (
            "id",
            "libelle",
            "prefixe",
            "valeur",
            "unite",
            "complement",
            "rubrique",
            "illustration",
            "source_libelle",
            "source_url",
            "date_source",
        )

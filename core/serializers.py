from rest_framework import serializers

from .models import Domaine, Province, Rite, Theme


class ProvinceSerializer(serializers.ModelSerializer):
    class Meta:
        model = Province
        fields = ("nom", "slug")


class RiteSerializer(serializers.ModelSerializer):
    class Meta:
        model = Rite
        fields = ("nom", "slug")


class DomaineSerializer(serializers.ModelSerializer):
    class Meta:
        model = Domaine
        fields = ("nom", "slug")


class ThemeSerializer(serializers.ModelSerializer):
    class Meta:
        model = Theme
        fields = ("nom", "slug")

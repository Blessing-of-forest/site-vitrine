import json

from django.contrib.admin.models import LogEntry
from django.contrib.contenttypes.models import ContentType
from django.contrib.messages import get_messages
from django.db import models, transaction
from django.db.models import ProtectedError, Q, RestrictedError
from django.http import HttpResponseBase
from django.shortcuts import get_object_or_404
from django.utils import timezone
from drf_spectacular.utils import extend_schema
from rest_framework import serializers, status, viewsets
from rest_framework.decorators import action, api_view, permission_classes
from rest_framework.exceptions import NotFound, PermissionDenied, ValidationError
from rest_framework.pagination import PageNumberPagination
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.response import Response

from ..models import Contenu, Media, verifier_document
from .permissions import DroitsDuModele, Gestionnaire
from .registre import admin_de, cle_de, decrire, menu, modele_de
from .serialiseurs import MediaSerialiseur, serialiseur_pour, valeurs_colonnes


class Pages(PageNumberPagination):
    page_size = 25
    page_size_query_param = "par_page"
    max_page_size = 200


def donnees_requete(requete):
    """JSON tel quel ; en multipart, les valeurs dans « _donnees » (JSON) et les fichiers à part."""
    if requete.content_type and requete.content_type.startswith("multipart/"):
        try:
            donnees = json.loads(requete.data.get("_donnees") or "{}")
        except ValueError:
            raise ValidationError({"detail": "Données du formulaire illisibles."})
        for nom, fichier in requete.FILES.items():
            donnees[nom] = fichier
        return donnees
    return requete.data


def journaliser(requete, objet, action_, message=""):
    """Même journal que l'admin Django : l'activité récente du tableau de bord réunit les deux."""
    LogEntry.objects.create(
        user_id=requete.user.pk,
        content_type_id=ContentType.objects.get_for_model(objet).pk,
        object_id=str(objet.pk),
        object_repr=str(objet)[:200],
        action_flag=action_,
        change_message=message or "",
    )


@extend_schema(exclude=True)
@api_view(["GET"])
@permission_classes([Gestionnaire])
def schema_menu(requete):
    return Response({"rubriques": menu(requete._request)})


@extend_schema(exclude=True)
class ModeleVueEnsemble(viewsets.ModelViewSet):
    """Liste, fiche, création, modification et suppression de n'importe quel modèle géré."""

    permission_classes = [Gestionnaire, DroitsDuModele]
    pagination_class = Pages
    parser_classes = [JSONParser, MultiPartParser, FormParser]

    def get_permissions(self):
        # Les actions groupées et la suppression groupée vérifient elles-mêmes les droits de l'admin.
        if self.action in ("action_groupee", "supprimer"):
            return [Gestionnaire()]
        return super().get_permissions()

    def initial(self, request, *args, **kwargs):
        self.modele = modele_de(kwargs.get("modele", ""))
        if self.modele is None:
            raise NotFound("Modèle inconnu.")
        self.modele_admin = admin_de(self.modele)
        super().initial(request, *args, **kwargs)

    def get_queryset(self):
        requete = self.request._request
        qs = self.modele_admin.get_queryset(requete)
        params = self.request.query_params
        terme = params.get("recherche", "").strip()
        if terme and self.modele_admin.get_search_fields(requete):
            qs, doublons = self.modele_admin.get_search_results(requete, qs, terme)
            if doublons:
                qs = qs.distinct()
        description = {f["nom"]: f for f in self._filtres()}
        for nom, valeur in params.items():
            if not nom.startswith("f_") or valeur == "":
                continue
            nom = nom[2:]
            filtre = description.get(nom)
            if filtre is None:
                # Filtre d'un tableau lié : « f_oeuvre=3 » sur le modèle enfant.
                try:
                    champ = self.modele._meta.get_field(nom)
                except Exception:
                    continue
                if champ.is_relation:
                    qs = qs.filter(**{nom: valeur})
                continue
            if filtre.get("special"):
                classe = next(f for f in self.modele_admin.get_list_filter(requete) if getattr(f, "parameter_name", None) == nom)
                instance = classe(requete, {nom: [valeur]}, self.modele, self.modele_admin)
                qs = instance.queryset(requete, qs) or qs
            elif filtre.get("choix") and filtre["choix"][0]["valeur"] in ("1", "0") and filtre["choix"][0]["libelle"] == "Oui":
                qs = qs.filter(**{nom: valeur == "1"})
            else:
                qs = qs.filter(**{nom: valeur})
        tri = params.get("tri", "")
        if tri and tri.lstrip("-") in {c.name for c in self.modele._meta.concrete_fields} | set(qs.query.annotations):
            qs = qs.order_by(tri, "-pk")
        elif not qs.ordered:
            qs = qs.order_by("-pk")
        return qs

    def _filtres(self):
        from .registre import filtres

        return filtres(self.modele_admin, self.request._request)

    def get_serializer_class(self):
        lecture_seule = self.modele_admin.get_readonly_fields(self.request._request, getattr(self, "_objet", None))
        return serialiseur_pour(self.modele, lecture_seule)

    def get_object(self):
        objet = super().get_object()
        self._objet = objet
        return objet

    def list(self, request, *args, **kwargs):
        if not self.modele_admin.has_view_permission(request._request):
            raise PermissionDenied()
        description = decrire(self.modele, request._request)
        page = self.paginate_queryset(self.filter_queryset(self.get_queryset()))
        lignes = [{"id": o.pk, "titre": str(o), "colonnes": valeurs_colonnes(o, self.modele_admin, description["colonnes"])} for o in page]
        return self.get_paginated_response(lignes)

    def retrieve(self, request, *args, **kwargs):
        objet = self.get_object()
        donnees = self.get_serializer(objet).data
        return Response({**donnees, "_titre": str(objet)})

    def create(self, request, *args, **kwargs):
        if not self.modele_admin.has_add_permission(request._request):
            raise PermissionDenied("Ajout impossible pour ce type de contenu.")
        serialiseur = self.get_serializer(data=donnees_requete(request))
        serialiseur.is_valid(raise_exception=True)
        with transaction.atomic():
            objet = serialiseur.save()
            journaliser(request, objet, 1, json.dumps([{"added": {}}]))
        return Response({**self.get_serializer(objet).data, "_titre": str(objet)}, status=status.HTTP_201_CREATED)

    def update(self, request, *args, **kwargs):
        objet = self.get_object()
        if not self.modele_admin.has_change_permission(request._request, objet):
            raise PermissionDenied()
        serialiseur = self.get_serializer(objet, data=donnees_requete(request), partial=kwargs.pop("partial", False))
        serialiseur.is_valid(raise_exception=True)
        with transaction.atomic():
            objet = serialiseur.save()
            champs = sorted(k.rsplit("_", 1)[0] if k[-3:] in ("_fr", "_en", "_es") else k for k in serialiseur.validated_data)
            journaliser(request, objet, 2, json.dumps([{"changed": {"fields": sorted(set(champs))}}]))
        return Response({**self.get_serializer(objet).data, "_titre": str(objet)})

    def destroy(self, request, *args, **kwargs):
        objet = self.get_object()
        if not self.modele_admin.has_delete_permission(request._request, objet):
            raise PermissionDenied()
        try:
            with transaction.atomic():
                journaliser(request, objet, 3)
                objet.delete()
        except (ProtectedError, RestrictedError) as erreur:
            lies = sorted({str(o._meta.verbose_name) for o in erreur.protected_objects if hasattr(o, "_meta")} if hasattr(erreur, "protected_objects") else [])
            raise ValidationError({"detail": f"Suppression impossible : d'autres contenus en dépendent ({', '.join(lies) or 'liens'})."})
        return Response(status=status.HTTP_204_NO_CONTENT)

    @action(detail=False, methods=["get"])
    def decrire_modele(self, request, modele=None):
        return Response(decrire(self.modele, request._request))

    @action(detail=False, methods=["get"])
    def choix(self, request, modele=None):
        """Choix proposés pour un champ lié à ce modèle (listes déroulantes)."""
        qs = self.modele_admin.get_queryset(request._request)
        terme = request.query_params.get("recherche", "").strip()
        if terme and self.modele_admin.get_search_fields(request._request):
            qs, _ = self.modele_admin.get_search_results(request._request, qs, terme)
        return Response([{"id": o.pk, "libelle": str(o)} for o in qs.distinct()[:500]])

    @action(detail=False, methods=["post"], url_path=r"actions/(?P<nom>[\w-]+)")
    def action_groupee(self, request, modele=None, nom=None):
        actions = self.modele_admin.get_actions(request._request)
        if nom not in actions or nom == "delete_selected":
            raise NotFound("Action inconnue.")
        ids = request.data.get("ids") or []
        qs = self.modele_admin.get_queryset(request._request).filter(pk__in=ids)
        fonction = actions[nom][0]
        resultat = fonction(self.modele_admin, request._request, qs)
        if isinstance(resultat, HttpResponseBase):
            return resultat
        messages = [str(m) for m in get_messages(request._request)]
        return Response({"messages": messages or ["Action effectuée."]})

    @action(detail=False, methods=["post"])
    def supprimer(self, request, modele=None):
        """Suppression groupée des éléments cochés."""
        if not self.modele_admin.has_delete_permission(request._request):
            raise PermissionDenied()
        qs = self.modele_admin.get_queryset(request._request).filter(pk__in=request.data.get("ids") or [])
        nombre = 0
        try:
            with transaction.atomic():
                for objet in qs:
                    journaliser(request, objet, 3)
                    objet.delete()
                    nombre += 1
        except (ProtectedError, RestrictedError):
            raise ValidationError({"detail": "Suppression impossible : d'autres contenus dépendent d'un des éléments."})
        return Response({"messages": [f"{nombre} élément(s) supprimé(s)."]})


@extend_schema(exclude=True)
class MediaVueEnsemble(viewsets.ModelViewSet):
    queryset = Media.objects.select_related("ajoute_par")
    serializer_class = MediaSerialiseur
    permission_classes = [Gestionnaire, DroitsDuModele]
    pagination_class = Pages
    parser_classes = [JSONParser, MultiPartParser, FormParser]

    def get_queryset(self):
        qs = super().get_queryset()
        terme = self.request.query_params.get("recherche", "").strip()
        if terme:
            qs = qs.filter(Q(titre__icontains=terme) | Q(texte_alternatif__icontains=terme) | Q(legende__icontains=terme) | Q(fichier__icontains=terme))
        if self.request.query_params.get("type") in Media.Type.values:
            qs = qs.filter(type=self.request.query_params["type"])
        return qs

    def perform_create(self, serialiseur):
        objet = serialiseur.save(ajoute_par=self.request.user)
        journaliser(self.request, objet, 1)

    def perform_update(self, serialiseur):
        objet = serialiseur.save()
        journaliser(self.request, objet, 2)

    def perform_destroy(self, objet):
        journaliser(self.request, objet, 3)
        objet.delete()


# Contenus des pages et apparence

class DroitsContenus(DroitsDuModele):
    """Préparer, publier ou abandonner un brouillon : droit de modification des contenus."""

    perms_map = {
        **DroitsDuModele.perms_map,
        "POST": ["%(app_label)s.change_%(model_name)s"],
        "DELETE": ["%(app_label)s.change_%(model_name)s"],
    }

    def get_required_permissions(self, method, model_cls):
        return super().get_required_permissions(method, Contenu)

    def _queryset(self, view):
        return Contenu.objects.none()


def decrire_contenu(objet):
    return {
        "cle": objet.cle,
        "publie": objet.publie,
        "brouillon": objet.brouillon,
        "publie_le": objet.publie_le,
        "modifie_le": objet.modifie_le,
        "modifie_par": (objet.modifie_par.get_full_name() or objet.modifie_par.get_username()) if objet.modifie_par else "",
    }


class CleContenu(serializers.Serializer):
    donnees = serializers.JSONField()

    def validate_donnees(self, valeur):
        try:
            verifier_document(valeur)
        except Exception as erreur:
            raise serializers.ValidationError(getattr(erreur, "messages", [str(erreur)]))
        return valeur


@extend_schema(exclude=True)
@api_view(["GET"])
@permission_classes([Gestionnaire, DroitsContenus])
def liste_contenus(requete):
    return Response([
        {"cle": c.cle, "publie_le": c.publie_le, "modifie_le": c.modifie_le, "brouillon": c.brouillon is not None}
        for c in Contenu.objects.all()
    ])


@extend_schema(exclude=True)
@api_view(["GET", "PUT", "DELETE"])
@permission_classes([Gestionnaire, DroitsContenus])
def contenu(requete, cle):
    """GET : version publiée et brouillon. PUT : enregistre le brouillon. DELETE : abandonne le brouillon."""
    objet, _ = Contenu.objects.get_or_create(cle=cle)
    if requete.method == "PUT":
        donnees = CleContenu(data=requete.data)
        donnees.is_valid(raise_exception=True)
        objet.brouillon = donnees.validated_data["donnees"]
        objet.modifie_par = requete.user
        objet.save()
    elif requete.method == "DELETE":
        objet.brouillon = None
        objet.save(update_fields=["brouillon", "modifie_le"])
    return Response(decrire_contenu(objet))


@extend_schema(exclude=True)
@api_view(["POST"])
@permission_classes([Gestionnaire, DroitsContenus])
def publier(requete, cle):
    """Publie le brouillon (ou les données envoyées) ; l'ancienne version rejoint l'historique."""
    objet, _ = Contenu.objects.get_or_create(cle=cle)
    if "donnees" in requete.data:
        donnees = CleContenu(data=requete.data)
        donnees.is_valid(raise_exception=True)
        nouvelles = donnees.validated_data["donnees"]
    elif objet.brouillon is not None:
        nouvelles = objet.brouillon
    else:
        raise ValidationError({"detail": "Rien à publier."})
    with transaction.atomic():
        if objet.publie:
            objet.archiver(requete.user, requete.data.get("note", "")[:200] if isinstance(requete.data.get("note"), str) else "")
        objet.publie, objet.brouillon = nouvelles, None
        objet.publie_le, objet.modifie_par = timezone.now(), requete.user
        objet.save()
        journaliser(requete, objet, 2, json.dumps([{"changed": {"fields": ["publie"]}}]))
    return Response(decrire_contenu(objet))


@extend_schema(exclude=True)
@api_view(["GET"])
@permission_classes([Gestionnaire, DroitsContenus])
def versions(requete, cle):
    objet = get_object_or_404(Contenu, cle=cle)
    return Response([
        {"id": r.pk, "cree_le": r.cree_le, "note": r.note, "auteur": (r.auteur.get_full_name() or r.auteur.get_username()) if r.auteur else ""}
        for r in objet.revisions.select_related("auteur")
    ])


@extend_schema(exclude=True)
@api_view(["POST"])
@permission_classes([Gestionnaire, DroitsContenus])
def restaurer(requete, cle, identifiant):
    objet = get_object_or_404(Contenu, cle=cle)
    version = get_object_or_404(objet.revisions, pk=identifiant)
    with transaction.atomic():
        objet.archiver(requete.user, f"Avant le retour à la version du {timezone.localtime(version.cree_le):%d/%m/%Y %H:%M}")
        objet.publie, objet.brouillon = version.donnees, None
        objet.publie_le, objet.modifie_par = timezone.now(), requete.user
        objet.save()
        journaliser(requete, objet, 2, json.dumps([{"changed": {"fields": ["publie"]}}]))
    return Response(decrire_contenu(objet))


# Tableau de bord

def compter(requete, cle, **filtres):
    modele = modele_de(cle)
    if modele is None or not requete.user.has_perm(f"{modele._meta.app_label}.view_{modele._meta.model_name}"):
        return None
    return modele.objects.filter(**filtres).count()


@extend_schema(exclude=True)
@api_view(["GET"])
@permission_classes([Gestionnaire])
def tableau_de_bord(requete):
    r = requete._request
    indicateurs = [
        ("Actualités publiées", "actualites.actualite", {"publie": True}),
        ("Actualités en brouillon", "actualites.actualite", {"publie": False}),
        ("Associations publiées", "projets.association", {"publie": True}),
        ("Déclarations vidéo", "temoignages.declaration", {"publie": True}),
        ("Documents en ligne", "ressources.document", {"publie": True}),
        ("Œuvres publiées", "boutique.oeuvre", {"publie": True}),
    ]
    a_traiter = [
        ("Demandes de partenariat nouvelles", "contacts.demandepartenariat", {"statut": "nouvelle"}),
        ("Signatures de la charte à valider", "charte.signataire", {"statut": "en_attente"}),
        ("Témoignages en validation", "temoignages.temoignage", {"statut": "en_validation"}),
    ]

    def lignes(liste):
        resultat = []
        for libelle, cle, filtres in liste:
            nombre = compter(r, cle, **filtres)
            if nombre is not None:
                resultat.append({"libelle": libelle, "nombre": nombre, "modele": cle, "filtres": {f"f_{k}": ("1" if v is True else "0" if v is False else v) for k, v in filtres.items()}})
        return resultat

    activite = []
    for entree in LogEntry.objects.select_related("user", "content_type").order_by("-action_time")[:15]:
        modele = entree.content_type.model_class() if entree.content_type else None
        activite.append({
            "quand": entree.action_time,
            "qui": (entree.user.get_full_name() or entree.user.get_username()) if entree.user else "",
            "action": {1: "ajout", 2: "modification", 3: "suppression"}.get(entree.action_flag, ""),
            "quoi": entree.object_repr,
            "type": str(modele._meta.verbose_name) if modele else "",
            "modele": cle_de(modele) if modele and modele_de(cle_de(modele)) else None,
            "id": entree.object_id if entree.action_flag != 3 else None,
        })
    newsletter = None
    if r.user.has_perm("contacts.view_inscriptionnewsletter"):
        from contacts.models import InscriptionNewsletter

        newsletter = InscriptionNewsletter.objects.filter(confirmee_le__isnull=False).count()
    return Response({"indicateurs": lignes(indicateurs), "a_traiter": lignes(a_traiter), "activite": activite, "newsletter": newsletter, "medias": Media.objects.count()})


__all__ = ["ModeleVueEnsemble", "MediaVueEnsemble", "models"]

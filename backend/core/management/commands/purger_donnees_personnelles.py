from datetime import timedelta

from django.conf import settings
from django.core.management.base import BaseCommand
from django.db.models import Max, Q
from django.utils import timezone

from boutique.models import Achat
from charte.models import Signataire
from contacts.models import DemandePartenariat, InscriptionNewsletter
from dons.models import Don
from centres.models import Candidature
from membres.models import Membre
from plaidoyer.models import DemandeMiseEnRelation


class Command(BaseCommand):
    help = (
        "RGPD : ne garder que le nécessaire. Efface les dons et achats jamais payés (DONNEES_NON_PAYEES_JOURS) "
        "et les signatures refusées de la charte (SIGNATURES_REFUSEES_JOURS), les inscriptions à la newsletter jamais "
        "confirmées (NEWSLETTER_NON_CONFIRMEES_JOURS) et les demandes de partenariat closes (PARTENARIATS_CLOS_JOURS) et de mise en relation traitées (MISES_EN_RELATION_CLOSES_JOURS), les comptes membres jamais confirmés ou refusés (MEMBRES_NON_CONFIRMES_JOURS, MEMBRES_REFUSES_JOURS) et les candidatures de centres closes (CANDIDATURES_CLOSES_JOURS) ; "
        "efface le nom et l'e-mail des "
        "paiements plus anciens que la durée de conservation comptable (DONNEES_COMPTABLES_ANS), en gardant "
        "montants et dates. À lancer chaque jour (tâche planifiée)."
    )

    def handle(self, *args, **options):
        maintenant = timezone.now()
        limite = maintenant - timedelta(days=settings.DONNEES_NON_PAYEES_JOURS)
        dons, _ = Don.objects.filter(statut__in=(Don.Statut.EN_ATTENTE, Don.Statut.ABANDONNE), cree_le__lt=limite).delete()
        achats, _ = Achat.objects.filter(statut__in=(Achat.Statut.EN_ATTENTE, Achat.Statut.ABANDONNE), cree_le__lt=limite).delete()

        # Refus antérieurs à l'enregistrement de leur date : on compte depuis la signature.
        limite = maintenant - timedelta(days=settings.SIGNATURES_REFUSEES_JOURS)
        signatures, _ = Signataire.objects.filter(
            Q(date_refus__lt=limite) | Q(date_refus__isnull=True, date_signature__lt=limite), statut=Signataire.Statut.REFUSE
        ).delete()

        limite = maintenant - timedelta(days=settings.NEWSLETTER_NON_CONFIRMEES_JOURS)
        inscriptions, _ = InscriptionNewsletter.objects.filter(confirmee_le__isnull=True, inscrite_le__lt=limite).delete()
        limite = maintenant - timedelta(days=settings.PARTENARIATS_CLOS_JOURS)
        partenariats, _ = DemandePartenariat.objects.filter(statut=DemandePartenariat.Statut.CLOSE, close_le__lt=limite).delete()
        limite = maintenant - timedelta(days=settings.MISES_EN_RELATION_CLOSES_JOURS)
        mises_en_relation, _ = DemandeMiseEnRelation.objects.exclude(statut=DemandeMiseEnRelation.Statut.RECUE).filter(
            close_le__lt=limite
        ).delete()
        # Le compte Django part avec le profil de membre.
        limite = maintenant - timedelta(days=settings.MEMBRES_NON_CONFIRMES_JOURS)
        jamais_confirmes = Membre.objects.filter(statut=Membre.Statut.A_CONFIRMER, cree_le__lt=limite)
        limite = maintenant - timedelta(days=settings.MEMBRES_REFUSES_JOURS)
        refuses = Membre.objects.filter(statut=Membre.Statut.REFUSE, statut_change_le__lt=limite)
        membres = 0
        for membre in (jamais_confirmes | refuses).select_related("utilisateur"):
            membre.utilisateur.delete()
            membres += 1
        limite = maintenant - timedelta(days=settings.CANDIDATURES_CLOSES_JOURS)
        candidatures = 0
        for candidature in Candidature.objects.filter(statut__in=(Candidature.Statut.REFUSEE, Candidature.Statut.RETIREE), close_le__lt=limite):
            candidature.delete()  # pièces et fichiers compris
            candidatures += 1

        # Au-delà de la durée comptable : plus de nom ni d'e-mail. Un don mensuel encore actif est gardé,
        # et la durée court depuis le dernier versement.
        limite = maintenant - timedelta(days=365 * settings.DONNEES_COMPTABLES_ANS)
        anciens_dons = (
            Don.objects.exclude(statut__in=(Don.Statut.EN_ATTENTE, Don.Statut.ABANDONNE, Don.Statut.ACTIF))
            .exclude(email="")
            .annotate(dernier=Max("versements__paye_le"))
            .filter(Q(dernier__lt=limite) | Q(dernier__isnull=True, cree_le__lt=limite))
        )
        dons_anonymises = Don.objects.filter(pk__in=anciens_dons.values("pk")).update(
            nom="", email="", anonyme=True, newsletter=False, stripe_customer_id=""
        )
        achats_anonymises = (
            Achat.objects.exclude(statut__in=(Achat.Statut.EN_ATTENTE, Achat.Statut.ABANDONNE))
            .exclude(email="")
            .filter(cree_le__lt=limite)
            .update(nom="", email="", newsletter=False)
        )

        self.stdout.write(self.style.SUCCESS(
            f"{dons} don(s) et {achats} achat(s) non payés effacés, {signatures} signature(s) refusée(s) effacée(s), "
            f"{inscriptions} inscription(s) à la newsletter non confirmée(s) et {partenariats} demande(s) de partenariat close(s) et {mises_en_relation} demande(s) de mise en relation traitée(s) effacées, {membres} compte(s) membre non confirmé(s) ou refusé(s) et {candidatures} candidature(s) de centre close(s) effacés, "
            f"{dons_anonymises} don(s) et {achats_anonymises} achat(s) anciens anonymisés."
        ))

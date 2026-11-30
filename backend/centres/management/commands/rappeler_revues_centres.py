from datetime import timedelta

from django.core.management.base import BaseCommand
from django.utils import timezone

from centres import emails
from centres.models import Candidature

DELAI_JOURS = 30


class Command(BaseCommand):
    help = (
        f"Rappel annuel des centres engagés : {DELAI_JOURS} jours avant la revue de leur référencement, le centre et l'équipe "
        "de BOTF reçoivent un e-mail (une seule fois par échéance). À lancer chaque jour (tâche planifiée)."
    )

    def handle(self, *args, **options):
        echeance = timezone.localdate() + timedelta(days=DELAI_JOURS)
        envoyes = 0
        a_rappeler = Candidature.objects.filter(statut=Candidature.Statut.ACCEPTEE, renouvellement_le__lte=echeance, membre__isnull=False)
        for candidature in a_rappeler.select_related("membre__utilisateur"):
            if candidature.rappel_pour == candidature.renouvellement_le:
                continue
            try:
                emails.rappeler_revue(candidature)
            except Exception as erreur:
                self.stderr.write(f"Rappel impossible pour la candidature {candidature.pk} : {erreur}")
                continue
            Candidature.objects.filter(pk=candidature.pk).update(rappel_pour=candidature.renouvellement_le)
            envoyes += 1
        self.stdout.write(self.style.SUCCESS(f"{envoyes} rappel(s) de revue annuelle envoyé(s)."))

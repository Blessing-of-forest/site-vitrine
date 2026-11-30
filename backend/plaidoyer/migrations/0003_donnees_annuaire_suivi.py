"""
Contenus fournis par BOTF (« Contenu des pages du site », novembre 2026) :
- les 15 recommandations de l'état des lieux de 2012 et leur suivi, non publiées tant que BOTF n'a pas validé les statuts ;
- l'annuaire des acteurs, publié (liste validée), sans site ni page de contact : à compléter dans la gestion.
"""

from django.db import migrations

# (partie, intitulé, situation en 2026, action de BOTF, statut, précision)
RECOMMANDATIONS = [
    (
        "cadre",
        "Clarifier le statut des bénéficiaires des droits coutumiers et leurs territoires",
        "Le décret du 22 mai 2026 reconnaît les savoirs traditionnels comme patrimoine national, mais les ayants droit ne sont pas encore définis.",
        "Regroupement des communautés en associations ; réappropriation foncière ; espace « Questions ouvertes ». 15 associations gabonaises "
        "soutenues, 151 villages, plus de 12 500 traditionalistes réunis ; structuration des branches traditionnelles (Missoko et Dissumba "
        "engagées, Fang et Babongo en cours, Myéné et Benga à venir) ; les communautés choisissent leurs représentants.",
        "en_cours",
        "",
    ),
    ("cadre", "Fixer les quantités autorisées à prélever ou à vendre", "Aucun quota défini.", "Espace « Questions ouvertes ».", "a_faire", ""),
    (
        "cadre",
        "Encadrer la culture, du jardin à la plantation commerciale",
        "Le décret encadre l'exploitation de l'iboga ; le statut de la culture reste à préciser.",
        "Champs associatifs d'iboga en permaculture : 23 plantations communautaires soutenues, près de 90 000 pieds conservés.",
        "en_cours",
        "",
    ),
    (
        "cadre",
        "Faire un bilan national de la ressource avant tout quota",
        "Le rapport BOTF *Strategic Implications of the United States Decision on Ibogaine* (2026) appelle à accélérer l'inventaire national de la ressource.",
        "Appui à l'organisation des Assises nationales. **En projet :** BOTF souhaite contribuer à ce bilan national aux côtés des communautés partenaires.",
        "en_cours",
        "",
    ),
    (
        "cadre",
        "Opérer la filière en toute transparence et légalité",
        "Cadre légal posé par le décret de 2026 ; mécanismes de partage des avantages institués.",
        "Amélioration du cadre de mise en œuvre du Protocole de Nagoya : projet pilote A2E / TerraGnosis (2020–2023) avec le ministère des "
        "Eaux et Forêts et l'ANPN ; accréditation comme observateur ad hoc au comité de l'OMPI sur les ressources génétiques et les savoirs "
        "traditionnels (2024).",
        "realise",
        "cadre réalisé, application en cours",
    ),
    (
        "filiere",
        "Tenir des États généraux de l'iboga, avec un budget dédié",
        "Un débat international s'est tenu à Libreville en janvier 2026, sans position nationale commune préalable selon BOTF.",
        "Plaidoyer auprès des autorités gabonaises ; proposition d'appui aux Assises nationales de l'iboga et à la participation des "
        "communautés traditionnalistes.",
        "a_faire",
        "",
    ),
    (
        "filiere",
        "Faire appel à une expertise juridique pour encadrer culture, commerce et usage thérapeutique",
        "Décret n° 0239/PR/MJSRCAVA du 22 mai 2026 et Commission technique interministérielle.",
        "Plaidoyer auprès des autorités gabonaises.",
        "realise",
        "",
    ),
    (
        "filiere",
        "Rechercher des financements public-privés pour la plantation",
        "Création d'un Fonds souverain de l'iboga.",
        "Financement d'activités génératrices de revenus ; plus de 2 milliards de FCFA mobilisés à l'international en 11 ans (IMCF, "
        "Ancestral Heart), dont 72 % des dons vont directement aux projets gabonais, sans subvention sollicitée auprès de l'État.",
        "en_cours",
        "",
    ),
    ("filiere", "Cartographier l'iboga sur tout le territoire", "Pas de cartographie nationale.", "En projection.", "a_faire", ""),
    ("filiere", "Étudier les conditions des sols où pousse l'iboga", "Aucune étude nationale.", "En projection.", "a_faire", ""),
    ("filiere", "Comparer chimiquement les différentes variétés", "", "", "a_faire", ""),
    (
        "filiere",
        "Sensibiliser les traditionnistes à planter",
        "Plus de 100 communautés ont reçu le manuel de domestication de l'iboga.",
        "Guide « Planter · Protéger · Transmettre » : manuel de domestication en 8 étapes illustrées (pépinière, plantation en bouquet, "
        "paillage, 3 m d'espacement, ombre partielle, ni feu ni produits chimiques). 23 plantations communautaires soutenues techniquement "
        "et financièrement (100 à 12 000 pieds chacune). Parcelles de forêt sécurisées en forêts communautaires et en propriété privée.",
        "en_cours",
        "",
    ),
    (
        "filiere",
        "Organiser un forum international associant le Gabon",
        "**Conférence internationale sur l'Iboga et l'Ibogaïne**, organisée à Libreville les **12 et 13 janvier 2026**, en collaboration "
        "avec l'organisation américaine **Americans for Ibogaine (AFI)**.",
        "**American Ibogaine Meeting 2.0**, conférence sur les perspectives thérapeutiques et la régulation de l'ibogaïne, organisée par "
        "Americans for Ibogaine (AFI) à Aspen, Colorado, du 6 au 9 novembre 2025. Session « Gabon, The Bwiti, Iboga… and America », sur la "
        "ruée américaine vue depuis le Gabon : intervention de Yann Guignon, président de BOTF, aux côtés de Maître Moubeyi Bouale (ONG "
        "Maghanga Ma Nzambé) et sous la conduite de S.E. Noel Nelson Messone, ambassadeur du Gabon aux États-Unis.",
        "en_cours",
        "",
    ),
    (
        "filiere",
        "Nouer des partenariats avec les chercheurs du monde entier",
        "",
        "Partenariats scientifiques dans le respect des savoirs traditionnels. Mise en relation du Dr Joseph Peter Barsuglia, chercheur "
        "américain, avec le Conseil économique et social du Gabon. Partenaires d'expertise et de recherche : TerraGnosis, ICEERS, "
        "Durabilis & Co Africa ; suivi des brevets avec l'ONG Porta Sophia.",
        "en_cours",
        "",
    ),
    (
        "filiere",
        "Développer un partenariat entre médecine moderne et médecine traditionnelle",
        "Évoqué publiquement : à la **Horizons Conference: Perspectives on Psychedelics 2026** (New York, 17 octobre 2026), Paule-Prisca "
        "Ognigui Ebe, cofondatrice de Y'Azo Communauté, appelle chercheurs, décideurs et partenaires internationaux à inclure les "
        "communautés et les détenteurs de savoirs dès le début des processus de recherche, de conservation et d'innovation.",
        "Plaidoyer pour un partenariat fondé sur le respect, la reconnaissance et la participation : déclaration à la Horizons Conference "
        "et projection du film « Iboga Voices from Gabon ».",
        "en_cours",
        "évoqué officiellement",
    ),
]

PRESENTATION = "Présentation BOTF, 2026"
EDL = "État des lieux 2012"
EDL_SUIVI = "État des lieux 2012 ; tableau de suivi 2026"
EDL_PRES = "État des lieux 2012 ; présentation BOTF, 2026"

# (nom, sigle, catégorie, zone, pays, source, à confirmer)
ACTEURS = [
    # Au Gabon : associations partenaires (mise en relation par BOTF).
    ("Coordination des Associations des Rites et Traditions du Gabon", "COARITRAG", "association", "gabon", "Gabon", PRESENTATION, False),
    ("Maghanga Ma Nzambé", "", "association", "gabon", "Gabon", PRESENTATION, False),
    ("Ebyeng Edzuameniene", "A2E", "association", "gabon", "Gabon", PRESENTATION, False),
    ("Collectif agricole et culturel de Mandilou", "CACUM", "association", "gabon", "Gabon", PRESENTATION, False),
    ("Yazo Communauté", "", "association", "gabon", "Gabon", PRESENTATION, False),
    ("Issika", "", "association", "gabon", "Gabon", PRESENTATION, False),
    ("Ebando", "", "association", "gabon", "Gabon", PRESENTATION, False),
    ("Conservation Justice", "", "association", "gabon", "Gabon", PRESENTATION, False),
    ("Space for Giants", "", "association", "gabon", "Gabon", PRESENTATION, False),
    # Au Gabon : institutions publiques.
    ("Ministère de l'Agriculture, de l'Élevage et du Développement rural", "", "institution", "gabon", "Gabon", EDL_SUIVI, False),
    (
        "Ministère des Eaux et Forêts, de l'Environnement, du Climat, chargé du Conflit Homme-Faune",
        "",
        "institution",
        "gabon",
        "Gabon",
        EDL_SUIVI,
        False,
    ),
    ("Ministère de la Santé", "", "institution", "gabon", "Gabon", EDL_SUIVI, False),
    (
        "Ministère de l'Économie, des Finances, de la Dette et des Participations, chargé de la Lutte contre la vie chère",
        "",
        "institution",
        "gabon",
        "Gabon",
        EDL_SUIVI,
        False,
    ),
    (
        "Ministère de l'Enseignement supérieur et de la Recherche scientifique, service compétent en matière de recherche scientifique",
        "",
        "institution",
        "gabon",
        "Gabon",
        EDL_SUIVI,
        True,
    ),
    ("Agence nationale des parcs nationaux", "ANPN", "institution", "gabon", "Gabon", EDL_SUIVI, False),
    ("Conseil économique et social", "", "institution", "gabon", "Gabon", EDL_SUIVI, False),
    # Au Gabon : recherche et universités.
    ("Centre national de la recherche scientifique et technologique", "CENAREST", "recherche", "gabon", "Gabon", EDL, False),
    ("Institut de pharmacopée et de médecine traditionnelle", "IPHAMETRA", "recherche", "gabon", "Gabon", EDL, False),
    ("Laboratoire universitaire LUTO, Université Omar Bongo", "LUTO", "recherche", "gabon", "Gabon", EDL, True),
    ("Laboratoire universitaire LABAN, Université Omar Bongo", "LABAN", "recherche", "gabon", "Gabon", EDL, True),
    ("Université des sciences de la santé, dont sa Faculté de médecine (Owendo)", "USS", "recherche", "gabon", "Gabon", EDL, False),
    ("Faculté des lettres et sciences humaines, Université Omar Bongo", "", "recherche", "gabon", "Gabon", EDL, False),
    ("Université des sciences et techniques de Masuku (Franceville)", "USTM", "recherche", "gabon", "Gabon", EDL, False),
    (
        "École normale supérieure, département ou filière compétente en sciences naturelles",
        "ENS",
        "recherche",
        "gabon",
        "Gabon",
        EDL,
        True,
    ),
    # À l'international : recherche.
    ("Centre international d'enseignement, de recherche et de services ethnobotaniques", "ICEERS", "recherche", "international", "Pays-Bas", EDL, False),
    ("Université de Miami", "", "recherche", "international", "États-Unis", EDL, False),
    ("Institut OMI", "", "recherche", "international", "Slovénie", EDL, False),
    ("Albany Medical College", "", "recherche", "international", "États-Unis", EDL, False),
    # À l'international : expertise et partenaires de BOTF.
    ("TerraGnosis", "", "expertise", "international", "", PRESENTATION, False),
    ("Durabilis & Co Africa", "", "expertise", "international", "", PRESENTATION, False),
    ("Porta Sophia (suivi des brevets)", "", "expertise", "international", "", PRESENTATION, False),
    ("Legacy Global", "", "expertise", "international", "", PRESENTATION, False),
    ("One Song One Earth", "", "expertise", "international", "", PRESENTATION, False),
    ("Indigenous Medicine Conservation Fund (bailleur)", "IMCF", "expertise", "international", "", PRESENTATION, False),
    ("Ancestral Heart (bailleur)", "", "expertise", "international", "", PRESENTATION, False),
    # À l'international : institutions.
    ("Conseil africain et malgache pour l'enseignement supérieur", "CAMES", "internationale", "international", "Burkina Faso", EDL_PRES, False),
    ("Agence française de sécurité sanitaire des produits de santé", "Afssaps", "internationale", "international", "France", EDL_PRES, False),
    (
        "Mission interministérielle de vigilance et de lutte contre les dérives sectaires",
        "Miviludes",
        "internationale",
        "international",
        "France",
        EDL_PRES,
        False,
    ),
    ("Office des Nations unies contre la drogue et le crime", "ONUDC", "internationale", "international", "", EDL_PRES, False),
    (
        "Organisation mondiale de la santé, unité Médecine traditionnelle, complémentaire et intégrative",
        "OMS",
        "internationale",
        "international",
        "",
        EDL_PRES,
        False,
    ),
    ("Ambassade de France", "", "internationale", "international", "France", EDL_PRES, False),
    ("Ambassade des États-Unis", "", "internationale", "international", "États-Unis", EDL_PRES, False),
    ("Organisation mondiale de la propriété intellectuelle", "OMPI", "internationale", "international", "", EDL_PRES, False),
    # À l'international : société civile.
    ("Americans for Ibogaine", "AFI", "societe_civile", "international", "États-Unis", "Tableau de suivi 2026", False),
]

# Associations et organisations : bouton « Demander une mise en relation » ; institutions : page de contact officielle.
MISE_EN_RELATION = {"association", "expertise", "societe_civile"}


def remplir(apps, schema_editor):
    Recommandation = apps.get_model("plaidoyer", "Recommandation")
    Acteur = apps.get_model("plaidoyer", "Acteur")
    if not Recommandation.objects.exists():
        for ordre, (partie, intitule, situation, action, statut, precision) in enumerate(RECOMMANDATIONS, start=1):
            Recommandation.objects.create(
                partie=partie,
                ordre=ordre,
                intitule=intitule,
                intitule_fr=intitule,
                situation=situation,
                situation_fr=situation,
                action=action,
                action_fr=action,
                statut=statut,
                precision_statut=precision,
                precision_statut_fr=precision,
                publie=False,
            )
    if not Acteur.objects.exists():
        for ordre, (nom, sigle, categorie, zone, pays, source, a_confirmer) in enumerate(ACTEURS, start=1):
            Acteur.objects.create(
                nom=nom,
                sigle=sigle,
                categorie=categorie,
                zone=zone,
                pays=pays,
                pays_fr=pays,
                source=source,
                a_confirmer=a_confirmer,
                mise_en_relation=categorie in MISE_EN_RELATION,
                ordre=ordre,
                publie=True,
            )


class Migration(migrations.Migration):
    dependencies = [("plaidoyer", "0002_annuaire_et_suivi")]

    operations = [migrations.RunPython(remplir, migrations.RunPython.noop)]

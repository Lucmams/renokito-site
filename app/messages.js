/* renokito — suivi de chantier : les 11 messages du kit (Suisse et France), textes repris des fichiers Excel. */
window.RKMSG = {
 "ch": [
  {
   "quand": "Avant le début des travaux",
   "objet": "Travaux [adresse] : confirmation des dates",
   "texte": "Bonjour [nom],\n\nJe vous confirme notre accord pour les travaux selon votre devis du [date], pour CHF [montant] TVA comprise.\n\nPouvez-vous me confirmer par écrit :\n- la date de début : [date]\n- la date de fin prévue : [date]\n- la personne à appeler pendant le chantier, avec son numéro\n\nJe prépare le logement en fonction de ces dates.\n\nMeilleures salutations,\n[Votre nom]",
   "suite": "Pages Projet et Planning : notez le contact et les dates confirmées.",
   "source": null,
   "dates": []
  },
  {
   "quand": "Avant le début des travaux",
   "objet": "Travaux [adresse] : attestation d'assurance",
   "texte": "Bonjour [nom],\n\nAvant le début des travaux, pouvez-vous m'envoyer l'attestation de votre assurance responsabilité civile, valable pour la durée du chantier ?\n\nSi vous faites appel à des sous-traitants, merci de m'indiquer aussi leur nom et les travaux qu'ils feront.\n\nMeilleures salutations,\n[Votre nom]",
   "suite": "Page Projet, fiche de l’entreprise : passez « Assurance RC vérifiée » à Oui.",
   "source": null,
   "dates": []
  },
  {
   "quand": "Une tâche a pris du retard",
   "objet": "Travaux [adresse] : retard sur [tâche]",
   "texte": "Bonjour [nom],\n\nSelon notre planning, [tâche] devait être terminé le [date]. Aujourd'hui, ce n'est pas fini.\n\nPouvez-vous me dire d'ici [date] :\n- ce qui bloque\n- la nouvelle date de fin\n- si les entreprises qui viennent après vous doivent décaler leur intervention\n\nMerci de me répondre par écrit pour que je puisse les prévenir.\n\nMeilleures salutations,\n[Votre nom]",
   "suite": "Page Planning : mettez la nouvelle date de fin.",
   "source": "tache",
   "dates": [
    "fin"
   ]
  },
  {
   "quand": "On vous propose un travail en plus",
   "objet": "Travaux [adresse] : prix du supplément [description]",
   "texte": "Bonjour [nom],\n\nVous m'avez parlé d'un travail en plus : [description].\n\nAvant de décider, j'ai besoin d'une offre écrite avec :\n- le détail du travail et les quantités\n- le prix, TVA comprise\n- la raison pour laquelle ce n'était pas dans le devis\n- l'effet sur la date de fin\n\nMerci de ne pas commencer ce travail avant mon accord écrit.\n\nMeilleures salutations,\n[Votre nom]",
   "suite": "Page Suppléments : ajoutez une ligne, statut « En attente ».",
   "source": "supplement",
   "dates": []
  },
  {
   "quand": "Vous acceptez le supplément",
   "objet": "Travaux [adresse] : accord pour le supplément [description]",
   "texte": "Bonjour [nom],\n\nJ'accepte le supplément suivant, selon votre offre du [date] :\n- travail : [description]\n- prix : CHF [montant] TVA comprise\n- effet sur la date de fin : [aucun / nouvelle date]\n\nCet accord vaut seulement pour ce travail et pour ce prix. Merci de l'indiquer sur une ligne séparée de votre facture.\n\nMeilleures salutations,\n[Votre nom]",
   "suite": "Page Suppléments : statut « Accepté », accord écrit « Oui », date de l'accord.",
   "source": "supplement",
   "dates": []
  },
  {
   "quand": "Vous refusez le supplément",
   "objet": "Travaux [adresse] : supplément [description] refusé",
   "texte": "Bonjour [nom],\n\nJ'ai bien reçu votre offre du [date] pour [description], à CHF [montant].\n\nJe ne souhaite pas faire ce travail. Merci de continuer selon le devis signé du [date].\n\nSi ce refus pose un problème pour la suite, expliquez-moi lequel par écrit avant de continuer.\n\nMeilleures salutations,\n[Votre nom]",
   "suite": "Page Suppléments : statut « Refusé ».",
   "source": "supplement",
   "dates": []
  },
  {
   "quand": "Une facture ne correspond pas",
   "objet": "Facture [numéro] : montant à vérifier",
   "texte": "Bonjour [nom],\n\nJ'ai reçu votre facture [numéro] du [date], de CHF [montant].\n\nJe ne retrouve pas ces points dans le devis signé ni dans les suppléments que j'ai acceptés :\n- [ligne de la facture et montant]\n- [ligne de la facture et montant]\n\nPouvez-vous m'expliquer ces montants ou m'envoyer une facture corrigée ? Je la traiterai dès que ces points seront réglés.\n\nMeilleures salutations,\n[Votre nom]",
   "suite": "Page Paiements : notez la question dans les notes de la facture.",
   "source": "facture",
   "dates": [
    "date"
   ]
  },
  {
   "quand": "Avant de payer le solde",
   "objet": "Travaux [adresse] : preuve de paiement des sous-traitants",
   "texte": "Bonjour [nom],\n\nAvant de verser le solde de CHF [montant], j'ai besoin d'une preuve que les sous-traitants et les fournisseurs de mon chantier ont été payés (quittances ou confirmations signées de leur part).\n\nEntreprises concernées, à ma connaissance : [noms].\n\nDites-moi aussi s'il y en a d'autres.\n\nMeilleures salutations,\n[Votre nom]",
   "suite": "Page Paiements : passez « Preuve que les sous-traitants sont payés » à Oui.",
   "source": "facture",
   "dates": []
  },
  {
   "quand": "Les travaux se terminent",
   "objet": "Travaux [adresse] : visite de réception",
   "texte": "Bonjour [nom],\n\nLes travaux arrivent à leur fin. Je vous propose de faire la visite de réception ensemble le [date] à [heure], de jour.\n\nNous contrôlerons chaque pièce et nous noterons les défauts éventuels, avec un délai de correction pour chacun. Nous signerons la liste tous les deux.\n\nMerci d'apporter les modes d'emploi, les garanties des appareils et les clés.\n\nMeilleures salutations,\n[Votre nom]",
   "suite": "Page Projet : date de réception. Page Réception : cochez les points pendant la visite.",
   "source": null,
   "dates": []
  },
  {
   "quand": "Vous découvrez un défaut",
   "objet": "Travaux [adresse] : avis de défaut",
   "texte": "Bonjour [nom],\n\nLe [date], j'ai constaté le défaut suivant dans les travaux que vous avez faits :\n- endroit : [pièce, élément]\n- défaut : [description précise]\n\nVous trouverez des photos en pièce jointe. Je vous signale ce défaut et je vous demande de le corriger d'ici le [date].\n\nMerci de me proposer un rendez-vous et de confirmer la réception de ce message.\n\nMeilleures salutations,\n[Votre nom]",
   "suite": "Page Réception : remplissez « Constaté le » et « Signalé le ». Respectez la date limite affichée et gardez une preuve d'envoi.",
   "source": "defaut",
   "dates": [
    "constate"
   ]
  },
  {
   "quand": "Le défaut n'est toujours pas corrigé",
   "objet": "Travaux [adresse] : rappel, défaut signalé le [date]",
   "texte": "Bonjour [nom],\n\nLe [date], je vous ai signalé ce défaut : [description]. Je vous demandais de le corriger d'ici le [date]. Ce n'est pas fait.\n\nJe vous fixe un dernier délai au [date]. Merci de me confirmer par écrit le jour de votre passage.\n\nSans correction à cette date, je me renseignerai sur mes droits et sur la suite à donner.\n\nMeilleures salutations,\n[Votre nom]",
   "suite": "Page Réception : remplissez « Corrigé le » une fois le travail refait.",
   "source": "defaut",
   "dates": [
    "signale",
    "signale"
   ]
  }
 ],
 "fr": [
  {
   "quand": "Avant le début des travaux",
   "objet": "Travaux [adresse] : confirmation des dates",
   "texte": "Bonjour [nom],\n\nJe vous confirme notre accord pour les travaux selon votre devis du [date], pour [montant] € TTC.\n\nPouvez-vous me confirmer par écrit :\n- la date de début : [date]\n- la date de fin prévue : [date]\n- la personne à appeler pendant le chantier, avec son numéro\n\nJe prépare le logement en fonction de ces dates.\n\nCordialement,\n[Votre nom]",
   "suite": "Pages Projet et Planning : notez le contact et les dates confirmées.",
   "source": null,
   "dates": []
  },
  {
   "quand": "Avant le début des travaux",
   "objet": "Travaux [adresse] : attestation d'assurance décennale",
   "texte": "Bonjour [nom],\n\nAvant le début des travaux, pouvez-vous m'envoyer votre attestation d'assurance décennale ? Elle doit être valable à la date d'ouverture du chantier et couvrir les travaux prévus dans le devis : [types de travaux].\n\nMerci d'y joindre l'attestation de votre assurance responsabilité civile professionnelle.\n\nSi vous faites appel à des sous-traitants, indiquez-moi aussi leur nom et les travaux qu'ils feront.\n\nCordialement,\n[Votre nom]",
   "suite": "Vérifiez les dates et les activités écrites sur l’attestation. Page Projet, fiche de l’entreprise : passez « Attestation décennale vérifiée » à Oui.",
   "source": null,
   "dates": []
  },
  {
   "quand": "Une tâche a pris du retard",
   "objet": "Travaux [adresse] : retard sur [tâche]",
   "texte": "Bonjour [nom],\n\nSelon notre planning, [tâche] devait être terminé le [date]. Aujourd'hui, ce n'est pas fini.\n\nPouvez-vous me dire d'ici le [date] :\n- ce qui bloque\n- la nouvelle date de fin\n- si les artisans qui viennent après vous doivent décaler leur intervention\n\nMerci de me répondre par écrit pour que je puisse les prévenir.\n\nCordialement,\n[Votre nom]",
   "suite": "Page Planning : mettez la nouvelle date de fin.",
   "source": "tache",
   "dates": [
    "fin"
   ]
  },
  {
   "quand": "On vous propose un travail en plus",
   "objet": "Travaux [adresse] : prix du supplément [description]",
   "texte": "Bonjour [nom],\n\nVous m'avez parlé d'un travail en plus : [description].\n\nAvant de décider, j'ai besoin d'un devis complémentaire avec :\n- le détail du travail et les quantités\n- le prix TTC\n- la raison pour laquelle ce n'était pas dans le devis\n- l'effet sur la date de fin\n\nMerci de ne pas commencer ce travail avant mon accord écrit.\n\nCordialement,\n[Votre nom]",
   "suite": "Page Suppléments : ajoutez une ligne, statut « En attente ».",
   "source": "supplement",
   "dates": []
  },
  {
   "quand": "Vous acceptez le supplément",
   "objet": "Travaux [adresse] : accord pour le supplément [description]",
   "texte": "Bonjour [nom],\n\nJ'accepte le supplément suivant, selon votre devis du [date] que je vous renvoie signé :\n- travail : [description]\n- prix : [montant] € TTC\n- effet sur la date de fin : [aucun / nouvelle date]\n\nCet accord vaut seulement pour ce travail et pour ce prix. Merci de l'indiquer sur une ligne séparée de votre facture.\n\nCordialement,\n[Votre nom]",
   "suite": "Page Suppléments : statut « Accepté », accord écrit « Oui », date de l'accord.",
   "source": "supplement",
   "dates": []
  },
  {
   "quand": "Vous refusez le supplément",
   "objet": "Travaux [adresse] : supplément [description] refusé",
   "texte": "Bonjour [nom],\n\nJ'ai bien reçu votre devis complémentaire du [date] pour [description], à [montant] € TTC.\n\nJe ne souhaite pas faire ce travail. Merci de continuer selon le devis signé du [date].\n\nSi ce refus pose un problème pour la suite, expliquez-moi lequel par écrit avant de continuer.\n\nCordialement,\n[Votre nom]",
   "suite": "Page Suppléments : statut « Refusé ».",
   "source": "supplement",
   "dates": []
  },
  {
   "quand": "Une facture ne correspond pas",
   "objet": "Facture [numéro] : montant à vérifier",
   "texte": "Bonjour [nom],\n\nJ'ai reçu votre facture [numéro] du [date], de [montant] € TTC.\n\nJe ne retrouve pas ces points dans le devis signé ni dans les suppléments que j'ai acceptés :\n- [ligne de la facture et montant]\n- [ligne de la facture et montant]\n\nPouvez-vous m'expliquer ces montants ou m'envoyer une facture corrigée ? Je la traiterai dès que ces points seront réglés.\n\nCordialement,\n[Votre nom]",
   "suite": "Page Paiements : notez la question dans les notes de la facture.",
   "source": "facture",
   "dates": [
    "date"
   ]
  },
  {
   "quand": "Les travaux se terminent",
   "objet": "Travaux [adresse] : visite de réception",
   "texte": "Bonjour [nom],\n\nLes travaux arrivent à leur fin. Je vous propose de faire la réception ensemble le [date] à [heure], de jour.\n\nNous contrôlerons chaque pièce. Les défauts seront notés comme réserves dans le procès-verbal de réception, avec un délai de correction pour chacun. Nous le signerons tous les deux et chacun en gardera un exemplaire.\n\nMerci d'apporter les modes d'emploi, les garanties des appareils et les clés.\n\nCordialement,\n[Votre nom]",
   "suite": "Page Réception : cochez les points pendant la visite. Page Projet : notez la date de réception une fois le procès-verbal signé.",
   "source": null,
   "dates": []
  },
  {
   "quand": "Des réserves sont notées à la réception",
   "objet": "Travaux [adresse] : réserves à lever",
   "texte": "Bonjour [nom],\n\nLe procès-verbal de réception du [date] contient ces réserves :\n- [réserve 1]\n- [réserve 2]\n\nNous avons convenu qu'elles seraient corrigées au plus tard le [date]. Pouvez-vous me proposer un jour de passage ?\n\nUne fois les corrections faites, nous signerons ensemble un document qui constate que les réserves sont levées.\n\nCordialement,\n[Votre nom]",
   "suite": "Page Réception : un point par réserve. Remplissez « Corrigé le » quand elle est levée.",
   "source": "reserves",
   "dates": [
    "reception",
    "reception"
   ]
  },
  {
   "quand": "Vous découvrez un défaut après la réception",
   "objet": "Travaux [adresse] : défaut constaté après la réception du [date]",
   "texte": "Bonjour [nom],\n\nLa réception des travaux a eu lieu le [date]. Le [date], j'ai constaté le défaut suivant :\n- endroit : [pièce, élément]\n- défaut : [description précise]\n\nVous trouverez des photos en pièce jointe. Je vous signale ce défaut au titre de la garantie de parfait achèvement (article 1792-6 du Code civil) et je vous demande de le corriger d'ici le [date].\n\nMerci de me proposer un rendez-vous et de confirmer la réception de ce message.\n\nCordialement,\n[Votre nom]",
   "suite": "À envoyer dans l'année qui suit la réception, aussi en lettre recommandée avec accusé de réception. Page Réception : remplissez « Constaté le » et « Signalé le ».",
   "source": "defaut",
   "dates": [
    "reception",
    "reception",
    "constate"
   ]
  },
  {
   "quand": "Le défaut n'est toujours pas corrigé",
   "objet": "Travaux [adresse] : mise en demeure, défaut signalé le [date]",
   "texte": "Bonjour [nom],\n\nLe [date], je vous ai signalé ce défaut : [description]. Je vous demandais de le corriger d'ici le [date]. Ce n'est pas fait.\n\nPar ce courrier, je vous mets en demeure de le corriger au plus tard le [date]. Merci de me confirmer par écrit le jour de votre passage.\n\nSans correction à cette date, je pourrai faire exécuter les travaux par une autre entreprise, à vos frais et risques, comme le prévoit l'article 1792-6 du Code civil.\n\nCordialement,\n[Votre nom]",
   "suite": "À envoyer en lettre recommandée avec accusé de réception. Ce courrier n'arrête pas le délai d'un an : si la fin de la garantie approche, demandez conseil sans attendre (ADIL, protection juridique, avocat).",
   "source": "defaut",
   "dates": [
    "signale",
    "signale"
   ]
  }
 ]
};

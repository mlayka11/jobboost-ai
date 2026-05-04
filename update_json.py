import json

with open('frontend/src/locales/en.json', 'r', encoding='utf-8') as f: en = json.load(f)
with open('frontend/src/locales/fr.json', 'r', encoding='utf-8') as f: fr = json.load(f)

for lang_dict, is_fr in [(en, False), (fr, True)]:
    lang_dict['dashboard'].update({
        "analyze": "Analyser" if is_fr else "Analyze",
        "nextBestMoves": "Meilleurs mouvements" if is_fr else "Next best moves",
        "today": "Aujourd'hui" if is_fr else "Today",
        "clear": "Libre" if is_fr else "Clear",
        "due": "{{count}} à faire" if is_fr else "{{count}} due",
        "careerSignal": "Signal de carrière" if is_fr else "Career signal",
        "responseRate": "Taux de réponse" if is_fr else "Response rate",
        "cvScore": "Score CV" if is_fr else "CV score",
        "cvTrendUp": "Votre tendance CV est en hausse de {{points}} points par rapport au dernier scan. Continuez à cibler vos descriptions de poste." if is_fr else "Your CV trend is up {{points}} points from the previous scan. Keep using targeted job descriptions.",
        "cvTrendDown": "Votre tendance CV est en baisse de {{points}} points. Revoyez les mots-clés manquants avant la prochaine candidature." if is_fr else "Your CV trend is down {{points}} points. Review missing keywords before the next application.",
        "cvTrendEmpty": "Lancez quelques analyses de CV pour débloquer les recommandations de tendance." if is_fr else "Run a few CV analyses to unlock trend-based recommendations.",
        "viewPipeline": "Voir le pipeline" if is_fr else "View pipeline",
        "viewHistory": "Voir l'historique" if is_fr else "View history",
        "careerTimeline": "Chronologie de carrière" if is_fr else "Career timeline",
        "contextualTools": "Outils contextuels" if is_fr else "Contextual tools",
        "recentAnalyses": "Analyses récentes" if is_fr else "Recent Analyses",
        "viewAll": "Voir tout" if is_fr else "View all",
        "emptyTimelineTitle": "Pas encore de chronologie" if is_fr else "No timeline yet",
        "emptyTimelineDesc": "Les candidatures et analyses IA apparaîtront ici à mesure que votre recherche évoluera." if is_fr else "Applications and AI analyses will appear here as your search evolves.",
        "emptyAnalysesTitle": "Pas encore d'analyses" if is_fr else "No analyses yet",
        "emptyAnalysesDesc": "Lancez votre première analyse pour commercer à construire un historique utile." if is_fr else "Run your first analysis to start building a useful history.",
        "emptyAppsDesc": "Ajoutez le premier rôle et le tableau de bord commencera à proposer des actions." if is_fr else "Add the first role and the dashboard will start surfacing next actions.",
        "addApplication": "Ajouter une candidature" if is_fr else "Add application",
        "todaySubtitle": "Aujourd'hui est votre centre de commandement : prochaines actions, risque du pipeline, signal CV, et les outils qui comptent." if is_fr else "Today is your job-search command center: next actions, pipeline risk, CV signal, and the tools that matter in context.",
        "openPipeline": "Ouvrir le pipeline" if is_fr else "Open pipeline",
        "opportunityRadar": "Radar d'opportunités" if is_fr else "Opportunity Radar",
        "trackedScanning": "{{count}} suivies \u00b7 en scan" if is_fr else "{{count}} tracked \u00b7 scanning",
        "addAppsToRadar": "Ajoutez des candidatures pour les voir sur le radar" if is_fr else "Add applications to see them on radar",
        "careerSequence": "Séquence de carrière" if is_fr else "Career sequence"
    })
    
    lang_dict['status'] = {
        "saved": "Sauvegardée" if is_fr else "Saved",
        "applied": "Postulée" if is_fr else "Applied",
        "phone_screen": "Entretien tél." if is_fr else "Phone screen",
        "interview": "Entretien" if is_fr else "Interview",
        "offer": "Offre" if is_fr else "Offer",
        "rejected": "Rejetée" if is_fr else "Rejected",
        "withdrawn": "Retirée" if is_fr else "Withdrawn"
    }

    lang_dict['analysisType'] = {
        "cv_analysis": "Analyse de CV" if is_fr else "CV analysis",
        "cover_letter": "Lettre de motivation" if is_fr else "Cover letter",
        "interview_prep": "Préparation d'entretien" if is_fr else "Interview prep",
        "cv_job_match": "Compatibilité" if is_fr else "Job match",
        "ats_scan": "Scan ATS" if is_fr else "ATS scan",
        "followup_email": "Email de relance" if is_fr else "Follow-up email",
        "offer_comparison": "Comparaison d'offres" if is_fr else "Offer comparison",
        "linkedin_optimize": "Optimisation LinkedIn" if is_fr else "LinkedIn optimization"
    }

    lang_dict['dashboard']['fallback'] = {
        "uploadCvTitle": "Téléversez votre premier CV" if is_fr else "Upload your first CV",
        "uploadCvDesc": "Tout devient plus intelligent une fois que l'application a un document source." if is_fr else "Everything gets smarter once the app has a source document.",
        "improveCvTitle": "Améliorez la compatibilité du CV" if is_fr else "Improve CV match quality",
        "improveCvDesc": "Votre score moyen actuel est de {{score}}/100. Lancez une analyse ciblée sur une offre d'emploi." if is_fr else "Your current average score is {{score}}/100. Run a targeted analysis against a job post.",
        "prepInterviewTitle": "Préparez vos entretiens actifs" if is_fr else "Prep for active interviews",
        "prepInterviewDesc_one": "1 rôle est en entretien ou présélection téléphonique." if is_fr else "1 role is in interview or phone screen.",
        "prepInterviewDesc_other": "{{count}} rôles sont en entretien ou présélection téléphonique." if is_fr else "{{count}} roles are in interview or phone screen.",
        "reviewPipelineTitle": "Passez en revue le pipeline" if is_fr else "Review the pipeline",
        "reviewPipelineDesc_one": "1 candidature active est toujours en cours." if is_fr else "1 active application is still moving.",
        "reviewPipelineDesc_other": "{{count}} candidatures actives sont toujours en cours." if is_fr else "{{count}} active applications are still moving.",
        "followUpTitle": "Relancer {{company}}" if is_fr else "Follow up with {{company}}",
        "followUpDescNow": "Le rôle {{role}} nécessite une attention immédiate." if is_fr else "{{role}} needs attention now.",
        "followUpDescToday": "Le rôle {{role}} nécessite une attention aujourd'hui." if is_fr else "{{role}} needs attention today.",
        "followUpDescDays": "Le rôle {{role}} nécessite une attention dans {{days}}j." if is_fr else "{{role}} needs attention in {{days}}d."
    }

    lang_dict['dashboard']['studio'] = {
        "uploadDesc": "Téléverser les CV et lettres de motivation." if is_fr else "Upload source CVs and cover letters.",
        "cvBuilderDesc": "Créez et versionnez votre profil principal." if is_fr else "Build and version your core profile.",
        "atsScannerDesc": "Vérifiez un CV par rapport à une description de poste." if is_fr else "Check a CV against a job description.",
        "cvDiffDesc": "Comparez les versions avant l'envoi." if is_fr else "Compare versions before sending.",
        "linkedinDesc": "Ajustez le profil public LinkedIn." if is_fr else "Tune the public profile layer.",
        "offerCompareDesc": "Évaluez la rémunération, l'évolution et l'adéquation." if is_fr else "Rank compensation, growth, and fit."
    }

    # Sidebar remaining labels if applicable 
    lang_dict['nav']['command'] = "Commandement" if is_fr else "Command"
    lang_dict['nav']['today'] = "Aujourd'hui" if is_fr else "Today"
    lang_dict['nav']['studio'] = "Studio" if is_fr else "Studio"
    lang_dict['nav']['interviews'] = "Entretiens" if is_fr else "Interviews"
    lang_dict['nav']['insights'] = "Aperçus" if is_fr else "Insights"
    lang_dict['nav']['account'] = "Compte" if is_fr else "Account"

with open('frontend/src/locales/en.json', 'w', encoding='utf-8') as f: json.dump(en, f, indent=2, ensure_ascii=False)
with open('frontend/src/locales/fr.json', 'w', encoding='utf-8') as f: json.dump(fr, f, indent=2, ensure_ascii=False)

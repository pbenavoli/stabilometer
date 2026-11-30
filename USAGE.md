# Stabilometer usage guide

This guide explains how to use Stabilometer for an exploratory comparison of standing sway with and without an orthosis (orthèse). The app estimates motion from a phone sensor; it is not a validated clinical assessment or a medical device.

## English

Use **More** → **Language** to choose English (US), French, or the system language. The system option uses the first supported device language and falls back to English. The labels in this section assume English is selected.

### Before you begin

- Use the same physical phone for every measurement. A simulator is not suitable for sensor measurements.
- Choose a safe, level place and use the same stance, footwear, floor surface, visual target, and arm position for every trial. Keep a stable support or a helper nearby if balance is a concern. Stop if you feel unsafe, dizzy, or unwell.
- For a consistent stance, stand with your heels touching and your toes pointing outward, forming a **60° angle between the feet** (approximately 30° to each side). Use the same stance with and without the orthosis. Do not force this position if it is uncomfortable or unsafe; seek advice from a healthcare professional.
- Fit and adjust the orthosis according to its instructions or the advice of your clinician. Do not change prescribed use based on this app.
- Keep the phone upright against your abdomen at navel height, with the screen facing outward. A trouser belt and a suitable secure pouch or holder can help keep it in place; check that it cannot slip or tilt and that the belt is comfortable and does not interfere with the orthosis. Use the same position and orientation each time; do not hold it in your hand or move it during a trial.
- On **Measure**, enter the distance from your ankle to the phone at navel height in **Ankle-to-phone height (cm)**. The default is 100 cm. Use the same height for both conditions.
- Decide in advance what you will compare. The app’s **mean sway area** is a useful primary estimate: lower means less estimated sway in these recordings. Treat other metrics as supporting context.

### A repeatable comparison

Use **Users** to add and select a participant (a code can be used instead of a name). Existing data belongs to **Default**. Each participant has separate saved series, a default series label, and ankle-to-phone height. Trial count and duration in **Options** are shared. Check the participant shown on **Measure**, **Series**, and **Chart** before recording or reviewing data. Switching participants discards an unfinished series after confirmation; saved series remain on the device.

1. **Check the sensor.** Open **More** → **Live angles** and hold the phone in the intended position. Lean gently forward, back, left, and right. Check that the bubble and displayed directions respond as expected. Return to your usual upright stance before measuring.
2. **Choose fixed settings.** On **Measure**, open **Options** and set the number of trials per series and trial duration. The defaults are 3 trials of 30 seconds; the app allows 1–5 trials and 5–120 seconds. Use the same settings for both conditions and across later comparisons.
3. **Record the first condition.** Select **Without orthosis** or **With orthosis** before starting. Optionally enter a label to identify the session (for example, date and test condition). Tap the large start area and let the countdown finish. Keep still in the agreed stance while the phone records. The trial ends automatically, or you can stop it manually; for a fair comparison, aim to complete the full duration.
4. **Complete the series.** After each trial, review the result and tap **Continue to trial**. Keep the phone placement and stance unchanged. Once the configured trials are complete, the app displays the series summary and saves the series on the device.
5. **Record the other condition.** Start a new series and select the other condition. Repeat the same setup and protocol. If practical, alternate or randomize which condition is tested first on different occasions, and allow the same rest period between conditions. This helps reduce order, fatigue, and practice effects.
6. **Compare results.** Open **Series** to review each saved series and give it a clear label. Open **Chart** → **Configure chart**, then select one series for each condition. The chart only pairs series with the same trial duration and warns if their heights differ. Compare series with the same height, number of trials, and otherwise matching settings.
7. **Repeat before drawing conclusions.** A single pair can be affected by ordinary variation, fatigue, attention, phone placement, or posture. Repeat paired series on more than one occasion if appropriate, and look for a consistent pattern rather than relying on one result. The chart shows one selected series per condition at a time; use **Series** to inspect other saved series.

### Understanding the results

- **Mean sway area (cm²):** average 95% sway-ellipse area across the trials in a series. A smaller value indicates less estimated sway in that series, not proof that the orthosis is effective.
- **Stability index:** an arbitrary inverse-of-area score; higher values correspond to a smaller estimated sway area. It is not a validated clinical score.
- **Area SD and area consistency (CV):** describe how much the sway-area estimates vary between trials in the series. CV is the standard deviation relative to the mean; it describes consistency, not improvement.
- **Estimated path length and path consistency:** additional summaries of the estimated sway path. They can provide context, but do not replace a predefined primary measure.
- **Chart:** colored lines show estimated paths and dashed outlines show 95% sway ellipses for the selected trials. Each trial is centered on its own mean, so the chart compares the shape and spread of sway, not absolute body position. The grid unit is in centimeters.

The estimate depends on phone placement, orientation, posture, movement, and the entered ankle-to-phone height. Use the same height, phone position, and test conditions every time. Results are exploratory and should not be used to diagnose a condition, establish clinical effectiveness, or guide treatment or orthosis use. Discuss clinical questions with a qualified healthcare professional. Saved series are stored locally on the device.

## Français

Dans **Plus** → **Langue**, choisissez le français, l’anglais américain ou la langue du système. L’option système utilise la première langue prise en charge par l’appareil, ou l’anglais si aucune ne l’est. Les libellés de cette section supposent que le français est sélectionné.

### Avant de commencer

- Utilisez le même téléphone physique pour toutes les mesures. Un simulateur ne convient pas aux mesures des capteurs.
- Choisissez un endroit sûr, plat et utilisez la même position debout, les mêmes chaussures, le même sol, le même point de fixation du regard et la même position des bras pour chaque essai. En cas de risque de perte d’équilibre, gardez un appui stable ou une personne à proximité. Arrêtez si vous ne vous sentez pas en sécurité, si vous avez des vertiges ou si vous vous sentez mal.
- Pour une position reproductible, tenez-vous debout **talons joints**, les pointes des pieds tournées vers l’extérieur et formant un **angle de 60° entre les pieds** (environ 30° de chaque côté). Gardez cette position avec et sans orthèse. Ne forcez pas cette position si elle est inconfortable ou dangereuse ; demandez conseil à un professionnel de santé.
- Ajustez l’orthèse conformément à sa notice ou aux conseils de votre professionnel de santé. Ne modifiez pas son utilisation prescrite sur la base de cette application.
- Maintenez le téléphone à la verticale contre l’abdomen, à hauteur du nombril, écran tourné vers l’extérieur. Une ceinture de pantalon et une pochette ou un support adapté et bien fixé peuvent aider à le maintenir en place ; vérifiez qu’il ne peut ni glisser ni s’incliner, et que la ceinture est confortable et ne gêne pas l’orthèse. Gardez la même position et la même orientation à chaque fois ; ne le tenez pas à la main et ne le déplacez pas pendant un essai.
- Dans **Mesure**, saisissez la distance entre votre cheville et le téléphone placé à hauteur du nombril dans **Hauteur cheville-téléphone (cm)**. La valeur par défaut est 100 cm. Utilisez la même hauteur pour les deux conditions.
- Décidez à l’avance des résultats à comparer. L’**aire moyenne d’oscillation** de l’application est une estimation principale utile : une valeur plus faible signifie moins d’oscillation estimée lors de ces mesures. Considérez les autres mesures comme des éléments complémentaires.

### Comparaison reproductible

Dans **Profils**, ajoutez et sélectionnez un participant (un code peut remplacer son nom). Les données existantes appartiennent à **Default**. Chaque participant possède ses propres séries enregistrées, son étiquette par défaut et sa hauteur cheville-téléphone. Le nombre d'essais et leur durée dans **Options** sont communs. Vérifiez le participant affiché dans **Mesure**, **Séries** et **Graphe** avant d'enregistrer ou de consulter les données. Changer de participant abandonne la série inachevée après confirmation ; les séries enregistrées restent sur l'appareil.

1. **Vérifiez le capteur.** Ouvrez **Plus** → **Angles en direct** et tenez le téléphone dans la position prévue. Inclinez-vous doucement vers l’avant, l’arrière, la gauche et la droite. Vérifiez que la bulle et les directions affichées réagissent comme prévu. Revenez à votre position debout habituelle avant la mesure.
2. **Choisissez des réglages fixes.** Dans **Mesure**, ouvrez **Options** et définissez le nombre d’essais par série ainsi que leur durée. Par défaut, l’application prévoit 3 essais de 30 secondes ; elle permet de choisir 1 à 5 essais et une durée de 5 à 120 secondes. Conservez les mêmes réglages pour les deux conditions et lors des comparaisons ultérieures.
3. **Mesurez la première condition.** Avant de commencer, sélectionnez **Sans orthèse** ou **Avec orthèse**. Vous pouvez ajouter une étiquette pour identifier la séance (par exemple, la date et la condition testée). Touchez la grande zone de démarrage et attendez la fin du compte à rebours. Restez immobile dans la position convenue pendant l’enregistrement. L’essai se termine automatiquement, mais vous pouvez aussi l’arrêter manuellement ; pour une comparaison équitable, essayez d’effectuer toute la durée prévue.
4. **Terminez la série.** Après chaque essai, consultez le résultat et touchez **Continuer avec l’essai**. Gardez la même position et la même orientation du téléphone. Une fois tous les essais configurés terminés, l’application affiche le résumé de la série et l’enregistre sur l’appareil.
5. **Mesurez l’autre condition.** Commencez une nouvelle série et sélectionnez l’autre condition. Reproduisez la même installation et le même protocole. Si possible, alternez ou choisissez au hasard la condition mesurée en premier lors des différentes séances, et prévoyez la même durée de repos entre les conditions. Cela aide à limiter les effets de l’ordre, de la fatigue et de l’apprentissage.
6. **Comparez les résultats.** Ouvrez **Séries** pour consulter les séries enregistrées et leur attribuer des étiquettes explicites. Ouvrez **Graphe** → **Configurer le graphique**, puis sélectionnez une série pour chaque condition. Le graphique ne permet d’associer que des séries de même durée d’essai et avertit si leurs hauteurs diffèrent. Comparez des séries ayant la même hauteur, le même nombre d’essais et des réglages identiques.
7. **Répétez avant de conclure.** Une seule paire de mesures peut varier en raison de la fatigue, de l’attention, du placement du téléphone, de la posture ou de la variabilité naturelle. Si cela convient, répétez les séries appariées à plusieurs occasions et recherchez une tendance cohérente plutôt que de vous fier à un résultat unique. Le graphique affiche une seule série sélectionnée par condition à la fois ; utilisez **Séries** pour examiner les autres séries enregistrées.

### Interprétation des résultats

- **Aire moyenne d’oscillation (cm²) :** aire moyenne des ellipses d’oscillation à 95 % sur les essais d’une série. Une valeur plus faible indique moins d’oscillation estimée dans cette série, mais ne prouve pas l’efficacité de l’orthèse.
- **Indice de stabilité :** score arbitraire inversement lié à l’aire ; une valeur plus élevée correspond à une aire d’oscillation estimée plus faible. Ce n’est pas un score clinique validé.
- **Écart-type et régularité de l’aire (CV) :** indiquent à quel point les estimations d’aire varient entre les essais d’une série. Le CV exprime l’écart-type relativement à la moyenne ; il décrit la régularité des essais, pas une amélioration.
- **Longueur de trajectoire estimée et régularité :** résumés complémentaires de la trajectoire estimée. Ils peuvent apporter du contexte, mais ne remplacent pas une mesure principale choisie à l’avance.
- **Graphique :** les lignes colorées représentent les trajectoires estimées et les contours en pointillés les ellipses d’oscillation à 95 % des essais sélectionnés. Chaque essai est centré sur sa propre moyenne : le graphique compare donc la forme et l’étendue des oscillations, et non la position absolue du corps. Le quadrillage est gradué en centimètres.

L’estimation dépend du placement et de l’orientation du téléphone, de la posture, des mouvements et de la hauteur cheville-téléphone saisie. Gardez la même hauteur, le même placement du téléphone et les mêmes conditions de test à chaque mesure. Les résultats sont exploratoires ; ils ne doivent pas servir à établir un diagnostic, à prouver une efficacité clinique ou à décider d’un traitement ou de l’utilisation d’une orthèse. Pour toute question clinique, consultez un professionnel de santé qualifié. Les séries enregistrées sont stockées localement sur l’appareil.

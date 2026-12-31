// Tout le contenu : exercices, séances, semaine type, ingrédients et recettes.
// t : poulie | machine | halteres | corps | cardio
// v (poulie) : [nom, cran, posture "s" assis ou "d" debout, hauteur de main dans le dessin, dos à la poulie]
// o (cardio) : [minutes, consigne, kcal par kg au-dessus du repos]. Tapis : équations de l'ACSM. Vélo : 6,8 MET (Compendium 2024).
// assist : la charge est une aide, progresser veut dire la baisser.
export const EX = {
  incline: { n: "Développé incliné haltères", g: "Pecs", t: "halteres", kg: [14, 16, 18], c: ["Banc légèrement incliné, pas trop raide", "Sors la poitrine, tire les omoplates en arrière", "La contraction passe avant la charge"] },
  hautpec: { n: "Haut de pecs à la poulie", g: "Pecs", t: "poulie", kg: [3.4, 5.7, 7.9], v: [["Assis", 4, "s", 62, 1], ["Debout", 7, "d", 56, 1], ["Accent haut", 2, "s", 48, 1]], c: ["Garde les coudes parallèles", "Pousse en gardant 90° entre le bras et le câble en pleine tension", "Monte haut et serre le haut des pecs"] },
  chest: { n: "Chest press à la poulie", g: "Pecs", t: "poulie", kg: [3.4, 5.7, 7.9], v: [["Assis", 7, "s", 84, 1], ["Debout", 12, "d", 74, 1]], c: ["Contrôle tout le mouvement", "Croise les mains pour finir la contraction"] },
  decline: { n: "Decline press à la poulie", g: "Pecs", t: "poulie", kg: [3.4, 5.7, 7.9], v: [["Prise carrée", 18, "d", 100, 1], ["Prise neutre", 14, "d", 96, 1]], c: ["Contracte jusqu'au bout, relâche doucement", "Mains ouvertes, croise à la fin"] },
  chestm: { n: "Chest press machine", g: "Pecs", t: "machine", kg: [27, 32, 35], s: ["Siège 5"], c: ["Sors la poitrine, omoplates en arrière", "La contraction passe avant la charge", "Machine à côté des haltères : 5 kg, siège 4"] },
  fly: { n: "Pecs fly machine", g: "Pecs", t: "machine", kg: [27, 32, 36], s: ["Siège 5"], c: ["Sors la poitrine, omoplates en arrière", "Relâche doucement"] },
  lat: { n: "Élévations latérales", g: "Épaules", t: "halteres", kg: [4, 6, 8], c: ["De dos et de face", "Monte sans élan"] },
  front: { n: "Élévations devant", g: "Épaules", t: "halteres", kg: [8, 8, 10], c: ["Monte sans élan, redescends lentement"] },
  rear: { n: "Arrière d'épaule machine", g: "Épaules", t: "machine", kg: [9, 11, 13], c: ["Gonfle le dos, écarte les mains", "Coudes à angle droit"] },
  rearp: { n: "Arrière d'épaule à la poulie", g: "Épaules", t: "poulie", kg: [null, null, null], v: [["Assis", 13, "s", 60, 0], ["Debout", 13, "d", 42, 0]], c: ["Tire au niveau du front, mains à l'envers", "Coudes vers le haut, sépare à la fin", "Assis, tu peux mettre plus lourd"] },
  tri: { n: "Triceps poulie", g: "Triceps", t: "machine", kg: [14, 16, 18], c: ["Commence léger pour activer, puis charge", "Mouvement explosif", "Autre poulie : 23 / 27 / 32 kg"] },
  trih: { n: "Triceps haltère", g: "Triceps", t: "halteres", kg: [null, null, null], c: ["Alterne la position haute et sur le côté"] },
  dips: { n: "Dips", g: "Triceps", t: "corps", kg: [0, 0, 0], c: ["Varie les positions"] },
  pull: { n: "Lat pulldown", g: "Dos", t: "machine", kg: [36, 43, 50], c: ["Dirige les coudes vers les hanches, dos cambré", "Prise pas trop large. À tester : prise serrée", "Descends vite, remonte lentement", "Machine assistée : 36 / 41 / 46 kg"] },
  row: { n: "Rowing assis", g: "Dos", t: "machine", kg: [23, 27, 32], c: ["Torse vertical, pecs gonflés, prise pronation", "Tiens 1 seconde, relâche doucement", "Pouce du même côté que les doigts", "Machine assistée : 23 kg, siège 3, tirage 7"] },
  trac: { n: "Traction assistée", g: "Dos", t: "machine", kg: [20, 20, 20], assist: true, c: ["Mains à largeur d'épaules", "Bras tendus à 100 % en bas", "Trapèzes vers le bas, torse droit, pas en arrière"] },
  curl: { n: "Curl à la poulie", g: "Biceps", t: "poulie", kg: [14, 18, 23], v: [["Debout", 7, "d", 74, 0]], c: ["Dos creusé, poignets droits", "Amplitude complète"] },
  curlh: { n: "Curl haltères", g: "Biceps", t: "halteres", kg: [6, 6, 6], c: ["Dos creusé, poignets droits", "Amplitude complète"] },
  hammer: { n: "Curl marteau", g: "Biceps", t: "halteres", kg: [8, 8, 10], c: ["Varie les positions pour cibler autrement"] },
  cross: { n: "Curl croisé", g: "Biceps", t: "halteres", kg: [4, 4, 4], c: ["Garde une bonne amplitude"] },
  squat: { n: "Squat haltère", g: "Jambes", t: "halteres", kg: [null, null, null], c: ["Descends en gardant les talons au sol", "Première fois : cherche une charge où 12 reps sont dures mais propres"] },
  rdl: { n: "Soulevé de terre jambes semi-tendues", g: "Jambes", t: "halteres", kg: [null, null, null], c: ["Recule les hanches, dos plat", "Haltères proches des jambes", "Première fois : commence léger"] },
  presse: { n: "Presse à cuisses", g: "Jambes", t: "machine", kg: [null, null, null], c: ["Pieds à largeur d'épaules, talons bien posés", "Descends sans décoller le bas du dos", "Ne verrouille pas les genoux en haut", "Première fois : cherche une charge où 12 reps sont dures mais propres"] },
  crunch: { n: "Crunch poulie haute", g: "Abdos", t: "machine", kg: [11, 13, 15], r: 15, c: ["À genoux, coudes collés, pouces sur les tempes", "Contracte le bas d'abord, puis enroule les épaules", "Tiens 1 seconde en bas, jambes immobiles", "Fessiers contractés"] },
  rev: { n: "Crunch inversé incliné", g: "Abdos", t: "corps", kg: [0, 0, 0], r: 15, c: ["Enroule bien le dos et le bassin, sans le lancer vers le haut", "Tends les jambes pour durcir"] },
  obl: { n: "Obliques à la poulie", g: "Abdos", t: "poulie", kg: [3.4, 3.4, 3.4], r: 15, v: [["Debout", 17, "d", 78, 0]], c: ["Main au milieu du torse tout le long", "Jambe éloignée de la poulie pliée", "Suis la main du regard"] },
  hiit: { n: "HIIT sur tapis", g: "Cardio", t: "cardio", o: [[15, "5 tours", 1.59], [19, "7 tours", 2.13]], c: ["5 min d'échauffement à 6 km/h, sans pente", "Puis des tours de 2 min : 1 min à 6 km/h pente 2 %, 1 min à 12 km/h sans pente"] },
  walk: { n: "Marche inclinée", g: "Cardio", t: "cardio", o: [[20, "6 km/h, pente 6 à 8 %", 2.26], [40, "5,5 km/h, pente 5 à 7 %", 3.81], [60, "5 km/h, pente 4 à 6 %", 4.75], [30, "5,5 km/h, pente 5 à 7 %", 2.86]], c: ["20 min quand tu as peu de temps", "40 min : le meilleur compromis", "60 min pour accumuler du volume"] },
  velo: { n: "Vélo", g: "Cardio", t: "cardio", o: [[20, "Rythme soutenu", 1.93], [30, "Rythme régulier", 2.9]], c: ["20 à 30 min, en remplacement du HIIT si tu préfères"] },
};

export const SEANCES = {
  push1: { n: "Push 1", court: "Push", d: "Pecs, épaules côté et devant, triceps", x: ["incline", "hautpec", "fly", "lat", "front", "tri"] },
  pull1: { n: "Pull 1", court: "Pull", d: "Dos, bras, course", x: ["pull", "row", "curl", "cross", "hiit"] },
  push2: { n: "Push 2", court: "Push", d: "Pecs, arrière d'épaule, triceps, abdos", x: ["chestm", "chest", "decline", "rear", "tri", "crunch"] },
  pull2: { n: "Pull 2", court: "Pull", d: "Dos, bras, abdos", x: ["trac", "row", "hammer", "cross", "rev", "obl"] },
  bonus: { n: "Bonus", court: "Bonus", d: "Jambes, abdos, cardio", x: ["squat", "rdl", "crunch", "walk"] },
  full: { n: "Full body", court: "Full", d: "Tout le corps", x: ["incline", "chest", "squat", "pull", "row", "rdl", "lat", "hammer", "tri"] },
  cardio: { n: "Cardio + abdos", court: "Cardio", d: "Abdos puis cardio", x: ["rev", "crunch", "hiit"] },
};
// Séances proposées dans chaque programme, puis semaine type (0 = dimanche).
export const PROGRAMMES = { fb: ["full", "cardio"], pp: ["push1", "pull1", "push2", "pull2", "bonus"] };
export const SEMAINES = { fb: { 1: "full", 3: "full", 5: "full", 6: "cardio" }, pp: { 2: "push1", 3: "pull1", 5: "push2", 6: "bonus", 0: "pull2" } };
// Enchaînés sans repos quand ils se suivent dans la séance.
// Mini-séances, quand il y a peu de temps : un muscle à la fois, ou du cardio
export const ZONES = { biceps: "Biceps", triceps: "Triceps", pecs: "Pecs", dos: "Dos", epaules: "Épaules", jambes: "Jambes", abdos: "Abdos", cardio: "Cardio" };
export const SUPERSETS = { full: ["hammer", "tri"] };

// Pour 100 g : kcal, protéines, glucides, lipides, couleur. Valeurs moyennes, arrondies.
export const ING = {
  poulet: ["Blanc de poulet cru", 110, 23, 0, 1.5, "#e2b58a"], boeuf: ["Bœuf haché 5 % cru", 129, 21, 0, 5, "#9c4a3c"],
  saumon: ["Saumon cru", 205, 20, 0, 13.5, "#f08a6b"], thon: ["Thon au naturel égoutté", 110, 25, 0, 1, "#c98f80"],
  sardine: ["Sardines égouttées", 210, 24, 0, 12.5, "#8f9ba3"], oeuf: ["Œufs", 143, 12.6, 0.7, 9.5, "#f5c542"],
  skyr: ["Skyr nature", 60, 10.5, 4, 0.2, "#f1efe8"], fblanc: ["Fromage blanc 3 %", 75, 7.5, 4, 3, "#f1efe8"],
  feta: ["Feta", 270, 15, 1, 23, "#e9e6da"], parmesan: ["Parmesan", 400, 35, 0.5, 29, "#ecd58a"],
  lait: ["Lait demi-écrémé", 46, 3.3, 4.8, 1.5, "#f1efe8"], whey: ["Whey", 390, 78, 7, 6, "#d8c3a0"],
  riz: ["Riz cru", 350, 7, 78, 0.7, "#f3ead0"], pates: ["Pâtes crues", 355, 12.5, 72, 1.5, "#edd28b"],
  avoine: ["Flocons d'avoine", 372, 13, 59, 7, "#d9b98a"], pain: ["Pain complet", 245, 9, 43, 3, "#a8733f"],
  tortilla: ["Tortillas de blé", 300, 8, 50, 7, "#e6c892"], pdt: ["Pommes de terre", 80, 2, 17, 0.1, "#e5c766"],
  patate: ["Patate douce", 80, 1.6, 17, 0.1, "#e0793a"], lentille: ["Lentilles cuites", 115, 9, 16, 0.5, "#7d6a45"],
  haricot: ["Haricots rouges cuits", 110, 8, 14.5, 0.6, "#7c2f38"], pois: ["Pois chiches cuits", 125, 7, 17, 2.5, "#d8b06a"],
  brocoli: ["Brocoli", 32, 2.8, 3, 0.4, "#3f8f4a"], epinard: ["Épinards", 23, 2.9, 1.4, 0.4, "#2f7a45"],
  courgette: ["Courgettes", 17, 1.2, 2, 0.3, "#7fae52"], tomate: ["Tomates", 18, 0.9, 2.7, 0.2, "#d8432f"],
  coulis: ["Coulis de tomate", 30, 1.4, 5, 0.2, "#c03a26"], poivron: ["Poivron", 27, 1, 5, 0.3, "#e0562c"],
  oignon: ["Oignon", 38, 1.1, 7.5, 0.1, "#cfa9c4"], concombre: ["Concombre", 13, 0.6, 2, 0.1, "#9cc77f"],
  avocat: ["Avocat", 160, 2, 3, 15, "#93b04f"], banane: ["Banane", 90, 1.1, 20.5, 0.3, "#f2d35c"],
  rouges: ["Fruits rouges", 45, 1, 8, 0.4, "#a3245a"], amande: ["Amandes", 600, 21, 7, 51, "#b07a4a"],
  cacahuete: ["Beurre de cacahuète", 600, 25, 13, 50, "#a86f35"], miel: ["Miel", 320, 0.3, 80, 0, "#e3a52b"],
  pesto: ["Pesto", 445, 5, 5, 45, "#5f8f3a"], huile: ["Huile d'olive", 900, 0, 0, 100, "#b9b24a"],
};
// i : grammes pour une portion.
export const RECETTES = [
  { id: "bol-poulet", n: "Bol poulet, riz, brocoli", min: 25, m: "repas", i: { poulet: 170, riz: 90, brocoli: 200, huile: 10 }, e: ["Cuis le riz. Fais cuire le brocoli 5 min à la vapeur ou à l'eau.", "Coupe le poulet en dés, fais-le dorer 8 min dans l'huile avec sel, paprika et ail, jusqu'à ce qu'il soit cuit à cœur.", "Assemble avec un filet de citron ou de sauce soja."] },
  { id: "pates-boeuf", n: "Pâtes bœuf tomate", min: 20, m: "repas", i: { pates: 90, boeuf: 150, coulis: 150, oignon: 50, parmesan: 10, huile: 5 }, e: ["Lance les pâtes.", "Fais revenir l'oignon dans l'huile, ajoute le bœuf et cuis-le entièrement.", "Verse le coulis, laisse mijoter 5 min, mélange aux pâtes et ajoute le parmesan."] },
  { id: "omelette", n: "Omelette épinards feta", min: 10, m: "repas", i: { oeuf: 165, epinard: 100, feta: 40, pain: 60, huile: 5 }, u: "3 œufs", e: ["Fais tomber les épinards 2 min à la poêle dans l'huile.", "Verse les 3 œufs battus, puis la feta émiettée.", "Plie quand c'est pris et sers avec le pain."] },
  { id: "saumon", n: "Saumon au four, patate douce", min: 35, m: "repas", i: { saumon: 150, patate: 250, brocoli: 150, huile: 5 }, e: ["Four à 200 °C. Enfourne la patate douce en petits cubes avec l'huile pendant 15 min.", "Ajoute le brocoli et le saumon, encore 12 à 15 min.", "Termine avec du citron et du poivre."] },
  { id: "wraps-thon", n: "Wraps thon avocat", min: 10, m: "repas", i: { tortilla: 120, thon: 140, avocat: 60, tomate: 100, fblanc: 40 }, u: "2 tortillas", e: ["Écrase l'avocat avec le thon et le fromage blanc, sel, poivre et citron.", "Étale sur les 2 tortillas, ajoute la tomate en dés.", "Roule, et passe 2 min à la poêle si tu les veux croustillants."] },
  { id: "chili", n: "Chili express", min: 25, m: "repas", i: { boeuf: 130, haricot: 150, coulis: 200, poivron: 100, riz: 60, oignon: 50, huile: 5 }, e: ["Lance le riz. Fais revenir l'oignon et le poivron dans l'huile.", "Ajoute le bœuf avec cumin et paprika, cuis-le entièrement.", "Ajoute coulis et haricots, laisse mijoter 10 min. Se garde 3 jours au frigo."] },
  { id: "poulet-pesto", n: "Poulet pesto, pommes de terre", min: 25, m: "repas", i: { poulet: 170, pdt: 250, courgette: 200, pesto: 25 }, e: ["Cuis les pommes de terre en petits cubes 12 min à l'eau.", "Fais dorer le poulet en dés 8 min avec les courgettes, jusqu'à cuisson à cœur.", "Mélange le tout avec le pesto hors du feu."] },
  { id: "sardines", n: "Salade sardines, pommes de terre", min: 20, m: "repas", i: { pdt: 300, sardine: 100, tomate: 100, concombre: 100, huile: 5 }, e: ["Cuis les pommes de terre en morceaux 15 min à l'eau.", "Coupe la tomate et le concombre, ajoute les sardines.", "Mélange avec l'huile, du citron ou de la moutarde."] },
  { id: "lentilles", n: "Salade lentilles, œufs, feta", min: 12, m: "repas", i: { lentille: 200, oeuf: 110, tomate: 100, feta: 30, pain: 50, huile: 5 }, u: "2 œufs", e: ["Cuis les 2 œufs 9 min à l'eau bouillante.", "Rince les lentilles, ajoute la tomate, la feta, l'huile et un trait de vinaigre.", "Pose les œufs coupés dessus, sers avec le pain."] },
  { id: "curry-pois", n: "Pois chiches, épinards, riz", min: 20, m: "repas", i: { pois: 200, epinard: 150, coulis: 150, riz: 70, oignon: 50, fblanc: 50, huile: 5 }, e: ["Lance le riz. Fais revenir l'oignon dans l'huile avec du curry.", "Ajoute pois chiches et coulis, 8 min à feu doux, puis les épinards 2 min.", "Ajoute le fromage blanc hors du feu."] },
  { id: "skyr-avoine", n: "Bol skyr, avoine, fruits rouges", min: 5, m: "collation", i: { skyr: 250, avoine: 50, rouges: 100, amande: 15, miel: 10 }, e: ["Verse le skyr dans un bol.", "Ajoute l'avoine, les fruits rouges, les amandes et le miel."] },
  { id: "porridge", n: "Porridge banane whey", min: 8, m: "collation", i: { avoine: 60, lait: 250, whey: 30, banane: 100, cacahuete: 15 }, e: ["Chauffe l'avoine dans le lait 4 à 5 min en remuant.", "Laisse tiédir 1 min, puis mélange la whey pour éviter les grumeaux.", "Ajoute la banane et le beurre de cacahuète."] },
  { id: "skyr-banane", n: "Skyr banane amandes", min: 2, m: "collation", i: { skyr: 200, banane: 100, amande: 15 }, e: ["Coupe la banane dans le skyr et ajoute les amandes."] },
];

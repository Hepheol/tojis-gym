// Tests sans dépendance : node tests/tests.js
// Ils lisent les vraies fonctions dans index.html (déclarées en début de ligne), pas des copies.
const fs = require("fs"), assert = require("assert");
const SRC = fs.readFileSync(__dirname + "/../index.html", "utf8");
const def = name => {
  const m = new RegExp("\\n((?:async )?function " + name + "\\(|(?:const|let) " + name + "=)").exec(SRC);
  assert(m, "introuvable dans index.html : " + name);
  const rest = SRC.slice(m.index + 1), end = rest.slice(1).search(/\n[A-Za-z/]/);
  return rest.slice(0, end + 1);
};
// charge des fonctions de l'appli, avec des remplacements pour ce qui dépend du téléphone
const load = (names, stubs = "", also = []) => new Function(stubs + "\n" + names.map(def).join("\n") + "\nreturn {" + names.concat(also).join(",") + "};")();
let n = 0;
const ok = (name, f) => { f(); n++; console.log("ok  " + name); };

/* ---------- périodes cardio écrites en une ligne ---------- */
{
  const { CT, parseP, fmtP, zipP } = load(["f1n", "fmin", "CF", "CT", "NAGES", "fmtP", "zipP", "parseP"]);
  const show = (txt, ty) => { const r = parseP(txt, CT[ty][1]); return r.P.map(fmtP).join(" | ") + (r.bad.length ? "  ?" + r.bad.join("/") : ""); };
  ok("tapis : durées, vitesses et 2x", () => assert.strictEqual(show("5 min 8 km/h, 10 min 10, 12 min 11, 2x2 min 13", "tapis"),
    "5 min · 8 km/h | 10 min · 10 km/h | 12 min · 11 km/h | 2 min · 13 km/h | 2 min · 13 km/h"));
  ok("tapis : virgule décimale, lignes et « fois »", () => assert.strictEqual(show("5 8\n10 10,5\n2 fois 2 12", "tapis"),
    "5 min · 8 km/h | 10 min · 10,5 km/h | 2 min · 12 km/h | 2 min · 12 km/h"));
  ok("bloc répété 8x(…)", () => assert.strictEqual(parseP("8x(1 min 14 + 1 min 6)", CT.tapis[1]).P.length, 16));
  ok("secondes et 1:30", () => assert.strictEqual(show("30 s 15, 1:30 7", "tapis"), "0,5 min · 15 km/h | 1,5 min · 7 km/h"));
  ok("morceau incompris ou hors limites signalé", () => assert.strictEqual(show("5 min 8, blabla, 10 min 50", "tapis"), "5 min · 8 km/h  ?blabla/10 min 50"));
  ok("course : 400 m devient 0,4 km", () => assert.strictEqual(show("400 m 2 min", "course"), "2 min · 0,4 km"));
  ok("natation : une nage par période, et ce qui s'affiche se relit", () => {
    const P = parseP("2x(3 min 100 m brasse, 2 min 50 m dos crawlé), 1 min 50 m pap", CT.natation[1], true).P;
    assert.deepStrictEqual(P.map(x => x.ng), ["brasse", "dos", "brasse", "dos", "papillon"]);
    const txt = zipP(P.map(fmtP));
    assert.deepStrictEqual(parseP(txt, CT.natation[1], true).P.map(fmtP), P.map(fmtP), txt);
    assert.strictEqual(parseP("3 min 100 m brasse", CT.rameur[1]).P[0].ng, undefined);
  });
  ok("unité qui ne va pas avec l'appareil", () => assert.strictEqual(parseP("5 min 8 %", CT.rameur[1]).bad.length, 1));
  ok("ce que l'appli affiche se relit tel quel", () => {
    for (const [ty, P] of [["tapis", [{ min: 5, kmh: 8 }, { min: 1, kmh: 14, inc: 1 }, { min: 1, kmh: 6, inc: 1 }, { min: 1, kmh: 14, inc: 1 }, { min: 1, kmh: 6, inc: 1 }, { min: 65, kmh: 10.5 }]],
      ["natation", [{ min: 20, m: 1000 }]], ["velo", [{ min: 10, lvl: 8, pw: 150 }]], ["autre", [{ min: 20, it: 5 }]], ["course", [{ min: 30, km: 6.2, dp: 120 }]]]) {
      const txt = zipP(P.map(fmtP));
      assert.deepStrictEqual(parseP(txt, CT[ty][1]).P.map(fmtP), P.map(fmtP), txt);
    }
  });
}

/* ---------- lecture des captures Strava et Coros ---------- */
{
  const { parseShot } = load(["norm", "addDays", "MOISN", "parseShot"], 'const today=()=>"2026-12-01";');
  const C = [
    ["ns 5 TC 728$ ce\nTour du Lac de\nGuerlédan\nD+ Temps\n708 m 7h5 min\nDistance\n37,75 km", { km: 37.75, minutes: 425, dplus_m: 708, sport: "hike", title: "Tour du Lac de Guerlédan" }],
    ["Course du matin\nDistance Allure Temps\n10,02 km 5:12 /km 52m 10s", { km: 10.02, minutes: 52.2, sport: "run", title: "Course du matin" }],
    ["Sortie vélo\nDistance\n62,4 km\nDénivelé positif\n845 m\nTemps de déplacement\n2:14:30\nVitesse moyenne\n27,8 km/h\nCalories\n1 240 Cal", { km: 62.4, minutes: 134.5, dplus_m: 845, kcal: 1240, sport: "ride" }],
    ["Morning Run\nDecember 1, 2026 at 7:42 AM\nDistance Pace Time\n5.01 km 5:40 /km 28:24\nElev Gain 42 m", { km: 5.01, minutes: 28.4, dplus_m: 42, date: "2026-12-01", sport: "run" }],
    ["Natation\n1 500 m\nTemps 32:10\nAllure 2:08 /100 m", { km: 1.5, minutes: 32.2, sport: "swim" }],
    ["Marche\nhier à 18:05\nDistance 4,2 km\nTemps 48 min", { km: 4.2, minutes: 48, sport: "walk", date: "2026-11-30" }],
    ["Randonnée en montagne\n28 novembre 2026 à 09:10\n14,6 km 1 120 m 5 h 12 min", { km: 14.6, minutes: 312, dplus_m: 1120, sport: "hike", date: "2026-11-28" }],
  ];
  /* texte réellement lu (sur le téléphone) dans deux captures de l'appli Coros, image telle quelle puis en noir sur blanc */
  const K = [
    ["Coros, capture 1", "22:45 & & ® - il 7 @P\nrer\nde (2\n1)\nSaint-Ma \"æ\n© le/Prameux ME]\n16 L|\nLa\nBoj (@)\nKeriffé ©\nGueltas ô\n111 °C 79% =, SOI25)km/h\nLe Closidu@Saint:S\nMoulin\n12.03um e\nDist. Offredo\na\n1:15:296 617\" am 610\" jm\nDurée Allure(Moy) Allure d'effort\n(Déplacement) moyenne o\n5'53\" /km 130 bpm 115 m\nE Meilleur km @ FC moyenne Dénivelé pos.\nPl\n536 Kcal 103 % Très bon 122 TL Moyen\nCalories Rendement @ Charge n\nd'entrain. @\n< L) ue\n", { km: 12.03, minutes: 75.5, dplus_m: 115, kcal: 536, fc: 130, bk: 353, sport: "run" }],
    ["Coros, capture 1 en noir sur blanc", "22:45 & & Q - 1« 70\nx Bretagne Course ……\n< ; # 15 nov. 2026 16:11\n; J \\ 4 ; a\nés A\n—N Saint MS (SAR\nGa leJPrameux E\nf Does ; - (ad\n/ . - at ' ; 3D _\n\n/ 7. ‘\n\n/ Kénitfé\n\nFor& de Branguily\n\n—e—R2) A \\\n\nee A Dgéts G '\n\nane èX% 2 Sommn \\. ,\n\nA 1) LejcLosdu Bains\n; \\ Moulin =\n12.03 6\nDist. Offredo .\nle\n1:15:2968 617\" an 610\"\n\n! Durée Allure(Moy) Allure d'effort ;\n(Déplacement) moyenne @\n5'53\" /km 130 bpm 115 m 2\n\nn Meilleur km FC moyenne Dénivelé pos\n\nBt\n536 ica 1032 1221\nCalories Rendement Charge\n; d'entraîn. ;\n< © u\n", { km: 12.03, minutes: 75.5, date: "2026-11-15", title: "Bretagne Course", fc: 130, bk: 353 }],
    ["Coros, capture 2", "22:45 & & © - ail 7 @P\n| æ Quentin - Maintenant &\n<© esten train d'écrire.\n2 Ÿ\n8 E\n\\,\n: 3D\nD ©\n® D\n»\n4 _\n©\n1280 7.194 % [2 S0/24\\km/h S\n9\n»\n5\n- Q\n13.46. 3\nDist. Offredo\n1:22:02/\" 606\" aim 558\" im\nDurée Allure(Moy) Allure d'effort\n© (Déplacement) moyenne\n419\" /km 130 bpm 149 m\nMeilleur km @ FC moyenne Dénivelé pos.\n592 ka 97 % cie 246 1 eux\nCalories Rendement @ Charge\n| d'entrain. @\n< L) ue\n", { km: 13.46, minutes: 82, dplus_m: 149, kcal: 592, fc: 130, bk: 259 }],
    ["heure de la barre d'état ignorée", "22:45 ail 7\nFooting\n15 nov. 2026 16:11\n8,1 km\n45:12", { minutes: 45.2, km: 8.1, date: "2026-11-15" }],
  ];
  for (const [name, txt, want] of K) ok(name, () => {
    const got = parseShot(txt);
    for (const k in want) assert.strictEqual(got[k], want[k], k + " dans « " + name + " »");
  });
  for (const [txt, want] of C) ok("Strava : " + txt.split("\n")[0], () => {
    const got = parseShot(txt);
    for (const k in want) assert.strictEqual(got[k], want[k], k + " dans « " + txt.split("\n")[0] + " »");
  });
}

/* ---------- import d'un fichier ---------- */
{
  const { mergeImport, S } = load(["GROUPS", "mergeImport"], 'const S={ex:[{id:"d3",name:"Tractions",group:"Dos"}],sessions:{},templates:[],settings:{}};', ["S"]);
  ok("import : une séance sans liste de séries est refusée", () => {
    const keys = mergeImport({ app: "fonte", ex: [], sessions: {
      bonne: { date: "2026-11-02", items: [{ ex: "d3", sets: [{ w: 0, r: 10 }] }] },
      cassee: { date: "2026-11-03", items: [{ ex: "d3" }] } } });
    assert.deepStrictEqual(keys, ["s-bonne"]);
    assert.ok(S.sessions.bonne && !S.sessions.cassee);
  });
}

/* ---------- nages ---------- */
{
  const { nageOf } = load(["norm", "NAGES", "nageOf"]);
  ok("nage : choisie, sinon lue dans le nom, crawl par défaut", () => assert.deepStrictEqual(
    [{ name: "Natation", nage: "dos" }, { name: "Brasse 500 m" }, { name: "Papillon" }, { name: "Dos crawlé" }, { name: "Natation" }, { name: "Natation", nage: "?" }].map(nageOf),
    ["dos", "brasse", "papillon", "dos", "crawl", "crawl"]));
}

/* ---------- reconnaissance du mouvement d'après le nom ---------- */
{
  const { MATCH, norm } = load(["norm", "MATCH"]);
  const k = n => (MATCH.find(([r]) => r.test(norm(n))) || [])[1] || null;
  ok("machines : nom reconnu, et « machine » n'est plus pris pour « chin »", () => assert.deepStrictEqual(
    ["Leg curl machine", "Tractions assistées", "Squat Smith", "Mollets à la presse", "Presse pectorale inclinée", "Curl machine", "Crunch machine", "Tractions", "Chin-up", "Presse à cuisses"].map(k),
    ["legcurl", "pullupa", "smithsquat", "calfpress", "inclinepm", "curlm", "crunchm", "pullup", "chinup", "legpress"]));
}

console.log(n + " tests réussis");

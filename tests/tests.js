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
  const { CT, parseP, fmtP, zipP } = load(["f1n", "fmin", "CF", "CT", "fmtP", "zipP", "parseP"]);
  const show = (txt, ty) => { const r = parseP(txt, CT[ty][1]); return r.P.map(fmtP).join(" | ") + (r.bad.length ? "  ?" + r.bad.join("/") : ""); };
  ok("tapis : durées, vitesses et 2x", () => assert.strictEqual(show("5 min 8 km/h, 10 min 10, 12 min 11, 2x2 min 13", "tapis"),
    "5 min · 8 km/h | 10 min · 10 km/h | 12 min · 11 km/h | 2 min · 13 km/h | 2 min · 13 km/h"));
  ok("tapis : virgule décimale, lignes et « fois »", () => assert.strictEqual(show("5 8\n10 10,5\n2 fois 2 12", "tapis"),
    "5 min · 8 km/h | 10 min · 10,5 km/h | 2 min · 12 km/h | 2 min · 12 km/h"));
  ok("bloc répété 8x(…)", () => assert.strictEqual(parseP("8x(1 min 14 + 1 min 6)", CT.tapis[1]).P.length, 16));
  ok("secondes et 1:30", () => assert.strictEqual(show("30 s 15, 1:30 7", "tapis"), "0,5 min · 15 km/h | 1,5 min · 7 km/h"));
  ok("morceau incompris ou hors limites signalé", () => assert.strictEqual(show("5 min 8, blabla, 10 min 50", "tapis"), "5 min · 8 km/h  ?blabla/10 min 50"));
  ok("course : 400 m devient 0,4 km", () => assert.strictEqual(show("400 m 2 min", "course"), "2 min · 0,4 km"));
  ok("unité qui ne va pas avec l'appareil", () => assert.strictEqual(parseP("5 min 8 %", CT.rameur[1]).bad.length, 1));
  ok("ce que l'appli affiche se relit tel quel", () => {
    for (const [ty, P] of [["tapis", [{ min: 5, kmh: 8 }, { min: 1, kmh: 14, inc: 1 }, { min: 1, kmh: 6, inc: 1 }, { min: 1, kmh: 14, inc: 1 }, { min: 1, kmh: 6, inc: 1 }, { min: 65, kmh: 10.5 }]],
      ["natation", [{ min: 20, m: 1000 }]], ["velo", [{ min: 10, lvl: 8, pw: 150 }]], ["autre", [{ min: 20, it: 5 }]], ["course", [{ min: 30, km: 6.2, dp: 120 }]]]) {
      const txt = zipP(P.map(fmtP));
      assert.deepStrictEqual(parseP(txt, CT[ty][1]).P.map(fmtP), P.map(fmtP), txt);
    }
  });
}

/* ---------- lecture des captures Strava ---------- */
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

console.log(n + " tests réussis");

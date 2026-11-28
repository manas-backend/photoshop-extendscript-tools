#target photoshop
// =====================================================================
//  MATO MUQOVA + OLTIN FOLGA  (Webster University uslubi)   30x30 sm
//  Chap 20x30 sm: emblema, universitet nomi, yo'nalish
//  O'ng 10x30 sm: yo'nalish, yil, daraja, lavr novdasi
//
//  Ishga tushirish:  File > Scripts > Browse...  va shu faylni tanlang.
//  Natija: qatlamlarga ajratilgan hujjat. Ikki guruh:
//     "OLTIN FOLGA"  - faqat oltin bosiladigan elementlar (alohida chiqarish uchun qulay)
//     "MATO"         - to'q ko'k mato teksturasi va soyalar
// =====================================================================

// ------------------- SOZLAMALAR (shu yerni o'zgartiring) -------------------
var CFG = {
    // Chap muqova
    brand1:  "Webster",
    brand2:  "UNIVERSITY",
    sub1:    "MASTER OF ARTS",
    sub2:    "IN TESOL",
    // O'ng muqova
    right1:  "MA TESOL",
    year:    "2026",
    right2:  "MASTER\u2019S",
    right3:  "DEGREE",

    cloth:   "111D45",      // mato asosiy rangi (to'q ko'k)
    gold:    "D9B45A",      // folga asosiy rangi (gradient ostida)

    askLogo: true,          // logotip faylini so'rash (PNG, shaffof fon). Bekor qilsangiz emblema chiziladi
    weaveStrength: 38,      // mato to'qimasi kuchi (%)
    foilBevel: true,        // folga uchun bosma (emboss) effekti

    // Shriftlar (PostScript nomlari). Birinchi topilgani ishlatiladi.
    fontBrand: ["Georgia-Bold", "Cambria-Bold", "TimesNewRomanPS-BoldMT"],
    fontCaps:  ["Georgia", "Cambria", "TimesNewRomanPSMT"],

    addGuides: true
};
// ---------------------------------------------------------------------------

var W = 3543, H = 3543;      // 30 x 30 sm, 300 dpi
var LW = 2362;               // 20 sm
var RX = LW, RW = W - LW;    // o'ng qism 10 sm
var CXL = LW / 2 + 40;       // chap muqova markazi (tikuv/bukilish chap tomonda bo'lgani uchun biroz o'ngga)
var CXR = RX + RW / 2;       // o'ng muqova markazi

app.preferences.rulerUnits = Units.PIXELS;
app.preferences.typeUnits  = TypeUnits.PIXELS;
app.displayDialogs = DialogModes.NO;

var doc = app.documents.add(W, H, 300, "Mato_muqova_30x30", NewDocumentMode.RGB, DocumentFill.TRANSPARENT);
var clothLayers = [];
var goldLayers = [];
var foilOK = true;

// ------------------------------ yordamchilar ------------------------------
function rgb(hex) { var c = new SolidColor(); c.rgb.hexValue = hex; return c; }
function px(v) { return new UnitValue(v, "px"); }
function C(s) { return charIDToTypeID(s); }

function newLayer(name, list) {
    var l = doc.artLayers.add(); l.name = name; doc.activeLayer = l;
    if (list) list.push(l);
    return l;
}
function selPoly(pts, mode) {
    doc.selection.select(pts, mode === undefined ? SelectionType.REPLACE : mode, 0, true);
}
function fillPoly(pts, color, op) {
    selPoly(pts);
    doc.selection.fill(color, ColorBlendMode.NORMAL, op === undefined ? 100 : op, false);
    doc.selection.deselect();
}
function fillRect(x1, y1, x2, y2, color, op) { fillPoly([[x1, y1], [x2, y1], [x2, y2], [x1, y2]], color, op); }

function ellipsePts(cx, cy, rx, ry, rot) {
    var pts = [], n = 120, cr = Math.cos(rot || 0), sr = Math.sin(rot || 0);
    for (var i = 0; i < n; i++) {
        var a = 2 * Math.PI * i / n, x = rx * Math.cos(a), y = ry * Math.sin(a);
        pts.push([cx + x * cr - y * sr, cy + x * sr + y * cr]);
    }
    return pts;
}
// halqa (ichi bo'sh): tashqi - ichki
function ringShape(cx, cy, rOut, rIn, color) {
    selPoly(ellipsePts(cx, cy, rOut, rOut));
    selPoly(ellipsePts(cx, cy, rIn, rIn), SelectionType.DIMINISH);
    doc.selection.fill(color);
    doc.selection.deselect();
}
function ellipseRing(cx, cy, rx, ry, t, color) {
    selPoly(ellipsePts(cx, cy, rx, ry));
    selPoly(ellipsePts(cx, cy, rx - t, ry - t), SelectionType.DIMINISH);
    doc.selection.fill(color);
    doc.selection.deselect();
}
function disc(cx, cy, r, color) { fillPoly(ellipsePts(cx, cy, r, r), color); }

var fontCache = {};
function pickFont(list) {
    var key = list.join("|");
    if (fontCache[key]) return fontCache[key];
    for (var k = 0; k < list.length; k++) {
        for (var i = 0; i < app.fonts.length; i++) {
            if (app.fonts[i].postScriptName == list[k]) { fontCache[key] = list[k]; return list[k]; }
        }
    }
    fontCache[key] = list[list.length - 1];
    return fontCache[key];
}
function centerLayer(l, cx, cy) {
    var b = l.bounds;
    var x = (b[0].as("px") + b[2].as("px")) / 2;
    var y = (b[1].as("px") + b[3].as("px")) / 2;
    l.translate(px(cx - x), px(cy - y));
}

// opt: {brand, track, maxW}
function addText(name, str, size, cx, cy, opt) {
    opt = opt || {};
    var l = doc.artLayers.add();
    l.kind = LayerKind.TEXT;
    l.name = name;
    var t = l.textItem;
    t.contents = str;
    t.font = pickFont(opt.brand ? CFG.fontBrand : CFG.fontCaps);
    t.size = px(size);
    t.color = rgb(CFG.gold);
    t.justification = Justification.CENTER;
    t.tracking = (opt.track === undefined) ? 0 : opt.track;
    t.position = [px(cx), px(cy)];
    goldLayers.push(l);
    var b = l.bounds, w = b[2].as("px") - b[0].as("px");
    if (opt.maxW && w > opt.maxW) t.size = px(size * opt.maxW / w);
    centerLayer(l, cx, cy);
    return l;
}

// ---------------------- OLTIN FOLGA EFFEKTI (layer style) -------------------
function rgbDesc(r, g, b) {
    var d = new ActionDescriptor();
    d.putDouble(C("Rd  "), r); d.putDouble(C("Grn "), g); d.putDouble(C("Bl  "), b);
    return d;
}
function foilEffects(withBevel) {
    var stops = [[255, 238, 170, 0], [232, 190, 92, 1100], [170, 124, 40, 2200], [240, 208, 128, 3100], [160, 116, 36, 4096]];
    var clrs = new ActionList();
    for (var i = 0; i < stops.length; i++) {
        var c = new ActionDescriptor();
        c.putObject(C("Clr "), C("RGBC"), rgbDesc(stops[i][0], stops[i][1], stops[i][2]));
        c.putEnumerated(C("Type"), C("Clry"), C("UsrS"));
        c.putInteger(C("Lctn"), stops[i][3]);
        c.putInteger(C("Mdpn"), 50);
        clrs.putObject(C("Clrt"), c);
    }
    var trns = new ActionList();
    for (var j = 0; j < 2; j++) {
        var t = new ActionDescriptor();
        t.putUnitDouble(C("Opct"), C("#Prc"), 100);
        t.putInteger(C("Lctn"), j == 0 ? 0 : 4096);
        t.putInteger(C("Mdpn"), 50);
        trns.putObject(C("TrnS"), t);
    }
    var grad = new ActionDescriptor();
    grad.putString(C("Nm  "), "Folga");
    grad.putEnumerated(C("GrdF"), C("GrdF"), C("CstS"));
    grad.putDouble(C("Intr"), 4096);
    grad.putList(C("Clrs"), clrs);
    grad.putList(C("Trns"), trns);
    var go = new ActionDescriptor();
    go.putBoolean(C("enab"), true);
    go.putEnumerated(C("Md  "), C("BlnM"), C("Nrml"));
    go.putUnitDouble(C("Opct"), C("#Prc"), 100);
    go.putObject(C("Grad"), C("Grdn"), grad);
    go.putUnitDouble(C("Angl"), C("#Ang"), 105);
    go.putEnumerated(C("Type"), C("GrdT"), C("Lnr "));
    go.putBoolean(C("Rvrs"), false);
    go.putBoolean(C("Algn"), true);
    go.putUnitDouble(C("Scl "), C("#Prc"), 100);

    var fx = new ActionDescriptor();
    fx.putUnitDouble(C("Scl "), C("#Prc"), 100);
    fx.putObject(C("GrFl"), C("GrFl"), go);

    if (withBevel) {
        var bv = new ActionDescriptor();
        bv.putBoolean(C("enab"), true);
        bv.putEnumerated(C("hglM"), C("BlnM"), C("Scrn"));
        bv.putObject(C("hglC"), C("RGBC"), rgbDesc(255, 244, 205));
        bv.putUnitDouble(C("hglO"), C("#Prc"), 70);
        bv.putEnumerated(C("sdwM"), C("BlnM"), C("Mltp"));
        bv.putObject(C("sdwC"), C("RGBC"), rgbDesc(40, 24, 0));
        bv.putUnitDouble(C("sdwO"), C("#Prc"), 65);
        bv.putEnumerated(C("bvlT"), C("bvlT"), C("SfBL"));
        bv.putEnumerated(C("bvlS"), C("BESl"), C("InrB"));
        bv.putBoolean(C("uglg"), true);
        bv.putUnitDouble(C("lagl"), C("#Ang"), 120);
        bv.putUnitDouble(C("Lald"), C("#Ang"), 32);
        bv.putUnitDouble(C("srgR"), C("#Prc"), 90);
        bv.putUnitDouble(C("blur"), C("#Pxl"), 4);
        bv.putEnumerated(C("bvlD"), C("BESs"), C("In  "));
        fx.putObject(C("ebbl"), C("ebbl"), bv);

        var sh = new ActionDescriptor();
        sh.putBoolean(C("enab"), true);
        sh.putEnumerated(C("Md  "), C("BlnM"), C("Mltp"));
        sh.putObject(C("Clr "), C("RGBC"), rgbDesc(0, 0, 0));
        sh.putUnitDouble(C("Opct"), C("#Prc"), 55);
        sh.putBoolean(C("uglg"), true);
        sh.putUnitDouble(C("lagl"), C("#Ang"), 120);
        sh.putUnitDouble(C("Dstn"), C("#Pxl"), 5);
        sh.putUnitDouble(C("Ckmt"), C("#Pxl"), 0);
        sh.putUnitDouble(C("blur"), C("#Pxl"), 8);
        fx.putObject(C("DrSh"), C("DrSh"), sh);
    }
    return fx;
}
function applyFoil(layer, withBevel) {
    doc.activeLayer = layer;
    var ref = new ActionReference();
    ref.putProperty(C("Prpr"), C("Lefx"));
    ref.putEnumerated(C("Lyr "), C("Ordn"), C("Trgt"));
    var d = new ActionDescriptor();
    d.putReference(C("null"), ref);
    d.putObject(C("T   "), C("Lefx"), foilEffects(withBevel));
    executeAction(C("setd"), d, DialogModes.NO);
}
function applyFoilAll() {
    var useBevel = CFG.foilBevel;
    for (var i = 0; i < goldLayers.length; i++) {
        try { applyFoil(goldLayers[i], useBevel); }
        catch (e) {
            if (useBevel) { useBevel = false; try { applyFoil(goldLayers[i], false); } catch (e2) { foilOK = false; return; } }
            else { foilOK = false; return; }
        }
    }
}

// ---------------------------- MATO TEKSTURASI --------------------------------
function weave(name, angle, dist) {
    var l = newLayer(name, clothLayers);
    fillRect(0, 0, W, H, rgb("808080"));
    l.applyAddNoise(55, NoiseDistribution.GAUSSIAN, true);
    l.applyMotionBlur(angle, dist);
    l.blendMode = BlendMode.OVERLAY;
    l.opacity = CFG.weaveStrength;
    return l;
}
function vignette(name, x1, x2, op) {
    var l = newLayer(name, clothLayers);
    fillRect(x1, 0, x2, H, rgb("000000"));
    doc.selection.select([[x1 + 60, 60], [x2 - 60, 60], [x2 - 60, H - 60], [x1 + 60, H - 60]], SelectionType.REPLACE, 260, true);
    doc.selection.clear();
    doc.selection.deselect();
    l.opacity = op;
    return l;
}
function groove(name, x0, dir) {   // vertikal "bukilish" chizig'i (mato muqova egilgan joyi)
    var l = newLayer(name, clothLayers), blk = rgb("000000");
    for (var i = 0; i < 34; i++) {
        var op = 46 * Math.pow(1 - i / 34, 1.6);
        if (op < 1) continue;
        var xa = x0 + dir * i * 6, xb = xa + dir * 6;
        fillRect(Math.min(xa, xb), 0, Math.max(xa, xb), H, blk, op);
    }
    var hx = x0 + dir * 215;
    fillRect(Math.min(hx, hx + 5), 0, Math.max(hx, hx + 5), H, rgb("FFFFFF"), 9);
    return l;
}

// ---------------------------- BELGILAR / SHAKLLAR ---------------------------
function swoosh(cx, cy, len) {
    var l = newLayer("Chiziq (swoosh)", goldLayers), top = [], bot = [], n = 60;
    for (var i = 0; i <= n; i++) {
        var t = i / n, x = cx - len / 2 + len * t;
        var yc = cy + 14 * (0.5 - t) - 6 * Math.sin(Math.PI * t);
        var th = 17 * Math.pow(Math.sin(Math.PI * t), 0.75);
        top.push([x, yc - th]); bot.push([x, yc + th * 0.55]);
    }
    bot.reverse();
    fillPoly(top.concat(bot), rgb(CFG.gold));
}
function thinLine(cx, cy, len, th) {
    newLayer("Chiziq", goldLayers);
    fillPoly([[cx - len / 2, cy], [cx, cy - th], [cx + len / 2, cy], [cx, cy + th * 0.4]], rgb(CFG.gold));
}
function leaf(x, y, ang, L, Wd) {
    var pts = [], n = 14;
    for (var i = 0; i <= n; i++) { var t = i / n; pts.push([L * t, -Wd * Math.sin(Math.PI * t) * (1 - 0.35 * t)]); }
    for (var j = n; j >= 0; j--) { var u = j / n; pts.push([L * u, Wd * Math.sin(Math.PI * u) * (1 - 0.35 * u)]); }
    var c = Math.cos(ang), s = Math.sin(ang), out = [];
    for (var k = 0; k < pts.length; k++) out.push([x + pts[k][0] * c - pts[k][1] * s, y + pts[k][0] * s + pts[k][1] * c]);
    fillPoly(out, rgb(CFG.gold));
}
function laurel(cx, cy, size) {
    newLayer("Lavr novdasi", goldLayers);
    var g = rgb(CFG.gold);
    for (var side = -1; side <= 1; side += 2) {
        var prev = [cx, cy];
        for (var i = 1; i <= 9; i++) {
            var t = i / 9;
            var px_ = cx + side * size * (0.78 * t + 0.02),
                py_ = cy - size * (0.62 * Math.pow(t, 1.5) + 0.05 * t);
            // poya (qisqa kesmalar)
            var dx = px_ - prev[0], dy = py_ - prev[1], ang = Math.atan2(dy, dx), nn = Math.sqrt(dx * dx + dy * dy);
            var nx = -dy / nn * 3, ny = dx / nn * 3;
            fillPoly([[prev[0] + nx, prev[1] + ny], [px_ + nx, py_ + ny], [px_ - nx, py_ - ny], [prev[0] - nx, prev[1] - ny]], g);
            var L = size * 0.2 * (1 - 0.25 * t), Wd = L * 0.30;
            leaf(px_, py_, ang - side * 0.75, L, Wd);      // tashqi barg
            leaf(px_, py_, ang + side * 0.80, L * 0.9, Wd * 0.9);   // ichki barg
            prev = [px_, py_];
        }
        leaf(prev[0], prev[1], Math.atan2(-0.3, side), size * 0.2, size * 0.06);   // uchki barg
    }
}

// standart emblema (logotip bo'lmasa): halqalar, globus, kompas yulduzi
function defaultEmblem(cx, cy, R) {
    newLayer("Emblema", goldLayers);
    var g = rgb(CFG.gold), k = R / 270;
    ringShape(cx, cy, 270 * k, 248 * k, g);
    ringShape(cx, cy, 232 * k, 226 * k, g);
    ringShape(cx, cy, 200 * k, 188 * k, g);
    for (var i = 0; i < 24; i++) {                  // halqalar orasidagi nuqtalar
        var a = 2 * Math.PI * i / 24;
        disc(cx + 217 * k * Math.cos(a), cy + 217 * k * Math.sin(a), 6 * k, g);
    }
    ringShape(cx, cy, 128 * k, 120 * k, g);          // globus
    ellipseRing(cx, cy, 62 * k, 120 * k, 7 * k, g);  // meridian
    fillRect(cx - 120 * k, cy - 3 * k, cx + 120 * k, cy + 3 * k, g);
    fillRect(cx - 3 * k, cy - 120 * k, cx + 3 * k, cy + 120 * k, g);
    var star = [];                                   // 8 nurli kompas yulduzi
    for (var j = 0; j < 16; j++) {
        var an = Math.PI * 2 * j / 16 - Math.PI / 2;
        var rr = (j % 4 == 0) ? 178 : ((j % 4 == 2) ? 112 : 24);
        star.push([cx + rr * k * Math.cos(an), cy + rr * k * Math.sin(an)]);
    }
    fillPoly(star, g);
}

// ------------------------- 1) MATO FON -------------------------------------
var base = newLayer("Mato rangi", clothLayers);
fillRect(0, 0, W, H, rgb(CFG.cloth));
weave("To'qima (gorizontal)", 0, 7);
weave("To'qima (vertikal)", 90, 7);
vignette("Chetlar soyasi (chap)", 0, LW, 62);
vignette("Chetlar soyasi (o'ng)", RX, W, 62);
groove("Bukilish (chap)", 40, 1);
groove("Bukilish (o'ng)", RX + 40, 1);

// ------------------------- 2) CHAP MUQOVA ----------------------------------
var emblemY = 1240, R = 270;
var logoDone = false;
if (CFG.askLogo && confirm("Universitet logotipini (PNG, shaffof fon) qo'shasizmi?\n\nHa = faylni tanlaysiz\nYo'q = standart emblema chiziladi")) {
    var lf = File.openDialog("Logotip faylini tanlang (PNG tavsiya etiladi)");
    if (lf) {
        var ld = app.open(lf);
        ld.selection.selectAll(); ld.selection.copy(); ld.close(SaveOptions.DONOTSAVECHANGES);
        app.activeDocument = doc;
        doc.paste();
        var lg = doc.activeLayer; lg.name = "Logotip"; goldLayers.push(lg);
        var lb = lg.bounds, lwid = lb[2].as("px") - lb[0].as("px"), lhei = lb[3].as("px") - lb[1].as("px");
        var pct = 100 * 560 / Math.max(lwid, lhei);
        lg.resize(pct, pct, AnchorPosition.MIDDLECENTER);
        centerLayer(lg, CXL, emblemY);
        logoDone = true;
    }
}
if (!logoDone) defaultEmblem(CXL, emblemY, R);

addText("Brend", CFG.brand1, 400, CXL, 1700, { brand: true, track: 0, maxW: 1400 });
addText("Universitet", CFG.brand2, 170, CXL, 1985, { track: 130, maxW: 1300 });
swoosh(CXL, 2150, 1080);
addText("Daraja 1", CFG.sub1, 120, CXL, 2700, { track: 110, maxW: 1200 });
addText("Daraja 2", CFG.sub2, 120, CXL, 2845, { track: 110, maxW: 1200 });

// ------------------------- 3) O'NG MUQOVA ----------------------------------
addText("O'ng yo'nalish", CFG.right1, 100, CXR, 2020, { track: 90, maxW: 800 });
thinLine(CXR, 2180, 700, 4);
addText("Yil", CFG.year, 340, CXR, 2490, { brand: true, track: 10, maxW: 740 });
addText("Daraja (o'ng) 1", CFG.right2, 120, CXR, 2735, { track: 60, maxW: 780 });
addText("Daraja (o'ng) 2", CFG.right3, 96, CXR, 2850, { track: 170, maxW: 640 });
laurel(CXR, 3170, 330);

// ------------------------- 4) FOLGA EFFEKTI --------------------------------
applyFoilAll();

// ------------------------- 5) GURUHLAR + YO'LAKLAR --------------------------
function toGroup(name, layers) {
    var grp = doc.layerSets.add(); grp.name = name;
    for (var i = 0; i < layers.length; i++) { try { layers[i].move(grp, ElementPlacement.INSIDE); } catch (e) {} }
    return grp;
}
var gCloth = toGroup("MATO", clothLayers);
var gGold = toGroup("OLTIN FOLGA", goldLayers);
try { gGold.move(doc, ElementPlacement.PLACEATBEGINNING); } catch (e3) {}

if (CFG.addGuides) {
    var M = 118;
    var gv = [LW, M, LW - M, RX + M, W - M];
    for (var a = 0; a < gv.length; a++) doc.guides.add(Direction.VERTICAL, px(gv[a]));
    doc.guides.add(Direction.HORIZONTAL, px(M));
    doc.guides.add(Direction.HORIZONTAL, px(H - M));
}

alert("Tayyor!\n\nHujjat: 30x30 sm, 300 dpi. 20 sm chiziq yo'l-yo'riq bilan belgilangan.\n" +
      "'OLTIN FOLGA' guruhini yoqib/o'chirib folga qatlamini alohida ko'rishingiz mumkin." +
      (foilOK ? "" : "\n\nEslatma: folga effekti (layer style) qo'llanmadi; elementlar tekis oltin rangda."));

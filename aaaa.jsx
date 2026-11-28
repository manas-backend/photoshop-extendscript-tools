#target photoshop
// =====================================================
//  BITIRUVCHILAR KOLAJI - AVTOMAT JOYLASHTIRISH  (v11)
//  Hujjat: 40 sm x 30 sm, 300 ppi
//
//  CHAP sahifa : sarlavha tasmasi + talabalar to'ri (rasm + tagida kulrang
//                ism tasmasi: "Familiya / Ism")
//  O'NG sahifa : katta guruh rasmi (och ramka ichida)
//
//  - Rasmlar Smart Object (asl sifat saqlanadi)
//  - Har bir rasm RAMKA (mask) ichida: rasmni qo'lda kattalashtirish /
//    kichiklashtirish / siljitish mumkin, ramka joyida qoladi
//  - Barcha talaba rasmlari BIR XIL o'lchamda
//  - Fayl nomi "Familiya_Ism.jpg" bo'lsa, ism tasmada 2 qatorda chiqadi
// =====================================================

// ---------- SOZLAMALAR ----------
var WIDTH_CM  = 40;
var HEIGHT_CM = 30;
var PPI       = 300;

var BG_COLOR   = [241, 239, 235];   // qog'oz fon
var BG_NOISE   = 2;                 // fon donadorligi (0 = yo'q)

// Talabalar to'ri
var COLS_MIN      = 4;      // kamida nechta ustun (rasm ko'p bo'lsa, o'zi ko'paytiradi)
var PHOTO_H_RATIO = 1.143;  // rasm balandligi / eni  (namunada 140x160)
var CAP_H_RATIO   = 0.257;  // ism tasmasi balandligi / rasm eni
var GAP_X_CM      = 0.09;   // ustunlar orasi (sm)
var ROW_GAP_CM    = 0.22;   // qatorlar orasi (sm)

// Ism tasmasi
var SHOW_NAMES      = true;
var CAP_COLOR       = [172, 172, 172];  // kulrang tasma
var NAME_COLOR      = [0, 0, 0];
var NAME_FONT_RATIO = 0.092;            // ism shrifti = rasm eniga nisbatan
var NAME_TRACKING   = 60;               // harflar orasi

// Sarlavha tasmasi (chap sahifa tepasida)
var HEADER_BG     = [234, 229, 220];
var HEADER_COLOR  = [90, 82, 74];
var HEADER_TRACK  = 70;
var HEADER_SHARE  = 0.063;   // tasma balandligi (xavfsiz maydon balandligidan ulush)
var HEADER_GAP_CM = 0.12;    // tasma bilan rasmlar orasi
// t = matn, s = nisbiy o'lcham, b = qalin
var HEADER = [
    { t: "UZBEKISTAN STATE WORLD LANGUAGES", s: 26, b: true },
    { t: "UNIVERSITY",                       s: 26, b: true }
];
// Eski (O'zMU) sarlavha kerak bo'lsa, yuqoridagini o'chirib, buni oching.
// Tasma balandligi 2 qatorga mo'ljallangan, ko'p qator uchun HEADER_SHARE ni oshiring:
// var HEADER = [
//     { t: "O'zbekiston Milliy Universiteti", s: 30, b: true },
//     { t: "22-01 guruh talabalari",           s: 26, b: true }
// ];

// Katta rasm (o'ng sahifa)
var BIG_FILL_FRAME = true;            // true: ramkani to'ldiradi (ortig'i kesilmaydi, qo'lda suriladi)
var BIG_BORDER_PX  = 12;              // och ramka qalinligi
var BIG_BORDER_COLOR = [236, 229, 218];
var BIG_PHOTO_ALSO_IN_LIST = false;   // katta rasm talabalar ro'yxatida ham bo'lsinmi

var FILL_FRAME  = true;    // true: talaba rasmlari ramkani to'ldiradi
var SAVE_RESULT = true;    // PSD ni rasmlar papkasiga saqlash

// Xavfsiz chekka va buklama
var SAFE_MARGIN_CM = 1.4;
var SHOW_GUIDES    = true;
var FOLD_GUTTER_CM = 1.8;  // o'rtadagi bo'sh zona (jami kenglik)
var SHOW_FOLD_LINE = true; // o'rtada ingichka xira chiziq
// ----------------------------------

app.preferences.rulerUnits = Units.PIXELS;
app.preferences.typeUnits = TypeUnits.PIXELS;

var DOC_W = Math.round(WIDTH_CM / 2.54 * PPI);
var DOC_H = Math.round(HEIGHT_CM / 2.54 * PPI);
var SS = Math.min(DOC_W / 2204, DOC_H / 1680);   // shrift o'lchovi

var M = Math.round(SAFE_MARGIN_CM / 2.54 * PPI);
var SAFE_W = DOC_W - 2 * M;
var SAFE_H = DOC_H - 2 * M;
var CX = Math.round(DOC_W / 2);
var HALF_G = Math.round(FOLD_GUTTER_CM / 2.54 * PPI / 2);
var HEADER_H = Math.round(SAFE_H * HEADER_SHARE);
var HEADER_GAP = Math.round(HEADER_GAP_CM / 2.54 * PPI);
// CHAP yarim: sarlavha + talabalar to'ri
var GRID = { x: M, y: M + HEADER_H + HEADER_GAP,
             w: (CX - HALF_G) - M, h: SAFE_H - HEADER_H - HEADER_GAP };
// O'NG yarim: katta rasm
var BIG = { x: CX + HALF_G, y: M, w: (DOC_W - M) - (CX + HALF_G), h: SAFE_H };

function isImage(f) {
    if (!(f instanceof File)) return false;
    if (/^Kolaj/i.test(f.name)) return false;
    return /\.(jpg|jpeg|png|tif|tiff|psd|bmp)$/i.test(f.name);
}

function cleanName(f) {
    var n = decodeURI(f.name).replace(/\.[^\.]+$/, "");
    return n.replace(/[_\-]+/g, " ").replace(/^\s+|\s+$/g, "");
}

function color(c) {
    var s = new SolidColor();
    s.rgb.red = c[0]; s.rgb.green = c[1]; s.rgb.blue = c[2];
    return s;
}

// ---- Ramka (mask) yaratish ----
function addFrameMask(doc, x, y, w, h, unlink) {
    try {
        doc.selection.select([[x, y], [x + w, y], [x + w, y + h], [x, y + h]]);

        var d = new ActionDescriptor();
        d.putClass(charIDToTypeID("Nw  "), charIDToTypeID("Chnl"));
        var ref = new ActionReference();
        ref.putEnumerated(charIDToTypeID("Chnl"), charIDToTypeID("Chnl"), charIDToTypeID("Msk "));
        d.putReference(charIDToTypeID("At  "), ref);
        d.putEnumerated(charIDToTypeID("Usng"), charIDToTypeID("UsrM"), charIDToTypeID("RvlS"));
        executeAction(charIDToTypeID("Mk  "), d, DialogModes.NO);

        if (unlink) {
            var d2 = new ActionDescriptor();
            var r2 = new ActionReference();
            r2.putEnumerated(charIDToTypeID("Lyr "), charIDToTypeID("Ordn"), charIDToTypeID("Trgt"));
            d2.putReference(charIDToTypeID("null"), r2);
            var d3 = new ActionDescriptor();
            d3.putBoolean(stringIDToTypeID("userMaskLinked"), false);
            d2.putObject(charIDToTypeID("T   "), charIDToTypeID("Lyr "), d3);
            executeAction(charIDToTypeID("setd"), d2, DialogModes.NO);
        }
        doc.selection.deselect();
    } catch (e) {
        try { doc.selection.deselect(); } catch (e2) {}
    }
}

// Zaxira usul (raster)
function placeRaster(doc, file, x, y, w, h, layerName) {
    var src = app.open(file);
    try { src.changeMode(ChangeMode.RGB); } catch (e) {}
    var sw = src.width.as("px");
    var sh = src.height.as("px");
    var scale = Math.min(w / sw, h / sh);
    var nw = Math.round(sw * scale);
    var nh = Math.round(sh * scale);
    src.resizeImage(UnitValue(nw, "px"), UnitValue(nh, "px"), PPI,
        scale > 1 ? ResampleMethod.BICUBICSMOOTHER : ResampleMethod.BICUBICSHARPER);
    src.selection.selectAll();
    src.selection.copy();
    src.close(SaveOptions.DONOTSAVECHANGES);
    var px = Math.round(x + (w - nw) / 2);
    var py = Math.round(y + (h - nh) / 2);
    app.activeDocument = doc;
    doc.selection.select([[px, py], [px + nw, py], [px + nw, py + nh], [px, py + nh]]);
    doc.paste(true);
    doc.activeLayer.name = layerName;
    doc.selection.deselect();
    return { x: px, y: py, w: nw, h: nh };
}

// Smart Object sifatida ramkaga joylashtirish
// cover = true  -> ramka to'liq to'ladi (ortig'i ramka tashqarisida qoladi, kesilmaydi)
// cover = false -> rasm to'liq ramka ichiga sig'adi
function placeInFrame(doc, file, x, y, w, h, layerName, cover) {
    app.activeDocument = doc;
    try {
        var d = new ActionDescriptor();
        d.putPath(charIDToTypeID("null"), file);
        d.putEnumerated(charIDToTypeID("FTcs"), charIDToTypeID("QCSt"), charIDToTypeID("Qcsa"));
        var off = new ActionDescriptor();
        off.putUnitDouble(charIDToTypeID("Hrzn"), charIDToTypeID("#Pxl"), 0);
        off.putUnitDouble(charIDToTypeID("Vrtc"), charIDToTypeID("#Pxl"), 0);
        d.putObject(charIDToTypeID("Ofst"), charIDToTypeID("Ofst"), off);
        executeAction(charIDToTypeID("Plc "), d, DialogModes.NO);
    } catch (e) {
        var rr = placeRaster(doc, file, x, y, w, h, layerName);
        rr.layer = doc.activeLayer;
        return rr;
    }

    var lyr = doc.activeLayer;
    var b = lyr.bounds;
    var lw = b[2].as("px") - b[0].as("px");
    var lh = b[3].as("px") - b[1].as("px");
    var scale = cover ? Math.max(w / lw, h / lh) : Math.min(w / lw, h / lh);
    lyr.resize(scale * 100, scale * 100, AnchorPosition.MIDDLECENTER);

    b = lyr.bounds;
    var nw = b[2].as("px") - b[0].as("px");
    var nh = b[3].as("px") - b[1].as("px");

    var targetLeft = x + (w - nw) / 2;
    var targetTop = cover ? (y - (nh - h) * 0.15)    // yuz yuqorida qolishi uchun
                          : (y + (h - nh) / 2);
    lyr.translate(UnitValue(targetLeft - b[0].as("px"), "px"),
                  UnitValue(targetTop - b[1].as("px"), "px"));
    lyr.name = layerName;

    var frame;
    if (cover) {
        frame = { x: x, y: y, w: w, h: h };
    } else {
        frame = { x: Math.round(targetLeft), y: Math.round(targetTop),
                  w: Math.round(nw), h: Math.round(nh) };
    }
    frame.layer = lyr;
    return frame;
}

// Rasm qatlamini GURUHga solib, ramka (mask) ni GURUHga qo'yadi. Guruhni qaytaradi.
function makeFrameGroup(doc, name, layers, frame) {
    try {
        var grp = doc.layerSets.add();
        grp.name = name;
        for (var i = 0; i < layers.length; i++) {
            layers[i].move(grp, ElementPlacement.INSIDE);
        }
        doc.activeLayer = grp;
        addFrameMask(doc, frame.x, frame.y, frame.w, frame.h, false);
        return grp;
    } catch (e) {}
    return null;
}

// Yangi qatlamlar doim eng yuqori darajada (boshqa guruh ichida emas) yaratilishi uchun
function resetActive(doc) {
    try { doc.activeLayer = doc.layers[0]; } catch (e) {}
}

// Bir nechta elementni bitta guruhga yig'ish. items[0] - eng PASTDA, oxirgisi - eng TEPADA.
// (INSIDE bilan solinganda tartib teskari chiqishi mumkin, shuning uchun tekshiriladi)
function makeOuterGroup(doc, name, items) {
    try {
        var list = [];
        for (var q = 0; q < items.length; q++) if (items[q]) list.push(items[q]);
        var grp = doc.layerSets.add();
        grp.name = name;
        for (var i = list.length - 1; i >= 0; i--) list[i].move(grp, ElementPlacement.INSIDE);
        var bottom = grp.layers[grp.layers.length - 1];
        if (list.length > 1 && bottom.name !== list[0].name) {
            for (var j = 0; j < list.length; j++) list[j].move(grp, ElementPlacement.INSIDE);
        }
        return grp;
    } catch (e) {}
    return null;
}

// Shrift tanlash (birinchi mavjud bo'lgani)
var _fontCache = {};
function pickFont(names) {
    var key = names.join("|");
    if (_fontCache[key]) return _fontCache[key];
    for (var k = 0; k < names.length; k++) {
        for (var i = 0; i < app.fonts.length; i++) {
            if (app.fonts[i].postScriptName == names[k]) { _fontCache[key] = names[k]; return names[k]; }
        }
    }
    _fontCache[key] = null;
    return null;
}
var FONT_BOLD = ["TimesNewRomanPS-BoldMT", "Georgia-Bold", "Cambria-Bold"];
var FONT_REG  = ["TimesNewRomanPSMT", "Georgia", "Cambria"];

// Matn (shrift PIXELDA). baselineY - birinchi qator asosi, x - markaz chizig'i
function addText(doc, txt, centerX, baselineY, sizePx, bold, col, tracking) {
    var lyr = doc.artLayers.add();
    lyr.kind = LayerKind.TEXT;
    var ti = lyr.textItem;
    ti.contents = txt;
    ti.size = UnitValue(sizePx * 72 / PPI, "pt");
    var fn = pickFont(bold ? FONT_BOLD : FONT_REG);
    if (fn) { try { ti.font = fn; } catch (e) {} }
    ti.color = color(col);
    ti.justification = Justification.CENTER;
    try { ti.tracking = tracking || 0; } catch (e1) {}
    try { ti.useAutoLeading = true; ti.autoLeadingAmount = 100; } catch (e2) {}
    ti.position = [UnitValue(centerX, "px"), UnitValue(baselineY, "px")];
    lyr.name = "Matn: " + txt.replace(/\r/g, " / ").substring(0, 24);
    return lyr;
}

// Matn kengligini o'lchash
function measureWidth(doc, txt, sizePx, bold, tracking) {
    var l = doc.artLayers.add();
    l.kind = LayerKind.TEXT;
    var ti = l.textItem;
    ti.contents = txt;
    ti.size = UnitValue(sizePx * 72 / PPI, "pt");
    var fn = pickFont(bold ? FONT_BOLD : FONT_REG);
    if (fn) { try { ti.font = fn; } catch (e) {} }
    try { ti.tracking = tracking || 0; } catch (e1) {}
    var bb = l.bounds;
    var w = bb[2].as("px") - bb[0].as("px");
    l.remove();
    return w;
}

// "Familiya_Ism" -> "Familiya\rIsm"
function nameText(file) {
    var nm = cleanName(file);
    var parts = nm.split(" ");
    if (parts.length >= 2) {
        return { txt: parts[0] + "\r" + parts.slice(1).join(" "), lines: 2 };
    }
    return { txt: nm, lines: 1 };
}

function fillRect(doc, x, y, w, h, col, opacity, name) {
    var lyr = doc.artLayers.add();
    lyr.name = name;
    doc.selection.select([[x, y], [x + w, y], [x + w, y + h], [x, y + h]]);
    doc.selection.fill(color(col));
    doc.selection.deselect();
    lyr.opacity = opacity;
    return lyr;
}

// Ustunlar sonini tanlash: sig'adigan eng kichik ustun soni (kamida COLS_MIN)
function pickGrid(n, gw, gh, gapX, rowGap) {
    var K = PHOTO_H_RATIO + CAP_H_RATIO;
    var last = null;
    for (var cols = COLS_MIN; cols <= Math.max(COLS_MIN, n); cols++) {
        var cw = (gw - gapX * (cols - 1)) / cols;
        var rows = Math.ceil(n / cols);
        var need = rows * cw * K + (rows - 1) * rowGap;
        last = { cols: cols, rows: rows, cw: Math.floor(cw) };
        if (need <= gh) return last;
    }
    // hech biri sig'masa: oxirgisini balandlikka moslab kichraytiramiz
    var cwFit = Math.floor((gh - (last.rows - 1) * rowGap) / (last.rows * K));
    last.cw = Math.min(last.cw, cwFit);
    return last;
}

function main() {
    var bigFile = File.openDialog("1) KATTA rasmni tanlang (o'ng sahifa uchun)");
    if (!bigFile) return;

    var folder = Folder.selectDialog("2) Talabalar rasmlari turgan PAPKANI tanlang\n(fayl nomi: Familiya_Ism.jpg)");
    if (!folder) return;

    var all = folder.getFiles(isImage);
    all.sort(function (a, b) {
        var x = a.name.toLowerCase(), y = b.name.toLowerCase();
        return x < y ? -1 : (x > y ? 1 : 0);
    });

    var files = [];
    for (var i = 0; i < all.length; i++) {
        if (all[i].fsName !== bigFile.fsName) files.push(all[i]);
    }
    if (BIG_PHOTO_ALSO_IN_LIST) files.unshift(bigFile);

    if (files.length === 0) {
        alert("Papkada talaba rasmlari topilmadi!");
        return;
    }

    var doc = app.documents.add(DOC_W, DOC_H, PPI, "Kolaj_40x30", NewDocumentMode.RGB, DocumentFill.WHITE);

    // Fon (qog'oz)
    doc.selection.selectAll();
    doc.selection.fill(color(BG_COLOR));
    doc.selection.deselect();
    if (BG_NOISE > 0) {
        try { doc.activeLayer.applyAddNoise(BG_NOISE, NoiseDistribution.GAUSSIAN, true); } catch (en) {}
    }

    // Buklama chizig'i (juda xira)
    if (SHOW_FOLD_LINE) {
        fillRect(doc, CX - 1, 0, 3, DOC_H, [205, 201, 194], 55, "Buklama chizig'i");
    }

    // Yo'naltiruvchi chiziqlar (pechatga chiqmaydi)
    if (SHOW_GUIDES) {
        try {
            doc.guides.add(Direction.VERTICAL,   UnitValue(M, "px"));
            doc.guides.add(Direction.VERTICAL,   UnitValue(DOC_W - M, "px"));
            doc.guides.add(Direction.HORIZONTAL, UnitValue(M, "px"));
            doc.guides.add(Direction.HORIZONTAL, UnitValue(DOC_H - M, "px"));
            doc.guides.add(Direction.VERTICAL, UnitValue(CX, "px"));
            doc.guides.add(Direction.VERTICAL, UnitValue(CX - HALF_G, "px"));
            doc.guides.add(Direction.VERTICAL, UnitValue(CX + HALF_G, "px"));
        } catch (eg) {}
    }

    // ---- O'NG sahifa: katta rasm (och ramka bilan) ----
    var bb = BIG_BORDER_PX;
    var borderLayer = fillRect(doc, BIG.x - bb, BIG.y - bb, BIG.w + 2 * bb, BIG.h + 2 * bb,
                               BIG_BORDER_COLOR, 100, "Katta rasm ramkasi");
    var rb = placeInFrame(doc, bigFile, BIG.x, BIG.y, BIG.w, BIG.h, "KATTA RASM", BIG_FILL_FRAME);
    makeFrameGroup(doc, "KATTA RASM", [rb.layer], rb);

    // ---- CHAP sahifa ----
    var gx = GRID.x, gy = GRID.y, gw = GRID.w, gh = GRID.h;
    var gapX = Math.round(GAP_X_CM / 2.54 * PPI);
    var rowGap = Math.round(ROW_GAP_CM / 2.54 * PPI);

    // Sarlavha tasmasi
    fillRect(doc, gx, M, gw, HEADER_H, HEADER_BG, 100, "Sarlavha foni");
    var total = 0;
    for (var q = 0; q < HEADER.length; q++) total += HEADER[q].s * SS * 1.2;
    var f = Math.min(1.5, (HEADER_H * 0.88) / total);
    for (var z = 0; z < HEADER.length; z++) {
        var wz = measureWidth(doc, HEADER[z].t, HEADER[z].s * SS, HEADER[z].b, HEADER_TRACK);
        f = Math.min(f, (gw * 0.95) / wz);
    }
    var blockTotal = 0;
    for (var q2 = 0; q2 < HEADER.length; q2++) blockTotal += HEADER[q2].s * SS * f * 1.2;
    var cursor = M + (HEADER_H - blockTotal) / 2;
    for (var h = 0; h < HEADER.length; h++) {
        var szPx = HEADER[h].s * SS * f;
        var baseline = cursor + szPx * 1.0;
        addText(doc, HEADER[h].t, gx + gw / 2, Math.round(baseline), szPx,
                HEADER[h].b, HEADER_COLOR, HEADER_TRACK);
        cursor += szPx * 1.2;
    }

    // ---- Talabalar to'ri ----
    var n = files.length;
    var g = pickGrid(n, gw, gh, gapX, rowGap);
    var fw = g.cw;
    var fh = Math.round(fw * PHOTO_H_RATIO);
    var capH = Math.round(fw * CAP_H_RATIO);
    var cellH = fh + capH;
    var fontSize = fw * NAME_FONT_RATIO;

    // Hamma ismlar uchun bitta umumiy o'lcham (eng uzun ism sig'adigan qilib)
    if (SHOW_NAMES) {
        var maxNameW = 1;
        for (var u = 0; u < n; u++) {
            var tw = measureWidth(doc, nameText(files[u]).txt, fontSize, true, NAME_TRACKING);
            if (tw > maxNameW) maxNameW = tw;
        }
        var fitF = (fw * 0.92) / maxNameW;
        if (fitF < 1) fontSize = fontSize * fitF;
    }

    for (var k = 0; k < n; k++) {
        var row = Math.floor(k / g.cols);
        var col = k % g.cols;
        var inRow = (row === g.rows - 1) ? (n - row * g.cols) : g.cols;
        var rowW = inRow * fw + (inRow - 1) * gapX;
        var startX = gx + (gw - rowW) / 2;

        var x = Math.round(startX + col * (fw + gapX));
        var y = Math.round(gy + row * (cellH + rowGap));

        resetActive(doc);
        // rasm (alohida ramka-guruh ichida)
        var r = placeInFrame(doc, files[k], x, y, fw, fh, "Rasm " + (k + 1), FILL_FRAME);
        var photoGrp = makeFrameGroup(doc, "Rasm", [r.layer], r);

        var items = [photoGrp ? photoGrp : r.layer];

        if (SHOW_NAMES) {
            var nt = nameText(files[k]);
            items.push(fillRect(doc, x, y + fh, fw, capH, CAP_COLOR, 100, "Tasma " + (k + 1)));
            var textBlock = nt.lines * fontSize;
            var base = y + fh + (capH - textBlock) / 2 + fontSize * 0.86;
            items.push(addText(doc, nt.txt, x + fw / 2, Math.round(base), fontSize, true, NAME_COLOR, NAME_TRACKING));
        }

        makeOuterGroup(doc, "Talaba " + (k + 1) + " - " + cleanName(files[k]), items);
    }

    // Saqlash
    var savedMsg = "";
    if (SAVE_RESULT) {
        try {
            var out = new File(folder.fsName + "/Kolaj_40x30.psd");
            doc.saveAs(out, new PhotoshopSaveOptions(), false, Extension.LOWERCASE);
            savedMsg = "\nSaqlandi: " + out.fsName;
        } catch (es) {
            savedMsg = "\nSaqlashda xato: " + es;
        }
    }

    alert("Tayyor! Jami " + n + " ta talaba rasmi joylashtirildi.\n" +
          "O'lcham: " + WIDTH_CM + " x " + HEIGHT_CM + " sm, " + PPI + " ppi (" + DOC_W + " x " + DOC_H + " px)\n" +
          g.cols + " ustun x " + g.rows + " qator" + savedMsg);
}

main();

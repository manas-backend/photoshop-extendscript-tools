#target photoshop
// =====================================================
//  BITIRUVCHILAR KOLAJI - AVTOMAT JOYLASHTIRISH  (v10, 60x30 versiya)
//  Hujjat: eni 60 sm x bo'yi 30 sm, 300 ppi
//  - Katta rasm chapda o'z nisbati bo'yicha (yarimni egallashi shart emas),
//    qolgan butun joy kichik rasmlarga beriladi
//  - Rasmlar Smart Object (asl sifat saqlanadi)
//  - Har bir rasm RAMKA (mask) ichida: rasmni qo'lda kattalashtirish /
//    kichiklashtirish / siljitish mumkin, ramka joyida qoladi
//  - Barcha kichik rasmlar BIR XIL o'lchamda
//  - Katta rasm o'ng tomonda ham birinchi bo'lib turadi
// =====================================================

// ---------- SOZLAMALAR ----------
var WIDTH_CM  = 60;   // eni
var HEIGHT_CM = 30;   // bo'yi
var PPI       = 300;

var BG_COLOR = [70, 70, 70];
var GAP_CM = 0.3;              // kichik rasmlar orasidagi masofa (sm) - doim bir xil, siqiq

var SHOW_NAMES = true;
var NAME_FONT_RATIO = 0.105;   // ism shrifti = rasm eniga nisbatan (rasm kattalashsa, ism ham kattalashadi)

var BIG_PHOTO_ALSO_IN_LIST = true;   // katta rasm ro'yxatda ham birinchi bo'lsin
var FILL_FRAME = true;   // true: kichik rasmlar ramkani to'ldiradi (hammasi bir xil o'lchamda)
                         // false: rasm kesilmaydi, lekin o'lchami har xil bo'lishi mumkin
var SAVE_RESULT = true;

// Sarlavha: t = matn, s = shrift o'lchami (asosiy o'lchovda), b = qalin
// Matnni shu yerda o'zgartirishingiz mumkin
var HEADER = [
    { t: "O'zbekiston Respublikasi",                    s: 22, b: false },
    { t: "Oliy ta'lim, fan va innovatsiyalar vazirligi", s: 22, b: false },
    { t: "Mirzo Ulug'bek nomidagi",                      s: 24, b: false },
    { t: "O'zbekiston Milliy Universiteti",              s: 30, b: true  },
    { t: "Biologiya va ekologiya fakulteti",             s: 25, b: true  },
    { t: "Biologiya (turlari bo'yicha)",                 s: 23, b: false },
    { t: "22-01 guruh talabalari",                       s: 30, b: true  }
];

// Xavfsiz chekka: pechatdan keyin chekkalari kesiladi, shuning uchun
// hamma narsa varaq chetidan kamida shuncha sm ichkarida turadi
var SAFE_MARGIN_CM = 1.2;    // (kamida 1 sm bo'lishi kerak)
var SHOW_GUIDES = true;      // xavfsiz chegarani yo'naltiruvchi chiziq (guide) qilib ko'rsatish (pechatga chiqmaydi)

// BUKLANADIGAN O'RTA CHIZIQ: varaq vertikal o'rtasidan buklanadi.
// O'rta chiziq atrofidagi shu kenglikdagi zonada (har tomonga yarmi) hech qanday rasm turmaydi
// 60x30 versiyada odatda buklanmaydi, shuning uchun 0 (o'chiq).
// Agar buklansa, 2.0 qiling: u holda katta rasm chap yarimda, kichiklar o'ng yarimda turadi.
var FOLD_GUTTER_CM = 0;      // jami kenglik (sm). Masalan 2.0 = o'rtadan har tomonga 1 sm

// KATTA RASM (FOLD_GUTTER_CM = 0 bo'lganda):
var BIG_HEIGHT_SHARE = 1.0;     // katta rasm balandligi (xavfsiz maydon balandligidan ulush; 1.0 = to'liq balandlik)
var BIG_MAX_WIDTH_SHARE = 0.40; // katta rasm eni xavfsiz maydon enining shu ulushidan oshmasin
var BIG_GRID_GAP_CM = 1.0;      // katta rasm bilan kichik rasmlar orasidagi masofa (sm)

// Joylashuv ulushlari (xavfsiz maydon ichida)
var HEADER_SHARE = 0.14;     // sarlavha balandligi (xavfsiz maydon balandligidan ulush)
var HEADER_GAP_SHARE = 0.012;// sarlavha bilan rasmlar orasidagi masofa
// ----------------------------------

app.preferences.rulerUnits = Units.PIXELS;
app.preferences.typeUnits = TypeUnits.PIXELS;

var DOC_W = Math.round(WIDTH_CM / 2.54 * PPI);
var DOC_H = Math.round(HEIGHT_CM / 2.54 * PPI);
// Shrift va masofalar o'lchovi (asosiy 2204 x 1680 o'lchovga nisbatan)
var SS = Math.min(DOC_W / 2204, DOC_H / 1680);

// Xavfsiz maydon
var M = Math.round(SAFE_MARGIN_CM / 2.54 * PPI);   // 1.2 sm -> ~142 px
var SAFE_W = DOC_W - 2 * M;
var SAFE_H = DOC_H - 2 * M;
var CX = Math.round(DOC_W / 2);                                  // bukilish chizig'i (o'rta)
var HALF_G = Math.round(FOLD_GUTTER_CM / 2.54 * PPI / 2);        // zonaning yarmi (px)
var HEADER_H = Math.round(SAFE_H * HEADER_SHARE);
var HEADER_GAP = Math.round(SAFE_H * HEADER_GAP_SHARE);
var BIG, GRID;   // main() ichida katta rasm nisbatiga qarab hisoblanadi

// Joylashuvni hisoblash: katta rasm nisbati (eni / bo'yi) kerak
function computeLayout(bigRatio) {
    if (HALF_G > 0) {
        // Buklanadigan variant: chap yarim - katta rasm, o'ng yarim - sarlavha + kichik rasmlar
        BIG = { x: M, y: M, w: (CX - HALF_G) - M, h: SAFE_H };
        GRID = { x: CX + HALF_G, y: M + HEADER_H + HEADER_GAP,
                 w: (DOC_W - M) - (CX + HALF_G), h: SAFE_H - HEADER_H - HEADER_GAP };
        return;
    }
    // Erkin variant: katta rasm o'z nisbatida, qolgan hamma joy kichik rasmlarga
    var bh = Math.round(SAFE_H * BIG_HEIGHT_SHARE);
    var bw = Math.round(bh * bigRatio);
    var maxW = Math.round(SAFE_W * BIG_MAX_WIDTH_SHARE);
    if (bw > maxW) {
        bw = maxW;
        bh = Math.round(bw / bigRatio);
    }
    var by = M + Math.round((SAFE_H - bh) / 2);
    var gapBig = Math.round(BIG_GRID_GAP_CM / 2.54 * PPI);
    var gx0 = M + bw + gapBig;
    BIG = { x: M, y: by, w: bw, h: bh };
    GRID = { x: gx0, y: M + HEADER_H + HEADER_GAP,
             w: (DOC_W - M) - gx0, h: SAFE_H - HEADER_H - HEADER_GAP };
}

function isImage(f) {
    if (!(f instanceof File)) return false;
    if (/^Kolaj/i.test(f.name)) return false;
    return /\.(jpg|jpeg|png|tif|tiff|psd|bmp)$/i.test(f.name);
}

function cleanName(f) {
    var n = decodeURI(f.name).replace(/\.[^\.]+$/, "");
    return n.replace(/[_\-]+/g, " ").replace(/^\s+|\s+$/g, "");
}

function getRatio(file) {
    var d = app.open(file);
    var r = d.width.as("px") / d.height.as("px");
    d.close(SaveOptions.DONOTSAVECHANGES);
    return r;
}

function median(arr) {
    var a = arr.slice(0).sort(function (p, q) { return p - q; });
    return a[Math.floor(a.length / 2)];
}

// ---- Ramka (mask) yaratish va maskni rasmdan ajratish (unlink) ----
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
            // maskni rasm bilan bog'lanishini uzish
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

// Smart Object sifatida ramkaga joylashtirish.
// cover = true  -> ramka to'liq to'ladi (ortiqcha qismi ramka tashqarisida qoladi, kesilmaydi, qo'lda surish mumkin)
// cover = false -> rasm to'liq ramka ichiga sig'adi
// Qaytaradi: ramka to'rtburchagi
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
    frame.layer = lyr;   // ramka (mask) keyinroq GURUH ustiga qo'yiladi
    return frame;
}

// Rasm + (ism foni + ism matni) ni bitta GURUHga yig'ib, ramka (mask) ni GURUHga qo'yadi.
// Guruhni siljitsangiz: ramka + rasm + ism birga ko'chadi.
// Guruh ichidagi rasm qatlamini tanlab o'zgartirsangiz: faqat rasm ramka ichida kattalashadi/siljiydi.
function makeFrameGroup(doc, name, layers, frame) {
    try {
        var grp = doc.layerSets.add();
        grp.name = name;
        for (var i = 0; i < layers.length; i++) {
            layers[i].move(grp, ElementPlacement.INSIDE);
        }
        doc.activeLayer = grp;
        addFrameMask(doc, frame.x, frame.y, frame.w, frame.h, false);   // guruh maskasi - bog'langan
    } catch (e) {}
}

// Matn (shrift PIXELDA; maxW ga sig'masa avtomatik kichrayadi)
function addText(doc, txt, x, baselineY, sizePx, boxW, bold, color, maxW) {
    var lyr = doc.artLayers.add();
    lyr.kind = LayerKind.TEXT;
    var ti = lyr.textItem;
    ti.contents = txt;
    ti.size = UnitValue(sizePx * 72 / PPI, "pt");   // piksel -> punkt (300 ppi da 1 pt = 4.17 px)
    try { ti.font = bold ? "Georgia-Bold" : "Georgia"; } catch (e) {}
    var c = new SolidColor();
    c.rgb.red = color[0]; c.rgb.green = color[1]; c.rgb.blue = color[2];
    ti.color = c;
    ti.justification = Justification.CENTER;
    ti.position = [UnitValue(x + boxW / 2, "px"), UnitValue(baselineY, "px")];
    lyr.name = "Matn: " + txt.replace(/\r/g, " / ").substring(0, 24);
    return lyr;
}

// Matn kengligini o'lchash (vaqtinchalik qatlam yaratib, o'lchab, o'chiradi)
function measureWidth(doc, txt, sizePx, bold) {
    var l = doc.artLayers.add();
    l.kind = LayerKind.TEXT;
    var ti = l.textItem;
    ti.contents = txt;
    ti.size = UnitValue(sizePx * 72 / PPI, "pt");
    try { ti.font = bold ? "Georgia-Bold" : "Georgia"; } catch (e) {}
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

function fillRect(doc, x, y, w, h, color, opacity, name) {
    var lyr = doc.artLayers.add();
    lyr.name = name;
    doc.selection.select([[x, y], [x + w, y], [x + w, y + h], [x, y + h]]);
    var c = new SolidColor();
    c.rgb.red = color[0]; c.rgb.green = color[1]; c.rgb.blue = color[2];
    doc.selection.fill(c);
    doc.selection.deselect();
    lyr.opacity = opacity;
    return lyr;
}

function bestGrid(n, gw, gh, gap, photoRatio) {
    var best = null;
    for (var cols = 1; cols <= n; cols++) {
        var rows = Math.ceil(n / cols);
        var cw = (gw - gap * (cols - 1)) / cols;
        var ch = (gh - gap * (rows - 1)) / rows;
        var s = Math.min(cw / photoRatio, ch);
        var area = (s * photoRatio) * s;
        if (best === null || area > best.area) {
            best = { cols: cols, rows: rows, cw: cw, ch: ch, area: area };
        }
    }
    return best;
}

function main() {
    var bigFile = File.openDialog("1) KATTA rasmni tanlang (chap tomon uchun)");
    if (!bigFile) return;

    var folder = Folder.selectDialog("2) Talabalar rasmlari turgan PAPKANI tanlang");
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
    var studentFiles = files.slice(0);   // ramka nisbatini shulardan olamiz
    if (BIG_PHOTO_ALSO_IN_LIST) files.unshift(bigFile);

    if (files.length === 0) {
        alert("Papkada rasm topilmadi!");
        return;
    }

    computeLayout(getRatio(bigFile));

    var doc = app.documents.add(DOC_W, DOC_H, PPI, "Kolaj_" + WIDTH_CM + "x" + HEIGHT_CM, NewDocumentMode.RGB, DocumentFill.WHITE);

    // Fon
    var bg = new SolidColor();
    bg.rgb.red = BG_COLOR[0]; bg.rgb.green = BG_COLOR[1]; bg.rgb.blue = BG_COLOR[2];
    doc.selection.selectAll();
    doc.selection.fill(bg);
    doc.selection.deselect();

    // Xavfsiz chekka chiziqlari (pechatga chiqmaydi)
    if (SHOW_GUIDES) {
        try {
            doc.guides.add(Direction.VERTICAL,   UnitValue(M, "px"));
            doc.guides.add(Direction.VERTICAL,   UnitValue(DOC_W - M, "px"));
            doc.guides.add(Direction.HORIZONTAL, UnitValue(M, "px"));
            doc.guides.add(Direction.HORIZONTAL, UnitValue(DOC_H - M, "px"));
            // bukilish chizig'i va uning xavfli zonasi (faqat bukiladigan variantda)
            if (HALF_G > 0) {
                doc.guides.add(Direction.VERTICAL, UnitValue(CX, "px"));
                doc.guides.add(Direction.VERTICAL, UnitValue(CX - HALF_G, "px"));
                doc.guides.add(Direction.VERTICAL, UnitValue(CX + HALF_G, "px"));
            }
        } catch (eg) {}
    }

    // Katta rasm (kesilmaydi, ramka rasm o'lchamida)
    var rb = placeInFrame(doc, bigFile,
        BIG.x, BIG.y, BIG.w, BIG.h,
        "KATTA RASM", false);
    makeFrameGroup(doc, "KATTA RASM", [rb.layer], rb);

    var gx = GRID.x;
    var gy = GRID.y;
    var gw = GRID.w;
    var gh = GRID.h;
    var gap = Math.round(GAP_CM / 2.54 * PPI);

    // ---- Sarlavha: o'lchamlar balandlikka avtomatik moslanadi ----
    var total = 0;
    for (var q = 0; q < HEADER.length; q++) total += HEADER[q].s * SS * 1.2;
    var f = Math.min(1.12, HEADER_H / total);
    // eng uzun qator ham kenglikka sig'ishi uchun umumiy koeffitsient (nisbatlar saqlanadi)
    for (var z = 0; z < HEADER.length; z++) {
        var wz = measureWidth(doc, HEADER[z].t, HEADER[z].s * SS, HEADER[z].b);
        f = Math.min(f, (gw * 0.92) / wz);
    }
    var cursor = M;   // sarlavha xavfsiz maydonning eng tepasidan boshlanadi
    for (var h = 0; h < HEADER.length; h++) {
        var szPx = HEADER[h].s * SS * f;
        var baseline = cursor + szPx * 0.98;
        addText(doc, HEADER[h].t, gx, Math.round(baseline), szPx, gw,
                HEADER[h].b, [255, 255, 255], gw * 0.96);
        cursor += szPx * 1.2;
    }

    // ---- Kichik rasmlar ----
    var n = files.length;
    var ratios = [];
    var src = studentFiles.length > 0 ? studentFiles : [bigFile];
    for (var m = 0; m < src.length; m++) ratios.push(getRatio(src[m]));
    var ratio = median(ratios);

    var g = bestGrid(n, gw, gh, gap, ratio);

    // Ramka o'lchami: mavjud maydonga sig'adigan ENG KATTA o'lcham (hamma ramka bir xil)
    var fh = Math.floor(Math.min(g.cw / ratio, g.ch));
    var fw = Math.floor(fh * ratio);

    // Rasmlar bloki maydon ichida vertikal markazlanadi (orasi doim bir xil siqiq masofada)
    var blockH = g.rows * fh + (g.rows - 1) * gap;
    var topY = gy + Math.round((gh - blockH) / 2);

    var fontSize = fw * NAME_FONT_RATIO;

    // Hamma ismlar uchun BITTA umumiy o'lcham: eng uzun ism ramkaga sig'adigan qilib
    if (SHOW_NAMES) {
        var maxNameW = 1;
        for (var u = 0; u < n; u++) {
            var tw = measureWidth(doc, nameText(files[u]).txt, fontSize, true);
            if (tw > maxNameW) maxNameW = tw;
        }
        var fitF = (fw * 0.92) / maxNameW;
        if (fitF < 1) fontSize = fontSize * fitF;
    }

    for (var k = 0; k < n; k++) {
        var row = Math.floor(k / g.cols);
        var col = k % g.cols;
        var inRow = (row === g.rows - 1) ? (n - row * g.cols) : g.cols;
        var rowW = inRow * fw + (inRow - 1) * gap;
        var startX = gx + (gw - rowW) / 2;

        var x = Math.round(startX + col * (fw + gap));
        var y = Math.round(topY + row * (fh + gap));

        var r = placeInFrame(doc, files[k], x, y, fw, fh, "Rasm " + (k + 1), FILL_FRAME);
        var grpLayers = [r.layer];

        if (SHOW_NAMES) {
            var nt = nameText(files[k]);
            var txt = nt.txt;
            var lines = nt.lines;
            var bandH = Math.round(fontSize * (lines === 2 ? 2.5 : 1.7));
            if (bandH > r.h) bandH = r.h;
            grpLayers.push(fillRect(doc, r.x, r.y + r.h - bandH, r.w, bandH, [0, 0, 0], 65, "Fon " + (k + 1)));
            grpLayers.push(addText(doc, txt, r.x,
                    Math.round(r.y + r.h - bandH + fontSize * 1.15),
                    fontSize, r.w, true, [255, 255, 255], r.w * 0.94));
        }

        makeFrameGroup(doc, "Talaba " + (k + 1) + " - " + cleanName(files[k]), grpLayers, r);
    }

    // Saqlash
    var savedMsg = "";
    if (SAVE_RESULT) {
        try {
            var psdOpt = new PhotoshopSaveOptions();
            psdOpt.layers = true;
            doc.saveAs(new File(folder.fsName + "/Kolaj_" + WIDTH_CM + "x" + HEIGHT_CM + ".psd"), psdOpt, true);

            var jpgOpt = new JPEGSaveOptions();
            jpgOpt.quality = 12;
            jpgOpt.embedColorProfile = true;
            doc.saveAs(new File(folder.fsName + "/Kolaj_" + WIDTH_CM + "x" + HEIGHT_CM + ".jpg"), jpgOpt, true);
            savedMsg = "\nSaqlandi: Kolaj_" + WIDTH_CM + "x" + HEIGHT_CM + ".psd va .jpg";
        } catch (e) {
            savedMsg = "\nSaqlashda xato bo'ldi, qo'lda saqlang (File -> Save As).";
        }
    }

    alert("Tayyor! Jami " + n + " ta rasm joylashtirildi.\n" +
          "O'lcham: " + WIDTH_CM + " x " + HEIGHT_CM + " sm, " + PPI + " ppi (" + DOC_W + " x " + DOC_H + " px)\n" +
          g.cols + " ustun x " + g.rows + " qator" + savedMsg);
}

main();


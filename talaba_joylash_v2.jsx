#target photoshop
// Talaba rasmlarini shablonga joylash, v2  (bir ishga tushirish = bir qadam)
//
// BOSHLASH:
//   1) Shablonni oching va Layers panelida rasm joyi bo'lgan qatlamni belgilang (masalan "Rectangle 1").
//   2) Skriptni ishga tushiring: papkalarni tanlaysiz, 1-rasm joylanadi.
// KEYIN:
//   3) Rasmni sichqoncha bilan to'g'rilang (Move asbobi, Ctrl+T).
//   4) Skriptni YANA ishga tushiring -> "Tasdiqlash" -> saqlanadi va keyingi rasm keladi.
//   5) Hammasi tugaguncha 3-4 ni takrorlang.

(function () {
    app.preferences.rulerUnits = Units.PIXELS;

    // ---------- Sozlamalar ----------
    var PHOTO_NAME = "TALABA RASMI";
    var SAVE_PSD = true;     // qatlamli PSD saqlansinmi
    var SAVE_JPG = true;     // JPG saqlansinmi
    var H_BIAS = 50;         // boshlang'ich gorizontal joylashuv (50 = markaz)
    var V_BIAS = 30;         // boshlang'ich vertikal joylashuv (0 = tepa; yuz odatda yuqorida)
    var STATE = new File(Folder.temp + "/talaba_joylash_state.txt");

    // ---------- Yordamchilar ----------
    function px(v) { return parseFloat(String(v)); }
    function baseName(f) { return decodeURI(f.name).replace(/\.[^.]+$/, ""); }

    function readState() {
        if (!STATE.exists) return null;
        var o = {};
        STATE.encoding = "UTF-8";
        if (!STATE.open("r")) return null;
        while (!STATE.eof) {
            var line = STATE.readln();
            var p = line.indexOf("=");
            if (p > 0) o[line.substring(0, p)] = line.substring(p + 1);
        }
        STATE.close();
        if (!o.inFolder || !o.outFolder) return null;
        o.idx = parseInt(o.idx, 10); if (isNaN(o.idx)) o.idx = 0;
        return o;
    }
    function writeState(s) {
        STATE.encoding = "UTF-8";
        STATE.open("w");
        STATE.writeln("inFolder=" + s.inFolder);
        STATE.writeln("outFolder=" + s.outFolder);
        STATE.writeln("idx=" + s.idx);
        STATE.close();
    }
    function clearState() { try { if (STATE.exists) STATE.remove(); } catch (e) {} }

    function listFiles(folderPath) {
        var f = new Folder(folderPath);
        if (!f.exists) return [];
        var files = f.getFiles(function (x) {
            return x instanceof File && /\.(jpe?g|png|tiff?|psd|bmp|webp)$/i.test(x.name);
        });
        files.sort(function (a, b) { return a.name.toLowerCase() < b.name.toLowerCase() ? -1 : 1; });
        return files;
    }

    function isGrouped(l) { try { return l.typename == "ArtLayer" && l.grouped; } catch (e) { return false; } }

    function findByName(layers, name) {
        for (var i = 0; i < layers.length; i++) {
            var l = layers[i];
            if (l.name == name) return { layer: l, coll: layers, index: i };
            if (l.typename == "LayerSet") {
                var r = findByName(l.layers, name);
                if (r) return r;
            }
        }
        return null;
    }

    // Hujjatda TALABA RASMI bor bo'lsa: u va uning bazaviy (slot) qatlamini topadi
    function locateFromPhoto(doc) {
        var r = findByName(doc.layers, PHOTO_NAME);
        if (!r) return null;
        var j = r.index + 1;
        while (j < r.coll.length && isGrouped(r.coll[j])) j++;
        if (j >= r.coll.length) return null;
        return { photo: r.layer, base: r.coll[j] };
    }

    // Slot ustida allaqachon clipping qilingan qatlamlar (shablondagi namuna rasm)
    function clippedAbove(doc, base) {
        var orig = base.name, tok = "__SLOT_" + (new Date().getTime());
        var res = [];
        try { base.name = tok; } catch (e) { return res; }
        var r = findByName(doc.layers, tok);
        base.name = orig;
        if (r) { for (var k = r.index - 1; k >= 0 && isGrouped(r.coll[k]); k--) res.push(r.coll[k]); }
        return res;
    }

    // Slot = belgilangan qatlam chegarasi, kanvas bilan kesishgan qismi
    function getSlot(doc, base) {
        var b = base.bounds;
        var l = px(b[0]), t = px(b[1]), r = px(b[2]), bt = px(b[3]);
        var dw = px(doc.width), dh = px(doc.height);
        return { l: Math.max(l, 0), t: Math.max(t, 0), r: Math.min(r, dw), b: Math.min(bt, dh) };
    }

    // ---------- Rasmni joylash ----------
    function placePhoto(doc, base, file) {
        var slot = getSlot(doc, base);
        var pd = app.open(file);
        try { pd.flatten(); } catch (e) {}
        try {
            if (doc.mode == DocumentMode.CMYK && pd.mode != DocumentMode.CMYK) pd.changeMode(ChangeMode.CMYK);
            else if (doc.mode == DocumentMode.RGB && pd.mode != DocumentMode.RGB) pd.changeMode(ChangeMode.RGB);
        } catch (e) {}
        try { pd.bitsPerChannel = doc.bitsPerChannel; } catch (e) {}
        pd.resizeImage(undefined, undefined, doc.resolution, ResampleMethod.NONE);

        var maxSide = Math.max(4000, Math.max(slot.r - slot.l, slot.b - slot.t) * 2);
        var pw = px(pd.width), ph = px(pd.height);
        if (Math.max(pw, ph) > maxSide) {
            var k = maxSide / Math.max(pw, ph);
            pd.resizeImage(UnitValue(Math.round(pw * k), "px"), UnitValue(Math.round(ph * k), "px"), doc.resolution, ResampleMethod.BICUBICSHARPER);
        }

        var p = pd.activeLayer.duplicate(doc, ElementPlacement.PLACEATBEGINNING);
        pd.close(SaveOptions.DONOTSAVECHANGES);

        app.activeDocument = doc;
        doc.activeLayer = p;
        p.name = PHOTO_NAME;
        p.move(base, ElementPlacement.PLACEBEFORE);

        var sw = slot.r - slot.l, sh = slot.b - slot.t;
        var bb = p.bounds;
        var w = px(bb[2]) - px(bb[0]), h = px(bb[3]) - px(bb[1]);
        var pct = Math.max(sw / w, sh / h) * 100;
        p.resize(pct, pct, AnchorPosition.MIDDLECENTER);

        bb = p.bounds;
        var L = px(bb[0]), T = px(bb[1]);
        w = px(bb[2]) - L; h = px(bb[3]) - T;
        var exW = Math.max(0, w - sw), exH = Math.max(0, h - sh);
        p.translate(slot.l - exW * (H_BIAS / 100) - L, slot.t - exH * (V_BIAS / 100) - T);

        p.grouped = true;      // slot qatlamiga clipping mask
        doc.activeLayer = p;
        try { app.currentTool = "moveTool"; } catch (e) {}
        return p;
    }

    function removeLayer(l) { try { l.remove(); } catch (e) {} }

    // ---------- Saqlash ----------
    function saveCopy(doc, outFolder, name) {
        var out = new Folder(outFolder);
        if (!out.exists) out.create();
        if (SAVE_PSD) {
            var psdDir = new Folder(out + "/PSD"); if (!psdDir.exists) psdDir.create();
            var po = new PhotoshopSaveOptions();
            po.layers = true; po.embedColorProfile = true;
            doc.saveAs(new File(psdDir + "/" + name + ".psd"), po, true, Extension.LOWERCASE);
        }
        if (SAVE_JPG) {
            var jpgDir = new Folder(out + "/JPG"); if (!jpgDir.exists) jpgDir.create();
            var jo = new JPEGSaveOptions();
            jo.quality = 12; jo.embedColorProfile = true; jo.formatOptions = FormatOptions.STANDARDBASELINE;
            doc.saveAs(new File(jpgDir + "/" + name + ".jpg"), jo, true, Extension.LOWERCASE);
        }
    }

    // ---------- Dialog ----------
    function review(i, n, name) {
        var res = "stop";
        var w = new Window("dialog", "Tasdiqlash: " + (i + 1) + " / " + n);
        w.orientation = "column";
        w.alignChildren = "fill";
        w.add("statictext", undefined, name);
        w.add("statictext", undefined, "Joylashuv yaxshimi?\nTasdiqlasangiz saqlanadi va keyingi rasm keltiriladi.", { multiline: true });
        var bOk = w.add("button", undefined, "Tasdiqlash  (saqlash > keyingi)", { name: "ok" });
        var bSk = w.add("button", undefined, "O'tkazish (saqlamasdan keyingisi)");
        var bRs = w.add("button", undefined, "Rasmni boshlang'ich joyiga qaytarish");
        var bSt = w.add("button", undefined, "Sessiyani tugatish");
        bOk.onClick = function () { res = "ok"; w.close(); };
        bSk.onClick = function () { res = "skip"; w.close(); };
        bRs.onClick = function () { res = "reset"; w.close(); };
        bSt.onClick = function () { res = "stop"; w.close(); };
        w.onShow = function () { try { w.location = [$.screens[0].right - w.size.width - 30, 80]; } catch (e) {} };
        w.show();
        return res;
    }

    // ---------- Asosiy ----------
    if (app.documents.length == 0) { alert("Avval shablon faylini oching."); return; }
    var doc = app.activeDocument;
    var oldDlg = app.displayDialogs;

    try {
        var state = readState();
        var found = locateFromPhoto(doc);
        var files, idx, base, photo;

        if (state && found) {
            // ---- Sessiya davom etmoqda: ko'rib chiqish ----
            files = listFiles(state.inFolder);
            if (files.length == 0) { alert("Rasmlar papkasi topilmadi:\n" + state.inFolder); clearState(); return; }
            idx = state.idx;
            base = found.base;
            photo = found.photo;
            if (idx >= files.length) { clearState(); alert("Sessiya allaqachon tugagan."); return; }

            var act = review(idx, files.length, decodeURI(files[idx].name));
            app.displayDialogs = DialogModes.NO;

            if (act == "ok") {
                saveCopy(doc, state.outFolder, baseName(files[idx]));
                removeLayer(photo);
                idx++;
            } else if (act == "skip") {
                removeLayer(photo);
                idx++;
            } else if (act == "reset") {
                removeLayer(photo);
                placePhoto(doc, base, files[idx]);
                app.displayDialogs = oldDlg;
                return;
            } else {
                removeLayer(photo);
                clearState();
                app.displayDialogs = oldDlg;
                alert("Sessiya tugatildi.");
                return;
            }

            if (idx >= files.length) {
                clearState();
                app.displayDialogs = oldDlg;
                alert("Hammasi tugadi!\nSaqlangan joy:\n" + state.outFolder);
                return;
            }
            state.idx = idx;
            writeState(state);
            placePhoto(doc, base, files[idx]);

        } else {
            // ---- Yangi sessiya (yoki to'xtab qolganini davom ettirish) ----
            base = doc.activeLayer;
            try { if (base.isBackgroundLayer) { alert("Fon (Background) emas, rasm joyi bo'lgan qatlamni (masalan Rectangle 1) belgilang."); return; } } catch (e) {}

            var resume = false;
            if (state) {
                var fl = listFiles(state.inFolder);
                if (fl.length > 0 && state.idx < fl.length) {
                    resume = confirm("Oldingi sessiya topildi (" + (state.idx + 1) + " / " + fl.length + " - rasm).\n\nHa: davom ettirish\nYo'q: yangi sessiya boshlash");
                }
            }

            if (!resume) {
                if (!confirm("Rasm joyi sifatida «" + base.name + "» qatlami olinadi.\nTo'g'rimi?")) return;
                var inF = Folder.selectDialog("Talabalar rasmlari turgan papkani tanlang");
                if (!inF) return;
                var outF = Folder.selectDialog("Tayyor ishlar SAQLANADIGAN papkani tanlang");
                if (!outF) return;
                state = { inFolder: inF.fsName, outFolder: outF.fsName, idx: 0 };
            }

            files = listFiles(state.inFolder);
            if (files.length == 0) { alert("Bu papkada rasm topilmadi."); return; }
            if (state.idx >= files.length) state.idx = 0;

            app.displayDialogs = DialogModes.NO;

            // Shablonda namuna rasm bo'lsa: yashirish yoki ustidan qo'yish
            var ex = clippedAbove(doc, base);
            if (ex.length > 0 && !resume) {
                if (confirm("Bu joyda allaqachon " + ex.length + " ta rasm qatlami bor.\n\nHa: ularni yashiramiz\nYo'q: yangi rasm ularning ustidan qo'yiladi")) {
                    for (var e = 0; e < ex.length; e++) { try { ex[e].visible = false; } catch (e2) {} }
                }
            }

            writeState(state);
            placePhoto(doc, base, files[state.idx]);

            if (!resume) {
                app.displayDialogs = oldDlg;
                alert("1-rasm joylandi (" + files.length + " ta rasm bor).\n\nSichqoncha bilan to'g'rilang, so'ng skriptni YANA ishga tushiring.");
                return;
            }
        }
    } catch (err) {
        app.displayDialogs = oldDlg;
        alert("Xatolik: " + err + (err.line ? "  (qator " + err.line + ")" : ""));
        return;
    }
    app.displayDialogs = oldDlg;
})();

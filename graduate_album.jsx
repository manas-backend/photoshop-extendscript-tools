#target photoshop
// Graduate Album shabloni - Adobe Photoshop skripti
// Ishlatish: File > Scripts > Browse... > graduate_album.jsx

app.preferences.rulerUnits = Units.PIXELS;
app.preferences.typeUnits = TypeUnits.PIXELS;

var S = 2; // masshtab: dizayn 800x800 asosida, hujjat 1600x1600
var W = 800 * S, H = 800 * S;

var doc = app.documents.add(W, H, 72, "Graduate_Album_2027", NewDocumentMode.RGB, DocumentFill.TRANSPARENT);

// ---------- Ranglar ----------
function rgb(r, g, b) { var c = new SolidColor(); c.rgb.red = r; c.rgb.green = g; c.rgb.blue = b; return c; }
var GOLD = rgb(212, 175, 55);
var GOLD_LIGHT = rgb(240, 208, 120);
var WHITE = rgb(245, 240, 235);
var DARK = rgb(38, 20, 38);       // o'ng panel fon
var MAROON = rgb(122, 22, 52);    // pastki panel
var MAROON_DARK = rgb(92, 14, 38);
var PHOTO_BG = rgb(190, 205, 225);

// ---------- Yordamchi funksiyalar ----------
function newLayer(name) {
    var l = doc.artLayers.add();
    l.name = name;
    return l;
}

function selRect(x1, y1, x2, y2) {
    doc.selection.select([[x1 * S, y1 * S], [x2 * S, y1 * S], [x2 * S, y2 * S], [x1 * S, y2 * S]]);
}

function fillRect(name, x1, y1, x2, y2, color) {
    newLayer(name);
    selRect(x1, y1, x2, y2);
    doc.selection.fill(color);
    doc.selection.deselect();
}

function strokeRect(name, x1, y1, x2, y2, color, width) {
    newLayer(name);
    selRect(x1, y1, x2, y2);
    doc.selection.stroke(color, width * S, StrokeLocation.CENTER);
    doc.selection.deselect();
}

function diamond(cx, cy, r, color) {
    doc.selection.select([[cx * S, (cy - r) * S], [(cx + r) * S, cy * S], [cx * S, (cy + r) * S], [(cx - r) * S, cy * S]]);
    doc.selection.fill(color);
    doc.selection.deselect();
}

// Ikki chetida kichik romb bo'lgan oltin chiziq (ornament)
function ornament(name, cx, cy, halfLen) {
    newLayer(name);
    selRect(cx - halfLen, cy - 0.5, cx - 8, cy + 0.5);
    doc.selection.fill(GOLD);
    selRect(cx + 8, cy - 0.5, cx + halfLen, cy + 0.5);
    doc.selection.fill(GOLD);
    doc.selection.deselect();
    diamond(cx, cy, 4, GOLD);
}

function setFont(item, names) {
    for (var i = 0; i < names.length; i++) {
        try { item.font = names[i]; if (item.font == names[i]) return; } catch (e) {}
    }
}

// Matn qatlami: markazga tekislangan, (x, y) = baseline markazi
function addText(name, str, size, color, fonts, x, y, tracking) {
    var l = doc.artLayers.add();
    l.kind = LayerKind.TEXT;
    l.name = name;
    var t = l.textItem;
    t.contents = str;
    t.size = size * S;
    t.color = color;
    setFont(t, fonts);
    t.justification = Justification.CENTER;
    t.tracking = tracking || 0;
    t.position = [x * S, y * S];
    return l;
}

// ---------- Shrift ro'yxatlari (o'rnatilganiga qarab tanlanadi) ----------
var SERIF = ["Cinzel-Regular", "TimesNewRomanPSMT", "Georgia"];
var SERIF_BOLD = ["Cinzel-Bold", "TimesNewRomanPS-BoldMT", "Georgia-Bold"];
var SERIF_ITALIC = ["PlayfairDisplay-BoldItalic", "PlayfairDisplay-Italic", "Lora-BoldItalic", "Georgia-BoldItalic", "TimesNewRomanPS-BoldItalicMT"];
var SERIF_ITALIC_LIGHT = ["Lora-Italic", "Georgia-Italic", "TimesNewRomanPS-ItalicMT"];

// ---------- 1. Fon ----------
fillRect("Fon", 0, 0, 800, 800, DARK);

// ---------- 2. Foto joyi ----------
fillRect("FOTO (shu qatlamga rasm joylang)", 12, 5, 528, 606, PHOTO_BG);

// ---------- 3. Pastki qizil panel ----------
fillRect("Pastki panel", 12, 607, 788, 775, MAROON);
fillRect("Pastki panel - tepa soya", 12, 607, 788, 640, MAROON_DARK);
fillRect("Pastki panel - tepa chiziq", 12, 606, 788, 608, GOLD);

// ---------- 4. Ramkalar ----------
strokeRect("Ramka - foto tashqi", 28, 20, 512, 760, GOLD, 1);
strokeRect("Ramka - o'ng tashqi", 548, 25, 766, 758, GOLD, 1);
strokeRect("Ramka - o'ng ichki", 556, 34, 758, 750, GOLD, 2);
strokeRect("Ramka - umumiy", 12, 5, 788, 775, GOLD, 1);

// Burchak rombchalari
newLayer("Burchak rombchalar");
var corners = [[548, 25], [766, 25], [548, 758], [766, 758]];
for (var i = 0; i < corners.length; i++) diamond(corners[i][0], corners[i][1], 5, GOLD_LIGHT);

// ---------- 5. Logo uchun joy ----------
var logo = newLayer("LOGO (shu yerga logotip joylang)");
doc.selection.select([[600 * S, 55 * S], [718 * S, 55 * S], [718 * S, 185 * S], [600 * S, 185 * S]]);
doc.selection.fill(rgb(150, 40, 60));
doc.selection.deselect();
logo.opacity = 40;

// ---------- 6. O'ng panel ornamentlari ----------
ornament("Ornament 1", 658, 198, 36);
ornament("Ornament 2", 658, 306, 36);
ornament("Ornament 3", 658, 718, 36);
ornament("Ornament 4 (pastki)", 270, 722, 70);

// ---------- 7. Matnlar ----------
addText("TMC INSTITUTE", "TMC INSTITUTE", 18, GOLD, SERIF, 658, 245, 120);
addText("OF TASHKENT", "OF TASHKENT", 18, GOLD, SERIF, 658, 278, 120);

addText("Yo'nalish", "Pedagogika psixologiya\ryo\u2019nalishi", 15, WHITE, SERIF_ITALIC_LIGHT, 658, 350, 0);
doc.activeLayer.textItem.leading = 24 * S;

addText("PPS 22-28", "PPS 22-28", 23, GOLD, SERIF_BOLD, 658, 426, 80);
addText("GURUH TALABALARI", "GURUH TALABALARI", 11, WHITE, SERIF, 658, 454, 80);

addText("CLASS OF", "CLASS OF", 12, WHITE, SERIF, 658, 512, 200);
addText("2027", "2027", 54, GOLD_LIGHT, SERIF_BOLD, 658, 570, 20);

addText("Graduate", "Graduate", 64, GOLD_LIGHT, SERIF_ITALIC, 270, 680, 0);
addText("ALBUM 2022-2027", "ALBUM  \u00B7  2022\u20142027", 12, WHITE, SERIF, 270, 706, 250);

addText("GRADUATION", "GRADUATION", 20, WHITE, SERIF, 658, 666, 100);
addText("ALBUM (kichik)", "ALBUM", 10, GOLD, SERIF, 658, 692, 250);

// Rasm qatlamini fonning ustida, matnlardan pastda qoldiramiz
doc.selection.deselect();
alert("Tayyor! 'FOTO' va 'LOGO' qatlamlariga o'z rasmingiz va logotipni joylashtiring.");

/* Zemannim — motore di calcolo.
   Tutto il codice è originale; nessuna dipendenza esterna.
   Calendario ebraico: algoritmi aritmetici standard (Reingold–Dershowitz, "Calendrical Calculations").
   Sole: algoritmo NOAA (Meeus), alba/tramonto a livello del mare, zenit 90°50'. */
(function (root) {
'use strict';

// ---------- Utilità sulle date (RD = Rata Die, 1 = lunedì 1 gennaio dell'anno 1) ----------
const floor = Math.floor;
function mod(a, b) { return a - b * floor(a / b); }
function gregLeap(y) { return y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0); }
function rdFromGreg(y, m, d) {
  return 365 * (y - 1) + floor((y - 1) / 4) - floor((y - 1) / 100) + floor((y - 1) / 400)
    + floor((367 * m - 362) / 12) + (m <= 2 ? 0 : (gregLeap(y) ? -1 : -2)) + d;
}
function gregFromRd(rd) {
  const d0 = rd - 1, n400 = floor(d0 / 146097), d1 = mod(d0, 146097);
  const n100 = floor(d1 / 36524), d2 = mod(d1, 36524);
  const n4 = floor(d2 / 1461), d3 = mod(d2, 1461), n1 = floor(d3 / 365);
  let y = 400 * n400 + 100 * n100 + 4 * n4 + n1;
  if (!(n100 === 4 || n1 === 4)) y += 1;
  const prior = rd - rdFromGreg(y, 1, 1);
  const corr = rd < rdFromGreg(y, 3, 1) ? 0 : (gregLeap(y) ? 1 : 2);
  const m = floor((12 * (prior + corr) + 373) / 367);
  return { y, m, d: rd - rdFromGreg(y, m, 1) + 1 };
}
function weekday(rd) { return mod(rd, 7); } // 0 = domenica … 6 = sabato

// ---------- Calendario ebraico (MT, Hilḵoṯ Qiddush ha-Ḥòḏesh 6–8: calendario fisso) ----------
const EPOCH = -1373427; // RD di 1 Tishrì dell'anno 1
// mesi: 1 Nisan … 6 Elul, 7 Tishrì … 12 Aḏar (Aḏar I negli anni embolismici), 13 Aḏar II
function hLeap(y) { return mod(7 * y + 1, 19) < 7; }
function lastMonth(y) { return hLeap(y) ? 13 : 12; }
function elapsedDays(y) {
  const months = floor((235 * y - 234) / 19);
  const parts = 12084 + 13753 * months;
  const day = 29 * months + floor(parts / 25920);
  return mod(3 * (day + 1), 7) < 3 ? day + 1 : day;
}
function yearCorr(y) {
  const a = elapsedDays(y - 1), b = elapsedDays(y), c = elapsedDays(y + 1);
  if (c - b === 356) return 2;
  if (b - a === 382) return 1;
  return 0;
}
function newYear(y) { return EPOCH + elapsedDays(y) + yearCorr(y); }
function daysInYear(y) { return newYear(y + 1) - newYear(y); }
function monthLen(m, y) {
  const n = daysInYear(y);
  if ([2, 4, 6, 10, 13].includes(m)) return 29;
  if (m === 12 && !hLeap(y)) return 29;
  if (m === 8 && mod(n, 10) !== 5) return 29;
  if (m === 9 && mod(n, 10) === 3) return 29;
  return 30;
}
function rdFromHeb(y, m, d) {
  let rd = newYear(y) + d - 1;
  if (m < 7) {
    for (let k = 7; k <= lastMonth(y); k++) rd += monthLen(k, y);
    for (let k = 1; k < m; k++) rd += monthLen(k, y);
  } else {
    for (let k = 7; k < m; k++) rd += monthLen(k, y);
  }
  return rd;
}
function hebFromRd(rd) {
  const approx = floor((rd - EPOCH) / (35975351 / 98496)) + 1;
  let y = approx - 1;
  while (newYear(y + 1) <= rd) y++;
  const start = rd < rdFromHeb(y, 1, 1) ? 7 : 1;
  let m = start;
  while (rd > rdFromHeb(y, m, monthLen(m, y))) m = (m === lastMonth(y)) ? 1 : m + 1;
  return { y, m, d: rd - rdFromHeb(y, m, 1) + 1 };
}
const MONTHS_HE = { 1: 'ניסן', 2: 'איר', 3: 'סיון', 4: 'תמוז', 5: 'אב', 6: 'אלול', 7: 'תשרי', 8: 'מרחשון', 9: 'כסלו', 10: 'טבת', 11: 'שבט', 12: 'אדר', 13: 'אדר שני' };
const MONTHS_IT = { 1: 'Nisan', 2: 'Iyyar', 3: 'Siwan', 4: 'Tammuz', 5: 'Aḇ', 6: 'Elul', 7: 'Tishrì', 8: 'Marḥeshwan', 9: 'Kislew', 10: 'Ṭeḇeṯ', 11: 'Sheḇaṭ', 12: 'Aḏar', 13: 'Aḏar II' };
// Romanizzazione: in italiano le parole tronche e piane hanno l'accento (à, è = seḡol, é = ṣeré, ì, ò, ù);
// in inglese e francese le stesse forme senza accento (Minḥà → Minḥa)
const sciRoman = s => s.replace(/[àèéìòùÀÈÉÌÒÙ]/g, c => ({ 'à': 'a', 'è': 'e', 'é': 'e', 'ì': 'i', 'ò': 'o', 'ù': 'u', 'À': 'A', 'È': 'E', 'É': 'E', 'Ì': 'I', 'Ò': 'O', 'Ù': 'U' }[c]));
function monthName(m, y, lang) {
  if (m === 12 && hLeap(y)) return lang === 'he' ? 'אדר ראשון' : 'Aḏar I';
  if (lang === 'he') return MONTHS_HE[m];
  return lang === 'it' ? MONTHS_IT[m] : sciRoman(MONTHS_IT[m]); // Tishrì / Tishri
}
function hebNumeral(n) {
  const ones = ['', 'א', 'ב', 'ג', 'ד', 'ה', 'ו', 'ז', 'ח', 'ט'];
  const tens = ['', 'י', 'כ', 'ל', 'מ', 'נ', 'ס', 'ע', 'פ', 'צ'];
  const hund = ['', 'ק', 'ר', 'ש', 'ת', 'תק', 'תר', 'תש', 'תת', 'תתק'];
  n = n % 1000;
  let s = hund[floor(n / 100)];
  let r = n % 100;
  if (r === 15) s += 'טו'; else if (r === 16) s += 'טז'; else s += tens[floor(r / 10)] + ones[r % 10];
  return s.length > 1 ? s.slice(0, -1) + '״' + s.slice(-1) : s + '׳';
}

// ---------- Giorni nazionali israeliani (non del MT; solo segnalati) ----------
// Yom ha-ʿAṣmaʾuṯ il 5 Iyyar: se cade di venerdì o sabato si anticipa a giovedì; dal 5764 (2004), se cade di lunedì si rinvia
// a martedì. Yom ha-Zikkaron il giorno prima. Yom Yerushalàyim il 28 Iyyar, dal 5728 (1968). Regole della legge israeliana.
function nationalDay(y, m, d) {
  if (m !== 2) return null;
  if (y >= 5728 && d === 28) return { key: 'yerushalayim', it: 'Yom Yerushalàyim', he: 'יום ירושלים' };
  if (y < 5708) return null;
  const pdow = weekday(rdFromHeb(y, 1, 15)); // giorno della settimana di Pèsaḥ (0 = domenica)
  const zik = pdow === 0 ? 2 : pdow === 6 ? 3 : (y >= 5764 && pdow === 2) ? 5 : 4;
  if (d === zik) return { key: 'zikkaron', it: 'Yom ha-Zikkaron', he: 'יום הזכרון' };
  if (d === zik + 1) return { key: 'atsmauth', it: 'Yom ha-ʿAṣmaʾuṯ', he: 'יום העצמאות' };
  return null;
}

// ---------- Digiuni (MT Taʿaniyyoṯ 5:2–5; letture: Tefillà 13:18) ----------
// m = 12 vale «il mese di Purim» (Aḏar II negli anni embolismici); ifShabbath = spostamento in giorni se cade di sabato
const FASTS = [
  { key: 'gedalya', m: 7, d: 3, ifShabbath: 1, he: 'צום גדליה', it: 'Digiuno di Geḏalyà', en: 'Fast of Geḏalya', fr: 'Jeûne de Geḏalya' },
  { key: 'tevet10', m: 10, d: 10, ifShabbath: 1, he: 'עשרה בטבת', it: 'Digiuno del 10 di Ṭeḇeṯ', en: 'Fast of 10 Ṭeḇeṯ', fr: 'Jeûne du 10 Ṭeḇeṯ' },
  { key: 'esther', m: 12, d: 13, ifShabbath: -2, he: 'תענית אסתר', it: 'Digiuno di Ester', en: 'Fast of Esther', fr: 'Jeûne d’Esther' },
  { key: 'tammuz17', m: 4, d: 17, ifShabbath: 1, he: 'שבעה עשר בתמוז', it: 'Digiuno del 17 di Tammuz', en: 'Fast of 17 Tammuz', fr: 'Jeûne du 17 Tammuz' },
  { key: 'av9', m: 5, d: 9, ifShabbath: 1, he: 'תשעה באב', it: 'Tishʿà be-Aḇ', en: 'Tishʿa be-Aḇ', fr: 'Tishʿa be-Aḇ' }
];
const MOVED = {
  post: { it: ' (rinviato a domenica)', he: ' (נדחה ליום ראשון)', en: ' (postponed to Sunday)', fr: ' (reporté au dimanche)' },
  pre: { it: ' (anticipato a giovedì)', he: ' (מקדם ליום חמישי)', en: ' (brought forward to Thursday)', fr: ' (avancé au jeudi)' }
};
// Lettura della Torà nei digiuni: «ויחל משה» a Shaḥriṯ e a Minḥà; il 9 di Aḇ a Shaḥriṯ «כי תוליד בנים»
// 17 Tammuz: rito italiano come nel Maḥazor di Bologna 1540–41, di seguito senza saltare, «לפי שבי"ז בתמוז נשתברו הלוחות»;
// nel ms. BnF hébr. 599 (1265) è uso di alcuni luoghi. Il MT (Tefillà 13:18) salta a «פסל לך», come negli altri digiuni.
function fastReading(key) {
  if (key === 'av9') return { shahrith: 'כי תוליד בנים', minha: 'ויחל משה' };
  if (key === 'tammuz17') { const r = 'ויחל משה · ויפן וירד · פסל לך'; return { shahrith: r, minha: r, italian: true }; }
  return { shahrith: 'ויחל משה', minha: 'ויחל משה' };
}

// ---------- Sabati con nome: le quattro parashiyyoṯ (MT Tefillà 13:20–21) e Shabbaṯ ha-Gaḏol ----------
// Sheqalim: il sabato di Rosh Ḥòḏesh Aḏar o quello prima; Zaḵor: il sabato della settimana in cui cade Purim (il 14);
// Ha-ḥòḏesh: il sabato della settimana di Rosh Ḥòḏesh Nisan; Parà: il sabato prima di Ha-ḥòḏesh.
// Negli anni embolismici si conta da Aḏar II: 13:21 ammette fra Sheqalim e Zaḵor al massimo un sabato di intervallo.
// Shabbaṯ ha-Gaḏol, il sabato prima di Pèsaḥ: scelta dell'utente (2026-11-03), non trovato nel MT.
const SPECIAL = {
  sheqalim: ['Shabbaṯ Sheqalim', 'שבת שקלים'], zakhor: ['Shabbaṯ Zaḵor', 'שבת זכור'], para: ['Shabbaṯ Parà', 'שבת פרה'],
  hahodesh: ['Shabbaṯ ha-Ḥòḏesh', 'שבת החדש'], haggadol: ['Shabbaṯ ha-Gaḏol', 'שבת הגדול']
};
function specialParasha(sat) { // sat = rd di un sabato
  const { y } = hebFromRd(sat);
  const am = hLeap(y) ? 13 : 12;
  const hahodesh = prevSatOnOrBefore(rdFromHeb(y, 1, 1));
  if (sat === prevSatOnOrBefore(rdFromHeb(y, am, 1))) return 'sheqalim';
  if (sat === prevSatOnOrBefore(rdFromHeb(y, am, 14))) return 'zakhor';
  if (sat === hahodesh - 7) return 'para';
  if (sat === hahodesh) return 'hahodesh';
  if (sat === prevSatOnOrBefore(rdFromHeb(y, 1, 14))) return 'haggadol';
  return null;
}

// ---------- Feste (dipendono da Israele / diaspora) ----------
// Restituisce informazioni sul giorno ebraico (il giorno che inizia la sera precedente).
function dayInfo(rd, opt) {
  const { y, m, d } = hebFromRd(rd);
  const il = !!opt.israel;
  const purimDay = opt.walled ? 15 : 14;
  const adarPurim = hLeap(y) ? 13 : 12;
  const info = { y, m, d, names: [], yomTov: false, holMoed: false, roshHodesh: false, hanukka: false, purim: false, yomKippur: false, roshHashana: false, musaf: false };
  const add = (it, he, en = sciRoman(it), fr = en) => info.names.push({ it, he, en, fr });
  if (m === 7 && (d === 1 || d === 2)) { info.yomTov = info.roshHashana = true; add('Rosh ha-Shanà', 'ראש השנה'); }
  if (m === 7 && d === 10) { info.yomKippur = true; add('Yom ha-Kippurim', 'יום הכפורים'); }
  if (m === 7 && (d === 15 || (!il && d === 16))) { info.yomTov = true; add('Sukkoṯ', 'סכות'); }
  if (m === 7 && d > (il ? 15 : 16) && d <= 21) { info.holMoed = true; add('Ḥol ha-moʿeḏ Sukkoṯ', 'חול המועד סכות'); }
  if (m === 7 && d === 22) { info.yomTov = true; add('Sheminì ʿAṣèreṯ', 'שמיני עצרת'); }
  if (m === 7 && d === 23 && !il) { info.yomTov = true; add('Sheminì ʿAṣèreṯ (secondo giorno)', 'שמיני עצרת (יום שני)', 'Shemini ʿAṣereṯ (second day)', 'Shemini ʿAṣereṯ (deuxième jour)'); }
  if (m === 1 && (d === 15 || (!il && d === 16))) { info.yomTov = true; add('Pèsaḥ', 'פסח'); }
  if (m === 1 && d > (il ? 15 : 16) && d <= 20) { info.holMoed = true; add('Ḥol ha-moʿeḏ Pèsaḥ', 'חול המועד פסח'); }
  if (m === 1 && (d === 21 || (!il && d === 22))) { info.yomTov = true; d === 21 ? add('Pèsaḥ, settimo giorno', 'שביעי של פסח', 'Pesaḥ, seventh day', 'Pesaḥ, septième jour')
    : add('Pèsaḥ, ottavo giorno', 'אחרון של פסח', 'Pesaḥ, eighth day', 'Pesaḥ, huitième jour'); }
  if (m === 3 && (d === 6 || (!il && d === 7))) { info.yomTov = true; add('Shaḇuʿoṯ', 'שבעות'); }
  if ((d === 1 && m !== 7) || d === 30) { info.roshHodesh = true; add('Rosh Ḥòḏesh', 'ראש חדש'); }
  const hanStart = rdFromHeb(y, 9, 25);
  const hy = (m >= 7) ? y : y - 1; // Ḥanukkà cade in Kislew/Ṭeḇeṯ dell'anno che inizia a Tishrì
  const hs = rdFromHeb(hy, 9, 25);
  if (rd >= hs && rd < hs + 8) {
    const n = rd - hs + 1;
    info.hanukka = true; add('Ḥanukkà, ' + n + '° giorno', 'חנכה, יום ' + hebNumeral(n), 'Ḥanukka, day ' + n, 'Ḥanukka, ' + (n === 1 ? '1er' : n + 'e') + ' jour');
  }
  if (m === adarPurim && d === purimDay) { info.purim = true; add('Purim', 'פורים'); }
  // Giorni nazionali israeliani: solo segnalati, senza effetti su preghiere e orari (scelta del curatore, 2026-11-09)
  const nat = nationalDay(y, m, d);
  if (nat) { info.national = nat.key; add(nat.it, nat.he); }
  // Digiuni (MT Taʿaniyyoṯ 5:2–5). Dei quattro, quello che cade di sabato si rinvia a domenica;
  // il digiuno di Ester (13 Aḏar, «ונהגו») si anticipa a giovedì 11. Negli anni embolismici in Aḏar II, come Purim (Meḡillà 1:12).
  for (const f of FASTS) {
    const fm = f.m === 12 ? adarPurim : f.m;
    let frd = rdFromHeb(y, fm, f.d), moved = null;
    if (weekday(frd) === 6) { frd += f.ifShabbath; moved = f.ifShabbath > 0 ? 'post' : 'pre'; }
    if (frd !== rd) continue;
    info.fast = { key: f.key, moved };
    const sfx = MOVED[moved] || { it: '', he: '', en: '', fr: '' };
    info.names.push({ it: f.it + sfx.it, he: f.he + sfx.he, en: f.en + sfx.en, fr: f.fr + sfx.fr });
  }
  info.shabbath = weekday(rd) === 6;
  info.musaf = info.shabbath || info.yomTov || info.holMoed || info.roshHodesh || info.yomKippur;
  return info;
}
// ʿAmiḏà feriale di diciannove benedizioni (Tefillà 2:1–2), con Birkaṯ ha-shanim; di sabato, nelle feste e a Kippur se ne dicono sette (2:5, 2:9)
function weekdayAmida(i) { return !i.shabbath && !i.yomTov && !i.yomKippur; }

// ---------- Parashiyyoṯ (lettura annuale; MT Tefillà 13:1) ----------
const PARASHIYYOTH = [
  ['Bereshiṯ', 'בראשית'], ['Noaḥ', 'נח'], ['Leḵ leḵà', 'לך־לך'], ['Wayyerà', 'וירא'], ['Ḥayyé Sarà', 'חיי שרה'],
  ['Toleḏoṯ', 'תולדת'], ['Wayyeṣé', 'ויצא'], ['Wayyishlaḥ', 'וישלח'], ['Wayyésheḇ', 'וישב'], ['Miqqeṣ', 'מקץ'],
  ['Wayyiggash', 'ויגש'], ['Wayḥì', 'ויחי'], ['Shemoṯ', 'שמות'], ['Waʾerà', 'וארא'], ['Bo', 'בא'],
  ['Beshallaḥ', 'בשלח'], ['Yiṯrò', 'יתרו'], ['Mishpaṭim', 'משפטים'], ['Terumà', 'תרומה'], ['Teṣawwè', 'תצוה'],
  ['Ki ṯissà', 'כי תשא'], ['Wayyaqhel', 'ויקהל'], ['Pequḏé', 'פקודי'], ['Wayyiqrà', 'ויקרא'], ['Ṣaw', 'צו'],
  ['Sheminì', 'שמיני'], ['Tazriaʿ', 'תזריע'], ['Meṣoraʿ', 'מצרע'], ['Aḥaré moṯ', 'אחרי מות'], ['Qeḏoshim', 'קדשים'],
  ['Emor', 'אמר'], ['Behar', 'בהר'], ['Beḥuqqoṯay', 'בחקתי'], ['Bemiḏbar', 'במדבר'], ['Nasò', 'נשא'],
  ['Behaʿaloṯeḵà', 'בהעלתך'], ['Shelaḥ leḵà', 'שלח־לך'], ['Qòraḥ', 'קרח'], ['Ḥuqqaṯ', 'חקת'], ['Balaq', 'בלק'],
  ['Pineḥas', 'פינחס'], ['Maṭṭoṯ', 'מטות'], ['Masʿé', 'מסעי'], ['Deḇarim', 'דברים'], ['Waʾeṯḥannan', 'ואתחנן'],
  ['ʿÉqeḇ', 'עקב'], ['Reʾé', 'ראה'], ['Shofeṭim', 'שפטים'], ['Ki ṯeṣé', 'כי־תצא'], ['Ki ṯaḇò', 'כי־תבוא'],
  ['Niṣṣaḇim', 'נצבים'], ['Wayyéleḵ', 'וילך'], ['Haʾazinu', 'האזינו'], ['We-zoṯ ha-beraḵà', 'וזאת הברכה']
];
// Nomi ebraici come nel testo della Torà (grafia e maqqef; senza l’articolo del versetto: מצרע, משפטים).
// Accento in italiano solo dove la tonica non è quella attesa: tronche in vocale, piane in consonante (accenti masoretici);
// niente accento su Haʾazinu (piana in vocale), Bo e Noaḥ. ʾAlef consonantico scritto, tranne a inizio di parola.

function isFestivalShabbath(rd, il) {
  const i = dayInfo(rd, { israel: il });
  return i.yomTov || i.holMoed || i.yomKippur;
}
function nextSat(rd) { return rd + mod(6 - weekday(rd), 7); }
function prevSatOnOrBefore(rd) { return rd - mod(weekday(rd) - 6, 7); }
function slots(fromRd, toRd, il) { // sabati non festivi, inclusi gli estremi
  const out = [];
  for (let s = nextSat(fromRd); s <= toRd; s += 7) if (!isFestivalShabbath(s, il)) out.push(s);
  return out;
}
const sedraCache = new Map();
// Ciclo che inizia con Bereshiṯ dopo Simḥaṯ Torà dell'anno y (Tishrì y … Elul y).
// Si legge una parashà per sabato non festivo; si uniscono due parashiyyoṯ (solo le coppie consuete)
// il più tardi possibile (in Israele, tra Pèsaḥ e Shaḇuʿoṯ, il prima possibile), quando altrimenti non si arriverebbe in tempo ai punti fissi:
// Ṣaw (anno semplice) / Meṣoraʿ (anno embolismico) prima di Pèsaḥ; Bemiḏbar prima di Shaḇuʿoṯ;
// Deḇarim nel sabato prima del 9 di Aḇ; Niṣṣaḇim nel sabato prima di Rosh ha-Shanà.
const PAIRS = [21, 26, 28, 31, 38, 41];
function sedraCycle(y, il) {
  const key = y + (il ? 'i' : 'd');
  if (sedraCache.has(key)) return sedraCache.get(key);
  const start = rdFromHeb(y, 7, il ? 23 : 24);
  const pesah = rdFromHeb(y, 1, 15), shavuot = rdFromHeb(y, 3, 6);
  const av9 = rdFromHeb(y, 5, 9), rh = rdFromHeb(y + 1, 7, 1), sukkot = rdFromHeb(y + 1, 7, 15);
  const leap = hLeap(y);
  const s = slots(start, rh - 1, il);
  const post = slots(rh, sukkot - 1, il);
  const lastBefore = lim => { let j = -1; s.forEach((x, i) => { if (x < lim) j = i; }); return j; };
  const deadlines = [
    { slot: lastBefore(pesah), target: leap ? 27 : 24 },
    { slot: lastBefore(shavuot), target: 33, early: il },
    { slot: lastBefore(av9 + 1), target: 43 },
    { slot: s.length - 1, target: 50 }
  ];
  const map = new Map();
  let k = 0;
  for (let i = 0; i < s.length && k <= 50; i++) {
    let combine = false;
    if (PAIRS.includes(k)) {
      for (const D of deadlines) {
        if (D.slot < i || k + 1 > D.target) continue;
        const excess = (D.target - k + 1) - (D.slot - i + 1);
        const later = PAIRS.filter(c => c > k && c + 1 <= D.target).length;
        if (excess > (D.early && k > deadlines[0].target ? 0 : later)) { combine = true; break; }
      }
    }
    if (combine) { map.set(s[i], [k, k + 1]); k += 2; } else { map.set(s[i], [k]); k += 1; }
  }
  // dopo Rosh ha-Shanà: Wayyéleḵ e Haʾazinu, oppure solo Haʾazinu (Niṣṣaḇim–Wayyéleḵ uniti)
  const lastSat = s[s.length - 1];
  if (post.length >= 2) { map.set(post[0], [51]); map.set(post[1], [52]); }
  else if (post.length === 1) { map.set(lastSat, [50, 51]); map.set(post[0], [52]); }
  sedraCache.set(key, map);
  return map;
}
function parashaFor(rd, il) { // rd di un sabato
  const { y, m } = hebFromRd(rd);
  for (const yy of [y, y - 1]) {
    const mp = sedraCycle(yy, il);
    if (mp.has(rd)) return mp.get(rd);
  }
  return null;
}
// Settimane in cui Israele e diaspora leggono parashiyyoṯ diverse: nella diaspora il secondo
// giorno di festa (Pèsaḥ 22 Nisan, Shaḇuʿoṯ 7 Siwan) cade di sabato; Israele va avanti di una
// parashà finché la diaspora non ne unisce due. Dato di calendario, non una norma.
// Restituisce { start, end, fest: 'pesah' | 'shavuoth' } (start = sabato di festa nella diaspora,
// end = sabato in cui la diaspora unisce due parashiyyoṯ) oppure null.
function readingSplit(sat) {
  const differ = rd => JSON.stringify(parashaFor(rd, true)) !== JSON.stringify(parashaFor(rd, false));
  if (!differ(sat)) return null;
  let start = sat, end = sat;
  while (differ(start - 7)) start -= 7;
  while (differ(end + 7)) end += 7;
  const { m } = hebFromRd(start);
  return { start, end, fest: m === 1 ? 'pesah' : 'shavuoth' };
}

// ---------- Sole (NOAA) ----------
const RAD = Math.PI / 180;
function sunEvent(rd, lat, lon, rising, zenith) {
  // restituisce minuti UTC dalla mezzanotte UTC del giorno civile rd (iterazione su JD)
  const jd0 = rd + 1721424.5; // JD alla mezzanotte UTC
  let t = rising ? 360 : 1080; // stima in minuti UTC
  for (let i = 0; i < 3; i++) {
    const jd = jd0 + t / 1440;
    const T = (jd - 2451545) / 36525;
    const L0 = mod(280.46646 + T * (36000.76983 + 0.0003032 * T), 360);
    const M = 357.52911 + T * (35999.05029 - 0.0001537 * T);
    const e = 0.016708634 - T * (0.000042037 + 0.0000001267 * T);
    const C = Math.sin(M * RAD) * (1.914602 - T * (0.004817 + 0.000014 * T)) + Math.sin(2 * M * RAD) * (0.019993 - 0.000101 * T) + Math.sin(3 * M * RAD) * 0.000289;
    const omega = 125.04 - 1934.136 * T;
    const lambda = L0 + C - 0.00569 - 0.00478 * Math.sin(omega * RAD);
    const eps0 = 23 + (26 + (21.448 - T * (46.815 + T * (0.00059 - T * 0.001813))) / 60) / 60;
    const eps = eps0 + 0.00256 * Math.cos(omega * RAD);
    const decl = Math.asin(Math.sin(eps * RAD) * Math.sin(lambda * RAD)) / RAD;
    const yv = Math.tan(eps / 2 * RAD) ** 2;
    const eqt = 4 / RAD * (yv * Math.sin(2 * L0 * RAD) - 2 * e * Math.sin(M * RAD) + 4 * e * yv * Math.sin(M * RAD) * Math.cos(2 * L0 * RAD) - 0.5 * yv * yv * Math.sin(4 * L0 * RAD) - 1.25 * e * e * Math.sin(2 * M * RAD));
    if (zenith === null) { t = 720 - 4 * lon - eqt; continue; } // transito
    const cosH = (Math.cos(zenith * RAD) / (Math.cos(lat * RAD) * Math.cos(decl * RAD))) - Math.tan(lat * RAD) * Math.tan(decl * RAD);
    if (cosH > 1 || cosH < -1) return null;
    const H = Math.acos(cosH) / RAD;
    t = 720 - 4 * (lon + (rising ? H : -H)) - eqt;
  }
  return t;
}
function toDate(rd, minutesUtc) {
  const g = gregFromRd(rd);
  return new Date(Date.UTC(g.y, g.m - 1, g.d, 0, 0, 0) + minutesUtc * 60000);
}
function sunrise(rd, lat, lon) { const t = sunEvent(rd, lat, lon, true, 90.833); return t === null ? null : toDate(rd, t); }
function sunset(rd, lat, lon) { const t = sunEvent(rd, lat, lon, false, 90.833); return t === null ? null : toDate(rd, t); }

// ---------- Tequfà di Tishrì (MT Qiddush ha-Ḥòḏesh 9 e 10) ----------
const PART = 1 / 25920; // un ḥèleq in giorni
function moladNisanRd(y) { // molad di Nisan dell'anno y, in giorni RD (ora di Gerusalemme, da mezzanotte)
  const months = floor((235 * y - 234) / 19) + (hLeap(y) ? 7 : 6);
  return EPOCH - 876 / 25920 + months * (29 + 13753 / 25920);
}
function tequfaTishri(y, method) { // tequfà di Tishrì che segue il Nisan dell'anno y
  // cap. 9: anno di 365¼ giorni; tequfà di Nisan dell'anno 1 = 7g 9h 642p prima del molad di Nisan (9:3)
  // cap. 10: anno di 365g 5h 997p 48r; tequfà di Nisan dell'anno 1 = 9h 642p prima del molad di Nisan (10:2 [3])
  const yearLen = method === 10 ? 365 + 5 / 24 + 997 * PART + 48 / 76 * PART : 365.25;
  const off = method === 10 ? 9 / 24 + 642 * PART : 7 + 9 / 24 + 642 * PART;
  const t1 = moladNisanRd(1) - off;
  return t1 + (y - 1) * yearLen + yearLen / 2; // valore RD frazionario (ora media di Gerusalemme)
}
// Primo giorno (RD civile) in cui si chiede la pioggia nella diaspora: 60° giorno contando il giorno della tequfà come 1°.
function sheelaStartDiaspora(hy, method) { // hy = anno che inizia a Tishrì
  return floor(tequfaTishri(hy - 1, method)) + 59;
}

// Giorno dell'ʿÒmer (1–49) del giorno ebraico rd, oppure null
function omerDay(rd) {
  const { y, m } = hebFromRd(rd);
  if (m < 1 || m > 3) return null;
  const n = rd - rdFromHeb(y, 1, 16) + 1;
  return n >= 1 && n <= 49 ? n : null;
}

// ---------- Calcolo della giornata ----------
function computeDay(rd, opt) {
  const { lat, lon } = opt;
  const sr = sunrise(rd, lat, lon), ss = sunset(rd, lat, lon);
  const srNext = sunrise(rd + 1, lat, lon), ssPrev = sunset(rd - 1, lat, lon);
  const info = dayInfo(rd, opt);
  const res = { rd, greg: gregFromRd(rd), heb: hebFromRd(rd), info, times: [], polar: !(sr && ss) };
  if (res.polar) return res;
  const dayMs = ss - sr, hour = dayMs / 12;
  const at = h => new Date(sr.getTime() + h * hour);
  const tz = opt.tzethMinutes;
  const T = (key, date, extra) => res.times.push(Object.assign({ key, date }, extra || {}));
  if (opt.dawn !== false) T('alot', new Date(sr.getTime() - 1.2 * hour));
  T('netz', sr);
  T('shema', at(3));
  T('tefilla', at(4));
  // 14 Nisan: dall'inizio della sesta ora il ḥameṣ è vietato anche al godimento (MT Ḥameṣ u-Maṣṣà 1:9–10)
  if (info.m === 1 && info.d === 14) T('hametz', at(5));
  if (info.musaf) T('musaf', at(7));
  T('hatzot', at(6));
  T('minhaG', at(6.5));
  T('minhaQ', at(9.5));
  T('plag', at(10.75));
  T('shqia', ss);
  T('tzeth', new Date(ss.getTime() + tz * 60000));
  T('hatzotLayla', new Date(ss.getTime() + (srNext - ss) / 2));
  res.hourMs = hour;
  res.sunrise = sr; res.sunset = ss;

  // Nefilaṯ appàyim (MT Tefillà 5:16 [15])
  const tomorrow = dayInfo(rd + 1, opt);
  const festive = info.shabbath || info.yomTov || info.holMoed || info.roshHashana || info.roshHodesh || info.hanukka || info.purim;
  // Vigilia di Kippur esclusa: non è tra i «ימים טובים» (Sheḇiṯaṯ Yom Ṭoḇ 1:1)
  const ereb = tomorrow.shabbath || tomorrow.yomTov;
  // ʿArḇiṯ appartiene al giorno ebraico che comincia la sera: si fa solo la sera che apre Yom ha-Kippurim.
  res.na = info.yomKippur ? { all: true, shahrith: true, minha: true, arvith: false } :
    { shahrith: !festive, minha: !festive && !ereb, arvith: tomorrow.yomKippur };
  // Varianti segnalate dove il MT tace (scelte del curatore, 2026-11-11 e 2026-12-18): vigilia di Kippur (rito italiano:
  // né a Shaḥriṯ né a Minḥà), vigilia di Ḥanukkà a Minḥà («alcuni la omettono»), vigilia di Rosh Ḥòḏesh a Minḥà
  // (Shibbole ha-Leqeṭ § 30), 9 di Aḇ (rito italiano: solo a Minḥà)
  const na = res.na;
  if (info.fast && info.fast.key === 'av9' && na.shahrith) na.variant = 'av9';
  else if (na.minha && tomorrow.yomKippur) na.variant = 'kippurEve';
  else if (na.minha && tomorrow.roshHodesh && !info.roshHodesh) na.variant = 'rhEve';
  else if (na.minha && tomorrow.hanukka && !info.hanukka) na.variant = 'hanEve';

  // Ḥameṣ (MT Ḥameṣ u-Maṣṣà 2:3, 3:3). La ricerca si fa all'inizio della notte del 14 Nisan; se il 14 cade
  // di Shabbaṯ, nella notte del 13 (giovedì sera), e il ḥameṣ si elimina prima dello Shabbaṯ, tranne quello
  // da mangiare fino alle 4 ore. Si mostra il giorno civile la cui sera apre la notte della ricerca.
  const eve14 = rdFromHeb(res.heb.y, 1, 14), eveShabb = weekday(eve14) === 6;
  res.hametz = { day: rd === eve14, shabbath: rd === eve14 && eveShabb,
    searchTonight: rd === eve14 - (eveShabb ? 2 : 1), beforeShabbath: eveShabb && rd === eve14 - 1 };

  // Benedizione della luna (MT Beraḵoṯ 10:18–19 [16–17]): la sera che apre il giorno 1 del mese
  res.moonFirst = hebFromRd(rd + 1).d === 1;
  // «עד ששה עשר יום בחדש» (10:19 [17]): il 16 escluso, il 15 anche di giorno (lettura adottata dal curatore,
  // 2026-11-10). 'tonight': la sera apre il 15; 'day': il 15, fino al tramonto
  res.moonLast = hebFromRd(rd + 1).d === 15 ? 'tonight' : res.heb.d === 15 ? 'day' : null;

  // Pioggia (Tefillà 2:17–19; formula secondo il rito italiano)
  const { y, m, d } = res.heb;
  // L'anno y comincia a Tishrì: Nisan–Elul di y vengono dopo Tishrì–Aḏar dello stesso y
  const startMention = rdFromHeb(y, 7, 22);   // Musaf di Sheminì ʿAṣèreṯ
  const endMention = rdFromHeb(y, 1, 15);     // fino a Shaḥriṯ del 1° giorno di Pèsaḥ
  const mention = rd >= startMention && rd <= endMention;
  const askStart = opt.israel ? rdFromHeb(y, 8, 7) : sheelaStartDiaspora(y, opt.tequfaMethod);
  // Tefillà 2:18 dà il giorno, non la preghiera: si comincia dalla ʿArḇiṯ della sera che apre quel giorno
  // (scelta del proprietario, 2026-11-03), cioè dalla prima ʿArḇiṯ feriale da quella sera in poi.
  // Si chiede «כל זמן שמזכיר הגשם»: l'ultima volta è la Minḥà dell'ultimo giorno feriale prima del 15 Nisan.
  let askEve = askStart - 1;
  while (!weekdayAmida(dayInfo(askEve + 1, opt))) askEve++;
  let lastAsk = endMention - 1;
  while (!weekdayAmida(dayInfo(lastAsk, opt))) lastAsk--;
  const ask = rd > askEve && rd <= lastAsk;
  res.rain = { mention, firstMention: rd === startMention, lastMention: rd === endMention, ask,
    askTonight: rd === askEve, askFirst: rd === askEve + 1, askLast: rd === lastAsk, askEve };

  // Aggiunte alla ʿAmiḏà (Tefillà 2:12–13, 2:15, 2:20). Il giorno civile ha Shaḥriṯ e Minḥà del giorno ebraico rd
  // e la ʿArḇiṯ di rd + 1: scope 'all' = oggi e stasera, 'tonight' = da ʿArḇiṯ di stasera, 'untilMinha' = fino a Minḥà.
  // L'ultimo giorno dei dieci giorni è Kippur: «עד מוצאי יום הכיפורים» (2:20); la ʿArḇiṯ dopo Kippur torna a «האל הקדוש»
  // (scelta del proprietario, 2026-11-03), quindi 'untilNeila' = fino a Neʿilà.
  const ADD = {
    tenDays: i => i.m === 7 && i.d <= 10,          // 2:20: המלך הקדוש, המלך המשפט
    yaale: i => i.roshHodesh || i.holMoed,          // 2:12–13: יעלה ויבא nella ʿAḇoḏà
    nissim: i => i.hanukka || i.purim               // 2:15: על הנסים nella Hoḏayà
  };
  res.amida = [];
  for (const key in ADD) {
    const t = ADD[key](info), n = ADD[key](tomorrow);
    if (!t && !n) continue;
    const scope = t && n ? 'all' : n ? 'tonight' : info.yomKippur ? 'untilNeila' : 'untilMinha';
    const item = { key, scope };
    // «המלך המשפט» è nell'11ª benedizione: solo nella ʿAmiḏà feriale
    if (key === 'tenDays') {
      const mt = t && weekdayAmida(info), mn = n && weekdayAmida(tomorrow);
      item.mishpat = mt || mn ? (mt && mn ? 'all' : mn ? 'tonight' : 'untilMinha') : null;
    }
    res.amida.push(item);
  }

  // Conteggio dell'ʿÒmer (MT Temiḏin u-Musafin 7:19 [22]): si conta di notte, dalla notte del 16 Nisan, per 49 giorni.
  // Si mostra il giorno civile la cui sera apre il giorno da contare.
  res.omerTonight = omerDay(rd + 1);
  return res;
}

const api = { sciRoman, rdFromGreg, gregFromRd, weekday, hebFromRd, rdFromHeb, hLeap, monthName, hebNumeral, dayInfo, parashaFor, readingSplit, PARASHIYYOTH, specialParasha, SPECIAL, fastReading, omerDay, sunrise, sunset, tequfaTishri, sheelaStartDiaspora, weekdayAmida, computeDay, monthLen, newYear };
if (typeof module !== 'undefined') module.exports = api; else root.MTEngine = api;
})(this);

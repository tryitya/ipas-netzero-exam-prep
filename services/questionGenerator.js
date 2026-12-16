/**
 * iPAS 淨零碳規劃管理師（初級）｜無限動態模擬出題引擎 (services/questionGenerator.js)
 *
 * 專為 iPAS「歷屆原題不重複、偏重觀念遷移與碳排計算」特性設計：
 * 1. 8 大參數化動態出題工廠（前端即時生成，零延遲、免費免 API、永不重複）：
 *    - 組織盤查外購電力與小數點第 3 位登錄計算
 *    - 冷媒逸散／化糞池 GWP 換算計算（AR5 / AR6）
 *    - 員工出差複合交通運具（延人公里 × 人數）計算
 *    - 燃料燃燒（柴油／天然氣／LPG 係數差額與 L/kg 換算）與質量平衡法計算
 *    - 營運控制權法邊界歸屬與生質 CO2 單獨揭露加總計算
 *    - 產品碳足跡 LCA 階段加總、延噸公里（tkm）貨運與物理／經濟分配計算
 *    - 歐盟 CBAM 嵌入碳排與外顯碳價折抵計算
 *    - ISO 14064-1 類別 1–6 / 範疇 1–3 與 ISO 14067 生命週期階段動態情境快判
 * 2. 所有動態生成題目均回傳標準試題物件，無縫相容主測驗引擎、模擬考、詳解與 AI 助教。
 */
(function () {
  "use strict";

  const LETTERS = ["A", "B", "C", "D"];
  let seqCounter = 1;

  function pick(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function randInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  function shuffle(arr) {
    const out = arr.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  }

  function fmtNum(val, decimals = 3) {
    const fixed = Number(val).toFixed(decimals);
    const parts = fixed.split(".");
    parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    return parts.length > 1 ? parts[0] + "." + parts[1] : parts[0];
  }

  function buildNumericQuestion({
    subject,
    chIdx,
    chapter,
    chapterName,
    syllabus,
    genType,
    stem,
    correctVal,
    wrongVals,
    unit = "",
    decimals = 3,
    exp
  }) {
    const correctStr = fmtNum(correctVal, decimals) + (unit ? ` ${unit}` : "");
    const used = new Set([correctStr]);
    const distractors = [];
    for (const w of wrongVals) {
      if (!Number.isFinite(w) || w < 0) continue;
      const s = fmtNum(w, decimals) + (unit ? ` ${unit}` : "");
      if (!used.has(s)) {
        used.add(s);
        distractors.push(s);
      }
      if (distractors.length >= 3) break;
    }
    let mult = 1.15;
    while (distractors.length < 3) {
      const fallback = Math.max(0.001, correctVal * mult);
      const s = fmtNum(fallback, decimals) + (unit ? ` ${unit}` : "");
      if (!used.has(s)) {
        used.add(s);
        distractors.push(s);
      }
      mult += 0.22;
    }

    const pairs = shuffle([
      { text: correctStr, ok: true },
      ...distractors.map((t) => ({ text: t, ok: false }))
    ]);
    const ansIdx = pairs.findIndex((p) => p.ok);
    const id = `GEN-${genType}-${Date.now().toString(36).slice(-4)}-${seqCounter++}`;

    return {
      id,
      session: "dynamic-gen",
      sessionType: "dynamic",
      isGenerated: true,
      genType,
      subject,
      syllabus,
      year: 115,
      round: 0,
      org: "動態出題引擎",
      date: "即時生成",
      num: seqCounter,
      chIdx,
      chapter,
      chapterName,
      q: stem,
      opts: pairs.map((p) => p.text),
      ans: [LETTERS[ansIdx]],
      note: "",
      exp,
      freq: 1,
      alsoIn: [],
      dedupeKey: id
    };
  }

  function buildChoiceQuestion({
    subject,
    chIdx,
    chapter,
    chapterName,
    syllabus,
    genType,
    stem,
    correctText,
    wrongTexts,
    exp
  }) {
    const pairs = shuffle([
      { text: correctText, ok: true },
      ...wrongTexts.slice(0, 3).map((t) => ({ text: t, ok: false }))
    ]);
    const ansIdx = pairs.findIndex((p) => p.ok);
    const id = `GEN-${genType}-${Date.now().toString(36).slice(-4)}-${seqCounter++}`;
    return {
      id,
      session: "dynamic-gen",
      sessionType: "dynamic",
      isGenerated: true,
      genType,
      subject,
      syllabus,
      year: 115,
      round: 0,
      org: "動態出題引擎",
      date: "即時生成",
      num: seqCounter,
      chIdx,
      chapter,
      chapterName,
      q: stem,
      opts: pairs.map((p) => p.text),
      ans: [LETTERS[ansIdx]],
      note: "",
      exp,
      freq: 1,
      alsoIn: [],
      dedupeKey: id
    };
  }

  // ==================== 1. 外購電力與 T-REC 再生能源扣減計算 (L12103) ====================
  function genElectricityCalc() {
    const fac = pick(["精密機械廠", "食品加工廠", "光電零組件廠", "物流倉儲中心", "生技研發中心"]);
    const totalKwh = randInt(12, 95) * 10000;
    const ef = pick([0.474, 0.494, 0.495]);
    const useTrec = Math.random() < 0.55;
    const trecSheets = useTrec ? randInt(20, Math.min(180, Math.floor(totalKwh / 2000))) : 0; // 1 T-REC = 1,000 kWh
    const greenKwh = trecSheets * 1000;
    const netKwh = totalKwh - greenKwh;
    const exactTon = (netKwh * ef) / 1000;
    const roundedTon = Math.round(exactTon * 1000) / 1000;

    if (useTrec) {
      const noTrecTon = Math.round(((totalKwh * ef) / 1000) * 1000) / 1000;
      const wrongUnit = Math.round(netKwh * ef * 1000) / 1000;
      const wrongTrec100 = Math.round((((totalKwh - trecSheets * 100) * ef) / 1000) * 1000) / 1000;
      return buildNumericQuestion({
        subject: "L12",
        chIdx: 2,
        chapter: "ch3",
        chapterName: "ISO 14064-1 組織型碳盤查",
        syllabus: "L12103",
        genType: "ELEC",
        stem: `某${fac}年度總外購電力為 ${totalKwh.toLocaleString()} 度（kWh），其中已購買並註銷 ${trecSheets} 張臺灣再生能源憑證（T-REC，每張等於 1,000 度綠電，市場別排放係數為 0）。若該年度電力排碳係數為 ${ef} kgCO2e/度，採「市場別（Market-based）」計算並依環境部規定四捨五入至小數點後第 3 位，該廠類別二外購電力排放量為多少公噸 CO2e？`,
        correctVal: roundedTon,
        wrongVals: [noTrecTon, wrongTrec100, exactTon / 10, wrongUnit],
        unit: "tCO2e",
        decimals: 3,
        exp: `① 每張 T-REC 代表 1,000 度再生能源電力，故綠電度數 ＝ ${trecSheets} × 1,000 ＝ ${greenKwh.toLocaleString()} 度。\n② 市場別需計碳排之電網用電 ＝ ${totalKwh.toLocaleString()} − ${greenKwh.toLocaleString()} ＝ ${netKwh.toLocaleString()} 度。\n③ 排放量 ＝ ${netKwh.toLocaleString()} 度 × ${ef} kgCO2e/度 ÷ 1,000（公斤換算公噸）＝ ${fmtNum(exactTon, 4)} tCO2e。\n④ 依環境部規定四捨五入至小數點後第 3 位 ＝ ${fmtNum(roundedTon, 3)} tCO2e。`
      });
    }

    return buildNumericQuestion({
      subject: "L12",
      chIdx: 2,
      chapter: "ch3",
      chapterName: "ISO 14064-1 組織型碳盤查",
      syllabus: "L12103",
      genType: "ELEC",
      stem: `某${fac}全年電費單累計用電度數為 ${totalKwh.toLocaleString()} 度（kWh），經濟部能源署公告該年度電力排碳係數為 ${ef} kgCO2e/度。請問該廠類別二（外購電力）之溫室氣體排放量（依規定四捨五入至小數點後第 3 位）為多少公噸 CO2e？`,
      correctVal: roundedTon,
      wrongVals: [roundedTon * 10, roundedTon / 10, roundedTon * 1000, roundedTon * 0.85],
      unit: "tCO2e",
      decimals: 3,
      exp: `① 活動數據 ＝ ${totalKwh.toLocaleString()} 度（kWh）；排放係數 ＝ ${ef} kgCO2e/度。\n② 排放量（公斤）＝ ${totalKwh.toLocaleString()} × ${ef} ＝ ${(totalKwh * ef).toLocaleString()} kgCO2e。\n③ 換算為公噸（÷ 1,000）並四捨五入至小數點後第 3 位 ＝ ${fmtNum(roundedTon, 3)} tCO2e。`
    });
  }

  // ==================== 2. 化糞池逸散 & 冷媒逸散 GWP 計算 (L12103) ====================
  function genFugitiveGwpCalc() {
    if (Math.random() < 0.5) {
      // 化糞池 CH4 逸散（比照 115-2 L12 Q16）
      const staff = randInt(25, 180);
      const ef = pick([3.825, 3.65, 4.12]);
      const gwpObj = pick([
        { ver: "IPCC AR5", val: 28 },
        { ver: "IPCC AR6（非化石／生物甲烷）", val: 27.2 }
      ]);
      const kgCh4 = staff * ef;
      const tonCo2e = (kgCh4 * gwpObj.val) / 1000;
      const ans = Math.round(tonCo2e * 10000) / 10000;
      return buildNumericQuestion({
        subject: "L12",
        chIdx: 2,
        chapter: "ch3",
        chapterName: "ISO 14064-1 組織型碳盤查",
        syllabus: "L12103",
        genType: "GWP",
        stem: `某企業共有員工 ${staff} 人，已知廠區化糞池逸散甲烷（CH4）排放係數為 ${ef} 公斤 CH4／人年，本次盤查採用 ${gwpObj.ver} 版本，CH4 之 GWP 值為 ${gwpObj.val}。請問該公司年度化糞池逸散排放量為多少「公噸」二氧化碳當量（tCO2e）？`,
        correctVal: ans,
        wrongVals: [ans * 1000, ans * 100, ans / 10, kgCh4 / 1000],
        unit: "tCO2e",
        decimals: 4,
        exp: `① 年度 CH4 逸散總重量 ＝ ${staff} 人 × ${ef} kg CH4/人年 ＝ ${fmtNum(kgCh4, 3)} kg CH4。\n② 乘以 GWP 值（${gwpObj.val}）＝ ${fmtNum(kgCh4 * gwpObj.val, 3)} kgCO2e。\n③ 題目問「公噸」，務必除以 1,000 ＝ ${fmtNum(ans, 4)} tCO2e（常見陷阱：忘記 ÷1,000 會誤選公斤數值！）。`
      });
    } else {
      // 冰水主機／空調冷媒逸散（填充量 × 逸散率 × GWP）
      const ref = pick([
        { name: "R-410A", gwp: 2088, ver: "IPCC AR5" },
        { name: "R-134a", gwp: 1430, ver: "IPCC AR5" },
        { name: "R-32", gwp: 675, ver: "IPCC AR5" },
        { name: "R-404A", gwp: 3922, ver: "IPCC AR5" }
      ]);
      const units = randInt(2, 6);
      const chargeKg = pick([8, 10, 12, 15, 20, 25]);
      const leakPct = pick([2, 3, 5, 8, 10]);
      const leakedKg = units * chargeKg * (leakPct / 100);
      const tonCo2e = (leakedKg * ref.gwp) / 1000;
      const ans = Math.round(tonCo2e * 1000) / 1000;
      return buildNumericQuestion({
        subject: "L12",
        chIdx: 2,
        chapter: "ch3",
        chapterName: "ISO 14064-1 組織型碳盤查",
        syllabus: "L12103",
        genType: "GWP",
        stem: `某科技廠設有 ${units} 台冰水主機，每台冷媒填充量為 ${chargeKg} 公斤，使用冷媒種類為 ${ref.name}（${ref.ver} GWP = ${ref.gwp}）。若該設備商轉階段年度逸散率係數為 ${leakPct}%，請問這 ${units} 台主機全年冷媒逸散（類別一逸散源）共產生多少公噸 CO2e？`,
        correctVal: ans,
        wrongVals: [ans / units, ans * 10, (units * chargeKg * ref.gwp) / 1000, ans * 100],
        unit: "tCO2e",
        decimals: 3,
        exp: `① 冷媒總填充量 ＝ ${units} 台 × ${chargeKg} kg ＝ ${units * chargeKg} kg。\n② 年度冷媒逸散量 ＝ ${units * chargeKg} kg × ${leakPct}% ＝ ${fmtNum(leakedKg, 2)} kg。\n③ 排放量 ＝ ${fmtNum(leakedKg, 2)} kg × GWP ${ref.gwp} ÷ 1,000 ＝ ${fmtNum(ans, 3)} tCO2e（陷阱：記得乘上設備台數與逸散率，並由公斤換算為公噸！）。`
      });
    }
  }

  // ==================== 3. 員工出差複合運具延人公里計算（比照 115-2 L12 Q15） ====================
  function genCommuteTripCalc() {
    const people = pick([2, 3]);
    const leg1Km = randInt(3, 10); // 甲騎機車
    const leg2Km = randInt(3, 10); // 乙開自用車
    const mrtKm = randInt(8, 22);  // 共搭捷運
    const busKm = randInt(4, 12);  // 共搭公車
    const hsrKm = Math.random() < 0.4 ? randInt(40, 120) : 0;

    const efMoto = 0.0951;
    const efCar = 0.115;
    const efMrt = 0.04;
    const efBus = 0.0767;
    const efHsr = 0.032;

    const p1 = leg1Km * efMoto;
    const p2 = leg2Km * efCar;
    const sharedMrt = people * mrtKm * efMrt;
    const sharedBus = people * busKm * efBus;
    const sharedHsr = people * hsrKm * efHsr;
    const total = p1 + p2 + sharedMrt + sharedBus + sharedHsr;
    const wrongForgotPeople = p1 + p2 + mrtKm * efMrt + busKm * efBus + hsrKm * efHsr;
    const wrongNoBus = total - sharedBus;
    const wrongDoublePrivate = total + p1 + p2;

    const extraLegDesc = hsrKm > 0 ? `，再共同轉乘高鐵 ${hsrKm} 公里` : "";
    const extraCalcDesc = hsrKm > 0 ? `＋ 共搭高鐵 ${people} 人 × ${hsrKm} km × 0.032（＝ ${fmtNum(sharedHsr, 4)}）` : "";

    return buildNumericQuestion({
      subject: "L12",
      chIdx: 2,
      chapter: "ch3",
      chapterName: "ISO 14064-1 組織型碳盤查",
      syllabus: "L12103",
      genType: "TRIP",
      stem: `某公司 ${people} 位員工出差拜訪客戶。員工甲先獨自騎乘機車 ${leg1Km} 公里至車站，員工乙先獨自駕駛自用車 ${leg2Km} 公里至同一車站${people === 3 ? "（員工丙全程步行至車站，步行不計碳排）" : ""}；隨後 ${people} 人共同搭乘捷運 ${mrtKm} 公里、共同轉乘公車 ${busKm} 公里${extraLegDesc}抵達客戶端。依環境部運具排放係數【高鐵 0.032、公車 0.0767、機車 0.0951、自用車 0.115、捷運 0.04（單位均為 kgCO2e/延人公里）】，請問此次 ${people} 位員工「單趟」出差共產生多少 kgCO2e？`,
      correctVal: total,
      wrongVals: [wrongForgotPeople, wrongNoBus, wrongDoublePrivate, total * 2],
      unit: "kgCO2e",
      decimals: 4,
      exp: `係數單位為「延人公里（人・km）」，共同搭乘段務必乘以人數（${people} 人）：\n① 甲機車：1 × ${leg1Km} × 0.0951 ＝ ${fmtNum(p1, 4)}\n② 乙自用車：1 × ${leg2Km} × 0.115 ＝ ${fmtNum(p2, 4)}\n③ 共搭捷運：${people} × ${mrtKm} × 0.04 ＝ ${fmtNum(sharedMrt, 4)}\n④ 共搭公車：${people} × ${busKm} × 0.0767 ＝ ${fmtNum(sharedBus, 4)}${extraCalcDesc ? "\n⑤ " + extraCalcDesc : ""}\n合計 ＝ ${fmtNum(total, 4)} kgCO2e（最常見錯誤：忘記把共乘運具乘以 ${people} 人！）。`
    });
  }

  // ==================== 4. 質量平衡法（乙炔熔接）＆ 液化石油氣 LPG 計算（公版教材二經典題） ====================
  function genFuelAndMassBalanceCalc() {
    if (Math.random() < 0.5) {
      // 乙炔 C2H2 質量平衡法：2 C2H2 + 5 O2 -> 4 CO2 + 2 H2O => 每 1 mol C2H2 (26g) 產 2 mol CO2 (88g)
      const kg = pick([25, 40, 50, 60, 80, 120, 150, 200]);
      const co2Kg = kg * (88 / 26);
      const wrongOneC = kg * (44 / 26);
      const wrongDiv10 = co2Kg / 10;
      const wrongTon = co2Kg / 1000;
      return buildNumericQuestion({
        subject: "L12",
        chIdx: 2,
        chapter: "ch3",
        chapterName: "ISO 14064-1 組織型碳盤查",
        syllabus: "L12103",
        genType: "MASS",
        stem: `某金屬加工廠去年耗用乙炔（C2H2，分子量 26）共 ${kg} 公斤用於熔接作業。若假設完全燃燒（1 莫耳 C2H2 含 2 個碳原子，可生成 2 莫耳 CO2，CO2 分子量為 44），依「質量平衡法」計算，該熔接作業共排放多少「公斤」二氧化碳（CO2）？`,
        correctVal: co2Kg,
        wrongVals: [wrongOneC, wrongDiv10, wrongTon, kg * (26 / 88)],
        unit: "公斤",
        decimals: 4,
        exp: `質量平衡法核心公式：CO2 排放量 ＝ 燃料耗用量 × (碳原子數 × CO2 分子量 44 ÷ 化合物分子量)。\n① 乙炔（C2H2）含 2 個碳，完全燃燒生成 2 個 CO2（2 × 44 ＝ 88）。\n② 排放量 ＝ ${kg} × (88 ÷ 26) ＝ ${fmtNum(co2Kg, 4)} 公斤 CO2（常見陷阱：只乘 44/26 忘記 C2H2 有 2 個碳原子！）。`
      });
    } else {
      // 液化石油氣 LPG（公斤轉公升 × 1.818，且扣除未燃燒上游係數）
      const bottles = randInt(4, 18);
      const kgPerBottle = pick([16, 20]);
      const totalKg = bottles * kgPerBottle;
      const liters = totalKg * 1.818;
      const efTotal = 2.21;
      const efUpstream = 0.453;
      const directKg = liters * (efTotal - efUpstream);
      const wrongNoSubtract = liters * efTotal;
      const wrongNoConvert = totalKg * (efTotal - efUpstream);
      const wrongOnlyUpstream = liters * efUpstream;
      return buildNumericQuestion({
        subject: "L12",
        chIdx: 2,
        chapter: "ch3",
        chapterName: "ISO 14064-1 組織型碳盤查",
        syllabus: "L12103",
        genType: "LPG",
        stem: `某公司員工餐廳年度使用 ${bottles} 桶液化石油氣（LPG，每桶淨重 ${kgPerBottle} 公斤）烹煮午餐。已知碳足跡資料庫係數為「液化石油氣（於固定源使用）＝ 2.21 kgCO2e/公升」、「液化石油氣（未燃燒上游）＝ 0.453 kgCO2e/公升」，且 1 公斤 LPG ＝ 1.818 公升。請問該餐廳類別一「直接燃燒」排放量為多少公斤 CO2e？（不考慮熱值轉換）`,
        correctVal: directKg,
        wrongVals: [wrongNoSubtract, wrongNoConvert, wrongOnlyUpstream, directKg / 10],
        unit: "kgCO2e",
        decimals: 4,
        exp: `公版教材經典計算題：\n① 總公斤數轉公升：${bottles} 桶 × ${kgPerBottle} 公斤 × 1.818 公升/公斤 ＝ ${fmtNum(liters, 3)} 公升。\n② 組織類別一僅算「燃燒直接排放」，須扣除上游未燃燒係數：2.21 − 0.453 ＝ 1.757 kgCO2e/公升。\n③ 排放量 ＝ ${fmtNum(liters, 3)} × 1.757 ＝ ${fmtNum(directKg, 4)} kgCO2e。`
      });
    }
  }

  // ==================== 5. 營運控制權法邊界加減與生質 CO2 陷阱計算（比照 115-2 L12 Q20） ====================
  function genBoundarySumCalc() {
    const ng = randInt(2, 9) * 100;         // 天然氣（計入類1）
    const elec = randInt(2, 8) * 100;       // 外購電力（計入類2）
    const car = randInt(1, 6) * 15;         // 自有公務車（計入類1）
    const bioCo2 = randInt(3, 12) * 20;     // 生質燃料 CO2（單獨揭露，不計入總量！）
    const leasedOut = randInt(3, 10) * 15;  // 出租予第三方獨立營運倉庫（排除！）

    const correct = ng + elec + car;
    const wrongWithLeased = correct + leasedOut;
    const wrongWithBio = correct + bioCo2;
    const wrongAll = correct + leasedOut + bioCo2;

    return buildNumericQuestion({
      subject: "L12",
      chIdx: 2,
      chapter: "ch3",
      chapterName: "ISO 14064-1 組織型碳盤查",
      syllabus: "L12102",
      genType: "BDRY",
      stem: `某製造工廠採用「營運控制權法」進行組織型溫室氣體盤查，年度各項排放數據如下：① 製程鍋爐使用天然氣 ${ng} tCO2e；② 廠區外購電力 ${elec} tCO2e；③ 自有公務車汽油燃燒 ${car} tCO2e；④ 木屑生質燃料燃燒產生之生質 CO2 ${bioCo2} tCO2e；⑤ 出租予第三方獨立營運之倉儲用電 ${leasedOut} tCO2e。請問該工廠應認列之「類別一＋類別二」總排放量為多少 tCO2e？`,
      correctVal: correct,
      wrongVals: [wrongWithLeased, wrongWithBio, wrongAll, ng + elec],
      unit: "tCO2e",
      decimals: 0,
      exp: `逐項判別營運控制權與 ISO 14064-1 規則：\n• ① 天然氣 ${ng} tCO2e → 類別 1（計入）\n• ② 外購電力 ${elec} tCO2e → 類別 2（計入）\n• ③ 自有公務車 ${car} tCO2e → 類別 1 移動燃燒源（計入）\n• ④ 生質燃料 CO2（${bioCo2} tCO2e）→ 依規範須「單獨揭露，不納入類別一總量加總」（排除）！\n• ⑤ 出租予第三方獨立營運倉儲（${leasedOut} tCO2e）→ 無營運控制權，不屬類別 1/2（排除）！\n合計 ＝ ${ng} ＋ ${elec} ＋ ${car} ＝ ${correct.toLocaleString()} tCO2e。`
    });
  }

  // ==================== 6. 產品碳足跡 LCA 五階段＆分配＆延噸公里（tkm）計算 (L12201/L12202) ====================
  function genCfpLcaCalc() {
    if (Math.random() < 0.5) {
      // 延噸公里 (tkm) 貨運＋原料＋製造計算（搖籃到大門 B2B）
      const matKg = pick([200, 500, 800, 1000, 1500]);
      const matTon = matKg / 1000;
      const matEf = pick([1.8, 2.2, 2.5, 3.1]); // kgCO2e/kg
      const distKm = pick([40, 60, 80, 100, 150, 200]);
      const truckEf = pick([0.131, 0.215, 0.35]); // kgCO2e/tkm
      const prodKwh = pick([100, 200, 300, 400]);
      const cfpElecEf = 0.58; // 產品碳足跡電力係數（含上游）
      const outputPcs = pick([100, 200, 500]);

      const rawEm = matKg * matEf;
      const transEm = matTon * distKm * truckEf;
      const mfgEm = prodKwh * cfpElecEf;
      const totalEm = rawEm + transEm + mfgEm;
      const perUnit = totalEm / outputPcs;
      const wrongForgotTon = (rawEm + matKg * distKm * truckEf + mfgEm) / outputPcs;
      const wrongNoTrans = (rawEm + mfgEm) / outputPcs;
      const wrongNoMfg = (rawEm + transEm) / outputPcs;

      return buildNumericQuestion({
        subject: "L12",
        chIdx: 3,
        chapter: "ch4",
        chapterName: "ISO 14067 產品碳足跡與 LCA",
        syllabus: "L12202",
        genType: "CFP",
        stem: `某工廠生產 ${outputPcs} 件 B2B 零組件（系統邊界採搖籃到大門），本批次投入原物料 ${matKg} 公斤（原物料碳足跡係數 ${matEf} kgCO2e/kg），以大貨車自 ${distKm} 公里外運至工廠（貨運係數 ${truckEf} kgCO2e/延噸公里 tkm），廠內製造耗電 ${prodKwh} 度（碳足跡電力係數 ${cfpElecEf} kgCO2e/度）。請問「每 1 件」零組件之部分產品碳足跡為多少 kgCO2e？`,
        correctVal: perUnit,
        wrongVals: [wrongNoTrans, wrongNoMfg, totalEm, wrongForgotTon],
        unit: "kgCO2e/件",
        decimals: 3,
        exp: `依搖籃到大門邊界加總原料取得（含進廠運輸）與製造階段：\n① 原物料碳排：${matKg} kg × ${matEf} ＝ ${fmtNum(rawEm, 2)} kgCO2e\n② 原料運輸（延噸公里 tkm ＝ 載重公噸 × 公里）：(${matKg} ÷ 1,000) 公噸 × ${distKm} km × ${truckEf} ＝ ${fmtNum(transEm, 3)} kgCO2e\n③ 製造階段用電：${prodKwh} 度 × ${cfpElecEf} ＝ ${fmtNum(mfgEm, 2)} kgCO2e\n④ 批次總排 ＝ ${fmtNum(totalEm, 3)} kgCO2e → 除以產量 ${outputPcs} 件 ＝ ${fmtNum(perUnit, 3)} kgCO2e/件。`
      });
    } else {
      // ISO 14067 物理分配 vs 經濟分配計算
      const totalCo2 = pick([1000, 1200, 1500, 2000, 2400]);
      const massA = pick([200, 300, 400]);
      const massB = pick([600, 700, 800]);
      const revA = pick([80, 90, 120]); // 萬元
      const revB = pick([40, 60, 80]);  // 萬元
      const askPhysical = Math.random() < 0.6;
      const physA = totalCo2 * (massA / (massA + massB));
      const econA = totalCo2 * (revA / (revA + revB));
      const physB = totalCo2 - physA;
      const econB = totalCo2 - econA;

      return buildNumericQuestion({
        subject: "L12",
        chIdx: 3,
        chapter: "ch4",
        chapterName: "ISO 14067 產品碳足跡與 LCA",
        syllabus: "L12201",
        genType: "ALLOC",
        stem: `某共用製程單月共產生 ${totalCo2.toLocaleString()} kgCO2e，同時產出甲產品（總重 ${massA} 公斤、總產值 ${revA} 萬元）與乙產品（總重 ${massB} 公斤、總產值 ${revB} 萬元），且無法以細分單元過程避免分配。若依 ISO 14067:2018 優先順序採「${askPhysical ? "物理分配法（依重量比例）" : "經濟分配法（依產值比例）"}」計算，甲產品應分攤多少 kgCO2e？`,
        correctVal: askPhysical ? physA : econA,
        wrongVals: [askPhysical ? econA : physA, askPhysical ? physB : econB, totalCo2 / 2],
        unit: "kgCO2e",
        decimals: 2,
        exp: `ISO 14067 分配順序為「避免分配 → 物理分配 → 經濟分配」。\n${
          askPhysical
            ? `採重量比例物理分配：甲產品占比 ＝ ${massA} ÷ (${massA} ＋ ${massB}) ＝ ${((massA / (massA + massB)) * 100).toFixed(2)}%。\n甲產品分攤碳排 ＝ ${totalCo2.toLocaleString()} × ${massA} ÷ ${massA + massB} ＝ ${fmtNum(physA, 2)} kgCO2e。`
            : `採產值比例經濟分配：甲產品產值占比 ＝ ${revA} ÷ (${revA} ＋ ${revB}) ＝ ${((revA / (revA + revB)) * 100).toFixed(2)}%。\n甲產品分攤碳排 ＝ ${totalCo2.toLocaleString()} × ${revA} ÷ ${revA + revB} ＝ ${fmtNum(econA, 2)} kgCO2e。`
        }`
      });
    }
  }

  // ==================== 7. 歐盟 CBAM 憑證成本與台灣外顯碳價折抵計算 (L11202) ====================
  function genCbamCostCalc() {
    const product = pick(["冷軋鋼捲", "鋁合金擠型材", "不鏽鋼螺絲扣件", "卜特蘭水泥"]);
    const tons = pick([100, 200, 250, 400, 500]);
    const intensity = pick([1.5, 1.8, 2.0, 2.2, 2.5]); // tCO2e / t product
    const euPrice = pick([70, 75, 80, 85, 90]); // EUR / tCO2e
    const twPaidEur = pick([8, 10, 12, 15]); // 已在國內繳納之外顯碳價（折合歐元/tCO2e）
    const voluntaryCredit = pick([5, 8, 10]); // 干擾項：自願碳權不可折抵！

    const embedded = tons * intensity;
    const netPrice = euPrice - twPaidEur;
    const costEur = embedded * netPrice;
    const wrongNoDeduct = embedded * euPrice;
    const wrongDeductVoluntary = embedded * (euPrice - twPaidEur - voluntaryCredit);
    const wrongForgotIntensity = tons * netPrice;

    return buildNumericQuestion({
      subject: "L11",
      chIdx: 1,
      chapter: "ch2",
      chapterName: "淨零碳管理與國際關貿政策",
      syllabus: "L11202",
      genType: "CBAM",
      stem: `假設歐盟 CBAM 全面實施且無免費配額情境下，某臺灣廠商出口 ${tons} 公噸${product}至歐盟，經查證之單位產品嵌入碳排為 ${intensity} tCO2e/公噸產品。若歐盟 EU ETS 週均碳價為每公噸 ${euPrice} 歐元，該廠商已在臺灣繳納外顯碳費折合每公噸 CO2e 為 ${twPaidEur} 歐元，另自行於國際自願碳市場花費相當於每公噸 ${voluntaryCredit} 歐元購買自願性碳權。請問歐盟進口商淨須支付之 CBAM 憑證費用為多少歐元？`,
      correctVal: costEur,
      wrongVals: [wrongNoDeduct, wrongDeductVoluntary, wrongForgotIntensity, costEur / 2],
      unit: "歐元",
      decimals: 0,
      exp: `歐盟 CBAM 折抵鐵律：僅原產國已實際繳納之「外顯碳價（碳稅／碳費／ETS）」可折抵，自願性碳權不可折抵！\n① 出口總嵌入碳排 ＝ ${tons} 公噸 × ${intensity} tCO2e/公噸 ＝ ${embedded.toLocaleString()} tCO2e。\n② 每公噸 CO2e 淨須補繳碳價 ＝ ${euPrice} − ${twPaidEur} ＝ ${netPrice} 歐元（忽略干擾項自願碳權 ${voluntaryCredit} 歐元）。\n③ 總 CBAM 憑證費用 ＝ ${embedded.toLocaleString()} × ${netPrice} ＝ ${costEur.toLocaleString()} 歐元。`
    });
  }

  // ==================== 8. ISO 14064-1 類別 1–6 & ISO 14067 階段動態分類引擎 ====================
  const CLASSIFY_POOL = [
    // ISO 14064-1 類別 1–5
    { act: "廠內燃油鍋爐燃燒重油供熱", ans: "類別 1：直接溫室氣體排放與移除", why: "鍋爐屬組織控制之固定燃燒源，為類別 1（範疇一）直接排放。", syl: "L12102", chIdx: 2 },
    { act: "緊急發電機定期測試燃燒柴油", ans: "類別 1：直接溫室氣體排放與移除", why: "自有緊急發電機燃燒柴油屬固定燃燒源，歸類為類別 1 直接排放。", syl: "L12102", chIdx: 2 },
    { act: "公司自有公務貨車配送貨物所消耗汽油", ans: "類別 1：直接溫室氣體排放與移除", why: "自有車輛燃油屬移動燃燒源，歸類為類別 1 直接排放。", syl: "L12102", chIdx: 2 },
    { act: "辦公大樓冰水主機 R-410A 冷媒洩漏逸散", ans: "類別 1：直接溫室氣體排放與移除", why: "空調／冷卻系統冷媒洩漏屬組織直接逸散源，歸類為類別 1。", syl: "L12102", chIdx: 2 },
    { act: "廠區員工化糞池厭氧分解產生甲烷（CH4）", ans: "類別 1：直接溫室氣體排放與移除", why: "廠內化糞池與廢水處理設施產生之 CH4 屬逸散排放，歸類為類別 1。", syl: "L12102", chIdx: 2 },
    { act: "廠區向台電購買電力供應產線與照明", ans: "類別 2：輸入能源之間接溫室氣體排放", why: "外購電力、蒸汽、熱或冷皆屬類別 2（範疇二）輸入能源間接排放。", syl: "L12102", chIdx: 2 },
    { act: "石化廠向工業區汽電共生廠購買外部蒸汽", ans: "類別 2：輸入能源之間接溫室氣體排放", why: "外部輸入之蒸汽屬能源間接排放，歸類為 ISO 14064-1 類別 2。", syl: "L12102", chIdx: 2 },
    { act: "業務主管搭乘高鐵與飛機出差拜訪海外客戶", ans: "類別 3：運輸之間接溫室氣體排放", why: "商務旅行（GHG Protocol 範疇三類別 6）在 ISO 14064-1 歸屬類別 3 運輸間接排放。", syl: "L12102", chIdx: 2 },
    { act: "全體員工每日騎機車與搭捷運上下班通勤", ans: "類別 3：運輸之間接溫室氣體排放", why: "員工通勤（範疇三類別 7）在 ISO 14064-1 歸屬類別 3 運輸間接排放。", syl: "L12102", chIdx: 2 },
    { act: "委託第三方物流貨運將原料自港口運至工廠", ans: "類別 3：運輸之間接溫室氣體排放", why: "上游原料貨物運輸（範疇三類別 4）在 ISO 14064-1 歸屬類別 3 運輸間接排放。", syl: "L12102", chIdx: 2 },
    { act: "自行車廠採購進口鋁合金車架上游熔煉所生碳排", ans: "類別 4：由組織使用的產品所產生之間接排放", why: "採購商品與原物料（範疇三類別 1）歸屬 ISO 14064-1 類別 4。", syl: "L12102", chIdx: 2 },
    { act: "工廠委外清運並焚化處理製程產出之事業廢棄物", ans: "類別 4：由組織使用的產品所產生之間接排放", why: "營運產生廢棄物委外處置（範疇三類別 5）屬使用外部服務，歸類為類別 4。", syl: "L12102", chIdx: 2 },
    { act: "企業購置全新 CNC 加工機台等資本財之上游製造碳排", ans: "類別 4：由組織使用的產品所產生之間接排放", why: "購買資本物品（範疇三類別 2）在 ISO 14064-1 歸屬類別 4。", syl: "L12102", chIdx: 2 },
    { act: "家電製造商售出之變頻冷氣在消費者家中運轉 10 年之耗電", ans: "類別 5：與組織的產品使用相關聯之間接排放", why: "售出產品使用階段（範疇三類別 11）歸屬 ISO 14064-1 類別 5。", syl: "L12102", chIdx: 2 },
    { act: "飲料業者售出寶特瓶在消費者飲用後之廢棄處理碳排", ans: "類別 5：與組織的產品使用相關聯之間接排放", why: "售出產品生命終期處置（範疇三類別 12）歸屬 ISO 14064-1 類別 5。", syl: "L12102", chIdx: 2 },
    { act: "企業將自有倉庫出租予第三方獨立營運（採營運控制權法）之倉庫用電", ans: "類別 5：與組織的產品使用相關聯之間接排放", why: "下游租賃資產（範疇三類別 13）不屬己方營運控制，歸屬類別 5。", syl: "L12102", chIdx: 2 },
    { act: "銀行對高碳排製造企業放款與股權投資所衍生之投融資碳排", ans: "類別 5：與組織的產品使用相關聯之間接排放", why: "投資組合排放（範疇三類別 15）在 ISO 14064-1 歸屬類別 5。", syl: "L12102", chIdx: 2 }
  ];

  const ISO14064_CATS = [
    "類別 1：直接溫室氣體排放與移除",
    "類別 2：輸入能源之間接溫室氣體排放",
    "類別 3：運輸之間接溫室氣體排放",
    "類別 4：由組織使用的產品所產生之間接排放",
    "類別 5：與組織的產品使用相關聯之間接排放"
  ];

  const LCA_STAGE_POOL = [
    { act: "各原物料自供應商處運送至製造工廠之物流運輸", ans: "原料取得階段", why: "依 PCR 生命週期邊界，原料運抵製造工廠之進廠運輸屬於「原料取得階段」，不是製造階段！", syl: "L12202" },
    { act: "開採鐵礦並精煉成熱軋鋼捲之過程", ans: "原料取得階段", why: "天然資源開採與上游原物料加工均屬「原料取得階段」。", syl: "L12202" },
    { act: "產品製造廠區內製程電力、製程用水與照明空調消耗", ans: "製造階段", why: "廠內能資源消耗、製程用水與廠務照明空調屬於「製造階段」（對應組織盤查類別 1＋2）。", syl: "L12202" },
    { act: "工廠產線裁切產生之剩餘廢料與製程廢棄物委外焚化", ans: "製造階段", why: "超高頻陷阱！「製程」廢棄物處置屬於「製造階段」，不屬於「生命終期／廢棄階段」！", syl: "L12202" },
    { act: "成品由工廠配送至配銷中心與零售門市冷鏈倉儲", ans: "配送銷售階段", why: "成品出廠物流與通路倉儲陳列屬於「配送銷售階段」。", syl: "L12202" },
    { act: "消費者購買電冰箱後於家庭插電使用 10 年之電力消耗", ans: "使用階段", why: "產品交付消費者後之正常運作能耗與耗材屬於「使用階段」（家電類產品碳排最大熱點）。", syl: "L12202" },
    { act: "消費者使用完畢後，廢棄產品本體與外包裝材之掩埋、焚化或回收處理", ans: "廢棄處理（生命終期）階段", why: "最終產品與包裝材報廢後的回收、堆肥、掩埋與焚化均屬「廢棄處理（生命終期）階段」。", syl: "L12202" },
    { act: "企業新產品上市前之實驗室研發設計與消費者自行開車前往大賣場購物", ans: "通常不納入產品碳足跡系統邊界", why: "依 ISO 14067 與國內 PCR，產品研發設計與消費者往返賣場購物交通通常排除於系統邊界外。", syl: "L12202" }
  ];

  const LCA_STAGES = [
    "原料取得階段",
    "製造階段",
    "配送銷售階段",
    "使用階段",
    "廢棄處理（生命終期）階段",
    "通常不納入產品碳足跡系統邊界"
  ];

  function genClassifyQuestion() {
    if (Math.random() < 0.65) {
      const item = pick(CLASSIFY_POOL);
      const wrongs = shuffle(ISO14064_CATS.filter((c) => c !== item.ans)).slice(0, 3);
      return buildChoiceQuestion({
        subject: "L12",
        chIdx: 2,
        chapter: "ch3",
        chapterName: "ISO 14064-1 組織型碳盤查",
        syllabus: item.syl,
        genType: "CAT",
        stem: `依據 ISO 14064-1:2018 組織型溫室氣體盤查標準，下列企業營運活動「${item.act}」，應歸類於哪一個溫室氣體排放類別？`,
        correctText: item.ans,
        wrongTexts: wrongs,
        exp: `${item.why}\n記憶口訣：「一直接、二電力、三運輸、四買進來用、五賣出去用、六其他」。`
      });
    } else {
      const item = pick(LCA_STAGE_POOL);
      const wrongs = shuffle(LCA_STAGES.filter((s) => s !== item.ans)).slice(0, 3);
      return buildChoiceQuestion({
        subject: "L12",
        chIdx: 3,
        chapter: "ch4",
        chapterName: "ISO 14067 產品碳足跡與 LCA",
        syllabus: item.syl,
        genType: "LCA",
        stem: `依據 ISO 14067:2018 與產品類別規則（PCR）之生命週期系統邊界劃分，「${item.act}」應歸屬於哪一個階段？`,
        correctText: item.ans,
        wrongTexts: wrongs,
        exp: item.why
      });
    }
  }

  // ==================== PUBLIC API ====================
  const CALC_GENERATORS = [
    genElectricityCalc,
    genFugitiveGwpCalc,
    genCommuteTripCalc,
    genFuelAndMassBalanceCalc,
    genBoundarySumCalc,
    genCfpLcaCalc,
    genCbamCostCalc
  ];

  function generateCalcSet(count = 15) {
    const out = [];
    for (let i = 0; i < count; i++) {
      const fn = CALC_GENERATORS[i % CALC_GENERATORS.length];
      out.push(fn());
    }
    return shuffle(out);
  }

  function generateClassifySet(count = 20) {
    const out = [];
    const seenStems = new Set();
    let guard = 0;
    while (out.length < count && guard < count * 5) {
      guard++;
      const q = genClassifyQuestion();
      if (!seenStems.has(q.q)) {
        seenStems.add(q.q);
        out.push(q);
      }
    }
    return out;
  }

  function generateMixedDynamicSet(count = 20, subjectFilter = "all") {
    const out = [];
    for (let i = 0; i < count; i++) {
      if (subjectFilter === "L11") {
        out.push(genCbamCostCalc());
      } else if (i % 3 === 0) {
        out.push(genClassifyQuestion());
      } else {
        out.push(CALC_GENERATORS[i % CALC_GENERATORS.length]());
      }
    }
    return shuffle(out);
  }

  window.__IPAS_GENERATOR__ = {
    generateCalcSet,
    generateClassifySet,
    generateMixedDynamicSet,
    generateOneByTopic(topic) {
      if (topic === "cbam") return genCbamCostCalc();
      if (topic === "elec") return genElectricityCalc();
      if (topic === "gwp") return genFugitiveGwpCalc();
      if (topic === "trip") return genCommuteTripCalc();
      if (topic === "fuel") return genFuelAndMassBalanceCalc();
      if (topic === "boundary") return genBoundarySumCalc();
      if (topic === "cfp") return genCfpLcaCalc();
      if (topic === "classify") return genClassifyQuestion();
      return pick(CALC_GENERATORS)();
    }
  };
})();

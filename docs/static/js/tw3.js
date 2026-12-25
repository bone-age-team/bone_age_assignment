(() => {
  const stages = "ABCDEFGHI";
  const dialog = document.getElementById("tw3-dialog");
  const scoreView = document.getElementById("tw3-score-view");
  const ageView = document.getElementById("tw3-age-view");
  const scoreTab = document.getElementById("tw3-tab-score");
  const boneTabs = document.getElementById("tw3-bone-tabs");
  const boneName = document.getElementById("tw3-name");
  const tableBody = document.getElementById("tw3-rows");
  const dataError = document.getElementById("tw3-data-error");
  const ageGenderFilter = document.getElementById("tw3-age-gender");
  const ageScoreFilter = document.getElementById("tw3-age-score");
  const ageTableBody = document.getElementById("tw3-age-rows");
  const ageDataError = document.getElementById("tw3-age-data-error");
  let scoreData;
  let ageRows;
  let selectedBone = "R";

  const boneDescriptions = {
    R: "Radius (กระดูกปลายแขนด้านนิ้วหัวแม่มือ)",
    U: "Ulna (กระดูกปลายแขนด้านนิ้วก้อย)",
    MC1: "First metacarpal (กระดูกฝ่ามือนิ้วหัวแม่มือ)",
    MC3: "Third metacarpal (กระดูกฝ่ามือนิ้วกลาง)",
    MC5: "Fifth metacarpal (กระดูกฝ่ามือนิ้วก้อย)",
    PP1: "Proximal phalanx of thumb (กระดูกนิ้วหัวแม่มือส่วนต้น)",
    PP3: "Proximal phalanx of middle finger (กระดูกนิ้วกลางส่วนต้น)",
    PP5: "Proximal phalanx of little finger (กระดูกนิ้วก้อยส่วนต้น)",
    MP3: "Middle phalanx of middle finger (กระดูกนิ้วกลางส่วนกลาง)",
    MP5: "Middle phalanx of little finger (กระดูกนิ้วก้อยส่วนกลาง)",
    DP1: "Distal phalanx of thumb (กระดูกนิ้วหัวแม่มือส่วนปลาย)",
    DP3: "Distal phalanx of middle finger (กระดูกนิ้วกลางส่วนปลาย)",
    DP5: "Distal phalanx of little finger (กระดูกนิ้วก้อยส่วนปลาย)"
  };

  async function loadScoreData() {
    const response = await fetch("./static/data/TW3_RUS_Scores.csv");
    if (!response.ok) {
      throw new Error(`Could not load TW3_RUS_Scores.csv (${response.status})`);
    }
    const lines = (await response.text()).trim().replace(/^\uFEFF/, "").split(/\r?\n/);
    if (lines.shift() !== "Gender,Bone,Stage,Score") {
      throw new Error("TW3_RUS_Scores.csv has an unexpected header");
    }
    const records = lines.map((line, index) => {
      const fields = line.split(",").map((field) => field.trim());
      if (fields.length !== 4) {
        throw new Error(`Invalid TW3 score row ${index + 2}`);
      }
      const [gender, bone, stage, rawScore] = fields;
      const score = Number(rawScore);
      if (
        !["M", "F"].includes(gender) ||
        !bone ||
        !stages.includes(stage) ||
        !Number.isInteger(score)
      ) {
        throw new Error(`Invalid TW3 score value on row ${index + 2}`);
      }
      return { gender, bone, stage, score };
    });
    if (records.length === 0) {
      throw new Error("TW3_RUS_Scores.csv contains no score rows");
    }
    return records;
  }

  async function loadAgeData() {
    const response = await fetch("./static/data/TW3_RUS_BoneAge.csv");
    if (!response.ok) {
      throw new Error(`Could not load TW3_RUS_BoneAge.csv (${response.status})`);
    }
    const lines = (await response.text()).trim().replace(/^\uFEFF/, "").split(/\r?\n/);
    if (lines.shift() !== "Gender,RUS_Score,Bone_Age_Years,Bone_Age_Months") {
      throw new Error("TW3_RUS_BoneAge.csv has an unexpected header");
    }
    const records = lines.map((line, index) => {
      const fields = line.split(",").map((field) => field.trim());
      if (fields.length !== 4) {
        throw new Error(`Invalid TW3 bone-age row ${index + 2}`);
      }
      const [gender, rawScore, rawYears, rawMonths] = fields;
      const score = Number(rawScore);
      const years = Number(rawYears);
      const months = Number(rawMonths);
      if (
        !["M", "F"].includes(gender) ||
        !Number.isInteger(score) ||
        !Number.isFinite(years) ||
        !Number.isFinite(months)
      ) {
        throw new Error(`Invalid TW3 bone-age value on row ${index + 2}`);
      }
      return { gender, score, years, months };
    });
    if (records.length === 0) {
      throw new Error("TW3_RUS_BoneAge.csv contains no reference rows");
    }
    return records;
  }

  function populateBoneTabs() {
    const bones = [...new Set(scoreData.map((row) => row.bone))];
    if (!bones.includes(selectedBone)) selectedBone = bones[0];
    for (const bone of bones) {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = bone;
      button.setAttribute("aria-pressed", String(bone === selectedBone));
      button.addEventListener("click", () => {
        selectedBone = bone;
        for (const tab of boneTabs.children) {
          tab.setAttribute("aria-pressed", String(tab === button));
        }
        renderStageScores();
      });
      boneTabs.append(button);
    }
  }

  function renderStageScores() {
    if (!scoreData) return;
    const stageScores = new Map(scoreData
      .filter((row) => row.bone === selectedBone)
      .map((row) => [`${row.gender}:${row.stage}`, row.score]));
    tableBody.replaceChildren();
    for (const stage of stages) {
      const tr = document.createElement("tr");
      const stageHeader = document.createElement("th");
      stageHeader.scope = "row";
      stageHeader.textContent = stage;
      tr.append(stageHeader);
      for (const gender of ["M", "F"]) {
        const cell = document.createElement("td");
        cell.textContent = stageScores.get(`${gender}:${stage}`) ?? "—";
        tr.append(cell);
      }
      tableBody.append(tr);
    }
    boneName.textContent = `${selectedBone} · ${boneDescriptions[selectedBone]}`;
  }

  function renderAgeRows() {
    if (!ageRows) return;
    const selectedScore = ageScoreFilter.value;
    const filtered = ageRows.filter((row) =>
      row.gender === ageGenderFilter.value &&
      (!selectedScore || row.score === Number(selectedScore))
    );
    ageTableBody.replaceChildren();
    for (const row of filtered) {
      const tr = document.createElement("tr");
      for (const value of [row.score, row.years.toFixed(1), row.months.toFixed(1)]) {
        const td = document.createElement("td");
        td.textContent = value;
        tr.append(td);
      }
      ageTableBody.append(tr);
    }
    document.getElementById("tw3-age-count").textContent = filtered.length
      ? `${filtered.length} รายการ`
      : "ไม่พบคะแนนนี้ในข้อมูลอ้างอิงที่มี";
  }

  async function ensureAgeData() {
    if (ageRows) return;
    ageDataError.hidden = true;
    ageDataError.textContent = "";
    try {
      ageRows = await loadAgeData();
      renderAgeRows();
    } catch (error) {
      console.error("Failed to load TW3 bone-age reference data.", error);
      ageDataError.textContent = "โหลดไฟล์ตารางเทียบคะแนนรวมกับอายุกระดูกไม่สำเร็จ โปรดตรวจสอบไฟล์อ้างอิง";
      ageDataError.hidden = false;
    }
  }

  function selectView(showAge) {
    scoreView.hidden = showAge;
    ageView.hidden = !showAge;
    scoreTab.setAttribute("aria-pressed", String(!showAge));
    if (showAge) renderAgeRows();
    else renderStageScores();
  }

  async function ensureScoreData() {
    if (scoreData) return;
    dataError.hidden = true;
    dataError.textContent = "";
    try {
      scoreData = await loadScoreData();
      populateBoneTabs();
      renderStageScores();
    } catch (error) {
      console.error("Failed to load TW3 RUS score data.", error);
      dataError.textContent = "โหลดไฟล์คะแนน TW3 ไม่สำเร็จ โปรดตรวจสอบไฟล์อ้างอิง";
      dataError.hidden = false;
    }
  }

  async function openScores() {
    selectView(false);
    dialog.showModal();
    await ensureScoreData();
  }

  scoreTab.addEventListener("click", () => {
    selectView(false);
    void ensureScoreData();
  });
  document.getElementById("tw3-open").addEventListener("click", openScores);
  document.getElementById("tw3-open-age").addEventListener("click", () => {
    selectView(true);
    dialog.showModal();
    void ensureAgeData();
  });
  document.getElementById("tw3-close").addEventListener("click", () => dialog.close());
  ageGenderFilter.addEventListener("change", renderAgeRows);
  ageScoreFilter.addEventListener("input", renderAgeRows);
})();

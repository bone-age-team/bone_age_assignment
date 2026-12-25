const workflowRoot = document.getElementById("ai-workflow");
const workflowViewer = workflowRoot.querySelector("#workflow-viewer");
const workflowImage = workflowRoot.querySelector("#heroFilm img");
const workflowButtons = [...workflowRoot.querySelectorAll(".workflow-step")];
const playButton = workflowRoot.querySelector("#workflow-play");
const workflowTitle = workflowRoot.querySelector("#workflow-title");
const workflowText = workflowRoot.querySelector("#workflow-text");
const workflowTags = workflowRoot.querySelector("#workflow-tags");
const workflowResult = workflowRoot.querySelector("#workflow-result");
const workflowProgress = workflowRoot.querySelector("#workflow-progress-bar");
const statusLabel = workflowRoot.querySelector("#workflow-status-label");
const statusValue = workflowRoot.querySelector("#workflow-status-value");
const workflowMode = workflowRoot.querySelector("#workflow-mode");
const detectionLabel = workflowRoot.querySelector("#detection-label");
const roiBoxes = workflowRoot.querySelector(".roi-boxes");
const stageList = workflowRoot.querySelector("#stage-list");

const roiBones = [
  ["R", 185, 546, 96, 57],
  ["U", 141, 547, 45, 52],
  ["MC1", 291, 441, 44, 45],
  ["PP1", 375, 352, 42, 40],
  ["DP1", 441, 290, 35, 35],
  ["MC3", 207, 280, 42, 37],
  ["PP3", 207, 248, 49, 32],
  ["MP3", 222, 119, 42, 35],
  ["DP3", 236, 40, 34, 32],
  ["MC5", 115, 331, 39, 35],
  ["PP5", 99, 300, 39, 34],
  ["MP5", 51, 226, 34, 32],
  ["DP5", 22, 181, 30, 30],
];

for (const [label, x, y, width, height] of roiBones) {
  const rect = document.createElementNS("http://www.w3.org/2000/svg", "rect");
  rect.setAttribute("x", x);
  rect.setAttribute("y", y);
  rect.setAttribute("width", width);
  rect.setAttribute("height", height);
  roiBoxes.append(rect);

  const text = document.createElementNS("http://www.w3.org/2000/svg", "text");
  text.setAttribute("x", x);
  text.setAttribute("y", y - 4);
  text.textContent = label;
  roiBoxes.append(text);
}

for (const [label] of roiBones) {
  const item = document.createElement("li");
  const bone = document.createElement("span");
  bone.textContent = label;
  const stage = document.createElement("strong");
  stage.textContent = "—";
  item.append(bone, stage);
  stageList.append(item);
}

const steps = [
  {
    mode: "INPUT IMAGE",
    effect: "",
    image: "./static/images/hand_xray_display.png",
    imageAlt: "ภาพเอกซเรย์มือก่อนตรวจจับ",
    statusLabel: "MODEL INPUT",
    statusValue: "Hand X-ray",
    detectionLabel: "HAND ROI",
    title: "Input — Hand X-ray",
    text: "รับภาพเอกซเรย์มือและข้อมูลเพศ (M/F) เพื่อใช้เป็นข้อมูลนำเข้าสำหรับการประเมิน",
    tags: ["Hand X-ray", "Gender (M/F)"],
  },
  {
    mode: "HAND DETECTION",
    effect: "detect",
    image: "./static/images/hand_crop.png",
    imageAlt: "ภาพเอกซเรย์มือหลังครอบตัดให้พอดีกับมือ",
    statusLabel: "IMAGE PREPARATION",
    statusValue: "Hand crop",
    detectionLabel: "HAND ROI",
    title: "Step 01 — Detection",
    text: "รับภาพเอกซเรย์มือ แล้วใช้ YOLO ตรวจจับกรอบมือและครอบตัดให้พอดีกับขอบเขตมือ จากนั้นปรับความคมชัดด้วย CLAHE",
    tags: ["YOLO hand detection", "Tight hand crop", "CLAHE"],
  },
  {
    mode: "SEGMENTATION",
    effect: "segment",
    image: "./static/images/hand_crop.png",
    imageAlt: "ภาพมือที่ครอบตัดสำหรับแสดงขั้นตอน segmentation",
    statusLabel: "HAND MASK + PADDING",
    statusValue: "600 × 600",
    detectionLabel: "HAND MASK",
    title: "Step 02 — Segmentation",
    text: "ใช้ YOLO Segmentation แยกมือจริงออกจากพื้นหลัง ครอบตัดให้เหลือเฉพาะมือ และเติม padding สีดำให้เป็นภาพสี่เหลี่ยม 600 × 600 pixels ก่อนตรวจจับตำแหน่งกระดูก",
    tags: ["YOLO Segmentation", "Hand-shaped mask", "Black padding", "600 × 600"],
  },
  {
    mode: "TW3 ROI DETECTION",
    effect: "roi",
    image: "./static/images/hand_crop.png",
    imageAlt: "ภาพมือพร้อมกรอบ ROI กระดูก 13 ตำแหน่ง",
    statusLabel: "DETECTED REGIONS",
    statusValue: "13 ROIs",
    detectionLabel: "13 ROI BOXES",
    title: "Step 03 — Detect 13 Bone ROIs",
    text: "ใช้ YOLO TW3 Detection ตรวจจับกรอบกระดูก RUS ทั้ง 13 ตำแหน่ง แล้วตัดภาพ ROI แยกตามตำแหน่งสำหรับนำไปประมวลผลต่อ",
    tags: ["YOLO TW3 Detection", "13 bounding boxes", "13 bone ROIs"],
  },
  {
    mode: "ASSESSMENT OUTPUT",
    effect: "output",
    image: "./static/images/hand_crop.png",
    imageAlt: "ภาพมือประกอบการแสดงลำดับผลประเมิน",
    statusLabel: "OUTPUT FLOW",
    statusValue: "TW3 → RUS",
    detectionLabel: "ASSESSMENT",
    title: "Output — Bone Age Assessment",
    text: "นำ Stage ที่ทำนายได้ไปเทียบคะแนน TW3 รวมเป็น RUS Score และแปลงคะแนนเป็นอายุกระดูก",
    tags: ["Predicted Stage", "TW3 / RUS Score", "Bone Age"],
  },
];

let currentStep = 0;
let timer = null;

function showStep(index) {
  currentStep = index;
  const step = steps[index];

  workflowViewer.className = `workflow-viewer ${step.effect}`.trim();
  workflowImage.src = step.image;
  workflowImage.alt = step.imageAlt;
  workflowMode.textContent = step.mode;
  statusLabel.textContent = step.statusLabel;
  statusValue.textContent = step.statusValue;
  detectionLabel.textContent = step.detectionLabel;
  workflowTitle.textContent = step.title;
  workflowText.textContent = step.text;
  workflowProgress.style.width = `${((index + 1) / steps.length) * 100}%`;
  workflowResult.hidden = index !== steps.length - 1;

  workflowTags.replaceChildren(
    ...step.tags.map((tag) => {
      const element = document.createElement("span");
      element.className = "workflow-tag";
      element.textContent = tag;
      return element;
    }),
  );

  workflowButtons.forEach((button, buttonIndex) => {
    button.classList.toggle("active", buttonIndex === index);
    button.classList.toggle("done", buttonIndex < index);
    button.setAttribute("aria-pressed", String(buttonIndex === index));
  });
}

function stopWorkflow() {
  if (timer !== null) {
    window.clearInterval(timer);
    timer = null;
  }
  playButton.textContent = "▷ Play Workflow";
  playButton.setAttribute("aria-pressed", "false");
}

workflowButtons.forEach((button) => {
  button.addEventListener("click", () => {
    stopWorkflow();
    showStep(Number(button.dataset.step));
  });
});

playButton.addEventListener("click", () => {
  if (timer !== null) {
    stopWorkflow();
    return;
  }

  if (currentStep === steps.length - 1) {
    showStep(0);
  }

  playButton.textContent = "Ⅱ Pause Workflow";
  playButton.setAttribute("aria-pressed", "true");
  timer = window.setInterval(() => {
    if (currentStep >= steps.length - 1) {
      stopWorkflow();
      return;
    }

    showStep(currentStep + 1);
    if (currentStep === steps.length - 1) {
      stopWorkflow();
    }
  }, 2500);
});

showStep(0);

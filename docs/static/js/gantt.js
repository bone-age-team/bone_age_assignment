const statusClasses = ["done", "in-progress", "not-started"];
const statusLabels = {
  done: "ทำแล้ว",
  "in-progress": "กำลังทำ",
  "not-started": "ยังไม่ทำ",
};
const progressGroups = ["preparation", "model", "report"];

const bars = [...document.querySelectorAll(".gantt-bar")];

function getTaskProgress(start, span, currentWeek) {
  return Math.max(0, Math.min(100, ((currentWeek - start) / span) * 100));
}

function getProgress(items, currentWeek) {
  if (items.length === 0) return 0;
  const total = items.reduce((sum, item) => {
    const span = Number(item.style.getPropertyValue("--week-span"));
    const start = Number(item.style.getPropertyValue("--week-start"));
    return sum + getTaskProgress(start, span, currentWeek);
  }, 0);
  return Math.round(total / items.length);
}

function updateCurrentMarker(today, monthOffset, formattedDate) {
  const chart = document.querySelector(".gantt-chart");
  const labelWidth = Number.parseFloat(
    getComputedStyle(chart).getPropertyValue("--label-width"),
  );
  const monthPosition =
    monthOffset * 4 +
    ((today.getDate() - 1) / new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate()) * 4;
  const trackWidth = chart.clientWidth - labelWidth;
  const position = Math.max(0, Math.min(40, monthPosition));
  const marker = document.getElementById("currentMarker");
  marker.style.left = `${labelWidth + (trackWidth * position) / 40}px`;
  marker.title = `ตำแหน่งปัจจุบัน · ${formattedDate}`;
}

function updateSchedule() {
  const today = new Date();
  const monthOffset =
    (today.getFullYear() - 2026) * 12 + today.getMonth() - 5;
  const currentWeek =
    monthOffset < 0
      ? 0
      : monthOffset >= 10
        ? 41
        : monthOffset * 4 + Math.min(4, Math.ceil(today.getDate() / 7));
  const statusCounts = { done: 0, "in-progress": 0, "not-started": 0 };

  bars.forEach((bar) => {
    const start = Number(bar.style.getPropertyValue("--week-start"));
    const end = start + Number(bar.style.getPropertyValue("--week-span"));
    const status = bar.dataset.completed === "true"
      ? "done"
      : currentWeek < start
        ? "not-started"
        : currentWeek >= end
          ? "done"
          : "in-progress";
    statusCounts[status] += 1;
    const period = bar
      .getAttribute("aria-label")
      .replace(/^(ทำแล้ว|กำลังทำ|ยังไม่ทำ) · /, "");

    bar.classList.remove(...statusClasses);
    bar.classList.add(status);
    bar.setAttribute("aria-label", `${statusLabels[status]} · ${period}`);
  });

  const overallProgress = getProgress(bars, currentWeek);
  document.getElementById("overallProgress").textContent = `${overallProgress}%`;
  document.getElementById("progressRing").style.setProperty("--progress", `${overallProgress}%`);
  document.getElementById("progressRing").setAttribute(
    "aria-label",
    `ความคืบหน้าตามแผน ${overallProgress} เปอร์เซ็นต์`,
  );
  document.getElementById("doneCount").textContent = statusCounts.done;
  document.getElementById("activeCount").textContent = statusCounts["in-progress"];
  document.getElementById("pendingCount").textContent = statusCounts["not-started"];

  progressGroups.forEach((group) => {
    const items = bars.filter((bar) => bar.dataset.progressGroup === group);
    const progress = getProgress(items, currentWeek);
    const summary = document.querySelector(`[data-progress-group="${group}"].progress-item`);
    summary.querySelector(".progress-percent").textContent = `${progress}%`;
    summary.querySelector(".progress-fill").style.width = `${progress}%`;
    const track = summary.querySelector(".progress-track");
    track.setAttribute("aria-valuenow", progress);
    track.setAttribute(
      "aria-label",
      `${summary.querySelector(".progress-item-title").textContent.trim()} ${progress}%`,
    );
  });

  const formattedDate = new Intl.DateTimeFormat(
    "th-TH",
    { day: "numeric", month: "long", year: "numeric" },
  ).format(today);
  document.getElementById("statusDate").textContent = formattedDate;
  document.getElementById("progressDate").textContent = formattedDate;
  updateCurrentMarker(today, monthOffset, formattedDate);
}

updateSchedule();
window.addEventListener("resize", updateSchedule);
window.setInterval(updateSchedule, 60_000);
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) updateSchedule();
});

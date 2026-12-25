const bones = [
  [
    "R",
    "Radius",
    "wrist",
    152,
    393,
    66,
    55,
    "กระดูกปลายแขนด้านนิ้วหัวแม่มือ",
  ],
  ["U", "Ulna", "wrist", 120, 396, 35, 36, "กระดูกปลายแขนด้านนิ้วก้อย"],
  [
    "MC1",
    "First metacarpal",
    "thumb",
    213,
    332,
    37,
    35,
    "กระดูกฝ่ามือนิ้วหัวแม่มือ",
  ],
  [
    "PP1",
    "Thumb proximal phalanx",
    "thumb",
    287,
    263,
    35,
    30,
    "กระดูกนิ้วหัวแม่มือชิ้นต้น",
  ],
  [
    "DP1",
    "Thumb distal phalanx",
    "thumb",
    326,
    218,
    30,
    28,
    "กระดูกนิ้วหัวแม่มือชิ้นปลาย",
  ],
  [
    "MC3",
    "Third metacarpal",
    "middle",
    166,
    210,
    30,
    32,
    "กระดูกฝ่ามือนิ้วกลาง",
  ],
  [
    "PP3",
    "Middle finger proximal phalanx",
    "middle",
    166,
    187,
    37,
    34,
    "กระดูกนิ้วกลางชิ้นต้น",
  ],
  [
    "MP3",
    "Middle finger middle phalanx",
    "middle",
    177,
    105,
    31,
    29,
    "กระดูกนิ้วกลางชิ้นกลาง",
  ],
  [
    "DP3",
    "Middle finger distal phalanx",
    "middle",
    183,
    45,
    30,
    26,
    "กระดูกนิ้วกลางชิ้นปลาย",
  ],
  [
    "MC5",
    "Fifth metacarpal",
    "little",
    102,
    249,
    28,
    30,
    "กระดูกฝ่ามือนิ้วก้อย",
  ],
  [
    "PP5",
    "Little finger proximal phalanx",
    "little",
    87,
    229,
    33,
    30,
    "กระดูกนิ้วก้อยชิ้นต้น",
  ],
  [
    "MP5",
    "Little finger middle phalanx",
    "little",
    53,
    177,
    30,
    28,
    "กระดูกนิ้วก้อยชิ้นกลาง",
  ],
  [
    "DP5",
    "Little finger distal phalanx",
    "little",
    34,
    145,
    27,
    26,
    "กระดูกนิ้วก้อยชิ้นปลาย",
  ],
];

const colors = {
  wrist: "#67e4ef",
  thumb: "#f8db72",
  middle: "#9bf2ad",
  little: "#d9a9ff",
};

const groups = [
  ["all", "All bones"],
  ["wrist", "Wrist"],
  ["thumb", "Thumb"],
  ["middle", "Middle"],
  ["little", "Little"],
];

let group = "all";
let selected = null;

const imageURL = document.getElementById("heroFilm").dataset.image;

for (const id of ["heroFilm", "explorerFilm"]) {
  const el = document.getElementById(id);
  el.innerHTML =
    '<img alt="Hand radiograph"><svg class="overlay" viewBox="0 0 390 500" aria-hidden="true"></svg>';
  el.querySelector("img").src = imageURL;
}

function draw() {
  for (const id of ["heroFilm", "explorerFilm"]) {
    document.querySelector(`#${id} .overlay`).innerHTML = bones
      .map(([n, title, g, x, y, w, h]) => {
        const state =
          id === "heroFilm"
            ? ""
            : group !== "all" && group !== g
              ? "hidden"
              : selected && selected !== n
                ? "muted"
                : selected === n
                  ? "selected"
                  : "";

        return `<rect class="region ${state}" x="${x}" y="${y}" width="${w}" height="${h}" rx="2" stroke="${colors[g]}"/><text class="${state}" x="${x}" y="${n === "MC3" || n === "MC5" ? y + h + 12 : y - 4}" fill="${colors[g]}">${n}</text>`;
      })
      .join("");
  }

  document.querySelectorAll(".tab").forEach((button) => {
    button.setAttribute("aria-pressed", String(button.dataset.group === group));
  });

  document.querySelectorAll(".bone").forEach((button) => {
    button.hidden = group !== "all" && button.dataset.group !== group;
    button.setAttribute(
      "aria-pressed",
      String(button.dataset.id === selected),
    );
  });

  const selectedBone = bones.find((bone) => bone[0] === selected);
  document.getElementById("boneTitle").textContent = selectedBone
    ? `${selectedBone[0]} · ${selectedBone[1]}`
    : group === "all"
      ? "All 13 bones"
      : groups.find((item) => item[0] === group)[1];
  document.getElementById("boneDesc").textContent = selectedBone
    ? selectedBone[7]
    : "เลือกกระดูกเพื่อแสดงตำแหน่งบนภาพรังสี";
  document.getElementById("viewStatus").textContent = selectedBone
    ? `${selectedBone[0]} / SELECTED`
    : `${bones.filter((bone) => group === "all" || bone[2] === group).length} REGIONS`;
}

for (const [boneGroup, name] of groups) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "tab";
  button.dataset.group = boneGroup;
  button.textContent = name;
  button.onclick = () => {
    group = boneGroup;
    selected = null;
    draw();
  };
  document.getElementById("tabs").append(button);
}

for (const [id, title, boneGroup] of bones) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "bone";
  button.dataset.id = id;
  button.dataset.group = boneGroup;
  button.style.setProperty("--dot", colors[boneGroup]);
  button.innerHTML = '<span class="dot"></span>' + id;
  button.onclick = () => {
    selected = selected === id ? null : id;
    draw();
  };
  document.getElementById("boneGrid").append(button);
}

draw();

const workflowTabs = [...document.querySelectorAll(".workflow-tab")];
const workflowPages = [...document.querySelectorAll(".workflow-page")];

function showWorkflow(index) {
  const activeIndex = (index + workflowTabs.length) % workflowTabs.length;
  workflowTabs.forEach((tab, tabIndex) => {
    const active = tabIndex === activeIndex;
    tab.setAttribute("aria-selected", String(active));
    tab.tabIndex = active ? 0 : -1;
    workflowPages[tabIndex].hidden = !active;
  });
}

workflowTabs.forEach((tab, index) => {
  tab.addEventListener("click", () => showWorkflow(index));
  tab.addEventListener("keydown", (event) => {
    if (
      event.key === "ArrowRight" ||
      event.key === "ArrowLeft" ||
      event.key === "Home" ||
      event.key === "End"
    ) {
      event.preventDefault();
      const nextIndex =
        event.key === "Home"
          ? 0
          : event.key === "End"
            ? workflowTabs.length - 1
            : (index +
                (event.key === "ArrowRight" ? 1 : -1) +
                workflowTabs.length) %
              workflowTabs.length;
      showWorkflow(nextIndex);
      workflowTabs[nextIndex].focus();
    }
  });
});

const menu = document.getElementById("menu");
const nav = document.getElementById("navlinks");

menu.onclick = () => {
  menu.setAttribute("aria-expanded", String(nav.classList.toggle("open")));
};

nav.querySelectorAll("a").forEach((link) => {
  link.addEventListener("click", () => {
    nav.classList.remove("open");
    menu.setAttribute("aria-expanded", "false");
  });
});

// Keep only the last selected hero navigation link blue.
(() => {
  const links = [...document.querySelectorAll(".actions .pill")];
  const choose = (link) => {
    links.forEach((action) => {
      action.classList.toggle("is-active", action === link);
      action.removeAttribute("aria-current");
    });

    if (link.getAttribute("href").startsWith("#")) {
      link.setAttribute("aria-current", "location");
    }
  };

  links.forEach((link) => {
    link.addEventListener("click", () => choose(link));
  });

  document.querySelectorAll(".navlinks a").forEach((link) => {
    link.addEventListener("click", () => {
      const label = link.textContent.trim();
      const match = links.find((action) => action.textContent.trim() === label);
      if (match) choose(match);
    });
  });
})();

const snowContainer = document.createElement("div");
snowContainer.className = "snowfall";
snowContainer.setAttribute("aria-hidden", "true");

const snowflakeSymbols = ["❄", "❅", "❆", "✦"];
const snowflakeCount = 32;

for (let index = 0; index < snowflakeCount; index += 1) {
  const snowflake = document.createElement("span");
  snowflake.className = "snowflake";
  snowflake.textContent = snowflakeSymbols[index % snowflakeSymbols.length];
  snowflake.style.setProperty("--snow-left", `${Math.random() * 100}%`);
  snowflake.style.setProperty("--snow-size", `${10 + Math.random() * 12}px`);
  snowflake.style.setProperty("--snow-opacity", `${0.3 + Math.random() * 0.45}`);
  snowflake.style.setProperty("--snow-duration", `${9 + Math.random() * 12}s`);
  snowflake.style.setProperty("--snow-delay", `${Math.random() * -20}s`);
  snowflake.style.setProperty("--snow-drift", `${-45 + Math.random() * 90}px`);
  snowContainer.append(snowflake);
}

document.body.append(snowContainer);

const tones = {
  formal: n => [`${n} request the pleasure of your company at their wedding.`, "Kindly reply"],
  friendly: n => [`${n} are getting married and would love you to be there!`, "Let us know"],
  playful: n => [`${n} are tying the knot. There will be cake.`, "Tell us if you’re in"]
};
function write() {
  const f = $("gen").elements;
  const names = f.names.value.trim() || "Sam and Alex";
  const [opening, ask] = tones[f.tone.value](names);
  const by = f.date.value ? " by " + new Date(f.date.value + "T12:00").toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }) : "";
  $("out").value = [opening, "",
    `${ask}${by}${f.link.value.trim() ? " at " + f.link.value.trim() : ""}.`,
    f.meals.checked ? "Please include your meal choice and any dietary needs." : "",
    f.adults.checked ? "We love your little ones, but our day will be for adults only." : ""
  ].filter((line, i) => line || i === 1).join("\n");
}
$("gen").oninput = write;
$("gen").onsubmit = e => e.preventDefault();
$("copy").onclick = () => navigator.clipboard.writeText($("out").value).then(() => $("copied").textContent = "Copied", () => $("copied").textContent = "Press and hold the text to copy it.");
write();

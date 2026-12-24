document.querySelectorAll(".arrows button").forEach(b => b.onclick = () => {
  const t = document.getElementById("track");
  t.scrollBy({ left: Number(b.dataset.dir) * (t.querySelector(".slide").offsetWidth + 13), behavior: "smooth" });
});

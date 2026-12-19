$("nav").innerHTML = names
  .map(
    (s, i) =>
      '<a href="/?' +
      (7 + i) +
      '" class="' +
      (num === 7 + i ? "active" : "") +
      '">' +
      pad(7 + i) +
      " " +
      s +
      "</a>",
  )
  .join("");
$("top").innerHTML =
  '<div class="bar"><h1><span class="blue">#' +
  pad(num) +
  "</span>　" +
  [
    "人与物图片轨迹溯源",
    "全脸遮挡与超大包裹提示",
    "用一句话查抓拍图片",
    "统一预警与人工复核",
  ][num - 7] +
  "</h1><small>" +
  (num === 10 ? "模拟提示 · 本机留痕" : "AI 样图 · 支持本地换图") +
  '</small></div><div class="steps">' +
  steps[num - 7]
    .split("|")
    .map((s, i) => "<span><b>0" + (i + 1) + "</b>　" + s + "</span>")
    .join("") +
  "</div>";
document.body.insertAdjacentHTML("beforeend", '<dialog id="pop"></dialog>');
// Existing inline controls expect global handlers. Load only the selected screen.
function loadScript(path) {
  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "/static/src/" + path + ".js";
    script.onload = resolve;
    script.onerror = () => reject(new Error("无法加载 " + path));
    document.head.appendChild(script);
  });
}

async function boot() {
  if (num === 10) {
    await loadScript("compat/reviewLog");
    await loadScript("compat/review");
    return desk();
  }
  await loadScript(num === 8 ? "compat/observation" : "views/retrieval");
  try {
    const r = await fetch("/camera_frames/manifest.json");
    if (r.ok) {
      const items = await r.json();
      if (Array.isArray(items) && items.length) {
        lib = items.map((m) => ({
          src: "/camera_frames/" + m.file,
          date: localDay(),
          cam: m.cam,
          time: m.time,
        }));
        target = lib.find((x) => x.cam === 6) || lib[0];
        cameraGalleryReady = true;
      }
    }
  } catch {}
  if (num === 8) setup8();
  else initSearch();
}
boot();

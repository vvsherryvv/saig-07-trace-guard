function addPanel() {
  return (
    "<details><summary>📁 管理图库（当前 " +
    lib.length +
    " 张）· 点此追加自己的照片</summary>" +
    line(
      '<select id="camera">' +
        options(false) +
        "</select>" +
        dateInput("importDay") +
        clock("stamp", "15:00") +
        "每张间隔 1 分钟" +
        file("addFiles", true, "📤 追加照片到图库") +
        btn("清空图库", "clearLib()"),
    ) +
    "<small>仅保留在当前页面，不上传云端。请勿使用真实监控图片。</small></details>"
  );
}
function clearLib() {
  if (num === 7) $("route").innerHTML = "";
  clearInterval(playback);route=[];lib = [];
  results = [];
  serial++;
  $("library").innerHTML = addPanel();
  $("out").innerHTML = "图库已清空";
}
async function addFiles(files) {
  let cam = +$("camera").value,
    t = $("stamp").valueAsNumber / 60000;
  if (!Number.isFinite(t) || files.length + lib.length > 160)
    return alert("请检查时间和数量，最多 160 张");
  let date = $("importDay").value;
  if (!date) return alert("请选择日期");
  for (let f of files) {
    let day = new Date(date + "T00:00:00Z");
    day.setUTCMinutes(t);
    lib.push({
      cam,
      date: day.toISOString().slice(0, 10),
      time: time(t++),
      src: await read(f),
    });
  }
  $("library").innerHTML = addPanel();
  search();
}
function selectTarget(i) {
  target = lib[i] || lib[0];
  initSearch();
}
async function custom(files) {
  if (!files.length) return;
  target = {
    src: await read(files[0]),
    cam: +$("qc").value,
    date: $("queryDay").value || localDay(),
    time: $("qt").value || "00:00",
  };
  initSearch();
}
function initSearch() {
  let q =
    num === 7
      ? '<div class="grid"><div>' +
        card(
          "目标参考图 · " + cams[target.cam] + " " + target.time,
          line(
            (cameraGalleryReady
              ? '<span class="tag-label">切换监控参考帧：</span>' +
                [
                  ["红衣背包 (C07)", "C07_01.jpg"],
                  ["黄色行李箱 (C09)", "C09_01.jpg"],
                  ["绿色电动车 (C09)", "C09_02.jpg"],
                  ["白色面具 (C08)", "C08_01.jpg"],
                ]
                  .map(([s, fname]) => [s, lib.findIndex((x) => x.src.endsWith("/" + fname))])
                  .filter(([, i]) => i >= 0)
                  .map(([s, i]) =>
                    btn(
                      s,
                      "selectTarget(" + i + ")",
                      target.src === lib[i]?.src ? "active" : "",
                    ),
                  )
                  .join("")
              : "") + file("custom", false, "📤 上传目标照片"),
          ) +
            '<div class="photo"><img class="hero" style="max-height:310px;aspect-ratio:auto" src="' +
            target.src +
            '">' +
            (target.box
              ? boxMark(target.box)
              : mode === "衣物"
                ? "<i></i>"
                : "") +
            "</div>" +
            line(
              '<span class="tag-label">按什么找：</span>' +
                [
                  ["衣物", "🧥 按衣物找人"],
                  ["物品", "🎒 按物品找物"],
                ]
                  .map(([val, lbl]) =>
                    btn(
                      lbl,
                      "mode='" + val + "';initSearch()",
                      mode === val ? "active" : "",
                    ),
                  )
                  .join("") +
                '<select id="count"><option value="3">找最像的前 3 张</option><option value="8">找最像的前 8 张</option><option value="160">看全部候选</option></select>' +
                btn("🔍 开始找轨迹", "search()", "primary"),
            ) +
            '<details class="adv-box"><summary>🔧 高级调整（框选衣物/物品 · 改时间点位 · 最低相似分）</summary>' +
            line(
              btn("✂️ 框选参考区域", "selectArea(-1)") +
                btn("调整图库选区", "galleryAreas()") +
                btn("⬇ 导出轨迹 CSV", "exportRoute()"),
            ) +
            line(
              '<select id="qc">' +
                options(false) +
                "</select>" +
                dateInput("queryDay", target.date) +
                clock("qt", target.time) +
                '<label>最低相似分 <input type="number" min="0" max="100" id="floor" value="' +
                (mode === "衣物" ? 40 : 50) +
                '"></label>',
            ) +
            "<small>只框选衣物或物品，请避开人脸/头部。调低相似分可看到更多候选图。</small></details>",
        ) +
        '</div><div id="route"></div></div>'
      : card(
          "🔍 中文一句话搜 12 路全天候监控帧（共 " + lib.length + " 帧 · 含晴/雨/雪）",
          line(
            '<input class="stretch" id="text" value="红外套双肩包" placeholder="直接搜监控目标或天气，如：红外套双肩包、黄色行李箱、白色面具、大纸箱包裹、雨天、大雪、肢体冲突、老人倒地、手持长刀" onkeydown="if(event.key===\'Enter\')search()">' +
              btn("🔍 查找监控帧", "search()", "primary"),
          ) +
            line(
              '<span class="tag-label">全天候热词直搜：</span>' +
                [
                  "红外套双肩包",
                  "黄色行李箱",
                  "白色面具",
                  "大纸箱包裹",
                  "雨天街景",
                  "大雪步行街",
                  "肢体冲突",
                  "老人倒地",
                  "密集人群",
                  "电动车穿行",
                ]
                  .map((q) => btn(q, "quick('" + q + "')"))
                  .join(""),
            ) +
            '<details class="adv-box"><summary>🔧 按点位 / 时间段 / 相似度进一步筛选 <span id="explain" class="blue" style="font-weight:400;margin-left:8px"></span></summary>' +
            line(
              '<select id="filter">' +
                options() +
                "</select>" +
                clock("from", "00:00") +
                "至" +
                clock("to", "23:59") +
                '<label>最低相似分 <input type="number" min="0" max="100" id="floor" value="18"></label>' +
                btn("应用筛选", "search()", "primary"),
            ) +
            "<small>所有候选均来自 C01–C12 全天候监控视频逐帧抽图（一帧一图，含 C10–C12 雨雪点位）。调低最低分可查看全部排序。</small></details>",
        );
  $("app").innerHTML =
    q +
    (num === 7 ? '<div id="explain" class="blue" style="margin-bottom:8px"></div>' : "") +
    '<div id="out"></div><div class="card" id="library">' +
    addPanel() +
    "</div>";
  if (num === 7) {
    $("qc").value = target.cam;
    for (let id of ["qc", "qt", "queryDay"])
      $(id).onchange = () => {
        if ($("qt").value && $("queryDay").value) {
          target = {
            ...target,
            cam: +$("qc").value,
            time: $("qt").value,
            date: $("queryDay").value,
          };
          search();
        }
      };
  }
  $("floor").onchange = search;
  search();
}
function quick(q) {
  $("text").value = q;
  search();
}
function point(i) {
  let j = route.findIndex((r) => r.cam === i);
  if (j >= 0) preview(j);
}
function preview(i) {
  let r = (num === 7 ? route : results)[i];
  modal(
    '<img class="hero" src="' +
      r.src +
      '">' +
      line(
        cams[r.cam] +
          "　" +
          r.time +
          "　" +
          btn("导出图片", "save(" + i + ")", "primary") +
          (num === 7 && r !== target
            ? btn("排除此图", "exclude(" + i + ")")
            : ""),
      ),
  );
}
function save(i) {
  let r = (num === 7 ? route : results)[i];
  download(
    r.src,
    "C" +
      pad(r.cam + 1) +
      "-" +
      r.time.replace(":", "") +
      "." +
      (r.src.startsWith("data:") ? r.src.split(";")[0].split("/")[1] : "png"),
  );
}
function exclude(i) {
  clearInterval(playback);
  route.splice(i, 1);
  $("pop").close();
  drawRoute();
}
function drawRoute() {
  $("route").innerHTML = card(
    "候选轨迹 · " + route.length + " 张",
    map(route.map((r) => r.cam)) +
      line(
        route
          .map((r, i) =>
            btn(
              "C" + pad(r.cam + 1) + " " + r.date.slice(5) + " " + r.time,
              "preview(" + i + ")",
            ),
          )
          .join(" → "),
      ) +
      line(
        btn("逐点回放", "playRoute()") + btn("停止", "clearInterval(playback)"),
      ) +
      "<small>按抓拍日期和时间排序，虚线仅连接点位。点击图片排除误匹配。</small>" +
      route
        .slice(0, 5)
        .map(
          (r, i) =>
            '<div class="track">' +
            r.time +
            "　" +
            cams[r.cam] +
            "　" +
            (r === target ? "参考图" : "相似分 " + r.score) +
            "</div>",
        )
        .join(""),
  );
  $("pictures").innerHTML = route
    .map((r, i) =>
      tile(
        r,
        "preview(" + i + ")",
        r === target ? "参考图" : "相似分 " + r.score,
      ),
    )
    .join("");
}
async function search() {
  let ticket = ++serial,
    start = performance.now(),
    pool = lib.filter((r) => num === 9 || r.src !== target.src),
    q = target.src;
  clearInterval(playback);
  route = [];
  results = [];
  $("explain").textContent = "";
  $("out").innerHTML = "正在本机检索…";
  if (num === 7) $("route").innerHTML = "";
  try {
    if (num === 9) {
      q = $("text").value;
      let a = $("from").value,
        b = $("to").value,
        c = +$("filter").value;
      const parsed = parseConditions(q, cams);
      let k = parsed.cam;
      if (c >= 0 && k >= 0 && k !== c)
        throw Error("描述与下拉点位冲突，请调整筛选");
      if (!a || !b) throw Error("请填写完整筛选时间");
      $("explain").textContent =
        "描述时间 " +
        parsed.label +
        "　界面时段 " +
        a +
        " 至 " +
        b +
        "　" +
        (cams[Math.max(k, c)] || "全部点位");
      pool = pool.filter(
        (r) =>
          parsed.accept(r.time) &&
          inRange(r.time, a, b) &&
          (c < 0 || r.cam === c) &&
          (k < 0 || r.cam === k),
      );
    }
    if (!pool.length) throw Error("没有符合时间和点位的图片");
    let { scores, terms } = await api("search", {
      mode: num === 7 ? mode : "文字",
      query: q,
      box: target.box,
      boxes: pool.map((r) => r.box || null),
      images: pool.map((r) => r.src),
    });
    if (ticket !== serial) return;
    if (terms?.length)
      $("explain").textContent += "　识别词 " + terms.join("、");
    let threshold = Math.min(100, Math.max(0, +$("floor").value));
    results = pool
      .map((r, i) => ({ ...r, score: scores[i] }))
      .filter((r) => r.score >= threshold)
      .sort((a, b) => b.score - a.score);
    if (!results.length)
      throw Error("没有达到最低相似分的候选，请核对选区或调整条件");
    $("out").innerHTML = card(
      "候选图片　·　检索 " +
        pool.length +
        " 张　·　" +
        Math.round(performance.now() - start) +
        " ms　·　相似分仅供排序",
      '<div id="pictures" class="tiles ' +
        (num === 9 ? "row5" : "") +
        '"></div>',
    );
    $("pictures").dataset.query = num === 9 ? q : "";
    if (num === 7) {
      route = [target, ...results.slice(0, +$("count").value)].sort((a, b) =>
        timelineKey(a).localeCompare(timelineKey(b)),
      );
      drawRoute();
    } else
      $("pictures").innerHTML = results
        .slice(0, 15)
        .map(
          (r, i) =>
            "<div>" +
            tile(r, "preview(" + i + ")", "#" + (i + 1) + " · " + (cams[r.cam] || "") + " (" + r.score + ")") +
            line(
              '<label><input type="checkbox" class="batch" value="' +
                i +
                '">选择</label>' +
                btn("导出图片", "save(" + i + ")"),
            ) +
            "</div>",
        )
        .join("");
    if (num === 9)
      $("pictures").insertAdjacentHTML(
        "beforebegin",
        line(
          btn("全选当前结果", "selectAllResults()") +
            btn("导出所选 ZIP", "bundle()", "primary"),
        ),
      );
  } catch (e) {
    if (ticket === serial) $("out").textContent = e.message;
  }
}
function exportRoute() {
  if (!route.length) return alert("请先检索");
  const csv =
    "抓拍日期,时间,点位,相似分\n" +
    route
      .map((r) =>
        [r.date, r.time, cams[r.cam], r === target ? "参考图" : r.score].join(
          ",",
        ),
      )
      .join("\n");
  const url = URL.createObjectURL(
    new Blob(["\ufeff", csv], { type: "text/csv" }),
  );
  download(url, "候选轨迹.csv");
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
function playRoute() {
  clearInterval(playback);
  let i = 0;
  playback = setInterval(() => {
    if (i >= route.length) {
      clearInterval(playback);
      return;
    }
    $("route").querySelector("svg").outerHTML = map(
      route.slice(0, i + 1).map((r) => r.cam),
      route[i].cam,
    );
    Array.from($("pictures").children).forEach((el, j) =>
      el.classList.toggle("active", i === j),
    );
    i++;
  }, 800);
}
function selectAllResults() {
  const boxes = [...document.querySelectorAll(".batch")];
  let on = boxes.some((b) => !b.checked);
  boxes.forEach((b) => (b.checked = on));
}
async function bundle() {
  let items = [...document.querySelectorAll(".batch:checked")].map((el) => {
    const r = results[+el.value];
    return {
      src: r.src,
      stamp: "C" + pad(r.cam + 1) + "_" + r.date + "_" + r.time.replace(":", ""),
    };
  });
  if (!items.length) return alert("请先选择图片");
  try {
    const r = await fetch("/api/bundle", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ items }),
    });
    if (!r.ok)
      throw Error((await r.json()).detail || "导出失败，请减少图片数量");
    let url = URL.createObjectURL(await r.blob());
    download(url, "检索结果.zip");
    setTimeout(() => URL.revokeObjectURL(url), 3000);
  } catch (e) {
    alert(e.message);
  }
}

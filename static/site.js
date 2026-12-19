const $ = (s) => document.getElementById(s),
  num = Number(location.search.slice(1)) || 7,
  names = ["轨迹溯源", "遮面与包裹", "一句话查图", "统一复核"],
  cams = [
    "巴公房子大客流监控",
    "黎黄陂路车辆穿行监控",
    "巴公南广场姿态监控",
    "街心广场冲突监控",
    "街区异常聚集监控",
    "步行街手持物监控",
    "老街通道跨点溯源",
    "江滩步道遮面停留监控",
    "街区多目标语义监控",
    "雨雾低能见度街区监控",
    "大雪步行街监控",
    "雨雪突发冲突监控",
  ],
  steps = [
    "已接入 12 路全天候监控图库（一帧一图 · 含雨雪）|点参考画面或框选目标查找|右边看跨点轨迹，下方看相似帧",
    "默认接入 C08 江滩步道遮面连续帧|点「开启提示」进入实时值班模式|看顶部提醒与连续停留评分",
    "已汇总 C01–C12 全部监控抓拍帧（含晴/雨/雪）|直接打中文描述搜人/车/天气/异常|点图片放大核对或批量导出",
    "点击左侧点位或事件列表|看截图并点快捷语快速填说明|点确认/误报/已处置，一键出日报",
  ],
  pad = (n) => String(n).padStart(2, "0"),
  time = (n) => pad(Math.floor(n / 60) % 24) + ":" + pad(n % 60),
  src = (g, i) => "/sample_data/" + g + "/" + pad(i) + ".png",
  card = (title, html) =>
    '<section class="card"><h2>' + title + "</h2>" + html + "</section>",
  btn = (s, fn, cl = "") =>
    '<button class="' + cl + '" onclick="' + fn + '">' + s + "</button>",
  line = (s) => '<div class="line">' + s + "</div>",
  kpi = (o) =>
    '<div class="kpis">' +
    Object.entries(o)
      .map(([k, v]) => "<div><small>" + k + "</small><b>" + v + "</b></div>")
      .join("") +
    "</div>",
  options = (all = true) =>
    (all ? '<option value="-1">全部点位</option>' : "") +
    cams
      .map(
        (c, i) =>
          '<option value="' + i + '">C' + pad(i + 1) + " · " + c + "</option>",
      )
      .join(""),
  file = (fn, m = true, label = "📤 上传照片") =>
    '<label class="upload-btn"><span>' +
    label +
    '</span><input type="file" accept="image/jpeg,image/png,image/webp" ' +
    (m ? "multiple" : "") +
    ' onchange="' +
    fn +
    "(Array.from(this.files));this.value=''\"></label>",
  read = (f) =>
    new Promise((ok, bad) => {
      let r = new FileReader();
      r.onload = () => ok(r.result);
      r.onerror = bad;
      r.readAsDataURL(f);
    }),
  api = async (path, data) => {
    let r = await fetch("/" + path, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      }),
      j = await r.json();
    if (!r.ok) throw Error(j.detail);
    return j;
  },
  tile = (item, fn, caption, cl = "") =>
    btn(
      '<img src="' +
        item.src +
        '" data-role="' +
        (item === target ? "reference" : "candidate") +
        '" data-capture="' +
        item.date +
        "T" +
        item.time +
        '" data-point="' +
        item.cam +
        '"><b>' +
        caption +
        "</b><br><small>C" +
        pad(item.cam + 1) +
        " · " +
        item.date +
        " " +
        item.time +
        "</small>",
      fn,
      "tile " + cl,
    ),
  clock = (id, t) => '<input type="time" id="' + id + '" value="' + t + '">',
  inRange = (t, a, b) => (a <= b ? t >= a && t <= b : t >= a || t <= b),
  download = (url, n) => {
    let a = document.createElement("a");
    a.download = n;
    a.href = url;
    a.click();
  },
  esc = (s) =>
    s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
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
function modal(s) {
  $("pop").innerHTML =
    '<div class="bar"><b>人工核对</b>' +
    btn("关闭", "$(&quot;pop&quot;).close()") +
    "</div>" +
    s;
  $("pop").showModal();
}
function map(route = [], active = -1, fn = "point") {
  let pts = [
    [72, 54],
    [216, 54],
    [360, 54],
    [504, 54],
    [72, 144],
    [216, 144],
    [360, 144],
    [504, 144],
    [72, 234],
    [216, 234],
    [360, 234],
    [504, 234],
  ];
  return (
    '<svg viewBox="0 0 600 300" class="map"><defs><pattern id="p" width="60" height="40" patternUnits="userSpaceOnUse"><rect width="54" height="35" rx="5" fill="#152e47"/></pattern></defs><rect width="600" height="300" fill="url(#p)"/><path d="M550 0 Q460 164 596 300" stroke="#124a67" stroke-width="72" fill="none"/><path d="M0 100L600 65 M0 263L530 205 M80 0L220 300 M263 0L414 300 M0 165L510 145" stroke="#34516a" stroke-width="16" fill="none"/><text x="20" y="24" fill="#aad1ea" font-size="12">北 ↑　12 路全天候监控点位（C10–C12 雨雪）</text><polyline fill="none" stroke="#51ebc1" stroke-width="4" stroke-dasharray="9 4" points="' +
    route.filter((i) => pts[i]).map((i) => pts[i].join(",")).join(" ") +
    '"/>' +
    pts
      .map(
        ([x, y], i) =>
          '<g onclick="' +
          fn +
          "(" +
          i +
          ')" transform="translate(' +
          x +
          " " +
          y +
          ')"><circle r="14" fill="' +
          (active === i
            ? "#f59340"
            : route.includes(i)
              ? "#067e74"
              : i >= 9
                ? "#0e7490"
                : "#1169ad") +
          '" stroke="white" stroke-width="1.6"/><text text-anchor="middle" y="4" font-size="10.5" fill="white">' +
          pad(i + 1) +
          '</text><rect x="-58" y="16" width="116" height="21" rx="5" fill="#091425"/><text y="30" font-size="10" fill="white" text-anchor="middle">' +
          cams[i].slice(0, 8) +
          "</text></g>",
      )
      .join("") +
    "</svg>"
  );
}
const localDay = () => new Date().toLocaleDateString("sv-SE");
const dateInput = (id, value = localDay()) =>
  '<input type="date" id="' + id + '" value="' + value + '">';
let area8 = null,
  frameFiles = [],
  playback;
let lib = Array.from({ length: 32 }, (_, i) => ({
    src: src(i < 16 ? "a" : "b", (i % 16) + 1),
    date: localDay(),
    cam: Math.floor((i % 16) / 4),
    time: time(
      (i < 16 ? 902 : 840) + Math.floor((i % 16) / 4) * 10 + (i % 4) * 2,
    ),
  })),
  target = lib[0],
  mode = "物品",
  results = [],
  route = [],
  serial = 0,
  cameraGalleryReady = false;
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
let enabled = false,
  frames = [],
  current = 0,
  checks = [];
function setup8() {
  $("app").innerHTML =
    '<div class="grid"><div><div id="signal"></div><div id="view"></div></div><div>' +
    card(
      "📹 监控连续帧序列（C08 江滩步道遮面停留监控）",
      line(
        '<span class="tag-label">当前已加载监控抽帧，或手动导入：</span>' +
          file("load8", true, "📤 上传连续监控帧"),
      ) + '<div id="frames" class="tiles"></div>',
    ) +
    '<div id="stats"></div>' +
    card(
      "🔔 值班开关与时段设置（刷新默认关闭）",
      line(
        btn("🔔 开启值班提示", "toggle()", "primary").replace(
          "<button",
          '<button id="switch"',
        ) +
          btn("▶ 逐张播放", "play8()") +
          btn("⏹ 停止", "clearInterval(playback)"),
      ) +
        '<div class="param-grid">' +
        "<label>值班开始" +
        clock("lo", "14:00") +
        "</label>" +
        "<label>值班结束" +
        clock("hi", "17:00") +
        "</label>" +
        "<label>第一张时间" +
        clock("base", "15:00") +
        "</label>" +
        '<label>每张间隔(秒)<input id="gap" type="number" min="1" max="30" value="5"></label>' +
        '<label style="grid-column:span 2">遮面停留满几秒提醒<input id="limit" type="number" min="1" value="15"></label>' +
        "</div>" +
        "<small>按抓拍时间判断是否在值班时段内（支持跨午夜）。单张图无法判断持续停留。</small>",
    ) +
    card(
      "👮 人工复核确认（必须由人判断）",
      '<div class="review-disclaimer">系统仅作外观提示、不识别人脸与身份、不自动定性或处置，请值班人员核对画面后记录判断。</div>' +
      line(
        ["🔎 待核查", "✕ 排除提示", "👀 信息不足"]
          .map((s) => btn(s, "note8('" + s + "')"))
          .join(""),
      ) + '<div id="notes"></div>',
    ) +
    "</div></div>";
  for (let k of ["lo", "hi", "base", "gap", "limit"]) $(k).oninput = render8;
  load8([
    "/camera_frames/C08_01.jpg",
    "/camera_frames/C08_02.jpg",
    "/camera_frames/C08_03.jpg",
    "/camera_frames/C08_04.jpg",
  ]);
}
function play8() {
  clearInterval(playback);
  if (!frames.length) return;
  let i = 0;
  choose8(0);
  playback = setInterval(() => {
    i++;
    if (i >= frames.length) {
      clearInterval(playback);
      return;
    }
    choose8(i);
  }, 900);
}
function note8(s) {
  if (frames[current])
    $("notes").insertAdjacentHTML(
      "afterbegin",
      '<div class="track">' +
        $("stamp8").textContent +
        " · " +
        $("signal").textContent +
        " · " +
        s +
        "</div>",
    );
}
function toggle() {
  enabled = !enabled;
  $("switch").textContent = enabled ? "🔕 关闭值班提示" : "🔔 开启值班提示";
  $("switch").className = enabled ? "warn" : "primary";
  render8();
}
function demo8(i) {
  load8(Array.from({ length: 4 }, (_, j) => src("c", 4 * i + j + 1)));
}
async function load8(files, keep = false) {
  if(!files.length)return;
  if (!keep) {
    area8 = null;
    frameFiles = files;
  }
  if (!files.length) return;
  let ticket = ++serial;
  frames = [];
  current = 0;
  $("frames").innerHTML = $("stats").innerHTML = $("view").innerHTML = "";
  $("signal").textContent = "正在本机分析…";
  try {
    for (let f of files) {
      let url = typeof f === "string" ? f : await read(f),
        r = await api("observe", { src: url, box: area8 });
      if (ticket !== serial) return;
      frames.push({ ...r, src: url });
      current = frames.length - 1;
      render8();
    }
  } catch (e) {
    if(ticket!==serial)return;
    alert(e.message);
    $("signal").textContent = "分析中断，请检查文件";
  }
}
function choose8(i) {
  current = i;
  render8();
}
function render8() {
  let r = frames[current];
  if (!r) return;
  let gap = +$("gap").value,
    limit = +$("limit").value,
    base = $("base").valueAsNumber / 1000;
  let valid =
    Number.isFinite(base) &&
    Number.isInteger(gap) &&
    Number.isInteger(limit) &&
    gap >= 1 &&
    gap <= 30 &&
    limit > 0 &&
    $("lo").value &&
    $("hi").value;
  let stamp = (i) =>
    time(Math.floor((base + i * gap) / 60)) + ":" + pad((base + i * gap) % 60);
  let within = (i) =>
    valid && inRange(stamp(i).slice(0, 5), $("lo").value, $("hi").value);
  let elapsed = continuous(frames, current, within, gap);
  let reason =
    r.box >= 85
      ? "疑似携带超大包裹"
      : elapsed >= limit && limit > 0
        ? "疑似全脸遮挡持续停留"
        : "";
  let hit = enabled && within(current) && reason;
  $("signal").innerHTML =
    '<div class="notice ' +
    (hit ? "hot" : !enabled ? "off" : "") +
    '"><span>' +
    (!enabled
      ? "🔕 提示开关尚未打开（当前仅预览，不会提醒）"
      : !valid
        ? "⚠️ 请检查时段和间隔填写"
        : !within(current)
          ? "⏰ 不在值班时段内 · 暂不提醒"
          : !r.quality
            ? "ℹ️ 信息不足 · 选区过小或对比度过低"
            : hit
              ? "🚨 " + reason + " · 请人工复核"
              : "✅ 观察中 · 未触发提示") +
    "</span>" +
    (!enabled
      ? btn("🔔 点此开启值班提示", "toggle()", "primary")
      : btn("关闭提示", "toggle()")) +
    "</div>";
  $("view").innerHTML = card(
    '固定区域　<span id="stamp8">' +
      stamp(current) +
      "</span>　·　第 " +
      (current + 1) +
      " 张",
    '<div class="photo"><img class="hero" style="aspect-ratio:auto;max-height:none" src="' +
      r.src +
      '">' +
      (area8 ? boxMark(area8) : "") +
      "</div>" +
      line(
        btn("框选观察区域", "selectArea(-2)") +
          "<small>框住完整主体，适用于整段序列</small>",
      ) +
      line(
        btn("上一张", "choose8(" + Math.max(0, current - 1) + ")") +
          btn(
            "下一张",
            "choose8(" + Math.min(frames.length - 1, current + 1) + ")",
          ) +
          "<small>请将观察对象置于画面中央</small>",
      ),
  );
  $("frames").innerHTML = frames
    .map((f, i) =>
      btn(
        '<img src="' + f.src + '">' + stamp(i),
        "choose8(" + i + ")",
        "tile " + (i === current ? "active" : ""),
      ),
    )
    .join("");
  $("stats").innerHTML = card(
    "当前画面 · 相对匹配分",
    '<progress style="width:100%" max="' +
      Math.max(1, limit) +
      '" value="' +
      elapsed +
      '"></progress>' +
      kpi({
        全脸遮挡: r.mask + "%",
        大件包裹: r.box + "%",
        连续观察: elapsed + " 秒",
      }) +
      "<small>按选区颜色连续性估计停留，重复帧中断计时，包裹大小仅为外观估计，不判断身份、装束风格或包裹内容。</small>",
  );
}
let titles = [
  "客流密度升高",
  "车辆进入步行区",
  "疑似持续倒地",
  "疑似肢体冲突",
  "人数快速增加",
  "疑似长刀类物品",
  "相似外观候选",
  "疑似超大包裹",
  "中文查询候选",
];
const dateKey = () => new Date().toLocaleDateString("sv-SE"),
  day = dateKey(),
  key = "desk-v1-" + day;
let events = titles.map((title, i) => ({
  title,
  cam: i % 4,
  time: time(542 + i * 38),
  src:
    i < 6
      ? "/static/" + (i + 1) + ".png"
      : src(i === 7 ? "c" : "a", [1, 5, 2][i - 6]),
  id: pad(i + 1),
}));
let chosen = 0,
  filter = -1,
  historyLog = JSON.parse(localStorage.getItem(key) || "[]");
function statusOf(i) {
  return historyLog.filter((e) => e.i === i).at(-1)?.action || "待复核";
}
function selectEvent(i) {
  chosen = i;
  desk();
}
function station(i) {
  filter = i;
  chosen = i < 0 ? 0 : events.findIndex((e) => e.cam === i);
  desk();
}
function record(action) {
  let note = $("note").value.trim(),
    shift = $("shift").value.trim();
  if (!note || !shift) return alert("请填入值班席位与记录说明");
  if (day !== dateKey()) return alert("日期已变化，请刷新页面");
  let log = JSON.parse(localStorage.getItem(key) || "[]");
  let last = log.filter((e) => e.i === chosen).at(-1)?.action;
  if (last === action || (action === "已处置" && last !== "确认"))
    return alert("请先确认，且勿重复提交相同状态");
  log.push({
    i: chosen,
    action,
    shift,
    note,
    at: new Date().toLocaleString("zh-CN"),
  });
  localStorage.setItem(key, JSON.stringify(log));
  historyLog = log;
  desk();
}
function report() {
  let totals = ["待复核", "确认", "误报", "已处置"]
    .map((s) => s + " " + events.filter((e, i) => statusOf(i) === s).length)
    .join("　");
  return (
    day +
    " 江岸街区值班日报（模拟）\n提示 " +
    events.length +
    " 条　" +
    totals +
    "\n\n" +
    events
      .map(
        (e, i) =>
          "#" +
          e.id +
          " " +
          e.time +
          " " +
          cams[e.cam] +
          " · " +
          e.title +
          " · " +
          statusOf(i),
      )
      .join("\n") +
    "\n\n操作记录（按操作先后）\n" +
    historyLog
      .map(
        (e, j) =>
          j +
          1 +
          "  " +
          e.at +
          "  #" +
          pad(e.i + 1) +
          "  " +
          e.shift +
          "  " +
          e.action +
          "  " +
          e.note,
      )
      .join("\n")
  );
}
function daily() {
  modal(
    line(btn("下载日报", "saveDay()", "primary")) +
      "<pre>" +
      esc(report()) +
      "</pre>",
  );
}
function saveDay() {
  let url = URL.createObjectURL(
    new Blob(["\ufeff", report()], { type: "text/plain" }),
  );
  download(url, day + "-日报.txt");
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
function archive() {
  const keys = Object.keys(localStorage)
    .filter((k) => /^desk-v1-\d{4}-\d{2}-\d{2}-report$/.test(k))
    .sort()
    .reverse();
  modal(
    keys
      .map(
        (k) =>
          "<details><summary>" +
          k.slice(8, 18) +
          "</summary><pre>" +
          esc(localStorage.getItem(k)) +
          "</pre></details>",
      )
      .join(""),
  );
}
function desk() {
  let e = events[chosen],
    logs = historyLog.filter((a) => a.i === chosen);
  $("app").innerHTML =
    '<div class="bar"><b>' +
    day +
    '　模拟值班 · 共 9 条　<span class="green">待复核 ' +
    events.filter((_, i) => statusOf(i) === "待复核").length +
    "</span></b>" +
    line(
      btn("全部点位", "station(-1)") +
        btn("历史日报", "archive()") +
        btn("查看值班日报", "daily()", "primary"),
    ) +
    '</div><div class="grid"><div>' +
    card(
      "街区点位　·　" + (filter < 0 ? "全部" : cams[filter]),
      map([], e.cam, "station"),
    ) +
    card(
      "提示列表 · 点击查看截图",
      '<div class="list">' +
        events
          .map((a, i) =>
            filter < 0 || filter === a.cam
              ? btn(
                  '<img src="' +
                    a.src +
                    '"><span>#' +
                    a.id +
                    "　" +
                    a.title +
                    "<br><small>" +
                    a.time +
                    "　" +
                    cams[a.cam] +
                    "</small></span><b>" +
                    statusOf(i) +
                    "</b>",
                  "selectEvent(" + i + ")",
                  chosen === i ? "active" : "",
                )
              : "",
          )
          .join("") +
        "</div>",
    ) +
    "</div><div>" +
    card(
      "#" + e.id + "　" + e.title + "　·　" + statusOf(chosen),
      '<img class="hero" onclick="zoom10()" src="' +
        e.src +
        '">' +
        line(
          '<b class="blue">' +
            cams[e.cam] +
            "　" +
            e.time +
            "</b>" +
            btn("放大截图", "zoom10()"),
        ) +
        "<small>模拟事件时间与点位。原演示截图用于复核示例。</small>",
    ) +
    card(
      "👮 人工复核确认（必须由人判断）",
      '<div class="review-disclaimer">仅记录人工复核操作，系统不自动定性、不自动派单。历史保存在本机浏览器。</div>' +
      line(
        '<input id="shift" aria-label="席位" value="值班一席" maxlength="20" style="width:115px"><input id="note" class="stretch" maxlength="150" placeholder="填写或点下方快捷语填入核对说明">',
      ) +
        '<div class="quick-notes"><span class="tag-label">一键填入：</span>' +
        ["情况属实，已通知现场核查处理", "经看图核对正常，确认为误报", "已派附近巡逻人员到场处置完毕"]
          .map((t) => '<button type="button" onclick="$(\'note\').value=\'' + t + '\'">' + t + "</button>")
          .join("") +
        "</div>" +
        line(
          ["确认", "误报", "已处置"]
            .map((s, i) =>
              btn(s, "record('" + s + "')", ["primary", "", "warn"][i]),
            )
            .join(""),
        ) +
        logs
          .map(
            (l) =>
              '<div class="track">' +
              esc(l.at + " · " + l.shift + " · " + l.action + " · " + l.note) +
              "</div>",
          )
          .join("") +
        "<small>仅记录人工操作，不自动派单。历史保存在本浏览器。</small>",
    ) +
    "</div></div>";
  localStorage.setItem(key + "-report", report());
}
function zoom10() {
  modal('<img style="width:100%" src="' + events[chosen].src + '">');
}
async function boot() {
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
  else if (num === 10) desk();
  else initSearch();
}
boot();
function boxMark([a, b, c, d]) {
  return (
    '<i style="position:absolute;pointer-events:none;left:' +
    a * 100 +
    "%;top:" +
    b * 100 +
    "%;width:" +
    (c - a) * 100 +
    "%;height:" +
    (d - b) * 100 +
    '%"></i>'
  );
}
function galleryAreas() {
  modal(
    '<h2>选择图片调整区域</h2><div class="tiles">' +
      lib
        .map((r, i) =>
          tile(r, "selectArea(" + i + ")", r.box ? "已框选" : "选择区域"),
        )
        .join("") +
      "</div>",
  );
}
function selectArea(index) {
  const f = index === -2 ? frames[current] : index === -1 ? target : lib[index];
  let box = index === -2 ? area8 : f.box;
  modal(
    "<p>拖动框选" +
      (index === -2 ? "固定观察范围" : "衣物或物品，请避开头部") +
      '</p><div class="photo" style="width:fit-content;margin:auto;touch-action:none;cursor:crosshair" id="area"><img draggable="false" style="max-width:100%;max-height:58vh;display:block" src="' +
      f.src +
      '"><div id="mark">' +
      (box ? boxMark(box) : "") +
      "</div></div>" +
      line(
        btn("恢复默认", "applyArea(null)") +
          btn("应用选区", "applyArea()", "primary"),
      ),
  );
  let start;
  function pos(e) {
    let r = $("area").getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top].map((x, i) =>
      Math.max(0, Math.min(1, x / (i ? r.height : r.width))),
    );
  }
  $("area").onpointerdown = (e) => {
    start = pos(e);
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  $("area").onpointermove = (e) => {
    if (!start) return;
    let [x, y] = pos(e),
      [a, b] = start;
    box = [Math.min(x, a), Math.min(y, b), Math.max(x, a), Math.max(y, b)];
    $("mark").innerHTML = boxMark(box);
  };
  $("area").onpointerup = () => (start = null);
  window.applyArea = (v = box) => {
    if (v && (v[2] - v[0] < 0.02 || v[3] - v[1] < 0.02))
      return alert("选区过小");
    $("pop").close();
    if (index === -2) {
      area8 = v;
      load8(frameFiles, true);
    } else if (index === -1) {
      target = { ...target, box: v };
      initSearch();
    } else {
      f.box = v;
      search();
    }
  };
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

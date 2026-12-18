const $ = (s) => document.getElementById(s),
  num = Number(location.search.slice(1)) || 7,
  names = ["轨迹溯源", "遮面与包裹", "一句话查图", "统一复核"],
  cams = ["巴公房子", "街心广场", "江滩步道", "老街牌坊"],
  steps = [
    "选择衣物或物品|跨点位找相似图|按时间逐张核对",
    "设定值班时段|手动开启提示|连续观察并复核",
    "输入中文描述|限定时间和点位|核对后导出",
    "选择地图点位|核对图片并记录|生成值班日报",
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
          '<option value="' + i + '">C0' + (i + 1) + " · " + c + "</option>",
      )
      .join(""),
  file = (fn, m = true) =>
    '<input type="file" accept="image/jpeg,image/png,image/webp" ' +
    (m ? "multiple" : "") +
    ' onchange="' +
    fn +
    "(Array.from(this.files));this.value=''\">",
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
        '"><b>' +
        caption +
        "</b><br><small>C0" +
        (item.cam + 1) +
        " · " +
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
    [104, 88],
    [310, 78],
    [474, 212],
    [193, 226],
  ];
  return (
    '<svg viewBox="0 0 600 300" class="map"><defs><pattern id="p" width="60" height="40" patternUnits="userSpaceOnUse"><rect width="54" height="35" rx="5" fill="#152e47"/></pattern></defs><rect width="600" height="300" fill="url(#p)"/><path d="M550 0 Q460 164 596 300" stroke="#124a67" stroke-width="72" fill="none"/><path d="M0 100L600 65 M0 263L530 205 M80 0L220 300 M263 0L414 300 M0 165L510 145" stroke="#34516a" stroke-width="16" fill="none"/><text x="244" y="158" fill="#a9cce8" font-size="14">黎黄陂路</text><text x="20" y="28" fill="#aad1ea">北 ↑　模拟街区</text><polyline fill="none" stroke="#51ebc1" stroke-width="5" stroke-dasharray="10 4" points="' +
    route.map((i) => pts[i].join(",")).join(" ") +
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
          ')"><circle r="20" fill="' +
          (active === i
            ? "#f59340"
            : route.includes(i)
              ? "#067e74"
              : "#1169ad") +
          '" stroke="white" stroke-width="2"/><text text-anchor="middle" y="6" fill="white">0' +
          (i + 1) +
          '</text><rect x="-49" y="23" width="98" height="26" rx="6" fill="#091425"/><text y="42" fill="white" text-anchor="middle">' +
          cams[i] +
          "</text></g>",
      )
      .join("") +
    "</svg>"
  );
}
let lib = Array.from({ length: 32 }, (_, i) => ({
    src: src(i < 16 ? "a" : "b", (i % 16) + 1),
    cam: Math.floor((i % 16) / 4),
    time: time(
      (i < 16 ? 902 : 840) + Math.floor((i % 16) / 4) * 10 + (i % 4) * 2,
    ),
  })),
  target = lib[0],
  mode = "衣物",
  results = [],
  route = [],
  serial = 0;
function addPanel() {
  return (
    "<details><summary>管理图库 · " +
    lib.length +
    " 张　按点位追加图片</summary>" +
    line(
      '<select id="camera">' +
        options(false) +
        "</select>" +
        clock("stamp", "15:00") +
        "每张间隔 1 分钟" +
        file("addFiles") +
        btn("清空图库", "clearLib()"),
    ) +
    "<small>仅保留在本页。导入前请将衣物或物品置于画面中央，勿使用真实监控图片。</small></details>"
  );
}
function clearLib() {
  if (num === 7) $("route").innerHTML = "";
  lib = [];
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
  for (let f of files) lib.push({ cam, time: time(t++), src: await read(f) });
  $("library").innerHTML = addPanel();
  search();
}
function selectTarget(i) {
  target = lib[i];
  mode = i ? "物品" : "衣物";
  initSearch();
}
async function custom(files) {
  if (!files.length) return;
  target = {
    src: await read(files[0]),
    cam: +$("qc").value,
    time: $("qt").value,
  };
  initSearch();
}
function initSearch() {
  let q =
    num === 7
      ? '<div class="grid"><div>' +
        card(
          "参考图 · " + cams[target.cam] + " " + target.time,
          '<div class="photo"><img class="hero" style="max-height:none" src="' +
            target.src +
            '">' +
            (mode === "衣物" ? "<i></i>" : "") +
            "</div>" +
            line(
              ["衣物", "物品"]
                .map((s) =>
                  btn(
                    s,
                    "mode=\'" + s + "\';initSearch()",
                    mode === s ? "active" : "",
                  ),
                )
                .join("") +
                '<select id="count"><option value="3">前三张</option><option value="8">前八张</option><option value="160">全部候选</option></select>' +
                btn("开始检索", "search()", "primary"),
            ) +
            "<small>衣物模式只比较青框内颜色，请确保框内只有衣物。物品模式请使用物品图。</small>" +
            line(
              '<select id="qc">' +
                options(false) +
                "</select>" +
                clock("qt", target.time) +
                file("custom", false),
            ) +
            (lib[0]?.src === src("a", 1)
              ? line(
                  ["红衣背包", "黄色箱子", "电动车"]
                    .map((s, i) => btn(s, "selectTarget(" + i + ")"))
                    .join(""),
                )
              : ""),
        ) +
        '</div><div id="route"></div></div>'
      : card(
          "中文检索",
          line(
            '<input class="stretch" id="text" value="下午3点后穿红外套、背黑色双肩包的人" onkeydown="if(event.key===\'Enter\')search()">' +
              btn("查找图片", "search()", "primary"),
          ) +
            line(
              '<select id="filter">' +
                options() +
                "</select>" +
                clock("from", "00:00") +
                "至" +
                clock("to", "23:59") +
                btn("应用筛选", "search()"),
            ) +
            line(
              [
                "黄色行李箱",
                "绿色电动车",
                "蓝色雨伞",
                "橙色背包",
                "白狗",
                "绿色长裙",
                "黄色雨衣",
              ]
                .map((q) => btn(q, "quick(\'" + q + "\')"))
                .join(""),
            ),
        );
  $("app").innerHTML =
    q +
    '<div id="out"></div><div class="card" id="library">' +
    addPanel() +
    "</div>";
  if (num === 7) $("qc").value = target.cam;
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
    "C0" +
      (r.cam + 1) +
      "-" +
      r.time.replace(":", "") +
      "." +
      (r.src.startsWith("data:") ? r.src.split(";")[0].split("/")[1] : "png"),
  );
}
function exclude(i) {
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
            btn("C0" + (r.cam + 1) + " " + r.time, "preview(" + i + ")"),
          )
          .join(" → "),
      ) +
      "<small>按同日时间排序，虚线仅连接点位。点击图片排除误匹配。</small>" +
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
  $("out").innerHTML = "正在本机检索…";
  if (num === 7) $("route").innerHTML = "";
  try {
    if (num === 9) {
      q = $("text").value;
      let a = $("from").value,
        b = $("to").value,
        c = +$("filter").value;
      let m = q.match(
        /(下午|晚上|上午|早上)?\s*(\d{1,2})[点时:：](\d{1,2})?分?(以?前|以?后)?/,
      );
      if (m) {
        let h = +m[2];
        if (["下午", "晚上"].includes(m[1]) && h < 12) h += 12;
        let t = time(h * 60 + Number(m[3] || 0));
        pool = pool.filter((r) =>
          m[4]?.includes("前")
            ? r.time < t
            : m[4]?.includes("后")
              ? r.time > t
              : r.time.startsWith(m[3] ? t : t.slice(0, 2)),
        );
      }
      let k = cams.findIndex((s) => q.includes(s));
      pool = pool.filter(
        (r) =>
          inRange(r.time, a, b) &&
          (c < 0 || r.cam === c) &&
          (k < 0 || r.cam === k),
      );
    }
    if (!pool.length) throw Error("没有符合时间和点位的图片");
    let { scores } = await api("search", {
      mode: num === 7 ? mode : "文字",
      query: q,
      images: pool.map((r) => r.src),
    });
    if (ticket !== serial) return;
    results = pool
      .map((r, i) => ({ ...r, score: scores[i] }))
      .sort((a, b) => b.score - a.score);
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
    if (num === 7) {
      route = [target, ...results.slice(0, +$("count").value)].sort((a, b) =>
        a.time.localeCompare(b.time),
      );
      drawRoute();
    } else
      $("pictures").innerHTML = results
        .slice(0, 10)
        .map(
          (r, i) =>
            "<div>" +
            tile(r, "preview(" + i + ")", "#" + (i + 1) + "　" + r.score) +
            line(btn("导出图片", "save(" + i + ")")) +
            "</div>",
        )
        .join("");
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
      "值班控制 · 刷新后默认关闭",
      line(
        btn("开启提示", "toggle()", "primary").replace(
          "<button",
          '<button id="switch"',
        ) +
          "生效时段" +
          clock("lo", "14:00") +
          "至" +
          clock("hi", "17:00"),
      ) +
        line(
          "抓拍起点" +
            clock("base", "15:00") +
            '间隔秒 <input id="gap" type="number" min="1" max="30" value="5"> 停留秒 <input id="limit" type="number" min="1" value="15">',
        ) +
        "<small>按抓拍时间判断，支持跨午夜。按时间顺序导入同一固定区域图片，单张无法判断持续停留。</small>" +
        line(file("load8")),
    ) +
    card(
      "样图演练",
      line(
        ["持续遮面", "大包裹", "普通游客", "更多对照"]
          .map((s, i) => btn(s, "demo8(" + i + ")"))
          .join(""),
      ) + '<div id="frames" class="tiles"></div>',
    ) +
    '<div id="stats"></div>' +
    card(
      "人工复核",
      line(
        ["待核查", "排除提示", "信息不足"]
          .map((s) => btn(s, "note8(\'" + s + "\')"))
          .join(""),
      ) + '<div id="notes"></div>',
    ) +
    "</div></div>";
  for (let k of ["lo", "hi", "base", "gap", "limit"]) $(k).oninput = render8;
  demo8(0);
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
  $("switch").textContent = enabled ? "关闭提示" : "开启提示";
  render8();
}
function demo8(i) {
  load8(Array.from({ length: 4 }, (_, j) => src("c", 4 * i + j + 1)));
}
async function load8(files) {
  if (!files.length) return;
  let ticket = ++serial;
  frames = [];
  current = 0;
  $("frames").innerHTML = $("stats").innerHTML = $("view").innerHTML = "";
  $("signal").textContent = "正在本机分析…";
  try {
    for (let f of files) {
      let url = typeof f === "string" ? f : await read(f),
        r = await api("observe", { src: url });
      if (ticket !== serial) return;
      frames.push({ ...r, src: url });
      current = frames.length - 1;
      render8();
    }
  } catch (e) {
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
    gap >= 1 &&
    gap <= 30 &&
    limit > 0 &&
    $("lo").value &&
    $("hi").value;
  let stamp = (i) =>
    time(Math.floor((base + i * gap) / 60)) + ":" + pad((base + i * gap) % 60);
  let within = (i) =>
    valid && inRange(stamp(i).slice(0, 5), $("lo").value, $("hi").value);
  let elapsed = 0;
  for (let i = current; i > 0; i--) {
    let a = frames[i],
      b = frames[i - 1];
    if (
      !within(i) ||
      !within(i - 1) ||
      a.mask < 65 ||
      b.mask < 65 ||
      a.src === b.src ||
      a.patch.reduce((s, x, j) => s + x * b.patch[j], 0) < 0.75
    )
      break;
    elapsed += gap;
  }
  let reason =
    r.box >= 85
      ? "疑似携带超大包裹"
      : elapsed >= limit && limit > 0
        ? "疑似全脸遮挡持续停留"
        : "";
  let hit = enabled && within(current) && reason;
  $("signal").innerHTML =
    '<div class="notice ' +
    (hit ? "hot" : "") +
    '">' +
    (!enabled
      ? "提示已关闭 · 仅预览分析"
      : !valid
        ? "请检查时段和间隔"
        : !within(current)
          ? "不在值班时段 · 未提示"
          : hit
            ? reason + " · 请人工复核"
            : "观察中 · 未触发提示") +
    "</div>";
  $("view").innerHTML = card(
    '固定区域　<span id="stamp8">' +
      stamp(current) +
      "</span>　·　第 " +
      (current + 1) +
      " 张",
    '<img class="hero" src="' +
      r.src +
      '">' +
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
    kpi({
      全脸遮挡: r.mask + "%",
      大件包裹: r.box + "%",
      连续观察: elapsed + " 秒",
    }) +
      "<small>按中心区域连续性估计停留，不判断身份、装束风格或包裹内容。</small>",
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
      "人工复核记录",
      line(
        '<input id="shift" aria-label="席位" value="值班一席" maxlength="20" style="width:115px"><input id="note" class="stretch" maxlength="150" placeholder="填写核对依据或处置说明">',
      ) +
        line(
          ["确认", "误报", "已处置"]
            .map((s, i) =>
              btn(s, "record(\'" + s + "\')", ["primary", "", "warn"][i]),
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
if (num === 8) setup8();
else if (num === 10) desk();
else initSearch();

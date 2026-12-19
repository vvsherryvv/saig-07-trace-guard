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
  if (!cameraGalleryReady) return demo8(0);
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

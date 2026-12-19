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
function modal(s) {
  $("pop").innerHTML =
    '<div class="bar"><b>人工核对</b>' +
    btn("关闭", "$(&quot;pop&quot;).close()") +
    "</div>" +
    s;
  $("pop").showModal();
}
const localDay = () => new Date().toLocaleDateString("sv-SE");
const dateInput = (id, value = localDay()) =>
  '<input type="date" id="' + id + '" value="' + value + '">';

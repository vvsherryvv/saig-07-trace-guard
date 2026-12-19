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

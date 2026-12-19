function parseConditions(input, places) {
  const q = input
    .normalize("NFKC")
    .replace(/\s+/g, "")
    .replace(/[零〇一二两三四五六七八九十]+(?=点|时|分|:)/g, (s) => {
      const digit = (x) => "零一二三四五六七八九".indexOf(x);
      s = s.replaceAll("两", "二").replaceAll("〇", "零");
      if (!s.includes("十")) return [...s].map(digit).join("");
      let [a, b] = s.split("十");
      return (a ? digit(a) : 1) * 10 + (b ? digit(b) : 0);
    });
  if (/不|没|无|非|排除|除去|以外|除了/.test(q))
    throw Error("暂不支持否定条件，请改用正向描述，避免返回相反结果。");
  let period = "",
    matches = [
      ...q.matchAll(
        /(凌晨|早上|上午|中午|下午|傍晚|晚上)?(\d{1,2})(?:点钟?|时|:)(半|一刻|三刻|\d{1,2})?分?/g,
      ),
    ];
  const times = matches.map((m) => {
    let h = +m[2],
      min = { 半: 30, 一刻: 15, 三刻: 45 }[m[3]] ?? Number(m[3] || 0);
    if (h > 23 || min > 59) throw Error("时间超出范围，请检查小时和分钟");
    period = m[1] || period;
    if (
      (/下午|傍晚|晚上/.test(period) && h < 12) ||
      (period === "中午" && h <= 3)
    )
      h += 12;
    if (h === 12 && /凌晨|上午/.test(period)) h = 0;
    return [h, min].map((n) => String(n).padStart(2, "0")).join(":");
  });
  let cam = places.findIndex((s) => q.includes(s)),
    code = q.match(/(?:C0?|摄像头0?)(1[0-2]|[1-9])|(1[0-2]|[1-9])号(?:点位|摄像头)/i);
  if (code) cam = Number(code[1] || code[2]) - 1;
  let [a, b] = times,
    label = "全天",
    accept = () => true;
  if (times.length > 2) throw Error("请只指定一个时间段");
  if (b) {
    if (
      !/到|至|[-~—]/.test(
        q.slice(matches[0].index + matches[0][0].length, matches[1].index),
      )
    )
      throw Error("请用“到”连接起止时间");
    label = a + " 至 " + b + (a > b ? "（跨午夜）" : "");
    accept = (t) => (a <= b ? t >= a && t <= b : t >= a || t <= b);
  } else if (a) {
    let suffix = q.slice(matches[0].index + matches[0][0].length);
    if (/^(之|以)?后/.test(suffix)) {
      label = a + " 后";
      accept = (t) => t > a;
    } else if (/^(之|以)?前/.test(suffix)) {
      label = a + " 前";
      accept = (t) => t < a;
    } else if (matches[0][3]) {
      label = a;
      accept = (t) => t === a;
    } else {
      label = a.slice(0, 2) + " 时段";
      accept = (t) => t.startsWith(a.slice(0, 2));
    }
  }
  return { label, cam, accept };
}
function timelineKey(r) {
  return r.date + "T" + r.time;
}
function continuous(frames, i, within, gap) {
  let seconds = 0,
    seen = new Set([frames[i].digest]);
  for (; i > 0; i--) {
    let a = frames[i],
      b = frames[i - 1];
    if (
      !within(i) ||
      !within(i - 1) ||
      a.mask < 65 ||
      b.mask < 65 ||
      !a.quality ||
      !b.quality ||
      seen.has(b.digest) ||
      a.patch.reduce((s, x, j) => s + x * b.patch[j], 0) < 0.75
    )
      break;
    seen.add(b.digest);
    seconds += gap;
  }
  return seconds;
}
if (typeof module !== "undefined")
  module.exports = { parseConditions, timelineKey, continuous };

function selectEvent(i) {
  chosen = i;
  desk();
}
function station(i) {
  filter = i;
  chosen = i < 0 ? 0 : events.findIndex((e) => e.cam === i);
  desk();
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

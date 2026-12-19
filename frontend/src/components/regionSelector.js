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

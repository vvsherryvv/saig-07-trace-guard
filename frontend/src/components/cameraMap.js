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

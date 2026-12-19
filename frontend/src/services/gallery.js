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

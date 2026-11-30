(() => {
  const W = 240;
  const H = 336;
  const GROUND = 303;
  const INK = "#273c49";
  const roles = [
    { name: "艾尔文", title: "魔法顾问", coat: "#31477f", glove: "#e9b690", reactions: [0, 1, 3, 2] },
    { name: "卡莱恩", title: "王城骑士", coat: "#5a5361", glove: "#b4a8ad", reactions: [0, 1, 3, 2] },
    { name: "莉莉安", title: "甜品店店员", coat: "#526aae", glove: "#fff1df", reactions: [0, 3, 2, 0] },
    { name: "赛琳娜", title: "商会主管", coat: "#88505c", glove: "#81574c", reactions: [0, 1, 2, 3] }
  ];
  const crew = new Image();
  const crewReady = new Promise((resolve, reject) => {
    crew.onload = resolve;
    crew.onerror = () => reject(new Error("主角素材读取失败"));
    crew.src = "角色素材/主角-四人十六表情.png";
  });

  function surface(width, height) {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    return { canvas, ctx };
  }

  function rect(ctx, x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), w, h);
  }

  function polygon(ctx, points, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(Math.round(points[0][0]), Math.round(points[0][1]));
    for (const [x, y] of points.slice(1)) ctx.lineTo(Math.round(x), Math.round(y));
    ctx.closePath();
    ctx.fill();
  }

  function stepLine(ctx, x0, y0, x1, y1, color, size = 1) {
    let x = Math.round(x0);
    let y = Math.round(y0);
    const endX = Math.round(x1);
    const endY = Math.round(y1);
    const dx = Math.abs(endX - x);
    const dy = -Math.abs(endY - y);
    const sx = x < endX ? 1 : -1;
    const sy = y < endY ? 1 : -1;
    let err = dx + dy;
    for (;;) {
      rect(ctx, x, y, size, size, color);
      if (x === endX && y === endY) break;
      const twice = err * 2;
      if (twice >= dy) { err += dy; x += sx; }
      if (twice <= dx) { err += dx; y += sy; }
    }
  }

  function cloud(ctx, x, y, s, dim = false) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    const outline = [[0,12],[3,12],[3,8],[8,8],[8,4],[15,4],[15,1],[27,1],[27,4],[33,4],[33,8],[40,8],[40,11],[47,11],[47,15],[51,15],[51,22],[47,22],[47,25],[40,25],[40,28],[11,28],[11,25],[5,25],[5,22],[0,22]];
    polygon(ctx, outline, dim ? "#abd9d0" : "#648f97");
    ctx.translate(1,-1);
    polygon(ctx, outline.slice(0,19).concat([[45,21],[36,23],[11,23],[11,21],[4,21],[4,18],[1,18],[1,12]]), dim ? "#d9ece0" : "#eef5df");
    if (!dim) {
      polygon(ctx, [[1,17],[8,18],[9,21],[25,21],[25,23],[39,23],[39,21],[49,20],[45,24],[36,26],[12,26],[12,23],[6,23],[6,20],[1,20]], "#b9d7c6");
      rect(ctx, 16, 5, 10, 2, "#ffffe8");
      rect(ctx, 6, 13, 6, 2, "#ffffe8");
      rect(ctx, 34, 13, 8, 2, "#e0ebce");
    }
    ctx.restore();
  }

  function tower(ctx, x, y, side, tall, color, soft) {
    const roof = side === "left" ? 4 : 8;
    rect(ctx, x, y + 25, 49, tall, color);
    rect(ctx, x + 5, y + 21, 40, 5, color);
    rect(ctx, x + 10, y + 16, 29, 6, color);
    rect(ctx, x + roof + 13, y + 7, 8, 13, color);
    rect(ctx, x + roof + 12, y + 2, 10, 7, soft);
    rect(ctx, x + roof + 15, y, 4, 4, soft);
    rect(ctx, x - 3, y + 31, 56, 4, soft);
    rect(ctx, x, y + 50, 49, 3, soft);
    for (const offset of [8, 23, 37]) {
      rect(ctx, x + offset, y + 39, 5, 7, soft);
      rect(ctx, x + offset, y + 58, 5, 8, soft);
      rect(ctx, x + offset + 1, y + 38, 3, 2, soft);
    }
  }

  function bush(ctx, x, y, scale = 1) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    polygon(ctx, [[0,11],[3,11],[3,6],[7,6],[7,3],[13,3],[13,6],[18,6],[18,9],[22,9],[22,15],[0,15]], "#31594f");
    polygon(ctx, [[2,11],[5,11],[5,7],[9,7],[9,4],[13,4],[13,7],[18,7],[18,10],[21,10],[21,13],[2,13]], "#6ab66e");
    rect(ctx, 9, 6, 4, 2, "#a0d57a");
    rect(ctx, 5, 11, 5, 2, "#4a945e");
    rect(ctx, 15, 11, 5, 2, "#4a945e");
    ctx.restore();
  }

  function berry(ctx, x, y, color) {
    rect(ctx, x, y + 2, 7, 7, "#445d49");
    rect(ctx, x + 1, y + 1, 5, 9, "#445d49");
    rect(ctx, x + 1, y + 3, 5, 5, color);
    rect(ctx, x + 2, y + 3, 2, 2, "#ffe9a7");
    rect(ctx, x + 3, y, 2, 3, "#5f9c53");
  }

  function scenery(theme = {}) {
    const { canvas, ctx } = surface(W, H);
    const sky = theme.sky ?? [150, 211, 210];
    const haze = theme.haze ?? [68, 36, 21];
    for (let y = 0; y < H; y += 5) {
      const t = (y / H) * .77;
      rect(ctx, 0, y, W, 5, "rgb(" + sky.map((channel, i) => Math.round(channel + t * haze[i])).join(",") + ")");
    }
    cloud(ctx, 138, 43, .72, true);
    cloud(ctx, 12, 115, .68, true);
    cloud(ctx, 173, 146, .92, true);
    cloud(ctx, -12, 181, 1.15, true);
    cloud(ctx, 62, 197, .57, true);
    cloud(ctx, 202, 203, .78, true);
    rect(ctx, 23, 102, 4, 2, "#e7f2db");
    rect(ctx, 28, 104, 5, 2, "#e7f2db");
    rect(ctx, 33, 102, 4, 2, "#e7f2db");
    rect(ctx, 198, 124, 3, 2, "#e7f2db");
    rect(ctx, 201, 126, 4, 2, "#e7f2db");
    rect(ctx, 205, 124, 3, 2, "#e7f2db");
    polygon(ctx, [[0,252],[14,252],[14,242],[31,242],[31,235],[49,235],[49,243],[65,243],[65,250],[78,250],[78,260],[160,260],[160,255],[172,255],[172,249],[184,249],[184,236],[205,236],[205,242],[226,242],[226,253],[240,253],[240,336],[0,336]], "#a6d5c4");
    const distant = theme.buildings ?? ["#89bdb2", "#a3cfbd", "#8ebfb3", "#b2d7c2", "#a1cdb8", "#bcddc4", "#a3cfb8", "#c3e0c7"];
    tower(ctx, -13, 196, "left", 106, distant[0], distant[1]);
    tower(ctx, 201, 209, "right", 103, distant[2], distant[3]);
    tower(ctx, 24, 242, "left", 80, distant[4], distant[5]);
    tower(ctx, 172, 258, "right", 54, distant[6], distant[7]);
    polygon(ctx, [[0,272],[18,272],[18,279],[29,279],[29,288],[42,288],[42,304],[57,304],[57,336],[0,336]], "#75b7a2");
    polygon(ctx, [[240,269],[226,269],[226,276],[214,276],[214,284],[202,284],[202,300],[192,300],[192,336],[240,336]], "#79b9a4");
    bush(ctx, 1, 259, 1.08);
    bush(ctx, 219, 258, 1.02);
    cloud(ctx, -8, 287, 1.04, true);
    cloud(ctx, 203, 291, 1.09, true);

    if (theme.ground === false) return canvas;

    // The ground is a stepped wafer shelf with a clear central construction pad.
    polygon(ctx, [[14,309],[19,304],[37,304],[37,300],[54,300],[54,296],[186,296],[186,300],[202,300],[202,304],[220,304],[220,309],[230,309],[230,325],[223,325],[223,332],[210,332],[210,336],[23,336],[23,330],[14,330]], "#354c51");
    polygon(ctx, [[17,311],[24,307],[50,307],[50,303],[188,303],[188,307],[219,307],[219,312],[226,312],[226,323],[218,323],[218,330],[207,330],[207,336],[26,336],[26,328],[17,328]], "#b6805b");
    for (let x = 24; x < 218; x += 12) {
      const wobble = x % 5;
      rect(ctx, x, 319 + wobble, 8, 3, x % 3 === 0 ? "#da9e69" : "#936c58");
      rect(ctx, x - 2, 331 + wobble, 7, 2, "#d19b69");
    }
    polygon(ctx, [[15,309],[20,305],[42,305],[42,300],[61,300],[61,297],[180,297],[180,300],[201,300],[201,305],[220,305],[225,310],[222,316],[207,316],[207,313],[190,313],[190,316],[175,316],[175,313],[166,313],[166,318],[146,318],[146,315],[122,315],[122,317],[95,317],[95,314],[72,314],[72,317],[51,317],[51,313],[34,313],[34,315],[16,315]], "#5b9b63");
    rect(ctx, 23, 307, 194, 3, "#8dc773");
    rect(ctx, 41, 302, 160, 4, "#a5cf79");
    rect(ctx, 59, 297, 123, 4, "#b2d782");
    rect(ctx, 75, 299, 90, 8, "#776453");
    rect(ctx, 79, 298, 82, 8, "#e1b07a");
    rect(ctx, 76, 300, 88, 4, "#f1cb8b");
    rect(ctx, 81, 304, 78, 2, "#af7a55");
    bush(ctx, 43, 288, 1);
    bush(ctx, 178, 290, .87);
    berry(ctx, 53, 297, "#e28564");
    berry(ctx, 193, 297, "#dc7972");
    rect(ctx, 30, 307, 3, 2, "#c7dd8a");
    rect(ctx, 209, 309, 4, 2, "#c7dd8a");
    return canvas;
  }

  function drawCrew(ctx, role, expression, x, y, size) {
    ctx.drawImage(crew, expression * 64, role * 64, 64, 64, x, y, size, size);
  }

  function drawLayer(ctx, piece, x, y, lit = false, suspended = false) {
    const sprite = suspended ? piece.suspended : lit ? piece.lit : piece.sprite;
    ctx.drawImage(sprite, Math.round(x - piece.anchorX), Math.round(y - piece.anchorY), piece.w, piece.h);
  }

  function drawFisher(ctx, roleId, pose, apron, reaction) {
    const role = roles[roleId];
    const expression = reaction === "celebrate" ? 1 : role.reactions[reaction];
    const handX = 57;
    const handY = pose === "drop" ? 60 : 56;
    cloud(ctx, 9, 58, 1.44);
    cloud(ctx, 7, 69, .72);
    stepLine(ctx, handX, handY, 119, 34, INK, 4);
    stepLine(ctx, handX, handY, 119, 34, "#a5754d", 2);
    stepLine(ctx, handX + 4, handY - 1, 118, 34, "#e0ad6b");
    rect(ctx, 116, 33, 6, 7, INK);
    rect(ctx, 117, 34, 4, 3, "#ffd076");
    drawCrew(ctx, roleId, expression, 14, 14, 58);
    if (apron) {
      rect(ctx, 37, 57, 10, 6, "#f6b2a0");
      rect(ctx, 39, 58, 6, 4, "#fff0bd");
      rect(ctx, 41, 59, 2, 2, "#d2636c");
    }
    stepLine(ctx, 47, 59, handX, handY, INK, 5);
    stepLine(ctx, 47, 59, handX, handY, role.coat, 3);
    rect(ctx, handX - 1, handY - 2, 5, 4, role.glove);
  }

  function drawRope(ctx, x, y, hooked) {
    const stop = hooked ? y - 4 : y;
    stepLine(ctx, 119, 39, x, stop, "#485558", 2);
    stepLine(ctx, 120, 39, x + 1, stop, "#eed7a0");
    rect(ctx, x - 2, stop - 2, 5, 6, INK);
    rect(ctx, x - 1, stop - 1, 3, 4, "#f0b965");
    if (hooked) {
      stepLine(ctx, x, stop + 4, x - 14, y + 3, "#4e5551");
      stepLine(ctx, x, stop + 4, x + 14, y + 3, "#4e5551");
    }
  }

  function spark(ctx, x, y, color) {
    rect(ctx, x, y - 2, 1, 5, color);
    rect(ctx, x - 2, y, 5, 1, color);
  }

  const crownFrames = [
    [.29, 0, .42, .78], [.23, 0, .54, .78],
    [.27, 0, .49, .74], [.25, 0, .50, .77]
  ];

  function drawEmblem(ctx, piece, stage) {
    const { width, height } = ctx.canvas;
    ctx.clearRect(0, 0, width, height);
    const sprite = piece.lit;
    const [left, top, areaWidth, areaHeight] = crownFrames[stage] ?? [.19, 0, .62, .86];
    const sw = Math.round(sprite.width * areaWidth);
    const sh = Math.round(sprite.height * areaHeight);
    const zoom = Math.min((width - 12) / sw, (height - 12) / sh);
    const dw = Math.round(sw * zoom);
    const dh = Math.round(sh * zoom);
    ctx.drawImage(sprite, Math.round(sprite.width * left), Math.round(sprite.height * top), sw, sh,
      Math.round((width - dw) / 2), Math.round((height - dh) / 2), dw, dh);
  }

  const grounds = [
    ["#8ca36a", "#cad39a", "#7c7460", "#625a58"],
    ["#8b9961", "#c1c38a", "#8d715a", "#675348"],
    ["#8aa367", "#c8d994", "#8b8f70", "#637965"],
    ["#9fa468", "#dad394", "#a28762", "#786a52"],
    ["#536a4f", "#849870", "#4a495a", "#363747"],
    ["#66444b", "#a95a45", "#3e3540", "#2b2833"],
    ["#8ba96f", "#c9da9c", "#737a82", "#596680"],
    ["#82965f", "#bec776", "#9c7759", "#745f53"]
  ];

  function drawGround(ctx, stage, y, left, right, floor) {
    if (y > floor) return;
    const [grass, light, earth, stone] = grounds[stage];
    ctx.fillStyle = earth;
    ctx.fillRect(left, y, right - left, floor - y);
    ctx.fillStyle = grass;
    ctx.fillRect(left, y, right - left, 7);
    ctx.fillStyle = light;
    ctx.fillRect(left, y, right - left, 2);
    const limit = Math.min(floor, y + 85);
    for (let x = Math.floor(left / 12) * 12; x < right; x += 12) {
      const i = Math.abs(x / 12);
      rect(ctx, x, y + 5 + i % 3, 7, 2, grass);
      for (let row = y + 12; row < limit; row += 13) {
        const offset = Math.floor(row / 13) % 2 ? 4 : 0;
        rect(ctx, x + offset, row + i % 4, 7, 2, stone);
        if (i % 3 === 0) rect(ctx, x + offset + 2, row + i % 4 - 2, 4, 1, light);
      }
    }
  }

  function drawNext(ctx, piece) {
    ctx.clearRect(0, 0, 46, 34);
    if (!piece) return;
    const sprite = piece.suspended;
    const scale = Math.min(41 / sprite.width, 29 / sprite.height);
    const w = Math.round(sprite.width * scale);
    const h = Math.round(sprite.height * scale);
    ctx.drawImage(sprite, Math.round((46 - w) / 2), Math.round((34 - h) / 2), w, h);
  }

  function drawPortrait(ctx, id) {
    ctx.clearRect(0, 0, 52, 52);
    drawCrew(ctx, id, 0, 0, 0, 64);
  }

  globalThis.BurgerArt = { W, H, GROUND, roles, crewReady, rect, polygon, surface, scenery, drawGround, drawLayer, drawFisher, drawRope, spark, drawEmblem, drawNext, drawPortrait };
})();



(() => {
  const art = globalThis.BurgerArt;
  const themes = [
    { sky: [223,180,183], haze: [34,51,36], buildings: ["#c79caa","#e1bec0","#bf9ead","#e0b7c3","#d6aeb8","#f2cdce","#cbaab5","#edd1ca"] },
    { sky: [166,188,208], haze: [55,46,30], buildings: ["#92aabe","#b5c7d1","#96afc0","#b7ccd2","#a3b9c5","#c3d6d9","#abbfc9","#cad9d8"] },
    { sky: [162,208,194], haze: [55,36,34], buildings: ["#8db5a4","#add2be","#96b8a7","#b0d1be","#a4c8b3","#c9dec8","#a5c3b1","#c6d9c9"] },
    { sky: [167,206,220], haze: [65,32,19], buildings: ["#91bbc3","#accfd0","#94b7be","#b1d0cf","#a5c7c8","#c9dbd0","#aac6c3","#c5d8d0"] }
  ];
  const buildings = globalThis.DessertBuildings;
  const descriptions = ["宽底座与草莓露台", "巧克力管道与观景露台", "玻璃电梯和螺旋露台", "气泡管道与大瓶盖"];
  const catalog = buildings.map(({ id, name, target, frames, description, city, number, mission }, index) => ({
    id, name, target, floorCount: frames.length - 1, description: description ?? descriptions[index],
    city: city ?? "甜品城市群", number: number ?? index + 1, mission
  }));
  const pending = new Map();

  function loadImage(source) {
    return new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error("楼体图集加载失败 " + (source.startsWith("data:") ? "" : source)));
      image.src = source;
    });
  }

  function loadLocalAssets(directory, id) {
    if (location.protocol !== "file:") return Promise.resolve(null);
    // File URLs otherwise taint any canvas containing a sprite, blocking PNG export.
    return new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = directory + "local-canvas-assets.js";
      script.onload = () => resolve(globalThis.DessertLocalAssets[id]);
      script.onerror = () => reject(new Error("本地楼层素材读取失败 " + id));
      document.head.append(script);
    });
  }

  function extract(atlas, frame, offsetX, scale) {
    const w = frame.w * scale;
    const h = frame.h * scale;
    const { canvas, ctx } = art.surface(w, h);
    ctx.drawImage(atlas, offsetX * scale, frame.row * scale, w, h, 0, 0, w, h);
    return canvas;
  }

  function connectionProfile(piece, scale) {
    const { w, h, anchorY, previousHeight } = piece;
    const { canvas, ctx } = art.surface(w, 1);
    const seam = anchorY - previousHeight;
    for (let dy = 0; dy <= 2; dy++) {
      const y = seam + dy;
      if (y >= 0 && y < h) ctx.drawImage(piece.connection, 0, y * scale, w * scale, scale, 0, 0, w, 1);
    }
    return canvas;
  }

  async function loadBuilding(building, i) {
    const { id, name, target, rate, amplitude, stride, frames, palette, assetScale = 1, atlasPages = 1, serviceWidth } = building;
    const directory = "建筑素材/" + id + "/";
    const local = await loadLocalAssets(directory, id);
    const asset = name => loadImage(local?.[name] ?? directory + name);
    const [atlases, completion, service, elevator, runner, medallion] = await Promise.all([
      Promise.all(Array.from({ length: atlasPages }, (_, page) => asset(
        page ? "game-atlas-hd-" + page + ".png" : "game-atlas-hd.png"))),
      asset("completion.png"),
      serviceWidth && asset("service.png"),
      id === "melon" && asset("elevator-car.png"),
      building.mission && asset("mission-runner.png"),
      id === "gold" && asset("joint-medallion.png")
    ]);
    const colors = palette.map(color => "rgb(" + color.join(",") + ")");
    const pieces = frames.map(frame => {
      const atlas = atlases[frame.page ?? 0];
      const sprite = extract(atlas, frame, 0, assetScale);
      const piece = {
        ...frame, colors,
        sprite,
        lit: extract(atlas, frame, stride, assetScale),
        suspended: frame.suspendedUsesSprite ? sprite : extract(atlas, frame, stride * 2, assetScale),
        front: frame.hasFront ? extract(atlas, frame, stride * 4, assetScale) : null
      };
      if (!service && frame.height > frame.previousHeight) {
        piece.connection = extract(atlas, frame, stride * 3, assetScale);
        piece.connectionProfile = connectionProfile(piece, assetScale);
      }
      return piece;
    });
    return {
      id, name, target, rate, amplitude, completion, service, serviceWidth, elevator,
      pieces, mission: building.mission, runner, medallion,
      world: art.scenery({ ...(building.theme ?? themes[i]), ground: false })
    };
  }

  function load(index) {
    if (!pending.has(index)) {
      const request = loadBuilding(buildings[index], index).catch(error => {
        pending.delete(index);
        throw error;
      });
      pending.set(index, request);
    }
    return pending.get(index);
  }

  globalThis.DessertLevels = { catalog, load };
})();


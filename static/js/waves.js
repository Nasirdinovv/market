const createWaves = (()=>{
  var pi2 = Math.PI;
  var { max, min, sin, cos, exp, sqrt, pow } = Math;
  var canvas2 = (w2, h2) => Object.assign(document.createElement("canvas"), { width: w2, height: h2 });
  function bead() {
    const b = canvas2(172, 172), g = b.getContext("2d"), a = g.createImageData(172, 172);
    for (let i = 0; i < 172 * 172; i++) {
      const x2 = (i % 172 - 86) / 84, y2 = (Math.floor(i / 172) - 86) / 84, r = x2 * x2 + y2 * y2;
      if (r > 1) continue;
      const z = sqrt(1 - r), f = pow(1 - z, 2), l = x2 * 0.46 + y2 * 0.89, tl = -x2 * 0.89 + y2 * 0.46;
      const hi = exp(-pow((l + 0.67) * 15, 2) - pow(tl * 3.2, 2)) + 0.75 * exp(-pow((l + 0.52) * 19, 2) - pow((tl - 0.34) * 11, 2));
      const rim = exp(-pow((z - 0.27) * 7, 2)), caustic = exp(-pow((l - 0.61 + 0.6 * tl * tl) * 6, 2) - tl * tl * 3);
      const light = hi * 2.1 + rim * (0.32 - 0.29 * l) + 0.87 * caustic + f * 0.54;
      const v = 0.62 - z * 0.16 + 0.21 * l - 0.32 * exp(-pow((l + 0.39 + tl * tl) * 3, 2)) - 0.39 * exp(-pow((z - 0.5) * 8, 2));
      const color = [v * 188 + light * 255, v * 180 + 70 + light * 213, v * 176 + 76 + light * 214];
      for (let j = 0; j < 3; j++) a.data[i * 4 + j] = color[j];
      a.data[i * 4 + 3] = 255 * min(1, (1 - r) * 50) * min(1, 0.45 + 0.55 * (r + hi + caustic));
    }
    g.putImageData(a, 0, 0);
    return b;
  }
  var orb = bead();
  function waveLayer(w2, h2, dpr, layer, rng) {
    const m = canvas2(w2 * 1.15 * dpr, h2 * dpr), g = m.getContext("2d");
    g.scale(dpr, dpr);
    g.translate(0.075 * w2, 0);
    const phone = w2 <= h2, unit = min(w2 / 1400, h2 / 860), scale = max(0.69, unit);
    const point = (x2, t) => {
      const u = phone ? x2 * 0.85 + 0.06 : x2;
      const phase = layer ? -0.8 : 1.1;
      const x0 = 0.17 * t + 0.6;
      const bump = exp(-pow((u - (layer ? 0.82 : 0.34) - t * 0.14) * 5.8, 2));
      const valley = 0.5 + 0.5 * cos(6.55 * u - 0.68 + t * 2.65);
      const peak = sin(u * 12 - 3.3 * t + phase) + 0.28 * sin(18 * u - 5 * t - 0.8);
      const a = 0.729 + 0.18 * t - 0.15 * bump - 0.071 * peak - 0.035 * sin(9 * u + t * 3) * valley;
      const b = 0.76 + 0.158 * t - 0.116 * bump - 0.068 * cos(11 * u - 3.8 * t) - 0.039 * sin(7 * u + 3 * t);
      let y2 = layer ? b : a;
      if (phone) y2 = 0.545 + (y2 - 0.615) * 0.9;
      return y2 * h2;
    };
    const amp = layer ? 0.83 : 1;
    const M = 94;
    for (let j = M; j >= 0; j--) {
      const t = j / M, alpha = amp * pow(1 - t, 1.28);
      const path = new Path2D();
      for (let k = -20; k <= 220; k++) {
        const x2 = k / 200, y2 = point(x2, t);
        path.lineTo(x2 * w2, y2);
      }
      if (j === 0 || j === 90) {
        path.lineTo(w2 * 1.1, h2);
        path.lineTo(-0.1 * w2, h2);
        path.closePath();
        const grad = g.createLinearGradient(0, h2 * (phone ? 0.52 : 0.59), 0, h2 * (phone ? 0.82 : 0.87));
        grad.addColorStop(0, layer ? "#60c6c75a" : "#79d1d67a");
        grad.addColorStop(0.35, "#a9e6e636");
        grad.addColorStop(0.7, "#ffffff5e");
        grad.addColorStop(1, "#ffffff00");
        g.fillStyle = grad;
        g.fill(path);
      }
      g.lineWidth = scale * (j % 7 ? 0.6 : 0.95);
      g.strokeStyle = j % 5 ? "rgba(255,255,255," + alpha * 0.61 + ")" : "rgba(56,153,163," + alpha * 0.27 + ")";
      g.stroke(path);
    }
    for (let j = 0; j < 135; j++) {
      const t = j / 135, alpha = amp * (1 - t), space = 4.15 * scale;
      for (let k = 0; k < 1.15 * w2 / space; k++) {
        let xx = (k * space + sin(t * 8) * 23) / w2 - 0.075, yy = point(xx, t);
        const size2 = (0.52 + 0.97 * rng()) * scale * (1 - 0.25 * t);
        let white = rng() > 0.29;
        g.fillStyle = white ? "#fff" : "#237c89";
        g.globalAlpha = alpha * (white ? 0.9 : 0.55) * (0.38 + 0.5 * rng());
        g.fillRect(xx * w2, yy, size2, size2);
        if (rng() < 0.38) {
          const s = size2 * 1.26;
          g.globalAlpha *= 0.72;
          g.fillRect(xx * w2 + 7 * rng(), yy - 60 * h2 / 900 * pow(rng(), 4), s, s);
        }
      }
    }
    g.globalAlpha = 1;
    g.globalCompositeOperation = "destination-in";
    const mask = g.createLinearGradient(0, h2 * 0.44, 0, h2 * (phone ? 0.825 : 0.94));
    mask.addColorStop(0, "rgba(0,0,0,.7)");
    mask.addColorStop(0.58, "#000");
    mask.addColorStop(1, "transparent");
    g.fillStyle = mask;
    g.fillRect(-w2 * 0.075, 0, w2 * 1.15, h2);
    return m;
  }
  function waves(w2, h2, economical2, water = document.querySelector("#water"), air = document.querySelector("#ambient")) {
    const phone = w2 <= h2;
    const ratio = min(economical2 ? 1 : devicePixelRatio, 1.25, sqrt(130e4 / (w2 * h2)));
    water.width = air.width = Math.ceil(w2 * ratio);
    water.height = air.height = Math.ceil(h2 * ratio);
    const g = water.getContext("2d"), a = air.getContext("2d");
    g.scale(ratio, ratio);
    a.scale(ratio, ratio);
    let seed = 42;
    const rng = () => (seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296;
    const layers = [0, 1].map((i) => waveLayer(w2, h2, ratio, i, rng));
    const motes = Array.from({ length: Math.floor(w2 * h2 / 5600) }, () => [rng(), rng(), rng(), rng()]);
    const beads = [[-0.472, -0.27, 0.029], [-0.434, -0.32, 9e-3], [0.422, -0.34, 0.063], [0.456, -0.415, 0.012], [0.515, -0.16, 0.022], [0.41, 0.22, 0.034], [0.48, 0.287, 0.012], [-0.445, 0.286, 0.046], [-0.548, 0.327, 0.014], [-0.49, 0.365, 7e-3], [0.366, 0.368, 0.013]];
    let lastWave;
    return (time, phase, x2, y2, s) => {
      const shift = sin(phase * pi2 * 0.4);
      if (lastWave === void 0 || Math.abs(phase - lastWave) > 2e-3 || time > 0) {
        g.clearRect(0, 0, w2, h2);
        for (let i = 0; i < 2; i++) {
          const sign = i ? 1 : -1;
          const sway = sin(0.23 * time + 2 * i) * 0.028 + shift * 0.035;
          g.drawImage(layers[i], w2 * (-0.075 + sway * sign), h2 * (9e-3 * sin(time * 0.34 + i * 4) + 0.043 * shift * sign), w2 * 1.15, h2);
        }
        lastWave = phase;
      }
      a.clearRect(0, 0, w2, h2);
      for (const [u, v, b, c] of motes) {
        const xx = w2 * u + 15 * cos(c * 4 + time * 0.29), yy = h2 * (0.15 + 0.68 * v) + 22 * sin(b * 6.28 + time * 0.27 + shift);
        const r = 0.5 + b * b * 1.3;
        a.fillStyle = c > 0.74 ? "#42979e" : "#fff";
        a.globalAlpha = (c > 0.74 ? 0.37 : 0.83) * (0.65 + 0.32 * cos(time + b * 10));
        a.beginPath();
        a.arc(xx, yy, r, 0, pi2 * 2);
        a.fill();
      }
      for (let i = 0; i < beads.length; i++) {
        const [u, v, d] = beads[i];
        let xx = x2 + s * (u + 0.018 * sin(time * 0.46 + i) + shift * v * 0.2), yy = y2 + s * (v + 0.017 * sin(time * 0.6 + i * 3) + 0.08 * shift * sin(i + 3));
        const r = d * s;
        if (!phone && (xx < 0.338 * w2 || xx > 0.77 * w2) && yy < h2 * 0.7) continue;
        a.globalAlpha = 0.88;
        a.drawImage(orb, xx - r / 2, yy - r / 2, r, r);
      }
      a.globalAlpha = 1;
    };
  }

 return waves;
})();

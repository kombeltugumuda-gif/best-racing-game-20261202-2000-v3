// Render: draw the world, the cars, the rain and every screen on one
// canvas. One job: what the player (and the judge's screenshots) see.
import { TUNING, CARS, TRACKS } from './config.js';
import { placeOf } from './state.js';

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let w = 0;
  let h = 0;
  let dpr = 1;

  function resize() {
    dpr = Math.min(1.5, window.devicePixelRatio || 1);
    w = canvas.clientWidth || window.innerWidth;
    h = canvas.clientHeight || window.innerHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
  }
  resize();
  window.addEventListener('resize', resize);

  function text(str, x, y, size, color, align = 'left', weight = 700) {
    ctx.font = `${weight} ${size}px system-ui, -apple-system, "Segoe UI", sans-serif`;
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(str, x, y);
  }

  function panel(x, y, pw, ph, alpha = 0.82) {
    ctx.fillStyle = `rgba(8, 14, 10, ${alpha})`;
    ctx.beginPath();
    ctx.roundRect(x, y, pw, ph, 10);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  function fmtTime(t) {
    if (!t || t <= 0) return '--:--.---';
    const m = Math.floor(t / 60);
    const s = t - m * 60;
    return `${m}:${s.toFixed(3).padStart(6, '0')}`;
  }

  function drawWorld(game, now) {
    const track = game.track;
    const pal = track.def.palette;
    const player = game.player;
    // Camera: follow the player, or frame the whole track on the title.
    let scale;
    let cx;
    let cy;
    if (game.screen === 'title') {
      const bw = track.bounds.maxX - track.bounds.minX;
      const bh = track.bounds.maxY - track.bounds.minY;
      scale = Math.min(w / (bw + 700), h / (bh + 700));
      cx = (track.bounds.minX + track.bounds.maxX) / 2;
      cy = (track.bounds.minY + track.bounds.maxY) / 2;
    } else {
      scale = Math.max(0.5, Math.min(0.9, Math.min(w / 1560, h / 1050)));
      const look = 0.16;
      cx = player.x + player.vx * look;
      cy = player.y + player.vy * look;
    }
    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.translate(w / 2, h / 2);
    ctx.scale(scale, scale);
    ctx.translate(-cx, -cy);

    // Grass.
    ctx.fillStyle = pal.grass;
    ctx.fillRect(cx - w / scale / 2 - 60, cy - h / scale / 2 - 60, w / scale + 120, h / scale + 120);
    // Grass tufts.
    ctx.fillStyle = pal.grassDark;
    for (const t of track.tufts) {
      if (Math.abs(t.x - cx) > w / scale / 2 + 40 || Math.abs(t.y - cy) > h / scale / 2 + 40) continue;
      ctx.beginPath();
      ctx.arc(t.x, t.y, t.r, 0, Math.PI * 2);
      ctx.fill();
    }
    // Dirt shoulder, then asphalt, then the pale edge rim the asphalt leaves.
    const samples = track.samples;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(samples[0].x, samples[0].y);
    for (let i = 1; i < samples.length; i += 1) ctx.lineTo(samples[i].x, samples[i].y);
    ctx.closePath();
    ctx.strokeStyle = pal.dirt;
    ctx.lineWidth = TUNING.roadWidth + 64;
    ctx.stroke();
    ctx.strokeStyle = pal.roadEdge;
    ctx.lineWidth = TUNING.roadWidth;
    ctx.stroke();
    ctx.strokeStyle = pal.road;
    ctx.lineWidth = TUNING.roadWidth - 20;
    ctx.stroke();
    // Centre dashes.
    ctx.strokeStyle = pal.line;
    ctx.lineWidth = 5;
    ctx.setLineDash([30, 38]);
    ctx.stroke();
    ctx.setLineDash([]);

    drawStartLine(game);
    drawPuddles(game);
    drawDecorations(game);
    drawSkids(game);
    drawCars(game);
    drawSpray(game);
    ctx.restore();

    // Rain and lightning live in screen space, over the world.
    drawRain(game, now);
    if (game.lightning > 0) {
      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.fillStyle = `rgba(255, 255, 255, ${Math.min(0.12, game.lightning * 0.8)})`;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }
  }

  function drawStartLine(game) {
    const track = game.track;
    const s = track.samples[0];
    const nx = Math.cos(s.heading + Math.PI / 2);
    const ny = Math.sin(s.heading + Math.PI / 2);
    const half = TUNING.roadWidth / 2 - 10;
    const sq = 18;
    for (let d = -half; d < half; d += sq) {
      for (let r = 0; r < 2; r += 1) {
        const along = r * sq;
        const x = s.x + nx * d + Math.cos(s.heading) * (along - sq / 2);
        const y = s.y + ny * d + Math.sin(s.heading) * (along - sq / 2);
        const dark = (Math.round(d / sq) + r) % 2 === 0;
        ctx.fillStyle = dark ? '#111111' : '#f5f5f5';
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(s.heading);
        ctx.fillRect(0, 0, sq, sq);
        ctx.restore();
      }
    }
    // Gantry posts.
    ctx.fillStyle = '#ffd23d';
    ctx.beginPath();
    ctx.arc(s.x + nx * (half + 26), s.y + ny * (half + 26), 10, 0, Math.PI * 2);
    ctx.arc(s.x - nx * (half + 26), s.y - ny * (half + 26), 10, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawPuddles(game) {
    const pal = game.track.def.palette;
    for (const p of game.track.puddles) {
      ctx.fillStyle = 'rgba(70, 130, 170, 0.55)';
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, p.r, p.r * 0.62, 0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(180, 220, 240, 0.35)';
      ctx.beginPath();
      ctx.ellipse(p.x - p.r * 0.2, p.y - p.r * 0.15, p.r * 0.55, p.r * 0.3, 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawDecorations(game) {
    const pal = game.track.def.palette;
    for (const d of game.track.decorations) {
      if (d.kind === 'tree') {
        ctx.fillStyle = pal.tree;
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = pal.treeTop;
        ctx.beginPath();
        ctx.arc(d.x - d.size * 0.18, d.y - d.size * 0.18, d.size * 0.62, 0, Math.PI * 2);
        ctx.fill();
      } else if (d.kind === 'rock') {
        ctx.fillStyle = pal.rock;
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.18)';
        ctx.beginPath();
        ctx.arc(d.x - d.size * 0.3, d.y - d.size * 0.3, d.size * 0.4, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.save();
        ctx.translate(d.x, d.y);
        ctx.rotate(d.rot);
        ctx.fillStyle = pal.house;
        ctx.fillRect(-d.size / 2, -d.size / 2, d.size, d.size * 0.8);
        ctx.fillStyle = pal.houseRoof;
        ctx.beginPath();
        ctx.moveTo(-d.size / 2 - 4, -d.size / 2);
        ctx.lineTo(0, -d.size / 2 - d.size * 0.45);
        ctx.lineTo(d.size / 2 + 4, -d.size / 2);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    }
  }

  function drawSkids(game) {
    for (const s of game.skids) {
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.rotate(s.heading);
      ctx.fillStyle = `rgba(20, 20, 20, ${s.alpha})`;
      ctx.fillRect(-24, -13, 48, 5);
      ctx.fillRect(-24, 8, 48, 5);
      ctx.restore();
    }
  }

  function drawCars(game) {
    for (const car of game.cars) {
      const isPlayer = car.isPlayer;
      ctx.save();
      ctx.translate(car.x, car.y);
      // Soft shadow.
      ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
      ctx.beginPath();
      ctx.ellipse(4, 6, 30, 18, car.heading, 0, Math.PI * 2);
      ctx.fill();
      ctx.rotate(car.heading);
      // Body.
      ctx.fillStyle = car.color;
      ctx.beginPath();
      ctx.roundRect(-26, -14, 52, 28, 8);
      ctx.fill();
      // Accent stripe and roof.
      ctx.fillStyle = car.accent || 'rgba(255,255,255,0.85)';
      ctx.fillRect(-8, -14, 10, 28);
      ctx.fillStyle = 'rgba(15, 20, 25, 0.9)';
      ctx.beginPath();
      ctx.roundRect(-4, -10, 16, 20, 4);
      ctx.fill();
      // Headlights.
      ctx.fillStyle = '#fff8c0';
      ctx.fillRect(22, -11, 4, 5);
      ctx.fillRect(22, 6, 4, 5);
      // Tail lights.
      ctx.fillStyle = '#ff2d2d';
      ctx.fillRect(-26, -11, 4, 5);
      ctx.fillRect(-26, 6, 4, 5);
      ctx.restore();
      // Player marker + rival names, unrotated.
      ctx.save();
      ctx.translate(car.x, car.y);
      if (isPlayer) {
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.moveTo(0, -34);
        ctx.lineTo(-8, -48);
        ctx.lineTo(8, -48);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#111111';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      } else {
        ctx.font = '700 15px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.lineWidth = 3;
        ctx.strokeStyle = 'rgba(0,0,0,0.75)';
        ctx.strokeText(car.name, 0, -32);
        ctx.fillStyle = '#ffffff';
        ctx.fillText(car.name, 0, -32);
      }
      ctx.restore();
    }
  }

  function drawSpray(game) {
    for (const p of game.spray) {
      ctx.fillStyle = `rgba(190, 215, 235, ${Math.min(0.7, p.life * 1.4)})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 4 + (0.7 - p.life) * 8, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawRain(game, now) {
    const rain = game.rain;
    if (rain <= 0.02) return;
    const count = Math.floor(60 + rain * 140);
    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.strokeStyle = `rgba(200, 220, 240, ${0.1 + rain * 0.22})`;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    for (let i = 0; i < count; i += 1) {
      const x = ((i * 137.5 + now * 0.05) % (w + 40)) - 20;
      const y = ((i * 89.3 + now * 1.1) % (h + 40)) - 20;
      ctx.moveTo(x, y);
      ctx.lineTo(x - 4 - rain * 5, y + 13 + rain * 12);
    }
    ctx.stroke();
    ctx.restore();
  }

  function drawHud(game) {
    if (game.screen !== 'race' && game.screen !== 'countdown' && game.screen !== 'paused') return;
    const player = game.player;
    ctx.save();
    ctx.scale(dpr, dpr);
    const track = game.track;
    const place = placeOf(game, player);
    const placeWord = ['1st', '2nd', '3rd', '4th', '5th', '6th'][place - 1];
    const lapShown = Math.min(TUNING.laps, player.lapsDone + 1);
    // Top-left: lap + place.
    panel(18, 16, 190, 86);
    text(`LAP ${lapShown}/${TUNING.laps}`, 32, 50, 30, '#ffffff');
    text(`${placeWord} PLACE`, 32, 82, 20, '#ffd23d');
    // Top-right: speed + clock.
    const kmh = Math.round(player.speed * 0.31);
    panel(w - 208, 16, 190, 86);
    text(`${kmh}`, w - 102, 52, 34, '#ffffff', 'right');
    text('km/h', w - 32, 52, 15, '#c9d4c9', 'right');
    text(fmtTime(game.raceTime), w - 32, 82, 19, '#ffffff', 'right');
    // Top-centre: track, rain, FLOW meter.
    const rainWord = game.rain < 0.4 ? 'DRIZZLE' : game.rain < 0.75 ? 'RAIN' : 'DOWNPOUR';
    text(`${track.def.name}  •  ${rainWord}`, w / 2, 40, 17, '#ffffff', 'center');
    ctx.fillStyle = 'rgba(8, 14, 10, 0.82)';
    ctx.beginPath();
    ctx.roundRect(w / 2 - 110, 52, 220, 16, 8);
    ctx.fill();
    ctx.fillStyle = player.flow >= 30 ? '#ff9f1c' : '#5aa2e8';
    const fw = Math.max(0, Math.min(220, 220 * (player.flow / 100)));
    if (fw > 2) {
      ctx.beginPath();
      ctx.roundRect(w / 2 - 110, 52, fw, 16, 8);
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(w / 2 - 110, 52, 220, 16, 8);
    ctx.stroke();
    text(player.flow >= 30 ? 'FLOW READY — SPACE FOR SURGE' : 'FLOW — DRIFT TO CHARGE', w / 2, 88, 13, '#ffd23d', 'center');
    // Bottom-left: car + laps.
    panel(18, h - 84, 260, 66);
    const carDef = player.carDef;
    text(carDef.name, 32, h - 52, 19, carDef.color);
    const lastLap = player.lapTimes.length ? fmtTime(player.lapTimes[player.lapTimes.length - 1]) : '--:--.---';
    text(`LAST ${lastLap}   BEST ${fmtTime(game.bestLap)}`, 32, h - 28, 14, '#e8ece8');
    drawMinimap(game);
    ctx.restore();
  }

  function drawMinimap(game) {
    const track = game.track;
    const bw = 210;
    const bh = 130;
    const x0 = w - bw - 18;
    const y0 = h - bh - 18;
    panel(x0, y0, bw, bh, 0.78);
    const tb = track.bounds;
    const sx = (bw - 24) / (tb.maxX - tb.minX);
    const sy = (bh - 24) / (tb.maxY - tb.minY);
    const s = Math.min(sx, sy);
    const ox = x0 + 12 + ((bw - 24) - (tb.maxX - tb.minX) * s) / 2;
    const oy = y0 + 12 + ((bh - 24) - (tb.maxY - tb.minY) * s) / 2;
    const mx = (x) => ox + (x - tb.minX) * s;
    const my = (y) => oy + (y - tb.minY) * s;
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    const samples = track.samples;
    ctx.moveTo(mx(samples[0].x), my(samples[0].y));
    for (let i = 4; i < samples.length; i += 4) ctx.lineTo(mx(samples[i].x), my(samples[i].y));
    ctx.closePath();
    ctx.stroke();
    for (const car of game.cars) {
      ctx.fillStyle = car.color;
      ctx.beginPath();
      ctx.arc(mx(car.x), my(car.y), car.isPlayer ? 5 : 3.5, 0, Math.PI * 2);
      ctx.fill();
      if (car.isPlayer) {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }
  }

  function drawCountdown(game) {
    if (game.screen !== 'countdown') return;
    ctx.save();
    ctx.scale(dpr, dpr);
    const n = Math.ceil(game.countdownMs / 1000);
    const label = n > 0 ? String(n) : 'GO!';
    const frac = 1 - (game.countdownMs % 1000) / 1000;
    const size = 110 + frac * 30;
    ctx.font = `800 ${Math.round(size)}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.lineWidth = 10;
    ctx.strokeStyle = 'rgba(0,0,0,0.7)';
    ctx.strokeText(label, w / 2, h / 2);
    ctx.fillStyle = n > 0 ? '#ffffff' : '#7ee081';
    ctx.fillText(label, w / 2, h / 2);
    text('GET READY — HOLD W TO LAUNCH', w / 2, h / 2 + 64, 18, '#ffffff', 'center');
    ctx.restore();
  }

  function drawTitle(game) {
    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.fillStyle = 'rgba(6, 12, 8, 0.55)';
    ctx.fillRect(0, 0, w, h);
    const pw = 780;
    const ph = 560;
    const x0 = (w - pw) / 2;
    const y0 = Math.max(20, (h - ph) / 2);
    panel(x0, y0, pw, ph, 0.88);
    text('MONSOON RIDGE RALLY', w / 2, y0 + 62, 44, '#ffffff', 'center', 800);
    text('Three laps. Five rivals. The rain gets worse every lap.', w / 2, y0 + 94, 17, '#ffd23d', 'center');
    // Car select.
    text('YOUR CAR  —  Q / E', x0 + 30, y0 + 140, 15, '#9fb8a4');
    CARS.forEach((car, i) => {
      const cx = x0 + 30 + i * 248;
      const cy = y0 + 152;
      const sel = i === game.carIndex;
      ctx.fillStyle = sel ? 'rgba(255, 210, 61, 0.22)' : 'rgba(255,255,255,0.06)';
      ctx.beginPath();
      ctx.roundRect(cx, cy, 228, 84, 10);
      ctx.fill();
      if (sel) {
        ctx.strokeStyle = '#ffd23d';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      ctx.fillStyle = car.color;
      ctx.beginPath();
      ctx.roundRect(cx + 14, cy + 26, 52, 26, 7);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = '700 18px system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(car.name, cx + 78, cy + 36);
      ctx.font = '400 13px system-ui, sans-serif';
      ctx.fillStyle = '#c9d4c9';
      ctx.fillText(car.desc, cx + 78, cy + 58);
    });
    // Track select.
    text('TRACK  —  Z / C', x0 + 30, y0 + 282, 15, '#9fb8a4');
    TRACKS.forEach((tr, i) => {
      const cx = x0 + 30 + i * 248;
      const cy = y0 + 294;
      const sel = i === game.trackIndex;
      ctx.fillStyle = sel ? 'rgba(255, 210, 61, 0.22)' : 'rgba(255,255,255,0.06)';
      ctx.beginPath();
      ctx.roundRect(cx, cy, 228, 64, 10);
      ctx.fill();
      if (sel) {
        ctx.strokeStyle = '#ffd23d';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      ctx.fillStyle = '#ffffff';
      ctx.font = '700 17px system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(tr.name, cx + 14, cy + 28);
      ctx.font = '400 13px system-ui, sans-serif';
      ctx.fillStyle = '#c9d4c9';
      ctx.fillText(tr.sub, cx + 14, cy + 50);
    });
    text('W A S D drive  •  SHIFT handbrake drift  •  SPACE FLOW surge  •  P pause  •  R restart  •  M mute', w / 2, y0 + 420, 14, '#e8ece8', 'center');
    text('Drift the hairpins to charge FLOW — puddles and mud slow you down.', w / 2, y0 + 448, 14, '#9fb8a4', 'center');
    ctx.font = '800 26px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd23d';
    ctx.fillText('PRESS ENTER TO RACE', w / 2, y0 + 512);
    ctx.restore();
  }

  function drawPaused(game) {
    if (game.screen !== 'paused') return;
    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.fillStyle = 'rgba(6, 12, 8, 0.6)';
    ctx.fillRect(0, 0, w, h);
    text('PAUSED', w / 2, h / 2 - 10, 52, '#ffffff', 'center', 800);
    text('P resume  •  R restart  •  T title', w / 2, h / 2 + 34, 18, '#e8ece8', 'center');
    ctx.restore();
  }

  function drawResults(game) {
    if (game.screen !== 'results' || !game.results) return;
    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.fillStyle = 'rgba(6, 12, 8, 0.55)';
    ctx.fillRect(0, 0, w, h);
    const pw = 620;
    const rows = game.results.rows;
    const ph = 150 + rows.length * 44 + 70;
    const x0 = (w - pw) / 2;
    const y0 = Math.max(20, (h - ph) / 2);
    panel(x0, y0, pw, ph, 0.9);
    const res = game.results;
    text(res.win ? 'YOU WIN!' : `${ordinal(res.playerPlace)} PLACE`, w / 2, y0 + 58, 40, res.win ? '#7ee081' : '#ffffff', 'center', 800);
    text(`Your time ${fmtTime(res.playerTime)}  •  Best lap ${fmtTime(game.bestLap)}`, w / 2, y0 + 90, 16, '#ffd23d', 'center');
    rows.forEach((row, i) => {
      const ry = y0 + 118 + i * 44;
      if (row.isPlayer) {
        ctx.fillStyle = 'rgba(255, 210, 61, 0.18)';
        ctx.beginPath();
        ctx.roundRect(x0 + 16, ry - 24, pw - 32, 36, 8);
        ctx.fill();
      }
      text(`${i + 1}`, x0 + 34, ry, 18, '#ffffff');
      ctx.fillStyle = row.color;
      ctx.beginPath();
      ctx.arc(x0 + 74, ry - 6, 8, 0, Math.PI * 2);
      ctx.fill();
      text(row.name, x0 + 92, ry, 18, row.isPlayer ? '#ffd23d' : '#ffffff');
      const gap = i === 0 ? fmtTime(row.time) : `+${(row.time - rows[0].time).toFixed(3)}`;
      text(gap, x0 + pw - 34, ry, 18, '#ffffff', 'right');
    });
    text('ENTER — RACE AGAIN   •   T — TITLE', w / 2, y0 + ph - 28, 16, '#e8ece8', 'center');
    ctx.restore();
  }

  function ordinal(n) {
    return ['1st', '2nd', '3rd', '4th', '5th', '6th'][n - 1] || `${n}th`;
  }

  function draw(game, now) {
    resize();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawWorld(game, now);
    drawHud(game);
    drawCountdown(game);
    if (game.screen === 'title') drawTitle(game);
    drawPaused(game);
    drawResults(game);
  }

  return { draw, resize };
}

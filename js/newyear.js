/* New Year layer: fireworks behind the homepage hero.
   Only runs when <html> has the "newyear" class (until 4 Jan 2027). */
(function () {
  if (!document.documentElement.classList.contains('newyear')) return;
  var canvas = document.querySelector('.ny-fireworks');
  var ctx = canvas && canvas.getContext && canvas.getContext('2d');
  if (!ctx) return;

  /* ---- Easy things to adjust ---- */
  var COLOURS = ['#F6C945', '#FFE3A0', '#7DB9F5', '#F0B4DC']; // gold, pale gold, blue, pink
  var GAP = [0.7, 1.5];    // seconds between fireworks (min, max)
  var YEAR = '2027';       // the word some fireworks burst into
  var YEAR_GAP = [10, 15]; // seconds between those (min, max)
  var YEAR_BURSTS = 8;     // small bursts that go off around the numbers
  var BRIGHTNESS = 1;   // fireworks at the sides, 0 to 1
  var BEHIND_TEXT = 0.5;  // fireworks behind the words, kept softer so the text stays readable

  var GRAVITY = 55, DRAG = 1.5;
  var w, h, rockets = [], sparks = [], flashes = [], later = [], wait = 0.2, yearWait = 3, yearOn = 0, yearSide = 0, lastStyle = '', last = 0, frame = 0, visible = true;
  var still = window.matchMedia('(prefers-reduced-motion: reduce)');

  function rand(a, b) { return a + Math.random() * (b - a); }
  function pick(list) { return list[Math.floor(Math.random() * list.length)]; }

  function resize() {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = canvas.clientWidth; h = canvas.clientHeight;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.lineCap = 'round';
    if (still.matches) drawStill();
  }

  function launch() {
    // Wide screens: mostly to the left and right of the words
    var x = rand(0.1, 0.9);
    if (w >= 900 && Math.random() < 0.8) {
      var left = Math.random() < 0.5;
      if (yearOn > 0 && yearSide) left = yearSide > 0; // keep clear of the year while it is showing
      x = left ? rand(0.05, 0.22) : rand(0.78, 0.95);
    }
    var y = h * rand(0.14, 0.5);
    rockets.push({ x: x * w, y: h + 10, top: y, v: (h - y) / 0.95, colour: pick(COLOURS) });
  }

  // Where the year goes: beside the words if there is room, otherwise under the button
  function yearSpot() {
    var gap = w / 2 - Math.min(w * 0.28, 410);
    if (w >= 1200) {
      yearSide = yearSide === 1 ? -1 : 1;
      return { x: yearSide > 0 ? w - gap / 2 : gap / 2, y: h * 0.32, width: Math.min(gap - 50, 300) };
    }
    yearSide = 0;
    return { x: w / 2, y: h - (w >= 960 ? 52 : 36), width: w >= 960 ? 150 : 102 };
  }

  function launchYear() {
    var spot = yearSpot();
    yearOn = 5;
    rockets.push({ x: spot.x, y: h + 10, top: spot.y, v: (h - spot.y) / 0.95, colour: pick(COLOURS), year: spot });
  }

  // Draw the year off screen, then send one spark to each point inside the numbers
  function burstYear(spot, colour) {
    var pad = document.createElement('canvas'), p = pad.getContext('2d');
    var font = function (size) { return size + 'px Anton, Impact, sans-serif'; };
    p.font = font(100);
    var size = 100 * spot.width / p.measureText(YEAR).width;
    pad.width = Math.ceil(spot.width) + 4; pad.height = Math.ceil(size * 1.3);
    p.font = font(size); p.textAlign = 'center';
    var box = p.measureText(YEAR); // centre on the numbers themselves, not the line height
    p.fillText(YEAR, pad.width / 2, (pad.height + box.actualBoundingBoxAscent - box.actualBoundingBoxDescent) / 2);
    var data = p.getImageData(0, 0, pad.width, pad.height).data;
    var gap = Math.max(3.4, spot.width / 48);
    for (var y = gap / 2; y < pad.height; y += gap) {
      for (var x = gap / 2; x < pad.width; x += gap) {
        if (data[(Math.floor(y) * pad.width + Math.floor(x)) * 4 + 3] < 128) continue;
        var hold = rand(2.4, 3.5); // sparks burn out one by one, not all together
        sparks.push({
          x: spot.x, y: spot.y, vx: rand(-14, 14), vy: rand(-8, 10), fromX: spot.x, fromY: spot.y,
          toX: spot.x + x - pad.width / 2 + rand(-0.22, 0.22) * gap,
          toY: spot.y + y - pad.height / 2 + rand(-0.22, 0.22) * gap,
          age: 0, fly: rand(0.55, 1.05), hold: hold, life: hold + rand(0.5, 1.2), glow: 1, tail: 0.14,
          size: gap * rand(0.22, 0.36), flicker: Math.random() < 0.25 ? 0.45 : 0.15,
          twinkle: rand(0, 6), colour: Math.random() < 0.15 ? '#FFFFFF' : colour
        });
      }
    }

    // The shell itself: a flash and a round burst that opens out past the numbers
    flashes.push({ x: spot.x, y: spot.y, r: spot.width * 0.6, age: 0, life: 0.45, colour: colour });
    puff(spot.x, spot.y, colour, 46, spot.width * 1.3, 0.8, 1.7);
    // Then small bursts going off around the edge of the numbers
    var turn = rand(0, 6);
    for (var i = 0; i < YEAR_BURSTS; i++) queueBurst(spot, turn + i * 2.4, 0.55 + i * 0.3 + rand(-0.1, 0.1));
  }

  function queueBurst(spot, angle, delay) {
    later.push({ wait: delay, run: function () {
      var x = spot.x + Math.cos(angle) * spot.width * rand(0.52, 0.64);
      var y = spot.y + Math.sin(angle) * spot.width * rand(0.34, 0.46);
      var c = pick(COLOURS);
      flashes.push({ x: x, y: y, r: spot.width * 0.13, age: 0, life: 0.3, colour: c });
      puff(x, y, c, 20, spot.width * rand(0.34, 0.52), 0.85, 1.1);
    } });
  }

  // A simple round burst with uneven sparks
  function puff(x, y, colour, count, speed, glow, life) {
    for (var i = 0; i < count; i++) {
      var a = (i / count) * Math.PI * 2 + rand(-0.12, 0.12), v = speed * rand(0.6, 1.08);
      sparks.push({
        x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, age: 0, life: life * rand(0.7, 1.1),
        glow: glow, tail: 0.16, thick: 1.4, size: rand(1, 1.6), colour: Math.random() < 0.2 ? '#FFFFFF' : colour
      });
    }
  }

  function burst(x, y, colour, style) {
    var wide = w >= 900;
    var side = wide && Math.abs(x / w - 0.5) > 0.26;
    var glow = side ? BRIGHTNESS : BEHIND_TEXT;
    var power = (wide ? 270 : 185) * rand(0.75, 1.15);
    var amount = wide ? 1 : 0.62;
    var second = pick(COLOURS.filter(function (c) { return c !== colour; }));

    function ring(count, speed, spread, extra) {
      count = Math.round(count * amount);
      var turn = rand(0, 6);
      for (var i = 0; i < count; i++) {
        var angle = turn + (i / count) * Math.PI * 2 + rand(-0.05, 0.05);
        var v = power * speed * rand(1 - spread, 1 + spread);
        var s = {
          x: x, y: y, vx: Math.cos(angle) * v, vy: Math.sin(angle) * v,
          age: 0, life: rand(1.3, 2.1), glow: glow, tail: 0.16, size: 1.9, colour: colour
        };
        for (var key in extra) s[key] = extra[key];
        sparks.push(s);
      }
    }

    if (!style) {
      style = pick(['classic', 'willow', 'palm', 'rings', 'crackle'].filter(function (n) { return n !== lastStyle; }));
      lastStyle = style;
    }
    if (style === 'willow') {         // long golden trails that droop
      ring(46, 0.8, 0.12, { colour: pick([COLOURS[0], COLOURS[1]]), tail: 0.42, life: rand(2.4, 2.9), gravity: 85, size: 1.5 });
      ring(26, 0.45, 0.15, { colour: COLOURS[1], tail: 0.42, life: rand(2.2, 2.6), gravity: 85, size: 1.5 });
    } else if (style === 'palm') {    // a few thick arms
      ring(15, 1.05, 0.06, { tail: 0.4, thick: 3.4, size: 2.8, life: 1.9, gravity: 80 });
      ring(20, 0.3, 0.3, { colour: second, life: 1.2 });
    } else if (style === 'rings') {   // clean circles, one inside the other
      ring(52, 1, 0.01, { life: 1.8 });
      ring(34, 0.62, 0.01, { colour: second, life: 1.7 });
      ring(16, 0.26, 0.01, { life: 1.5 });
    } else if (style === 'crackle') { // full ball whose sparks pop at the end
      ring(26, 0.95, 0.08, { pop: true, life: rand(1.0, 1.2) });
      ring(30, 0.55, 0.3, { colour: second });
    } else {
      ring(56, 0.95, 0.1);
      ring(28, 0.45, 0.33, { colour: second });
    }
  }

  function pop(s) {
    var turn = rand(0, 6);
    for (var i = 0; i < 5; i++) {
      var a = turn + i * Math.PI * 0.4;
      sparks.push({
        x: s.x, y: s.y, vx: Math.cos(a) * 60, vy: Math.sin(a) * 60,
        age: 0, life: rand(0.35, 0.7), glow: s.glow, tail: 0.08, size: 1.4, colour: '#FFFFFF'
      });
    }
  }

  function step(dt) {
    var i, r, s, slow = Math.exp(-DRAG * dt);
    wait -= dt; yearWait -= dt; yearOn -= dt;
    if (yearWait <= 0) { launchYear(); yearWait = rand(YEAR_GAP[0], YEAR_GAP[1]); }
    if (wait <= 0) { launch(); wait = rand(GAP[0], GAP[1]); }
    for (i = later.length - 1; i >= 0; i--) {
      later[i].wait -= dt;
      if (later[i].wait <= 0) later.splice(i, 1)[0].run();
    }
    for (i = flashes.length - 1; i >= 0; i--) {
      flashes[i].age += dt;
      if (flashes[i].age >= flashes[i].life) flashes.splice(i, 1);
    }
    for (i = rockets.length - 1; i >= 0; i--) {
      r = rockets[i]; r.y -= r.v * dt;
      if (r.y <= r.top) {
        rockets.splice(i, 1);
        if (r.year) burstYear(r.year, r.colour); else burst(r.x, r.top, r.colour);
      }
    }
    for (i = sparks.length - 1; i >= 0; i--) {
      s = sparks[i]; s.age += dt;
      if (s.age >= s.life) { sparks.splice(i, 1); if (s.pop) pop(s); continue; }
      if (s.hold && s.age < s.hold) { // fly to its place in the number and stay there
        s.x = flyTo(s.fromX, s.toX, s.age / s.fly); s.y = flyTo(s.fromY, s.toY, s.age / s.fly);
        continue;
      }
      s.vx *= slow; s.vy = s.vy * slow + (s.gravity || GRAVITY) * dt;
      s.x += s.vx * dt; s.y += s.vy * dt;
    }
  }

  // Fast at first, then slowing into place
  function flyTo(a, b, t) { return a + (b - a) * (1 - Math.pow(1 - Math.max(0, Math.min(t, 1)), 3)); }

  function line(x1, y1, x2, y2, colour, alpha, width) {
    ctx.globalAlpha = alpha; ctx.strokeStyle = colour; ctx.lineWidth = width;
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  }

  function draw() {
    ctx.clearRect(0, 0, w, h);
    flashes.forEach(function (f) {
      var g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r);
      g.addColorStop(0, '#FFFFFF'); g.addColorStop(0.25, f.colour); g.addColorStop(1, f.colour + '00');
      ctx.globalAlpha = 0.5 * Math.pow(1 - f.age / f.life, 2); ctx.fillStyle = g;
      ctx.fillRect(f.x - f.r, f.y - f.r, f.r * 2, f.r * 2);
    });
    rockets.forEach(function (r) {
      line(r.x, r.y, r.x, r.y + 26, r.colour, 0.2, 2);
      line(r.x, r.y, r.x, r.y + 8, r.colour, 0.6, 2);
    });
    sparks.forEach(function (s) {
      var fade = 1 - Math.pow(s.hold ? Math.max(0, (s.age - s.hold) / (s.life - s.hold)) : s.age / s.life, 2);
      if (s.hold) fade *= 1 - s.flicker * (0.5 + 0.5 * Math.sin(s.age * 11 + s.twinkle));
      if (s.hold && s.age < s.hold) {
        var before = (s.age - 0.09) / s.fly; // glowing trail while it flies into place
        if (before < 1) line(s.x, s.y, flyTo(s.fromX, s.toX, before), flyTo(s.fromY, s.toY, before), s.colour, fade * 0.5, 1.2);
      } else {
        line(s.x, s.y, s.x - s.vx * s.tail, s.y - s.vy * s.tail, s.colour, fade * s.glow * 0.65, s.thick || (s.hold ? 1.2 : 1.8));
      }
      ctx.globalAlpha = fade * s.glow; ctx.fillStyle = s.colour; // bright tip
      ctx.beginPath(); ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2); ctx.fill();
    });
    ctx.globalAlpha = 1;
  }

  // Visitors who ask for less motion get a still picture instead
  function drawStill() {
    rockets = []; sparks = []; flashes = []; later = [];
    wait = 99; yearWait = 99;
    var i;
    yearSide = -1; // puts the year on the right
    burstYear(yearSpot(), COLOURS[3]);
    for (i = 0; i < 30; i++) step(1 / 60);
    burst(w * 0.12, h * 0.32, COLOURS[0], 'classic');
    burst(w * 0.86, h * 0.72, COLOURS[2], 'rings');
    for (i = 0; i < 36; i++) step(1 / 60);
    draw();
  }

  function tick(now) {
    var dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    step(dt); draw();
    frame = requestAnimationFrame(tick);
  }

  // Only animate while the hero is on screen
  function update() {
    cancelAnimationFrame(frame);
    if (still.matches) { drawStill(); return; }
    if (wait > 10) { sparks = []; flashes = []; later = []; wait = 0.2; yearWait = 3; }
    if (visible && !document.hidden) { last = performance.now(); frame = requestAnimationFrame(tick); }
  }

  resize();
  if ('ResizeObserver' in window) new ResizeObserver(resize).observe(canvas);
  else window.addEventListener('resize', resize);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      visible = entries[entries.length - 1].isIntersecting; update();
    }).observe(canvas);
  }
  document.addEventListener('visibilitychange', update);
  if (still.addEventListener) still.addEventListener('change', update);
  update();
})();

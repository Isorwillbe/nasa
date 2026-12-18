(() => {
  const canvas = document.querySelector("#solar-canvas");
  const viewport = document.querySelector("#solar-viewport");
  const loading = document.querySelector("#solar-loading");
  const readout = document.querySelector("#solar-readout");
  const speedSlider = document.querySelector("#solar-speed");
  const speedValue = document.querySelector("#solar-speed-value");
  const pauseButton = document.querySelector("#solar-pause");
  const resetButton = document.querySelector("#solar-reset");
  if (!canvas || !viewport) return;

  const gl = canvas.getContext("webgl", { antialias: true, alpha: false });
  if (!gl) {
    if (loading) loading.textContent = "WebGL is not available in this browser.";
    return;
  }

  const TAU = Math.PI * 2;
  const planetData = [
    { name: "Sun", description: "The star at the center of our planetary system.", radius: 1.25, distance: 0, period: 1, color: [1, .52, .12], emissive: .9 },
    { name: "Mercury", description: "A small, fast world with a heavily cratered surface.", radius: .09, distance: 2.35, period: .24, color: [.61, .55, .47], emissive: 0 },
    { name: "Venus", description: "A hot world wrapped in thick clouds of carbon dioxide.", radius: .16, distance: 3.05, period: .62, color: [.86, .63, .32], emissive: 0 },
    { name: "Earth", description: "Our ocean world, with a protective atmosphere and one Moon.", radius: .19, distance: 3.95, period: 1, color: [.16, .46, .76], emissive: 0 },
    { name: "Mars", description: "The red planet, shaped by ancient rivers and dusty winds.", radius: .14, distance: 4.85, period: 1.88, color: [.75, .27, .16], emissive: 0 },
    { name: "Jupiter", description: "A giant planet with powerful storms and dozens of moons.", radius: .58, distance: 6.75, period: 11.86, color: [.71, .49, .3], emissive: 0 },
    { name: "Saturn", description: "A gas giant famous for its bright system of icy rings.", radius: .49, distance: 8.35, period: 29.45, color: [.78, .63, .39], emissive: 0, rings: true },
    { name: "Uranus", description: "An ice giant that rolls around the Sun on its side.", radius: .31, distance: 9.85, period: 84, color: [.37, .72, .77], emissive: 0 },
    { name: "Neptune", description: "A distant blue ice giant with the fastest winds in the solar system.", radius: .3, distance: 11.2, period: 164, color: [.18, .35, .78], emissive: 0 }
  ];

  const state = {
    days: 0,
    paused: false,
    speedIndex: 1,
    focus: null,
    yaw: .62,
    pitch: .42,
    distance: 16,
    target: [0, 0, 0],
    pointerDown: false,
    moved: false,
    lastX: 0,
    lastY: 0,
    lastTime: performance.now()
  };
  const speedLevels = [0, .25, 1, 8];
  const speedLabels = ["Paused", ".25 day / sec", "1 day / sec", "8 days / sec"];

  function shader(type, source) {
    const item = gl.createShader(type);
    gl.shaderSource(item, source);
    gl.compileShader(item);
    if (!gl.getShaderParameter(item, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(item));
    return item;
  }
  function program(vertexSource, fragmentSource) {
    const item = gl.createProgram();
    gl.attachShader(item, shader(gl.VERTEX_SHADER, vertexSource));
    gl.attachShader(item, shader(gl.FRAGMENT_SHADER, fragmentSource));
    gl.linkProgram(item);
    if (!gl.getProgramParameter(item, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(item));
    return item;
  }

  const sphereProgram = program(
    "attribute vec3 aPosition; attribute vec3 aNormal; uniform mat4 uProjection; uniform mat4 uView; uniform mat4 uModel; varying vec3 vNormal; varying vec3 vWorld; varying vec3 vLocal; void main(){vec4 world=uModel*vec4(aPosition,1.0);vWorld=world.xyz;vLocal=aPosition;vNormal=normalize(aNormal);gl_Position=uProjection*uView*world;}",
    `precision mediump float;
     uniform vec3 uColor;
     uniform vec3 uLight;
     uniform vec3 uCamera;
     uniform float uEmissive;
     uniform float uBodyType;
     varying vec3 vNormal;
     varying vec3 vWorld;
     varying vec3 vLocal;
     float hash(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
     float noise(vec3 p){vec3 i=floor(p);vec3 f=fract(p);f=f*f*(3.0-2.0*f);float n=mix(mix(mix(hash(i),hash(i+vec3(1.0,0.0,0.0)),f.x),mix(hash(i+vec3(0.0,1.0,0.0)),hash(i+vec3(1.0,1.0,0.0)),f.x),f.y),mix(mix(hash(i+vec3(0.0,0.0,1.0)),hash(i+vec3(1.0,0.0,1.0)),f.x),mix(hash(i+vec3(0.0,1.0,1.0)),hash(i+vec3(1.0,1.0,1.0)),f.x),f.y),f.z);return n;}
     float fbm(vec3 p){return noise(p)*.55+noise(p*2.1)*.3+noise(p*4.4)*.15;}
     vec3 surfaceColor(vec3 p){
       float detail=fbm(p*5.0);
       if(uBodyType<.5){return mix(vec3(1.0,.18,.01),vec3(1.0,.82,.18),fbm(p*8.0));}
       if(uBodyType<1.5){return mix(vec3(.24,.22,.19),vec3(.62,.57,.48),detail);}
       if(uBodyType<2.5){return mix(vec3(.62,.42,.2),vec3(.96,.82,.55),fbm(vec3(p.x*3.0,p.y*9.0,p.z*3.0)));}
       if(uBodyType<3.5){float land=fbm(p*3.0);float clouds=fbm(p*12.0);vec3 ocean=vec3(.025,.16,.42);vec3 ground=mix(vec3(.08,.28,.09),vec3(.45,.38,.16),fbm(p*7.0));return mix(land>.53?ground:ocean,vec3(.92,.96,1.0),smoothstep(.7,.83,clouds)*.22);}
       if(uBodyType<4.5){return mix(vec3(.38,.09,.035),vec3(.82,.32,.14),detail);}
       if(uBodyType<5.5){float bands=sin(p.y*24.0+fbm(p*4.0)*3.0)*.5+.5;float storm=smoothstep(.73,.98,1.0-length(vec2(p.x-.28,p.y+.18)*3.3));return mix(mix(vec3(.4,.22,.12),vec3(.82,.65,.46),bands),vec3(.65,.16,.07),storm*.65);}
       if(uBodyType<6.5){float bands=sin(p.y*29.0+fbm(p*3.0)*2.0)*.5+.5;return mix(vec3(.48,.32,.17),vec3(.93,.76,.48),bands);}
       if(uBodyType<7.5){float bands=sin(p.y*18.0)*.5+.5;return mix(vec3(.24,.57,.63),vec3(.62,.86,.84),bands);}
       float bands=sin(p.y*22.0+fbm(p*3.0)*2.0)*.5+.5;return mix(vec3(.04,.14,.45),vec3(.15,.42,.86),bands);
     }
     void main(){vec3 n=normalize(vNormal);vec3 light=normalize(uLight-vWorld);float diffuse=max(dot(n,light),0.0);vec3 viewDir=normalize(uCamera-vWorld);vec3 halfDir=normalize(light+viewDir);float highlight=pow(max(dot(n,halfDir),0.0),34.0);vec3 color=mix(surfaceColor(normalize(vLocal)),uColor,.12);vec3 lit=color*(.12+diffuse*.92+uEmissive)+vec3(highlight*.26);gl_FragColor=vec4(lit,1.0);}`);
  const lineProgram = program(
    "attribute vec3 aPosition; uniform mat4 uProjection; uniform mat4 uView; uniform mat4 uModel; void main(){gl_Position=uProjection*uView*uModel*vec4(aPosition,1.0);}",
    "precision mediump float; uniform vec4 uColor; void main(){gl_FragColor=uColor;}");
  const starProgram = program(
    "attribute vec3 aPosition; uniform mat4 uProjection; uniform mat4 uView; uniform float uSize; void main(){gl_Position=uProjection*uView*vec4(aPosition,1.0);gl_PointSize=uSize;}",
    "precision mediump float; uniform vec3 uColor; void main(){float d=distance(gl_PointCoord,vec2(.5));if(d>.5)discard;gl_FragColor=vec4(uColor,1.0-d*1.7);}");

  function sphereMesh(rows, columns) {
    const positions = [], normals = [], indices = [];
    for (let y = 0; y <= rows; y++) {
      const v = y / rows, phi = v * Math.PI;
      for (let x = 0; x <= columns; x++) {
        const u = x / columns, theta = u * TAU;
        const px = Math.sin(phi) * Math.cos(theta), py = Math.cos(phi), pz = Math.sin(phi) * Math.sin(theta);
        positions.push(px, py, pz); normals.push(px, py, pz);
      }
    }
    for (let y = 0; y < rows; y++) for (let x = 0; x < columns; x++) {
      const i = y * (columns + 1) + x, next = i + columns + 1;
      indices.push(i, next, i + 1, next, next + 1, i + 1);
    }
    const positionBuffer = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(positions), gl.STATIC_DRAW);
    const normalBuffer = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, normalBuffer); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(normals), gl.STATIC_DRAW);
    const indexBuffer = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuffer); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(indices), gl.STATIC_DRAW);
    return { positionBuffer, normalBuffer, indexBuffer, count: indices.length };
  }
  function lineMesh(points) { const buffer = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buffer); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(points), gl.STATIC_DRAW); return { buffer, count: points.length / 3 }; }
  const sphere = sphereMesh(22, 28);
  const orbitMeshes = planetData.slice(1).map(body => {
    const points = [];
    for (let i = 0; i <= 128; i++) { const a = i / 128 * TAU; points.push(Math.cos(a) * body.distance, 0, Math.sin(a) * body.distance); }
    return lineMesh(points);
  });
  const starPoints = [];
  let seed = 92831;
  const random = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  for (let i = 0; i < 500; i++) { const a = random() * TAU, b = Math.acos(2 * random() - 1), r = 38 + random() * 38; starPoints.push(Math.sin(b) * Math.cos(a) * r, Math.cos(b) * r, Math.sin(b) * Math.sin(a) * r); }
  const stars = lineMesh(starPoints);
  const ringMeshes = planetData.map(body => {
    if (!body.rings) return null;
    const points = [];
    for (let i = 0; i <= 128; i++) { const a = i / 128 * TAU; points.push(Math.cos(a) * body.radius * 2.1, Math.sin(a) * body.radius * .45, Math.sin(a) * body.radius * 2.1); }
    return lineMesh(points);
  });

  const sphereLoc = { position: gl.getAttribLocation(sphereProgram, "aPosition"), normal: gl.getAttribLocation(sphereProgram, "aNormal"), projection: gl.getUniformLocation(sphereProgram, "uProjection"), view: gl.getUniformLocation(sphereProgram, "uView"), model: gl.getUniformLocation(sphereProgram, "uModel"), color: gl.getUniformLocation(sphereProgram, "uColor"), light: gl.getUniformLocation(sphereProgram, "uLight"), camera: gl.getUniformLocation(sphereProgram, "uCamera"), emissive: gl.getUniformLocation(sphereProgram, "uEmissive"), bodyType: gl.getUniformLocation(sphereProgram, "uBodyType") };
  const lineLoc = { position: gl.getAttribLocation(lineProgram, "aPosition"), projection: gl.getUniformLocation(lineProgram, "uProjection"), view: gl.getUniformLocation(lineProgram, "uView"), model: gl.getUniformLocation(lineProgram, "uModel"), color: gl.getUniformLocation(lineProgram, "uColor") };
  const starLoc = { position: gl.getAttribLocation(starProgram, "aPosition"), projection: gl.getUniformLocation(starProgram, "uProjection"), view: gl.getUniformLocation(starProgram, "uView"), size: gl.getUniformLocation(starProgram, "uSize"), color: gl.getUniformLocation(starProgram, "uColor") };

  function identity() { return new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]); }
  function multiply(a, b) { const out = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) out[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return out; }
  function perspective(fov, aspect, near, far) { const f = 1 / Math.tan(fov / 2), nf = 1 / (near - far); return new Float32Array([f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) * nf, -1, 0, 0, 2 * far * near * nf, 0]); }
  function normalize(v) { const length = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / length, v[1] / length, v[2] / length]; }
  function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function lookAt(eye, center) { const z = normalize([eye[0] - center[0], eye[1] - center[1], eye[2] - center[2]]), x = normalize(cross([0, 1, 0], z)), y = cross(z, x); return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, eye), -dot(y, eye), -dot(z, eye), 1]); }
  function transform(position, scale) { const out = identity(); out[0] = scale; out[5] = scale; out[10] = scale; out[12] = position[0]; out[13] = position[1]; out[14] = position[2]; return out; }
  function wrap(value, size) { return ((value % size) + size) % size; }
  function bodyPosition(index) { const body = planetData[index]; if (!body.distance) return [0, 0, 0]; const angle = body.phase + state.days / body.period * TAU; return [Math.cos(angle) * body.distance, 0, Math.sin(angle) * body.distance]; }
  planetData.forEach((body, index) => { body.phase = index * .83; });

  function resize() { const rect = canvas.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1), width = Math.max(1, Math.floor(rect.width * dpr)), height = Math.max(1, Math.floor(rect.height * dpr)); if (canvas.width !== width || canvas.height !== height) { canvas.width = width; canvas.height = height; } gl.viewport(0, 0, canvas.width, canvas.height); }
  function cameraMatrices() {
    const focusPosition = state.focus === null ? [0, 0, 0] : bodyPosition(state.focus);
    state.target[0] += (focusPosition[0] - state.target[0]) * .08; state.target[1] += (focusPosition[1] - state.target[1]) * .08; state.target[2] += (focusPosition[2] - state.target[2]) * .08;
    const cp = Math.cos(state.pitch), eye = [state.target[0] + Math.sin(state.yaw) * cp * state.distance, state.target[1] + Math.sin(state.pitch) * state.distance, state.target[2] + Math.cos(state.yaw) * cp * state.distance];
    return { projection: perspective(Math.PI / 3.1, canvas.width / canvas.height, .1, 160), view: lookAt(eye, state.target), eye };
  }
  function drawLine(mesh, projection, view, model, color, width) { gl.useProgram(lineProgram); gl.bindBuffer(gl.ARRAY_BUFFER, mesh.buffer); gl.enableVertexAttribArray(lineLoc.position); gl.vertexAttribPointer(lineLoc.position, 3, gl.FLOAT, false, 0, 0); gl.uniformMatrix4fv(lineLoc.projection, false, projection); gl.uniformMatrix4fv(lineLoc.view, false, view); gl.uniformMatrix4fv(lineLoc.model, false, model); gl.uniform4fv(lineLoc.color, color); gl.lineWidth(width); gl.drawArrays(gl.LINE_STRIP, 0, mesh.count); }
  function drawSphere(body, index, projection, view, eye) { const position = bodyPosition(index), model = transform(position, body.radius); gl.useProgram(sphereProgram); gl.bindBuffer(gl.ARRAY_BUFFER, sphere.positionBuffer); gl.enableVertexAttribArray(sphereLoc.position); gl.vertexAttribPointer(sphereLoc.position, 3, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ARRAY_BUFFER, sphere.normalBuffer); gl.enableVertexAttribArray(sphereLoc.normal); gl.vertexAttribPointer(sphereLoc.normal, 3, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, sphere.indexBuffer); gl.uniformMatrix4fv(sphereLoc.projection, false, projection); gl.uniformMatrix4fv(sphereLoc.view, false, view); gl.uniformMatrix4fv(sphereLoc.model, false, model); gl.uniform3fv(sphereLoc.color, body.color); gl.uniform3f(sphereLoc.light, 0, 0, 0); gl.uniform3fv(sphereLoc.camera, eye); gl.uniform1f(sphereLoc.emissive, body.emissive); gl.uniform1f(sphereLoc.bodyType, index); gl.drawElements(gl.TRIANGLES, sphere.count, gl.UNSIGNED_SHORT, 0); if (body.rings) drawLine(ringMeshes[index], projection, view, model, [.86, .75, .51, .7], 1); }
  function drawMoon(projection, view, eye) { const earth = bodyPosition(3), angle = state.days / .0748 * TAU, position = [earth[0] + Math.cos(angle) * .43, .06, earth[2] + Math.sin(angle) * .43], moon = { radius: .05, color: [.65, .68, .66], emissive: 0 }; const model = transform(position, moon.radius); gl.useProgram(sphereProgram); gl.bindBuffer(gl.ARRAY_BUFFER, sphere.positionBuffer); gl.enableVertexAttribArray(sphereLoc.position); gl.vertexAttribPointer(sphereLoc.position, 3, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ARRAY_BUFFER, sphere.normalBuffer); gl.enableVertexAttribArray(sphereLoc.normal); gl.vertexAttribPointer(sphereLoc.normal, 3, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, sphere.indexBuffer); gl.uniformMatrix4fv(sphereLoc.projection, false, projection); gl.uniformMatrix4fv(sphereLoc.view, false, view); gl.uniformMatrix4fv(sphereLoc.model, false, model); gl.uniform3fv(sphereLoc.color, moon.color); gl.uniform3f(sphereLoc.light, 0, 0, 0); gl.uniform3fv(sphereLoc.camera, eye); gl.uniform1f(sphereLoc.emissive, 0); gl.uniform1f(sphereLoc.bodyType, 1); gl.drawElements(gl.TRIANGLES, sphere.count, gl.UNSIGNED_SHORT, 0); }
  function drawStars(projection, view) { gl.useProgram(starProgram); gl.bindBuffer(gl.ARRAY_BUFFER, stars.buffer); gl.enableVertexAttribArray(starLoc.position); gl.vertexAttribPointer(starLoc.position, 3, gl.FLOAT, false, 0, 0); gl.uniformMatrix4fv(starLoc.projection, false, projection); gl.uniformMatrix4fv(starLoc.view, false, view); gl.uniform1f(starLoc.size, Math.max(1.2, canvas.width / 800)); gl.uniform3f(starLoc.color, .72, .88, .9); gl.drawArrays(gl.POINTS, 0, stars.count); }
  function render(now) {
    const dt = Math.min(.05, (now - state.lastTime) / 1000); state.lastTime = now; if (!state.paused) state.days += dt * speedLevels[state.speedIndex]; resize(); const { projection, view, eye } = cameraMatrices(); gl.clearColor(.012, .025, .055, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); drawStars(projection, view); gl.depthMask(false); for (let i = 0; i < orbitMeshes.length; i++) drawLine(orbitMeshes[i], projection, view, identity(), [.25, .55, .62, .24], 1); gl.depthMask(true); for (let i = 0; i < planetData.length; i++) drawSphere(planetData[i], i, projection, view, eye); drawMoon(projection, view, eye); if (loading) loading.classList.add("ready"); requestAnimationFrame(render);
  }
  function setFocus(index) { state.focus = index; const body = planetData[index]; state.distance = index === 0 ? 16 : Math.max(3.2, body.radius * 9 + 2.2); document.querySelectorAll("[data-solar-focus]").forEach(button => button.classList.toggle("selected", Number(button.dataset.solarFocus) === index)); if (readout) readout.innerHTML = `<strong>${body.name}</strong><span>${body.description}</span>`; }
  function resetView() { state.focus = null; state.yaw = .62; state.pitch = .42; state.distance = 16; state.target = [0, 0, 0]; document.querySelectorAll("[data-solar-focus]").forEach(button => button.classList.remove("selected")); if (readout) readout.innerHTML = "<strong>Solar system</strong><span>Overview view · choose a world to focus</span>"; }
  function project(position, matrices) { const m = multiply(matrices.projection, matrices.view), x = position[0], y = position[1], z = position[2], w = m[3] * x + m[7] * y + m[11] * z + m[15]; if (w <= 0) return null; return { x: (m[0] * x + m[4] * y + m[8] * z + m[12]) / w * .5 + .5, y: (m[1] * x + m[5] * y + m[9] * z + m[13]) / w * -.5 + .5 }; }
  function pick(clientX, clientY) { const rect = canvas.getBoundingClientRect(), matrices = cameraMatrices(); let best = null, bestDistance = Infinity; planetData.forEach((body, index) => { const screen = project(bodyPosition(index), matrices); if (!screen) return; const x = screen.x * rect.width, y = screen.y * rect.height, distance = Math.hypot(clientX - rect.left - x, clientY - rect.top - y), hitRadius = Math.min(72, Math.max(30, 18 + body.radius * rect.height / Math.max(.5, state.distance * .22))); if (distance < hitRadius && distance < bestDistance) { best = index; bestDistance = distance; } }); if (best !== null) setFocus(best); }

  canvas.addEventListener("pointerdown", event => { state.pointerDown = true; state.moved = false; state.lastX = event.clientX; state.lastY = event.clientY; canvas.setPointerCapture(event.pointerId); });
  canvas.addEventListener("pointermove", event => { if (!state.pointerDown) return; const dx = event.clientX - state.lastX, dy = event.clientY - state.lastY; if (Math.abs(dx) + Math.abs(dy) > 2) state.moved = true; state.yaw += dx * .008; state.pitch = Math.max(-1.25, Math.min(1.25, state.pitch + dy * .008)); state.lastX = event.clientX; state.lastY = event.clientY; });
  canvas.addEventListener("pointerup", event => { if (state.pointerDown && !state.moved) pick(event.clientX, event.clientY); state.pointerDown = false; canvas.releasePointerCapture(event.pointerId); });
  canvas.addEventListener("pointercancel", () => { state.pointerDown = false; });
  canvas.addEventListener("wheel", event => { event.preventDefault(); state.distance = Math.max(2.1, Math.min(42, state.distance * Math.exp(event.deltaY * .001))); }, { passive: false });
  document.querySelectorAll("[data-solar-focus]").forEach(button => button.addEventListener("click", () => setFocus(Number(button.dataset.solarFocus))));
  if (resetButton) resetButton.addEventListener("click", resetView);
  if (pauseButton) pauseButton.addEventListener("click", () => { state.paused = !state.paused; pauseButton.textContent = state.paused ? "Resume time" : "Pause time"; pauseButton.classList.toggle("selected", state.paused); });
  if (speedSlider) speedSlider.addEventListener("input", () => { state.speedIndex = Number(speedSlider.value); if (speedValue) speedValue.textContent = speedLabels[state.speedIndex]; state.paused = state.speedIndex === 0; if (pauseButton) { pauseButton.textContent = state.paused ? "Resume time" : "Pause time"; pauseButton.classList.toggle("selected", state.paused); } });
  window.addEventListener("resize", resize);
  resetView();
  requestAnimationFrame(render);
})();

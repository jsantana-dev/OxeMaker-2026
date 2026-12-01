const stage = document.getElementById('stage');
const fireworksCanvas = document.getElementById('fx');
const confettiCanvas = document.getElementById('cf');
const fireworksContext = fireworksCanvas.getContext('2d');
const confettiContext = confettiCanvas.getContext('2d');
const audioGate = document.getElementById('audio-gate');
const startButton = document.getElementById('go');
const continueSilentButton = document.getElementById('continue-silent');
const audioMessage = document.getElementById('audio-message');
const hint = document.getElementById('hint');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const stageWidth = 1920;
const stageHeight = 1080;
const cardImages = {
  af: '../../assets/images/card-af.webp',
  bp: '../../assets/images/card-bp.webp',
  bl: '../../assets/images/card-bl.webp',
  cos: '../../assets/images/card-cos.webp',
  kp: '../../assets/images/card-kp.webp',
  ox: '../../assets/images/card-ox.webp',
  mr: '../../assets/images/card-mr.webp',
  su: '../../assets/images/card-su.webp'
};
const mascotHead = '../../assets/images/mascot-head-opening.webp';
const colors = [
  ['#fcc140', '#ffe9a8'],
  ['#01b1fd', '#b8ebff'],
  ['#ffffff', '#cfe0ff'],
  ['#55b36b', '#c9f5d4'],
  ['#ff4d5a', '#ffc2c7'],
  ['#7a9cff', '#e1e9ff']
];
const groupSettings = [
  { card: 'kp', left: 300, width: 400, delay: 0.5, movement: 'c2', rotation: -3, bottom: 330 },
  { card: 'ox', left: 740, width: 400, delay: 1, movement: 'c3', rotation: 2, bottom: 330 },
  { card: 'af', left: 1180, width: 400, delay: 1.5, movement: 'c1', rotation: -2, bottom: 330 },
  { card: 'cos', left: 1620, width: 400, delay: 2, movement: 'c3', rotation: 3, bottom: 330 },
  { card: 'mr', left: 270, width: 440, delay: 2.5, movement: 'c1', rotation: -2, bottom: 36 },
  { card: 'bp', left: 720, width: 440, delay: 3, movement: 'c2', rotation: 2, bottom: 36 },
  { card: 'su', left: 1200, width: 440, delay: 3.5, movement: 'c3', rotation: -2, bottom: 36 },
  { card: 'bl', left: 1650, width: 440, delay: 4, movement: 'c1', rotation: 3, bottom: 36 }
];
const groups = [];
const randomBetween = (min, max) => min + Math.random() * (max - min);

let audioContext;
let masterGain;
let reverb;
let noiseBuffer;
let muted = false;
let running = false;
let particles = [];
let rockets = [];
let flashes = [];
let confetti = [];
let previousFrameTime = 0;
let nextRocketIn = 1;
let nextVolleyIn = 6;

function fitStage() {
  const scale = Math.min(window.innerWidth / stageWidth, window.innerHeight / stageHeight);
  stage.style.transform = `translate(-50%, -50%) scale(${scale})`;
}

function createMascotGroups() {
  const container = document.getElementById('gk');

  groupSettings.forEach((setting, index) => {
    const group = document.createElement('div');
    group.className = 'g';
    group.style.left = `${setting.left}px`;
    group.style.bottom = `${setting.bottom}px`;
    group.style.width = `${setting.width}px`;
    group.style.setProperty('--rotation', `${setting.rotation}deg`);
    group.style.zIndex = setting.bottom > 100 ? '3' : '4';

    const shadow = document.createElement('div');
    shadow.className = 'sh';

    const pop = document.createElement('div');
    pop.className = 'pop';

    const dancer = document.createElement('div');
    dancer.className = `dn ${setting.movement}`;
    dancer.style.animationDelay = `${-(index * 0.17)}s`;

    const image = document.createElement('img');
    image.className = 'card';
    image.alt = 'Atração do Ôxe Maker';
    image.src = cardImages[setting.card];

    dancer.append(image);
    pop.append(dancer);
    group.append(shadow, pop);
    container.append(group);
    groups.push({ pop, delay: setting.delay });
  });
}

function createFloatingMascots() {
  const positions = [150, 360, 540, 1380, 1560, 1770];
  const container = document.getElementById('heads');

  positions.forEach((left, index) => {
    const image = document.createElement('img');
    image.className = 'head';
    image.alt = '';
    image.src = mascotHead;
    image.style.left = `${left}px`;
    image.style.width = `${90 + (index % 3) * 22}px`;
    image.style.animationDuration = `${8 + index * 0.9}s`;
    image.style.animationDelay = `${-(index * 1.7)}s`;
    container.append(image);
  });
}

function initializeAudio() {
  const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextConstructor) {
    return false;
  }

  audioContext = new AudioContextConstructor();
  const compressor = audioContext.createDynamicsCompressor();
  compressor.threshold.value = -14;
  compressor.ratio.value = 6;

  masterGain = audioContext.createGain();
  masterGain.gain.value = muted ? 0 : 0.9;
  masterGain.connect(compressor);
  compressor.connect(audioContext.destination);

  const noiseLength = Math.floor(audioContext.sampleRate * 2);
  noiseBuffer = audioContext.createBuffer(1, noiseLength, audioContext.sampleRate);
  const noiseData = noiseBuffer.getChannelData(0);
  for (let index = 0; index < noiseLength; index += 1) {
    noiseData[index] = Math.random() * 2 - 1;
  }

  const impulseLength = Math.floor(audioContext.sampleRate * 2.6);
  const impulseResponse = audioContext.createBuffer(2, impulseLength, audioContext.sampleRate);
  for (let channel = 0; channel < 2; channel += 1) {
    const impulseData = impulseResponse.getChannelData(channel);
    for (let index = 0; index < impulseLength; index += 1) {
      const decay = 1 - index / impulseLength;
      impulseData[index] = (Math.random() * 2 - 1) * decay ** 3;
    }
  }

  reverb = audioContext.createConvolver();
  reverb.buffer = impulseResponse;
  const reverbGain = audioContext.createGain();
  reverbGain.gain.value = 0.45;
  reverb.connect(reverbGain);
  reverbGain.connect(masterGain);
  return true;
}

function createSoundBus(x, lifetime = 2500) {
  const panner = audioContext.createStereoPanner();
  panner.pan.value = Math.max(-1, Math.min(1, (x / stageWidth - 0.5) * 1.7));

  const reverbSend = audioContext.createGain();
  reverbSend.gain.value = 0.55;
  panner.connect(masterGain);
  panner.connect(reverbSend);
  reverbSend.connect(reverb);

  window.setTimeout(() => {
    panner.disconnect();
    reverbSend.disconnect();
  }, lifetime);

  return panner;
}

function disconnectWhenEnded(source, ...nodes) {
  source.addEventListener(
    'ended',
    () => {
      source.disconnect();
      nodes.forEach((node) => node.disconnect());
    },
    { once: true }
  );
}

function playNoise(timing, duration, filterType, startFrequency, endFrequency, volume, output) {
  const source = audioContext.createBufferSource();
  source.buffer = noiseBuffer;
  source.loop = true;

  const filter = audioContext.createBiquadFilter();
  filter.type = filterType;
  filter.frequency.setValueAtTime(startFrequency, timing);
  filter.frequency.exponentialRampToValueAtTime(endFrequency, timing + duration);

  const gain = audioContext.createGain();
  gain.gain.setValueAtTime(volume, timing);
  gain.gain.exponentialRampToValueAtTime(0.001, timing + duration);

  source.connect(filter);
  filter.connect(gain);
  gain.connect(output);
  disconnectWhenEnded(source, filter, gain);
  source.start(timing, Math.random());
  source.stop(timing + duration + 0.05);
}

function playLaunchSound(x) {
  if (!audioContext || audioContext.state !== 'running') {
    return;
  }

  const timing = audioContext.currentTime;
  const output = createSoundBus(x, 1200);
  const source = audioContext.createBufferSource();
  source.buffer = noiseBuffer;
  source.loop = true;

  const filter = audioContext.createBiquadFilter();
  filter.type = 'bandpass';
  filter.Q.value = 1.2;
  filter.frequency.setValueAtTime(500, timing);
  filter.frequency.exponentialRampToValueAtTime(2600, timing + 0.9);

  const gain = audioContext.createGain();
  gain.gain.setValueAtTime(0.001, timing);
  gain.gain.linearRampToValueAtTime(0.12, timing + 0.45);
  gain.gain.linearRampToValueAtTime(0, timing + 0.95);

  source.connect(filter);
  filter.connect(gain);
  gain.connect(output);
  disconnectWhenEnded(source, filter, gain);
  source.start(timing);
  source.stop(timing + 1);
}

function playExplosionSound(x, size) {
  if (!audioContext || audioContext.state !== 'running') {
    return;
  }

  const timing = audioContext.currentTime + 0.04;
  const output = createSoundBus(x);
  const oscillator = audioContext.createOscillator();
  const oscillatorGain = audioContext.createGain();

  oscillator.frequency.setValueAtTime(150, timing);
  oscillator.frequency.exponentialRampToValueAtTime(38, timing + 0.55);
  oscillatorGain.gain.setValueAtTime(size, timing);
  oscillatorGain.gain.exponentialRampToValueAtTime(0.001, timing + 1);
  oscillator.connect(oscillatorGain);
  oscillatorGain.connect(output);
  disconnectWhenEnded(oscillator, oscillatorGain);
  oscillator.start(timing);
  oscillator.stop(timing + 1.05);

  playNoise(timing, 0.5, 'lowpass', 6000, 250, 0.9 * size, output);
  playNoise(timing, 1.9, 'lowpass', 520, 60, 0.8 * size, output);

  const sparkleCount = 14 + Math.random() * 14;
  for (let index = 0; index < sparkleCount; index += 1) {
    const startTime = timing + 0.3 + Math.random() * 1.5;
    playNoise(startTime, 0.03, 'highpass', 3000, 5000, randomBetween(0.05, 0.2) * size, output);
  }
}

function addParticle(x, y, velocityX, velocityY, color, lifetime, gravity, drag, size, twinkle) {
  particles.push({
    x,
    y,
    velocityX,
    velocityY,
    color,
    lifetime,
    maximumLifetime: lifetime,
    gravity,
    drag,
    size,
    twinkle
  });
}

function explode(x, y, palette, type, size) {
  flashes.push({ x, y, radius: randomBetween(380, 560), alpha: 0.3, color: palette[0] });
  window.setTimeout(() => playExplosionSound(x, size), 50);

  const [primaryColor, secondaryColor] = palette;
  if (type === 'ring') {
    const radius = randomBetween(330, 420);
    const verticalScale = randomBetween(0.35, 1);
    for (let index = 0; index < 90; index += 1) {
      const angle = (index / 90) * 6.283;
      addParticle(
        x,
        y,
        Math.cos(angle) * radius,
        Math.sin(angle) * radius * verticalScale,
        primaryColor,
        randomBetween(1.3, 1.8),
        150,
        0.97,
        3.4
      );
    }
  } else if (type === 'willow') {
    const radius = randomBetween(220, 320);
    for (let index = 0; index < 120; index += 1) {
      const angle = randomBetween(0, 6.283);
      const distance = radius * Math.sqrt(Math.random());
      const color = index % 3 ? '#fcc140' : '#ffe9a8';
      addParticle(
        x,
        y,
        Math.cos(angle) * distance,
        Math.sin(angle) * distance,
        color,
        randomBetween(2.2, 3),
        170,
        0.965,
        3,
        true
      );
    }
  } else if (type === 'heart') {
    for (let index = 0; index < 100; index += 1) {
      const angle = (index / 100) * 6.283;
      const heartX = 16 * Math.sin(angle) ** 3;
      const heartY = -(
        13 * Math.cos(angle)
        - 5 * Math.cos(2 * angle)
        - 2 * Math.cos(3 * angle)
        - Math.cos(4 * angle)
      );
      addParticle(x, y, heartX * 20, heartY * 20, primaryColor, randomBetween(1.4, 1.9), 140, 0.965, 3.4);
    }
  } else {
    const radius = randomBetween(330, 470);
    const isDouble = type === 'double';
    const particleCount = isDouble ? 200 : 160;
    for (let index = 0; index < particleCount; index += 1) {
      const angle = randomBetween(0, 6.283);
      const ringScale = isDouble && index % 2 ? 0.55 : 1;
      const distance = radius * ringScale * (0.88 + 0.12 * Math.random());
      const color = isDouble && index % 2 ? secondaryColor : primaryColor;
      addParticle(
        x,
        y,
        Math.cos(angle) * distance,
        Math.sin(angle) * distance,
        color,
        randomBetween(1.3, 2),
        150,
        0.968,
        3.2,
        true
      );
    }
  }

  for (let index = 0; index < 24; index += 1) {
    addParticle(
      x,
      y,
      randomBetween(-260, 260),
      randomBetween(-260, 260),
      '#fff',
      randomBetween(0.6, 1.4),
      90,
      0.95,
      2,
      true
    );
  }
}

function launchRocket(x, large = false) {
  const palette = colors[Math.floor(Math.random() * colors.length)];
  const types = ['peony', 'ring', 'willow', 'heart', 'double', 'peony'];
  const type = types[Math.floor(Math.random() * types.length)];
  const position = x ?? randomBetween(260, 1660);

  rockets.push({
    x: position,
    y: stageHeight,
    targetY: randomBetween(130, 500),
    velocityY: -randomBetween(950, 1200),
    palette,
    type,
    size: large ? 1 : randomBetween(0.7, 0.9)
  });
  playLaunchSound(position);
}

function launchVolley(count = 6) {
  for (let index = 0; index < count; index += 1) {
    const position = ((index + 0.5) / count) * 1720 + 100 + randomBetween(-60, 60);
    window.setTimeout(() => launchRocket(position, true), index * 150);
  }
  spawnConfetti(reducedMotion ? 30 : 110);
}

function spawnConfetti(count) {
  const confettiColors = ['#fcc140', '#01b1fd', '#fff', '#55b36b', '#ff4d5a', '#7a9cff'];
  for (let index = 0; index < count; index += 1) {
    confetti.push({
      x: randomBetween(0, stageWidth),
      y: randomBetween(-60, -10),
      velocityY: randomBetween(110, 230),
      velocityX: randomBetween(-40, 40),
      width: randomBetween(10, 18),
      height: randomBetween(6, 11),
      rotation: randomBetween(0, 6.28),
      rotationSpeed: randomBetween(-5, 5),
      color: confettiColors[Math.floor(Math.random() * confettiColors.length)],
      phase: randomBetween(0, 6.28)
    });
  }
}

function drawFlash(flash) {
  const gradient = fireworksContext.createRadialGradient(
    flash.x,
    flash.y,
    0,
    flash.x,
    flash.y,
    flash.radius
  );
  gradient.addColorStop(0, flash.color);
  gradient.addColorStop(1, 'rgba(0, 0, 0, 0)');
  fireworksContext.globalAlpha = flash.alpha * 0.55;
  fireworksContext.fillStyle = gradient;
  fireworksContext.beginPath();
  fireworksContext.arc(flash.x, flash.y, flash.radius, 0, 6.283);
  fireworksContext.fill();
}

function drawRocket(rocket, deltaTime) {
  rocket.y += rocket.velocityY * deltaTime;
  addParticle(
    rocket.x + randomBetween(-2, 2),
    rocket.y,
    randomBetween(-20, 20),
    randomBetween(20, 70),
    '#ffe9a8',
    0.45,
    40,
    0.9,
    2.2
  );

  fireworksContext.globalAlpha = 1;
  fireworksContext.fillStyle = '#fff';
  fireworksContext.beginPath();
  fireworksContext.arc(rocket.x, rocket.y, 3.4, 0, 6.283);
  fireworksContext.fill();

  if (rocket.y <= rocket.targetY) {
    explode(rocket.x, rocket.y, rocket.palette, rocket.type, rocket.size);
    rockets.splice(rockets.indexOf(rocket), 1);
  }
}

function drawParticle(particle, deltaTime, index) {
  particle.lifetime -= deltaTime;
  if (particle.lifetime <= 0) {
    particles.splice(index, 1);
    return;
  }

  const drag = particle.drag ** (deltaTime * 60);
  particle.velocityX *= drag;
  particle.velocityY = particle.velocityY * drag + particle.gravity * deltaTime;
  particle.x += particle.velocityX * deltaTime;
  particle.y += particle.velocityY * deltaTime;

  const progress = particle.lifetime / particle.maximumLifetime;
  const twinkle = particle.twinkle ? 0.55 + 0.45 * Math.random() : 1;
  fireworksContext.globalAlpha = Math.min(1, progress * 1.4) * twinkle;
  fireworksContext.fillStyle = particle.color;
  fireworksContext.beginPath();
  fireworksContext.arc(particle.x, particle.y, particle.size * (0.5 + 0.5 * progress), 0, 6.283);
  fireworksContext.fill();
}

function drawConfetti(piece, deltaTime, index) {
  piece.y += piece.velocityY * deltaTime;
  piece.phase += deltaTime * 2.5;
  piece.x += (piece.velocityX + Math.sin(piece.phase) * 40) * deltaTime;
  piece.rotation += piece.rotationSpeed * deltaTime;

  if (piece.y > stageHeight + 20) {
    confetti.splice(index, 1);
    return;
  }

  confettiContext.save();
  confettiContext.translate(piece.x, piece.y);
  confettiContext.rotate(piece.rotation);
  confettiContext.scale(1, Math.cos(piece.phase * 2));
  confettiContext.fillStyle = piece.color;
  confettiContext.fillRect(-piece.width / 2, -piece.height / 2, piece.width, piece.height);
  confettiContext.restore();
}

function updateAutomaticEffects(deltaTime) {
  if (!running || reducedMotion) {
    return;
  }

  nextRocketIn -= deltaTime;
  if (nextRocketIn <= 0) {
    launchRocket();
    if (Math.random() < 0.3) {
      window.setTimeout(() => launchRocket(), 180);
    }
    nextRocketIn = randomBetween(0.35, 0.9);
  }

  nextVolleyIn -= deltaTime;
  if (nextVolleyIn <= 0) {
    launchVolley(5 + Math.floor(Math.random() * 3));
    nextVolleyIn = randomBetween(7, 10);
  }

  if (Math.random() < deltaTime * 16) {
    spawnConfetti(1);
  }
}

function drawFrame(timestamp) {
  const deltaTime = Math.min(0.05, (timestamp - previousFrameTime) / 1000 || 0);
  previousFrameTime = timestamp;

  fireworksContext.globalCompositeOperation = 'destination-out';
  fireworksContext.fillStyle = 'rgba(0, 0, 0, 0.22)';
  fireworksContext.fillRect(0, 0, stageWidth, stageHeight);
  fireworksContext.globalCompositeOperation = 'lighter';

  for (let index = flashes.length - 1; index >= 0; index -= 1) {
    const flash = flashes[index];
    flash.alpha -= deltaTime * 0.85;
    if (flash.alpha <= 0) {
      flashes.splice(index, 1);
    } else {
      drawFlash(flash);
    }
  }

  for (let index = rockets.length - 1; index >= 0; index -= 1) {
    drawRocket(rockets[index], deltaTime);
  }

  for (let index = particles.length - 1; index >= 0; index -= 1) {
    drawParticle(particles[index], deltaTime, index);
  }

  fireworksContext.globalAlpha = 1;
  confettiContext.clearRect(0, 0, stageWidth, stageHeight);
  for (let index = confetti.length - 1; index >= 0; index -= 1) {
    drawConfetti(confetti[index], deltaTime, index);
  }

  updateAutomaticEffects(deltaTime);
  window.requestAnimationFrame(drawFrame);
}

function startVisuals() {
  if (running) {
    return;
  }

  running = true;
  groups.forEach(({ pop, delay }) => {
    const wait = reducedMotion ? 0 : delay * 1000;
    window.setTimeout(() => pop.classList.add('on'), wait);
  });

  if (!reducedMotion) {
    launchVolley(8);
  }
}

function hideAudioGate() {
  audioGate.classList.add('is-hidden');
  audioGate.setAttribute('aria-hidden', 'true');
  hint.focus({ preventScroll: true });
}

function showAudioError(error) {
  console.error('Não foi possível iniciar o áudio da apresentação.', error);
  audioMessage.textContent = 'O navegador bloqueou o áudio. Tente novamente ou continue sem som.';
  startButton.textContent = 'Tentar ativar o som';
  hint.textContent = 'Clique em “Ativar som” para tentar novamente ou continue sem áudio.';
}

function startWithSound() {
  startVisuals();

  try {
    if (!audioContext && !initializeAudio()) {
      audioMessage.textContent = 'Este navegador não oferece áudio; você pode continuar sem som.';
      startButton.disabled = true;
      startButton.textContent = 'Áudio indisponível';
      return;
    }
  } catch (error) {
    showAudioError(error);
    return;
  }

  audioContext.resume().then(() => {
    if (audioContext.state === 'running') {
      hideAudioGate();
      hint.textContent = 'Espaço: salva de fogos · F: tela cheia · M: mudo';
      window.setTimeout(() => hint.classList.add('hide'), 9000);
      return;
    }

    audioMessage.textContent = 'O áudio ainda está bloqueado. Tente novamente ou continue sem som.';
  }).catch(showAudioError);
}

function continueWithoutSound() {
  startVisuals();
  hideAudioGate();
  hint.textContent = 'Espaço: salva de fogos · F: tela cheia';
  window.setTimeout(() => hint.classList.add('hide'), 9000);
}

function toggleMute() {
  if (!audioContext || !masterGain) {
    return;
  }

  muted = !muted;
  masterGain.gain.setTargetAtTime(muted ? 0 : 0.9, audioContext.currentTime, 0.02);
}

function requestRestScreen() {
  const targetOrigin = window.location.origin === 'null' ? '*' : window.location.origin;
  window.parent.postMessage(
    { type: 'presentation:set-screen', screen: 'rest' },
    targetOrigin
  );
}

function handleKeydown(event) {
  if (event.key === 'ArrowLeft' || event.key === 'PageUp' || event.key === 'Escape' || event.key === '1') {
    event.preventDefault();
    requestRestScreen();
    return;
  }

  if (event.code === 'Space' || event.key === 'Enter') {
    if (event.target === startButton || event.target === continueSilentButton) {
      return;
    }

    event.preventDefault();
    if (!audioGate.classList.contains('is-hidden')) {
      startWithSound();
    } else {
      launchVolley(reducedMotion ? 3 : 7);
    }
    return;
  }

  if (event.key === 'f' || event.key === 'F') {
    const fullscreenElement = document.fullscreenElement || document.webkitFullscreenElement;
    const exitFullscreen = document.exitFullscreen || document.webkitExitFullscreen;
    const requestFullscreen = document.documentElement.requestFullscreen
      || document.documentElement.webkitRequestFullscreen;

    if (fullscreenElement && exitFullscreen) {
      exitFullscreen.call(document);
    } else if (requestFullscreen) {
      requestFullscreen.call(document.documentElement);
    }
  } else if (event.key === 'm' || event.key === 'M') {
    toggleMute();
  }
}

function initialize() {
  fitStage();
  createMascotGroups();
  createFloatingMascots();
  startButton.addEventListener('click', startWithSound);
  continueSilentButton.addEventListener('click', continueWithoutSound);
  window.addEventListener('resize', fitStage);
  window.addEventListener('keydown', handleKeydown);
  startButton.focus({ preventScroll: true });
  window.requestAnimationFrame(drawFrame);
}

initialize();

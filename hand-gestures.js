import { FilesetResolver, HandLandmarker } from "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/+esm";

(() => {
  const start = document.getElementById('gesture-start');
  const stop = document.getElementById('gesture-stop');
  const status = document.getElementById('gesture-status');
  const video = document.getElementById('gesture-video');
  const badge = document.getElementById('gesture-current');
  if (!start || !video || !window.noelInput) return;

  let landmarker;
  let stream;
  let raf = 0;
  let lastVideoTime = -1;
  let lastPalmX = null;
  let lastPinch = null;
  let pinchStarted = 0;
  let heartTriggered = false;
  let lastHeartAt = 0;
  let lastGesture = '';
  let lastStatusAt = 0;
  const clamp = (v, a, b) => Math.max(a, Math.min(v, b));
  const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const say = (message, kind = '') => {
    status.textContent = message;
    status.dataset.state = kind;
  };
  const fingerUp = (p, tip, pip) => p[tip].y < p[pip].y - 0.018;
  const classify = p => {
    const extended = [
      fingerUp(p, 8, 6), fingerUp(p, 12, 10),
      fingerUp(p, 16, 14), fingerUp(p, 20, 18)
    ].filter(Boolean).length;
    const pinch = distance(p[4], p[8]);
    if (pinch < 0.065) return { name: 'pinch', pinch, extended };
    if (extended >= 4) return { name: 'open', pinch, extended };
    if (extended <= 1) return { name: 'fist', pinch, extended };
    if (fingerUp(p, 8, 6) && fingerUp(p, 12, 10) && !fingerUp(p, 16, 14)) return { name: 'peace', pinch, extended };
    return { name: 'tracking', pinch, extended };
  };
  const labels = { open: '张开手掌 · 粒子散开', fist: '握拳 · 粒子聚合', pinch: '捏合 · 缩放 / 长捏比心', peace: '剪刀手 · 已识别', tracking: '手部追踪中' };

  async function setup() {
    start.disabled = true;
    say('正在加载手势识别模型…');
    try {
      const vision = await FilesetResolver.forVisionTasks(
        'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm'
      );
      const options = {
        baseOptions: {
          modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task',
          delegate: 'GPU'
        },
        runningMode: 'VIDEO',
        numHands: 1
      };
      try {
        landmarker = await HandLandmarker.createFromOptions(vision, options);
      } catch (gpuError) {
        console.warn('GPU hand tracking unavailable; falling back to CPU.', gpuError);
        options.baseOptions.delegate = 'CPU';
        landmarker = await HandLandmarker.createFromOptions(vision, options);
      }
      stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 24, max: 30 } }
      });
      video.srcObject = stream;
      await video.play();
      start.hidden = true;
      stop.hidden = false;
      badge.hidden = false;
      say('摄像头已开启：手势在本机识别，不会上传视频。');
      raf = requestAnimationFrame(loop);
    } catch (error) {
      console.error('Hand gesture setup failed:', error);
      const reason = error?.name === 'NotAllowedError' ? '摄像头权限被拒绝，请在浏览器地址栏允许摄像头。'
        : error?.name === 'NotFoundError' ? '没有检测到可用摄像头。'
        : '手势模型或摄像头启动失败，请检查网络、HTTPS 和摄像头权限。';
      say(reason, 'error');
      start.disabled = false;
    }
  }

  function loop() {
    if (!landmarker || video.readyState < 2) {
      raf = requestAnimationFrame(loop);
      return;
    }
    if (video.currentTime !== lastVideoTime) {
      lastVideoTime = video.currentTime;
      const result = landmarker.detectForVideo(video, performance.now());
      const points = result.landmarks?.[0];
      if (points) applyGesture(points);
      else {
        lastPalmX = null;
        lastPinch = null;
        pinchStarted = 0;
        heartTriggered = false;
        window.noelInput.setGestureSpread(null);
        badge.textContent = '未检测到手';
      }
    }
    raf = requestAnimationFrame(loop);
  }

  function applyGesture(p) {
    const g = classify(p);
    const palmX = (p[0].x + p[5].x + p[9].x + p[13].x + p[17].x) / 5;
    if (lastPalmX !== null) {
      const dx = clamp(lastPalmX - palmX, -0.12, 0.12);
      if (Math.abs(dx) > 0.002) window.noelInput.rotateBy(dx * 110, 0);
    }
    lastPalmX = palmX;

    if (g.name === 'open') {
      window.noelInput.setGestureSpread(1);
      lastPinch = null;
      pinchStarted = 0;
      heartTriggered = false;
    } else if (g.name === 'fist') {
      window.noelInput.setGestureSpread(0);
      lastPinch = null;
      pinchStarted = 0;
      heartTriggered = false;
    } else if (g.name === 'pinch') {
      window.noelInput.setGestureSpread(0);
      if (pinchStarted === 0) {
        pinchStarted = performance.now();
        heartTriggered = false;
      }
      if (lastPinch !== null) {
        const ratio = g.pinch / Math.max(lastPinch, 0.025);
        if (Math.abs(ratio - 1) > 0.025) window.noelInput.zoomBy(clamp(ratio, 0.88, 1.12));
      }
      lastPinch = g.pinch;
      if (!heartTriggered && performance.now() - pinchStarted > 850 && performance.now() - lastHeartAt > 1700) {
        heartTriggered = true;
        lastHeartAt = performance.now();
        window.noelInput.heartBurst();
        say('比心成功！爱心粒子正在绽放 ♡');
      }
    } else {
      window.noelInput.setGestureSpread(null);
      lastPinch = null;
      pinchStarted = 0;
      heartTriggered = false;
    }

    if (g.name !== lastGesture || performance.now() - lastStatusAt > 1800) {
      badge.textContent = labels[g.name] || labels.tracking;
      if (!(g.name === 'pinch' && heartTriggered)) say(labels[g.name] || labels.tracking);
      lastGesture = g.name;
      lastStatusAt = performance.now();
    }
  }

  function shutdown() {
    cancelAnimationFrame(raf);
    raf = 0;
    if (stream) stream.getTracks().forEach(track => track.stop());
    stream = null;
    video.srcObject = null;
    landmarker?.close();
    landmarker = null;
    lastVideoTime = -1;
    lastPalmX = null;
    lastPinch = null;
    pinchStarted = 0;
    heartTriggered = false;
    window.noelInput.setGestureSpread(null);
    start.hidden = false;
    start.disabled = false;
    stop.hidden = true;
    badge.hidden = true;
    say('摄像头已关闭。');
  }
  start.addEventListener('click', setup);
  stop.addEventListener('click', shutdown);
  window.addEventListener('pagehide', shutdown);
  if (!navigator.mediaDevices?.getUserMedia) {
    start.disabled = true;
    say('当前浏览器不支持摄像头，请使用 HTTPS 网页或新版浏览器。', 'error');
  }
})();

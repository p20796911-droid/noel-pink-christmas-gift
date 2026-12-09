import { FilesetResolver, HandLandmarker } from "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/+esm";

(() => {
  const start = document.getElementById('gesture-start');
  const stop = document.getElementById('gesture-stop');
  const status = document.getElementById('gesture-status');
  const video = document.getElementById('gesture-video');
  const badge = document.getElementById('gesture-current');
  if (!start || !stop || !video || !window.noelInput) return;

  let landmarker = null;
  let stream = null;
  let raf = 0;
  let active = false;
  let lastVideoTime = -1;
  let lastDetectionAt = 0;
  let missingFrames = 0;
  let candidateGesture = '';
  let candidateFrames = 0;
  let stableGesture = 'tracking';
  let smoothedPalmX = null;
  let lastPalmX = null;
  let smoothedPalmScale = null;
  let lastPalmScale = null;
  let pinchStarted = 0;
  let heartTriggered = false;
  let lastHeartAt = 0;
  let lastStatusAt = 0;

  const DETECTION_INTERVAL = 55;
  const STABLE_FRAMES = 3;
  const clamp = (value, min, max) => Math.max(min, Math.min(value, max));
  const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const say = (message, kind = '') => {
    status.textContent = message;
    status.dataset.state = kind;
  };
  const fingerExtended = (points, tip, pip) => {
    const tipReach = distance(points[tip], points[0]);
    const jointReach = distance(points[pip], points[0]);
    return tipReach > jointReach * 1.105 && tipReach - jointReach > 0.025;
  };

  function classify(points) {
    const extended = [
      fingerExtended(points, 8, 6),
      fingerExtended(points, 12, 10),
      fingerExtended(points, 16, 14),
      fingerExtended(points, 20, 18)
    ];
    const extendedCount = extended.filter(Boolean).length;
    const thumbReach = distance(points[4], points[0]);
    const thumbJointReach = distance(points[3], points[0]);
    const thumbExtended = thumbReach > thumbJointReach * 1.10 && thumbReach > 0.105;
    const pinch = distance(points[4], points[8]);

    // Test the deliberate thumb-index pinch before fist/open-palm rules.
    if (pinch < 0.060 && extendedCount <= 2) {
      return { name: 'pinch', pinch, palmScale: distance(points[0], points[9]) };
    }
    if (extended[0] && extended[1] && !extended[2] && !extended[3]) {
      return { name: 'peace', pinch, palmScale: distance(points[0], points[9]) };
    }
    if (extendedCount >= 3 && (thumbExtended || extendedCount === 4)) {
      return { name: 'open', pinch, palmScale: distance(points[0], points[9]) };
    }
    if (extendedCount <= 1 && pinch > 0.065) {
      return { name: 'fist', pinch, palmScale: distance(points[0], points[9]) };
    }
    return { name: 'tracking', pinch, palmScale: distance(points[0], points[9]) };
  }

  const labels = {
    open: '张开手掌 · 星空散开',
    fist: '握拳 · 圣诞树聚合',
    pinch: '捏合 · 移动手掌缩放 / 长捏比心',
    peace: '剪刀手 · 已识别',
    tracking: '手部追踪中'
  };

  function resetMotion() {
    lastVideoTime = -1;
    lastDetectionAt = 0;
    missingFrames = 0;
    candidateGesture = '';
    candidateFrames = 0;
    stableGesture = 'tracking';
    smoothedPalmX = null;
    lastPalmX = null;
    smoothedPalmScale = null;
    lastPalmScale = null;
    pinchStarted = 0;
    heartTriggered = false;
  }

  async function createLandmarker(vision, delegate) {
    return HandLandmarker.createFromOptions(vision, {
      baseOptions: {
        modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task',
        delegate
      },
      runningMode: 'VIDEO',
      numHands: 1,
      minHandDetectionConfidence: 0.58,
      minHandPresenceConfidence: 0.55,
      minTrackingConfidence: 0.55
    });
  }

  async function setup() {
    if (active) return;
    start.disabled = true;
    say('正在加载手势识别模型…');
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new DOMException('当前浏览器不支持摄像头。', 'NotSupportedError');
      }
      const vision = await FilesetResolver.forVisionTasks(
        'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm'
      );
      try {
        landmarker = await createLandmarker(vision, 'GPU');
      } catch (gpuError) {
        console.warn('GPU hand tracking unavailable; falling back to CPU.', gpuError);
        landmarker = await createLandmarker(vision, 'CPU');
      }

      stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: {
          facingMode: 'user',
          width: { ideal: 480 },
          height: { ideal: 360 },
          frameRate: { ideal: 20, max: 24 }
        }
      });
      video.srcObject = stream;
      await video.play();
      active = true;
      resetMotion();
      start.hidden = true;
      stop.hidden = false;
      badge.hidden = false;
      say('摄像头已开启：张掌散开星空，握拳聚合。视频仅在本机识别。');
      raf = requestAnimationFrame(loop);
    } catch (error) {
      console.error('Hand gesture setup failed:', error);
      if (stream) stream.getTracks().forEach(track => track.stop());
      stream = null;
      video.srcObject = null;
      landmarker?.close();
      landmarker = null;
      const reason = error?.name === 'NotAllowedError' ? '摄像头权限被拒绝，请在浏览器设置中允许摄像头。'
        : error?.name === 'NotFoundError' ? '没有检测到可用摄像头。'
        : error?.name === 'NotSupportedError' ? '当前浏览器不支持摄像头，请换用新版浏览器。'
        : '手势模型启动失败，请检查网络、HTTPS 或稍后重试。';
      say(reason, 'error');
      start.disabled = false;
    }
  }

  function acceptGesture(name) {
    if (name === candidateGesture) candidateFrames += 1;
    else {
      candidateGesture = name;
      candidateFrames = 1;
    }
    if (candidateFrames >= STABLE_FRAMES && stableGesture !== name) {
      stableGesture = name;
      pinchStarted = name === 'pinch' ? performance.now() : 0;
      heartTriggered = false;
      if (name === 'open') window.noelInput.setGestureSpread(1);
      else if (name === 'fist') window.noelInput.setGestureSpread(0);
      else window.noelInput.setGestureSpread(null);
      badge.textContent = labels[name] || labels.tracking;
      say(labels[name] || labels.tracking);
      lastStatusAt = performance.now();
    }
  }

  function applyGesture(points) {
    const result = classify(points);
    missingFrames = 0;
    acceptGesture(result.name);

    const palmX = (points[0].x + points[5].x + points[9].x + points[13].x + points[17].x) / 5;
    smoothedPalmX = smoothedPalmX == null ? palmX : smoothedPalmX + (palmX - smoothedPalmX) * 0.32;
    // Accumulate slow horizontal movement instead of discarding it on each frame.
    // About half the camera width now corresponds to a half-turn of the tree.
    if (lastPalmX === null || stableGesture === 'tracking') {
      lastPalmX = smoothedPalmX;
    } else {
      const displacement = lastPalmX - smoothedPalmX;
      if (Math.abs(displacement) >= 0.003) {
        window.noelInput.rotateBy(clamp(displacement, -0.12, 0.12) * 1500, 0);
        lastPalmX = smoothedPalmX;
      }
    }

    if (stableGesture === 'pinch') {
      const palmScale = result.palmScale;
      smoothedPalmScale = smoothedPalmScale == null
        ? palmScale
        : smoothedPalmScale + (palmScale - smoothedPalmScale) * 0.28;
      if (lastPalmScale !== null) {
        const ratio = smoothedPalmScale / Math.max(lastPalmScale, 0.001);
        if (Math.abs(ratio - 1) > 0.018) {
          window.noelInput.zoomBy(clamp(ratio, 0.94, 1.06));
        }
      }
      lastPalmScale = smoothedPalmScale;

      if (!heartTriggered && pinchStarted && performance.now() - pinchStarted > 900 &&
          performance.now() - lastHeartAt > 1700) {
        heartTriggered = true;
        lastHeartAt = performance.now();
        window.noelInput.heartBurst();
        say('比心成功！爱心星光正在绽放 ♡');
      }
    } else {
      lastPalmScale = null;
      smoothedPalmScale = null;
      if (stableGesture !== 'pinch') {
        pinchStarted = 0;
        heartTriggered = false;
      }
    }

    if (performance.now() - lastStatusAt > 2200) {
      badge.textContent = labels[stableGesture] || labels.tracking;
      lastStatusAt = performance.now();
    }
  }

  function loseHand() {
    missingFrames += 1;
    if (missingFrames < 3) return;
    if (stableGesture !== 'tracking') {
      stableGesture = 'tracking';
      candidateGesture = 'tracking';
      candidateFrames = STABLE_FRAMES;
      window.noelInput.setGestureSpread(null);
      say('未检测到手，请把手掌放在镜头前。');
      badge.textContent = '未检测到手';
    }
    lastPalmX = null;
    smoothedPalmX = null;
    lastPalmScale = null;
    smoothedPalmScale = null;
    pinchStarted = 0;
    heartTriggered = false;
  }

  function loop(now) {
    if (!active || !landmarker) return;
    if (video.readyState >= 2 && video.currentTime !== lastVideoTime &&
        now - lastDetectionAt >= DETECTION_INTERVAL) {
      lastVideoTime = video.currentTime;
      lastDetectionAt = now;
      try {
        const result = landmarker.detectForVideo(video, now);
        const points = result.landmarks?.[0];
        if (points) applyGesture(points);
        else loseHand();
      } catch (error) {
        console.error('Hand tracking frame failed:', error);
        say('手势识别暂时中断，请关闭后重新开启摄像头。', 'error');
        shutdown();
        return;
      }
    }
    raf = requestAnimationFrame(loop);
  }

  function shutdown() {
    if (!active && !landmarker && !stream) return;
    active = false;
    cancelAnimationFrame(raf);
    raf = 0;
    if (stream) stream.getTracks().forEach(track => track.stop());
    stream = null;
    video.srcObject = null;
    landmarker?.close();
    landmarker = null;
    resetMotion();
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

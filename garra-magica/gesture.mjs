const VERSION = '0.10.22-rc.20250304';
const CDN = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${VERSION}`;
const MODEL = 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';

const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const clamp = (n) => Math.max(-1, Math.min(1, n));
const steer = (offset) => Math.abs(offset) < .08 ? 0 : clamp(offset * 4.4);

export function readHand(points) {
  if (!points?.length) return null;
  const wrist = points[0];
  const extended = [8, 12, 16, 20].filter(tip =>
    distance(wrist, points[tip]) > distance(wrist, points[tip - 2]) * 1.14).length;
  return {
    open: extended >= 3,
    closed: extended <= 1,
    x: steer(.5 - points[9].x),
    z: steer(points[9].y - .5),
  };
}

export async function enableGestures(video, signal) {
  if (!navigator.mediaDevices?.getUserMedia) throw new Error('Câmera indisponível');
  const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: 320, height: 240 }, audio: false });
  let detector;
  let stopped = false;
  const stop = () => {
    if (stopped) return;
    stopped = true;
    stream.getTracks().forEach(track => track.stop());
    if (video.srcObject === stream) video.srcObject = null;
    detector?.close();
  };
  signal.addEventListener('abort', stop, { once: true });
  try {
    signal.throwIfAborted();
    video.srcObject = stream;
    await video.play();
    const { FilesetResolver, HandLandmarker } = await import(`${CDN}/vision_bundle.mjs`);
    signal.throwIfAborted();
    const files = await FilesetResolver.forVisionTasks(`${CDN}/wasm`);
    signal.throwIfAborted();
    detector = await HandLandmarker.createFromOptions(files, {
      baseOptions: { modelAssetPath: MODEL },
      runningMode: 'VIDEO',
      numHands: 1,
    });
    if (signal.aborted) {
      detector.close();
      signal.throwIfAborted();
    }
    let lastFrame = -1;
    return (now) => {
      if (video.readyState < 2 || video.currentTime === lastFrame) return undefined;
      lastFrame = video.currentTime;
      return readHand(detector.detectForVideo(video, now).landmarks[0]);
    };
  } catch (error) {
    stop();
    throw error;
  }
}

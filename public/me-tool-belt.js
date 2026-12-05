const track = document.querySelector('.tool-chip-track');
const strip = track?.firstElementChild;
const control = document.querySelector('.tool-chip-control');
const animation = track?.getAnimations()[0];
const duration = animation?.effect?.getTiming().duration;

if (strip && control && animation && typeof duration === 'number') {
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const keyboardStep = 24;
  const dragThreshold = 4;
  const slowDragDecay = 180;
  const fastDragDecay = 340;
  const maximumVelocity = 3.2;
  const velocitySampleWeight = 0.75;
  const minimumVelocity = 0.03;
  const releaseWindow = 100;
  let paused = motion.matches;
  let pointer;
  let dragged = false;
  let momentumFrame;

  track.append(strip.cloneNode(true));
  control.hidden = false;

  function syncPlayback() {
    control.setAttribute('aria-pressed', String(paused));
    if (paused || pointer || momentumFrame !== undefined) animation.pause();
    else animation.play();
  }

  function shift(startTime, pixels) {
    const time = startTime - (pixels * duration) / strip.offsetWidth;
    animation.currentTime = ((time % duration) + duration) % duration;
  }

  function stopMomentum() {
    if (momentumFrame !== undefined) cancelAnimationFrame(momentumFrame);
    momentumFrame = undefined;
  }

  function coast(releaseVelocity) {
    const speedBoost = Math.min(4, Math.max(1, Math.abs(releaseVelocity) * 6));
    const speed = Math.min(maximumVelocity, Math.abs(releaseVelocity) * speedBoost);
    let velocity = Math.sign(releaseVelocity) * speed;
    const intensity = speed / maximumVelocity;
    const slowdownTime = slowDragDecay + (fastDragDecay - slowDragDecay) * intensity;
    let lastTime = performance.now();
    function advance(now) {
      if (now > lastTime) {
        const damping = Math.exp((lastTime - now) / slowdownTime);
        lastTime = now;
        shift(Number(animation.currentTime), velocity * slowdownTime * (1 - damping));
        velocity *= damping;
      }
      if (Math.abs(velocity) >= minimumVelocity) {
        momentumFrame = requestAnimationFrame(advance);
      } else {
        momentumFrame = undefined;
        syncPlayback();
      }
    }

    momentumFrame = requestAnimationFrame(advance);
  }

  control.addEventListener('pointerdown', (event) => {
    if (!event.isPrimary || event.button !== 0) return;
    stopMomentum();
    pointer = {
      id: event.pointerId,
      x: event.clientX,
      time: Number(animation.currentTime),
      lastX: event.clientX,
      lastTime: event.timeStamp,
      velocity: 0,
    };
    dragged = false;
    control.setPointerCapture(event.pointerId);
    syncPlayback();
  });

  control.addEventListener('pointermove', (event) => {
    if (event.pointerId !== pointer?.id) return;
    const pixels = event.clientX - pointer.x;
    const elapsed = event.timeStamp - pointer.lastTime;
    if (elapsed > 0) {
      const speed = (event.clientX - pointer.lastX) / elapsed;
      const sample = Math.max(-maximumVelocity, Math.min(maximumVelocity, speed));
      pointer.velocity += (sample - pointer.velocity) * velocitySampleWeight;
    }
    pointer.lastX = event.clientX;
    pointer.lastTime = event.timeStamp;
    if (!dragged && Math.abs(pixels) < dragThreshold) return;
    dragged = true;
    shift(pointer.time, pixels);
  });

  function finishPointer(event) {
    if (event.pointerId !== pointer?.id) return;
    const { velocity, lastTime } = pointer;
    pointer = undefined;
    if (
      event.type === 'pointerup' &&
      dragged &&
      !motion.matches &&
      event.timeStamp - lastTime <= releaseWindow &&
      Math.abs(velocity) >= minimumVelocity
    ) {
      coast(velocity);
    }
    syncPlayback();
  }

  control.addEventListener('pointerup', finishPointer);
  control.addEventListener('pointercancel', finishPointer);
  control.addEventListener('lostpointercapture', finishPointer);

  control.addEventListener('click', (event) => {
    if (event.detail > 0 && dragged) return;
    stopMomentum();
    paused = !paused;
    syncPlayback();
  });

  control.addEventListener('keydown', (event) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    stopMomentum();
    shift(Number(animation.currentTime), event.key === 'ArrowLeft' ? -keyboardStep : keyboardStep);
    syncPlayback();
  });

  motion.addEventListener('change', (event) => {
    stopMomentum();
    paused = event.matches;
    syncPlayback();
  });
  syncPlayback();
}

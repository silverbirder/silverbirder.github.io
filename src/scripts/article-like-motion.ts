const rippleDuration = 560;

function spring(value: number) {
  return { initial: value, value, target: value, velocity: 0 };
}

function clampLight(value: number) {
  return Math.max(0.04, Math.min(0.96, value));
}

export function connectArticleLikeMotion(root: HTMLElement, button: HTMLButtonElement) {
  const lens = root.querySelector('feDisplacementMap');
  const ripple = button.querySelector<HTMLElement>('.glass-ripple');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const canRefract =
    lens &&
    /(?:Chrome|Chromium)\//.test(navigator.userAgent) &&
    CSS.supports('backdrop-filter', 'url(#article-glass-lens)');

  if (canRefract) button.style.setProperty('--glass-filter', 'var(--glass-refraction-filter)');

  const lightX = spring(0.32);
  const lightY = spring(0.24);
  const pressure = spring(0);
  const flash = spring(0);
  const springs = [lightX, lightY, pressure, flash];
  let pointer: number | null = null;
  let frame = 0;
  let previousTime = 0;
  let pulseStarted = -Infinity;

  function render(wave = 0) {
    const glow = Math.max(0, flash.value);
    const scaleX = 1 + 0.066 * pressure.value + 0.032 * glow + wave;
    const scaleY = 1 - 0.112 * pressure.value + 0.048 * glow - wave;

    button.style.setProperty('--light-x', (100 * lightX.value).toFixed(2) + '%');
    button.style.setProperty('--light-y', (100 * lightY.value).toFixed(2) + '%');
    button.style.setProperty('--glass-scale', scaleX.toFixed(4) + ' ' + scaleY.toFixed(4));
    const rim = Math.min(1, 0.61 + 0.29 * glow);
    const reflection = Math.min(1, 0.39 + 0.34 * (pressure.value + glow));
    button.style.setProperty('--glass-rim-opacity', rim.toFixed(3));
    button.style.setProperty('--glass-glow-opacity', reflection.toFixed(3));
    const refraction = 16 + 5 * pressure.value + 3 * glow;
    if (canRefract) lens.setAttribute('scale', refraction.toFixed(2));
  }

  function animate(now: number) {
    const elapsed = Math.min(2, (now - (previousTime || now - 16.67)) / 16.67);
    previousTime = now;
    let active = false;
    for (const item of springs) {
      item.velocity =
        (item.velocity + (item.target - item.value) * 0.124 * elapsed) * 0.7 ** elapsed;
      item.value += item.velocity * elapsed;
      if (Math.abs(item.target - item.value) + Math.abs(item.velocity) > 0.0015) {
        active = true;
      } else {
        item.value = item.target;
        item.velocity = 0;
      }
    }
    const age = Math.max(0, now - pulseStarted);
    const rippling = age < rippleDuration;
    render(rippling ? 0.095 * Math.sin(age / 29) * Math.exp(-age / 155) : 0);
    active ||= rippling;
    frame = active ? requestAnimationFrame(animate) : 0;
    if (!active) previousTime = 0;
  }

  function wake() {
    if (!reduced.matches && !frame) frame = requestAnimationFrame(animate);
  }

  function contact(event: MouseEvent) {
    const rect = button.getBoundingClientRect();
    return [
      clampLight((event.clientX - rect.left) / rect.width),
      clampLight((event.clientY - rect.top) / rect.height),
    ] as const;
  }

  function aim(event: PointerEvent) {
    [lightX.target, lightY.target] = contact(event);
  }

  function rest() {
    pressure.target = 0;
    lightX.target = 0.32;
    lightY.target = 0.24;
    wake();
  }

  button.addEventListener('pointerdown', (event) => {
    if (event.button !== 0 || !event.isPrimary) return;
    pointer = event.pointerId;
    aim(event);
    pressure.target = 1;
    pressure.value = Math.max(pressure.value, 0.34);
    wake();
  });

  function endPointer(event: PointerEvent) {
    if (event.pointerId !== pointer) return;
    pointer = null;
    rest();
  }

  button.addEventListener('pointerleave', endPointer);
  button.addEventListener('pointerup', endPointer);
  button.addEventListener('pointercancel', endPointer);
  button.addEventListener('lostpointercapture', endPointer);

  function onActivateKey(event: KeyboardEvent) {
    if ((event.key !== ' ' && event.key !== 'Enter') || event.repeat) return;
    if (event.type === 'keyup') {
      rest();
      return;
    }
    pressure.target = 1;
    lightX.target = 0.5;
    lightY.target = 0.44;
    wake();
  }

  button.addEventListener('keydown', onActivateKey);
  button.addEventListener('keyup', onActivateKey);
  button.addEventListener('blur', rest);

  button.addEventListener('click', (event) => {
    if (reduced.matches || button.getAttribute('aria-disabled') === 'true') return;
    const [x, y] = event.detail ? contact(event) : [0.5, 0.5];
    ripple?.getAnimations().forEach((animation) => animation.cancel());
    ripple?.style.setProperty('transform-origin', x * 100 + '% ' + y * 100 + '%');
    ripple?.animate(
      [
        { scale: '0.24', opacity: 0 },
        { scale: '0.66', opacity: 0.88, offset: 0.24 },
        { scale: '1.18', opacity: 0 },
      ],
      { duration: rippleDuration, easing: 'cubic-bezier(.15,.55,.25,1)' },
    );
    pulseStarted = performance.now();
    flash.value = 1;
    flash.velocity = 0;
    wake();
  });

  reduced.addEventListener('change', () => {
    if (!reduced.matches) return;
    cancelAnimationFrame(frame);
    frame = 0;
    previousTime = 0;
    pulseStarted = -Infinity;
    ripple?.getAnimations().forEach((animation) => animation.cancel());
    for (const item of springs) {
      item.value = item.target = item.initial;
      item.velocity = 0;
    }
    render();
  });
}

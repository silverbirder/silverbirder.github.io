function spring(value: number) {
  return { value, target: value, velocity: 0 };
}

function clampLight(value: number) {
  return Math.max(0.04, Math.min(0.96, value));
}

export function connectArticleLikeMotion(root: HTMLElement, button: HTMLButtonElement) {
  const lens = root.querySelector('feDisplacementMap');
  if (!lens) return;
  const displacement = lens;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const canRefract =
    /(?:Chrome|Chromium)\//.test(navigator.userAgent) &&
    CSS.supports('backdrop-filter', 'url(#article-glass-lens)');

  if (canRefract) button.style.setProperty('--glass-filter', 'var(--glass-refraction-filter)');

  const lightX = spring(0.32);
  const lightY = spring(0.24);
  const lift = spring(0);
  const pressure = spring(0);
  const flash = spring(0);
  const springs = [lightX, lightY, lift, pressure, flash];
  let hover = false;
  let pointer: number | null = null;
  let frame = 0;
  let previousTime = 0;

  function render() {
    const glow = Math.max(0, flash.value);
    const x = (lightX.value - 0.5) * 4 * lift.value;
    const y = (lightY.value - 0.5) * 3 * lift.value - 1.2 * lift.value;
    const scaleX = 1 + 0.055 * lift.value + 0.066 * pressure.value + 0.032 * glow;
    const scaleY = 1 + 0.055 * lift.value - 0.112 * pressure.value + 0.048 * glow;

    button.style.setProperty('--light-x', (100 * lightX.value).toFixed(2) + '%');
    button.style.setProperty('--light-y', (100 * lightY.value).toFixed(2) + '%');
    button.style.setProperty('--glass-position', x.toFixed(2) + 'px ' + y.toFixed(2) + 'px');
    button.style.setProperty('--glass-scale', scaleX.toFixed(4) + ' ' + scaleY.toFixed(4));
    button.style.setProperty(
      '--glass-rim-opacity',
      Math.min(1, 0.61 + 0.33 * lift.value + 0.29 * glow).toFixed(3),
    );
    button.style.setProperty(
      '--glass-glow-opacity',
      Math.min(1, 0.39 + 0.33 * lift.value + 0.34 * pressure.value + 0.34 * glow).toFixed(3),
    );
    if (canRefract)
      displacement.setAttribute(
        'scale',
        (16 + 3.6 * lift.value + 5 * pressure.value + 3 * glow).toFixed(2),
      );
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
    render();
    frame = active ? requestAnimationFrame(animate) : 0;
    if (!active) previousTime = 0;
  }

  function wake() {
    if (!reduced.matches && !frame) frame = requestAnimationFrame(animate);
  }

  function aim(event: PointerEvent) {
    const rect = button.getBoundingClientRect();
    lightX.target = clampLight((event.clientX - rect.left) / rect.width);
    lightY.target = clampLight((event.clientY - rect.top) / rect.height);
  }

  function rest() {
    lift.target = hover ? 1 : 0;
    pressure.target = 0;
    if (!hover) {
      lightX.target = 0.32;
      lightY.target = 0.24;
    }
    wake();
  }

  button.addEventListener('pointerenter', (event) => {
    if (event.pointerType === 'touch') return;
    hover = true;
    lift.target = 1;
    aim(event);
    wake();
  });

  button.addEventListener('pointermove', (event) => {
    if (!hover && pointer !== event.pointerId) return;
    aim(event);
    wake();
  });

  button.addEventListener('pointerleave', () => {
    hover = false;
    pointer = null;
    rest();
  });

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

  button.addEventListener('pointerup', endPointer);
  button.addEventListener('pointercancel', endPointer);
  button.addEventListener('lostpointercapture', endPointer);

  function onActivateKey(event: KeyboardEvent, pressed: boolean) {
    if ((event.key !== ' ' && event.key !== 'Enter') || event.repeat) return;
    pressure.target = pressed ? 1 : 0;
    lightX.target = 0.5;
    lightY.target = 0.44;
    wake();
  }

  button.addEventListener('keydown', (event) => onActivateKey(event, true));
  button.addEventListener('keyup', (event) => onActivateKey(event, false));
  button.addEventListener('blur', rest);

  button.addEventListener('click', () => {
    flash.value = 1;
    flash.velocity = 0;
    wake();
  });

  reduced.addEventListener('change', () => {
    if (!reduced.matches) return;
    cancelAnimationFrame(frame);
    frame = 0;
    previousTime = 0;
    for (const [index, item] of springs.entries()) {
      item.value = item.target = [0.32, 0.24, 0, 0, 0][index];
      item.velocity = 0;
    }
    render();
  });
}

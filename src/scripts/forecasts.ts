// Each image contains all three examples at one playback time. Drawing a whole
// time step at once keeps every camera, BEV and field on the same sample.
export function initForecasts(media:(url:string)=>string, reduced:MediaQueryList) {
  const root = document.querySelector<HTMLElement>('#navsim')!;
  const button = root.querySelector('button')!;
  const slider = root.querySelector('input')!;
  const clock = root.querySelector<HTMLElement>('.time')!;
  const message = root.querySelector<HTMLElement>('[role=status]')!;
  const rows = [...root.querySelectorAll('figure')].map(row =>
    [...row.querySelectorAll('canvas')].map(canvas => canvas.getContext('2d')!)
  );
  let frame = 0;
  let visible = false;
  let requested = !reduced.matches;
  let timer = 0;
  let revision = 0;
  const frames = new Map<number, HTMLImageElement>();

  function imageAt(index:number) {
    if (!frames.has(index)) {
      const image = new Image();
      image.src = media('/navsim/plan-' + index + '.webp?v=2');
      frames.set(index, image);
    }
    return frames.get(index)!;
  }

  function schedule() {
    window.clearTimeout(timer);
    const playing = requested && visible && !document.hidden;
    button.dataset.playing = String(playing);
    button.setAttribute('aria-label', (playing ? 'Pause' : 'Play') + ' NAVSIM forecasts');
    if (!playing || !root.dataset.frame) return;
    const next = (frame + 1) % 9;
    imageAt(next);
    timer = window.setTimeout(() => show(next), 500);
  }

  function updateTime(index:number) {
    slider.value = String(index / 2);
    slider.style.setProperty('--progress', (index / 8 * 100) + '%');
    clock.textContent = (index / 2).toFixed(1) + ' s';
  }

  async function show(index:number) {
    window.clearTimeout(timer);
    const ticket = ++revision;
    const image = imageAt(index);
    try {
      await image.decode();
      if (ticket !== revision) return;
      rows.forEach(([front, maps], row) => {
        front.drawImage(image, 0, row * 456, 768, 432, 0, 0, 768, 432);
        maps.drawImage(image, 780, row * 456, 1320, 432, 0, 0, 1320, 432);
      });
      frame = index;
      updateTime(index);
      root.dataset.frame = String(index);
      message.hidden = true;
    } catch {
      if (ticket !== revision) return;
      frames.delete(index);
      message.hidden = false;
      requested = false;
      updateTime(frame);
    }
    schedule();
  }

  button.onclick = () => {
    requested = !requested;
    if (!requested && root.dataset.frame) revision++;
    if (requested && !root.dataset.frame) void show(0);
    schedule();
  };
  slider.oninput = () => {
    requested = false;
    schedule();
    const selected = slider.valueAsNumber * 2;
    updateTime(selected);
    void show(selected);
  };
  reduced.addEventListener('change', () => {
    requested = !reduced.matches;
    schedule();
  });
  document.addEventListener('visibilitychange', schedule);
  new IntersectionObserver(([entry], observer) => {
    if (!entry.isIntersecting) return;
    observer.disconnect();
    void show(0);
  }, {rootMargin:'420px'}).observe(root);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    schedule();
  }).observe(root.querySelector('.forecasts')!);
}

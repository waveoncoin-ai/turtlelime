export const canvas = document.getElementById('pond');
export const root = document.documentElement;
export const reduce = matchMedia('(prefers-reduced-motion: reduce)');
export const visible = () => !document.hidden && !root.matches('.is-project, .is-works, .is-lab, .is-crew');

export const ignoresWater = event => !visible() || reduce.matches ||
  event.target.closest('a, button, .projects, .menu-panel, .about, .contact-panel');
export function soundRipple(event) {
  canvas.dispatchEvent(new CustomEvent('pond-ripple', { detail: event }));
}

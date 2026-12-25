// DWM-style motion is applied to the whole window. Keep the saved desktop
// coordinates and the native dialog's independent CSS translate untouched.
const running = new WeakMap<HTMLElement, Animation>();
const rest = { transform: "none", opacity: 1 };
const duration = 250;
const easeOut = "cubic-bezier(.18,.74,.32,1)";
const easeIn = "cubic-bezier(.55,.055,.675,.19)";

function enabled(el: HTMLElement) {
  return (
    typeof el.animate === "function" &&
    !el.closest(".basic") &&
    !matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

export function settle(el: HTMLElement) {
  const anim = running.get(el);
  if (!anim) return;
  anim.onfinish = null;
  anim.cancel();
  running.delete(el);
  delete el.dataset.motion;
}

function play(
  el: HTMLElement,
  kind: "open" | "close" | "minimize" | "restore",
  frames: Keyframe[],
  done?: () => void,
) {
  el.dataset.motion = kind;
  const animation = el.animate(frames, {
    duration,
    easing: kind === "close" ? easeIn : easeOut,
    fill: "both",
  });
  running.set(el, animation);
  animation.onfinish = () => {
    settle(el);
    done?.();
  };
}

function glide(el: HTMLElement, closing: boolean) {
  const depth = Math.max(900, el.offsetHeight * 2.4);
  return {
    transform: `perspective(${depth}px) rotateX(10deg) rotateY(${closing ? 3 : 0}deg) scale(.94)`,
    opacity: 0,
  };
}

export function openSurface(el: HTMLElement) {
  if (enabled(el)) play(el, "open", [glide(el, false), rest]);
}

// Vue removes the window from the session immediately. Only its inert DOM
// stays until the final composited frame, even when a dialog had focus.
export function closeSurface(node: Element, done: () => void) {
  const el = node as HTMLElement;
  if (el instanceof HTMLDialogElement) {
    el.close();
    el.style.display = "block";
    el.style.zIndex = "60000";
  }
  if (!enabled(el) || el.inert || !el.getClientRects().length) {
    settle(el);
    done();
    return;
  }
  const style = getComputedStyle(el);
  const from = { transform: style.transform, opacity: style.opacity };
  settle(el);
  el.inert = true;
  el.classList.remove("front");
  play(el, "close", [from, glide(el, true)], done);
}

export function taskbarMotion(el: HTMLElement, minimize: boolean) {
  if (!enabled(el)) return settle(el);
  const previous = running.get(el);
  if (
    previous &&
    (el.dataset.motion === "restore" || el.dataset.motion === "minimize")
  ) {
    previous.reverse();
    el.dataset.motion = minimize ? "minimize" : "restore";
    return;
  }
  settle(el);
  const target = document.querySelector<HTMLElement>(
    `.tasks [data-task="${CSS.escape(el.dataset.window!)}"]`,
  );
  if (!target) return;
  // Reveal a minimized window just for measuring and animating it.
  el.dataset.motion = minimize ? "minimize" : "restore";
  const win = el.getBoundingClientRect(),
    task = target.getBoundingClientRect();
  const x = task.left + task.width / 2 - (win.left + win.width / 2);
  const y = task.top + task.height / 2 - win.bottom;
  const small = {
    transform: `translate(${x}px,${y}px) scale(${task.width / win.width},${task.height / win.height})`,
    opacity: 0,
  };
  play(
    el,
    minimize ? "minimize" : "restore",
    minimize
      ? [rest, { opacity: 0.86, offset: 0.65 }, small]
      : [small, { opacity: 0.86, offset: 0.35 }, rest],
  );
}

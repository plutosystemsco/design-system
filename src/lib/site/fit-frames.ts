/**
 * 031, the visual review's m1: sizes each frame beside the element it is
 * attached to (its siblings, in its parent) to its document, its own edge
 * included, and keeps it so, so the whole example shows with no scroll
 * area inside the frame. Site-only: the theme page's More contrast example
 * attaches it on a hidden element, so the source an app copies holds none
 * of it.
 */
export function fitFrames(marker: HTMLElement): () => void {
  const frames = [
    ...(marker.parentElement?.querySelectorAll("iframe") ?? []),
  ] as HTMLIFrameElement[];
  const undo = frames.map((frame) => {
    let observer: ResizeObserver | undefined;
    const size = () => {
      const doc = frame.contentDocument?.documentElement;
      const edge = frame.offsetHeight - frame.clientHeight;
      if (doc) frame.style.height = `${doc.scrollHeight + edge}px`;
    };
    const loaded = () => {
      size();
      observer?.disconnect();
      const doc = frame.contentDocument?.documentElement;
      if (doc) {
        observer = new ResizeObserver(size);
        observer.observe(doc);
      }
    };
    frame.addEventListener("load", loaded);
    if (frame.contentDocument?.readyState === "complete") loaded();
    return () => {
      frame.removeEventListener("load", loaded);
      observer?.disconnect();
    };
  });
  return () => undo.forEach((u) => u());
}

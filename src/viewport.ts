export function inViewport(top: number, height: number, offset: number, viewHeight: number) {
  return top + height > offset && top < offset + viewHeight;
}

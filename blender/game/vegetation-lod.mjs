/** Distance thresholds include hysteresis to avoid flickering at boundaries. */
export function chooseCanopyLod(distance, previous = 2) {
  if (previous === 0) return distance > 57 ? 2 : distance > 20 ? 1 : 0;
  if (previous === 1) return distance < 16 ? 0 : distance > 57 ? 2 : 1;
  return distance < 16 ? 0 : distance < 53 ? 1 : 2;
}

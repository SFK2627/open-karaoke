// Open Karaoke V11: opt down decorative effects, never core controls/playback.
// Browser-reported memory is approximate and not available on all devices.
export const lowMemoryDevice = (() => {
  const ram = Number(navigator.deviceMemory);
  const cores = Number(navigator.hardwareConcurrency);
  return (Number.isFinite(ram) && ram > 0 && ram <= 2) ||
    (Number.isFinite(cores) && cores > 0 && cores <= 2);
})();

export function initPerformanceBudget() {
  document.documentElement.classList.toggle("ok-low-memory", lowMemoryDevice);
  return lowMemoryDevice;
}

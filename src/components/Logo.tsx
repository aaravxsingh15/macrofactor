/** Three macro bars forming an M. */
export function Logo({ size = 28 }: { size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true"><rect width="64" height="64" rx="14" fill="#C4F84C" /><path d="M15 47V19h8.6L32 32.4 40.4 19H49v28h-8V32l-6.6 10.4h-4.8L23 32v15Z" fill="#0B0F05" /></svg>;
}

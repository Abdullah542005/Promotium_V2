import { create } from 'qrcode';

const QUIET_ZONE = 4; // Blank modules around the code, which scanners need

/** Always dark on white, in both themes, so cameras can read it. Load it with lazy(). */
export default function QrCode({ value, label }) {
  const { size, data } = create(value, { errorCorrectionLevel: 'M' }).modules;
  let path = '';
  data.forEach((filled, idx) => {
    if (filled) path += `M${(idx % size) + QUIET_ZONE} ${Math.floor(idx / size) + QUIET_ZONE}h1v1h-1z`;
  });
  const box = size + QUIET_ZONE * 2;
  return (
    <svg viewBox={`0 0 ${box} ${box}`} role="img" aria-label={label} shapeRendering="crispEdges">
      <rect width={box} height={box} fill="#fff" />
      <path d={path} fill="#000" />
    </svg>
  );
}

// A lost property shelf: each object carries its tag.
function Tag({ x, y, rotate = 0 }: { x: number; y: number; rotate?: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${rotate})`}>
      <path d="M0 0C-6 12 6 18 0 30" fill="none" stroke="#1b1a17" strokeWidth="2.5" />
      <path d="M-14 38 0 26l14 12v44h-28z" fill="#fff" stroke="#1b1a17" strokeWidth="3" strokeLinejoin="round" />
      <circle cy="38" r="3.5" fill="#1b1a17" />
      <path d="M-7 52H7M-7 61H7M-7 70H2" stroke="#1b1a17" strokeWidth="2.5" strokeLinecap="round" />
    </g>
  );
}

export function HeroArt() {
  return (
    <svg viewBox="0 0 520 400" aria-hidden="true" className="block h-auto w-full">
      {/* Rail with hanging keys */}
      <rect x="20" y="34" width="480" height="12" rx="6" fill="#1b1a17" />
      <path d="M398 46v18a12 12 0 0 0 24 0" fill="none" stroke="#1b1a17" strokeWidth="7" strokeLinecap="round" />
      <circle cx="410" cy="104" r="26" fill="none" stroke="#8b8578" strokeWidth="7" />
      <g transform="rotate(14 410 126)">
        <circle cx="410" cy="146" r="20" fill="#c22f1c" />
        <circle cx="410" cy="141" r="6" fill="#ffd23f" />
        <path d="M404 164h12v62l-6 7-6-7zM416 186h11v9h-11zM416 203h8v9h-8z" fill="#c22f1c" />
      </g>
      <g transform="rotate(-16 410 126)">
        <circle cx="410" cy="146" r="18" fill="#fff" stroke="#1b1a17" strokeWidth="3" />
        <circle cx="410" cy="141" r="5" fill="#1b1a17" />
        <path d="M405 163h10v52l-5 6-5-6zM395 184h10v8h-10zM398 199h7v8h-7z" fill="#fff" stroke="#1b1a17" strokeWidth="3" strokeLinejoin="round" />
      </g>
      <Tag x={436} y={108} rotate={-22} />

      {/* Shelf */}
      <ellipse cx="160" cy="352" rx="128" ry="7" fill="#d9a900" />
      <rect x="0" y="354" width="520" height="16" fill="#1b1a17" />
      <path d="M60 370h18v30H60zM442 370h18v30h-18z" fill="#1b1a17" />

      {/* Backpack */}
      <path d="M126 118c0-46 68-46 68 0" fill="none" stroke="#12318c" strokeWidth="13" strokeLinecap="round" />
      <path d="M72 190c0-58 34-86 88-86s88 28 88 86v140c0 14-10 24-24 24H96c-14 0-24-10-24-24z" fill="#1d4fd8" />
      <path d="M188 107c38 9 60 36 60 83v140c0 14-10 24-24 24h-36z" fill="#173fae" />
      <path d="M96 188c0-34 20-54 50-58" fill="none" stroke="#7d9cf2" strokeWidth="6" strokeLinecap="round" />
      <path d="M94 176h132" stroke="#12318c" strokeWidth="5" strokeDasharray="12 6" />
      <rect x="94" y="238" width="132" height="92" rx="14" fill="#2f63ee" stroke="#12318c" strokeWidth="4" />
      <path d="M94 266h132" stroke="#12318c" strokeWidth="5" />
      <rect x="152" y="260" width="16" height="26" rx="5" fill="#ffd23f" />
      <path d="M60 236c-16 8-20 60-4 86l16 4v-92zM260 236c16 8 20 60 4 86l-16 4v-92z" fill="#12318c" />
      <Tag x={204} y={128} rotate={-12} />

      {/* Umbrella leaning against the wall */}
      <g transform="translate(6) rotate(-5 330 354)">
        <path d="M330 112V92" stroke="#1b1a17" strokeWidth="7" strokeLinecap="round" />
        <path d="M330 108c-9 36-22 98-25 152 8 9 17 13 25 13s17-4 25-13c-3-54-16-116-25-152z" fill="#c22f1c" />
        <path d="M330 108c9 36 22 98 25 152-6 7-12 10-18 12 3-60 0-120-7-164z" fill="#96200f" />
        <path d="M311 214c12 7 27 7 38 0" fill="none" stroke="#1b1a17" strokeWidth="5" />
        <path d="M330 273v54c0 24 34 24 34 2" fill="none" stroke="#1b1a17" strokeWidth="9" strokeLinecap="round" />
      </g>
    </svg>
  );
}

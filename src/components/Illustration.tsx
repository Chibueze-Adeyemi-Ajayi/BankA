/** A friendly flat figure tossing coins, for the "money sent" screen. Drawn here so the app needs no image files. */
export function SentIllustration() {
  return (
    <svg viewBox="0 0 260 300" width="240" height="276" className="float" aria-hidden="true">
      <defs>
        <linearGradient id="shirt" x1="0" x2="1"><stop offset="0" stopColor="#e9e4ff" /><stop offset="1" stopColor="#cfc4ff" /></linearGradient>
        <linearGradient id="coin" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stopColor="#ffe08a" /><stop offset="1" stopColor="#ffb84d" /></linearGradient>
      </defs>
      <ellipse cx="130" cy="286" rx="66" ry="9" fill="#000" opacity=".12" />
      {/* legs */}
      <path d="M104 190 L98 276 H122 L130 206 Z" fill="#4a4780" />
      <path d="M156 190 L168 276 H144 L134 206 Z" fill="#403d70" />
      <rect x="92" y="272" width="34" height="10" rx="5" fill="#fff" />
      <rect x="140" y="272" width="34" height="10" rx="5" fill="#fff" />
      {/* torso */}
      <path d="M92 108 Q130 92 170 108 L176 200 H88 Z" fill="url(#shirt)" />
      <path d="M118 100 L130 120 L142 100" fill="#fff" opacity=".7" />
      {/* left arm holding the phone */}
      <path d="M92 114 Q60 134 58 168" stroke="url(#shirt)" strokeWidth="22" strokeLinecap="round" fill="none" />
      <circle cx="58" cy="172" r="12" fill="#f7c9a8" />
      <rect x="40" y="150" width="22" height="38" rx="5" fill="#1f1d3d" transform="rotate(-12 51 169)" />
      <rect x="43" y="154" width="16" height="30" rx="3" fill="#7c5cff" transform="rotate(-12 51 169)" />
      {/* right arm raised, tossing */}
      <path d="M172 116 Q204 124 214 88" stroke="url(#shirt)" strokeWidth="22" strokeLinecap="round" fill="none" />
      <circle cx="216" cy="80" r="12" fill="#f7c9a8" />
      {/* head */}
      <rect x="120" y="86" width="20" height="16" rx="6" fill="#f2bd98" />
      <circle cx="130" cy="64" r="28" fill="#f7c9a8" />
      <path d="M102 62 Q104 30 132 32 Q160 32 158 64 Q148 46 130 48 Q112 48 102 62Z" fill="#3a2f55" />
      <circle cx="121" cy="68" r="2.4" fill="#3a2f55" /><circle cx="140" cy="68" r="2.4" fill="#3a2f55" />
      <path d="M122 78 Q131 85 140 78" stroke="#c0675b" strokeWidth="2.6" strokeLinecap="round" fill="none" />
      {/* coins */}
      {[[196, 40, 10], [226, 62, 7], [180, 14, 8], [238, 28, 6]].map(([cx, cy, r], i) => (
        <g key={i}><circle cx={cx} cy={cy} r={r} fill="url(#coin)" /><circle cx={cx} cy={cy} r={r * 0.62} fill="none" stroke="#fff" strokeOpacity=".6" /></g>
      ))}
    </svg>
  );
}

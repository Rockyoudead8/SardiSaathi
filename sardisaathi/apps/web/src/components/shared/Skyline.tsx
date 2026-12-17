export function Skyline() {
  return (
    <svg
      className="sky"
      viewBox="0 0 520 200"
      preserveAspectRatio="xMaxYMax slice"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="sky" x2="0" y2="1">
          <stop stopColor="#233f9c" />
          <stop offset=".68" stopColor="#7397f5" />
          <stop offset="1" stopColor="#ffc4a5" />
        </linearGradient>
        <linearGradient id="fade">
          <stop stopColor="#193d99" />
          <stop offset="1" stopColor="#193d99" stopOpacity="0" />
        </linearGradient>
        <g id="tree">
          <path d="M-2 0v-22h4V0" />
          <circle cy="-21" r="10" />
          <circle cx="-7" cy="-16" r="7" />
          <circle cx="7" cy="-16" r="7" />
        </g>
      </defs>
      <path fill="url(#sky)" d="M0 0h520v200H0z" />
      {[...Array(42)].map((_, i) => (
        <circle
          key={i}
          cx={(i * 159) % 520}
          cy={(i * 83) % 142}
          r={i % 3 === 0 ? 1.1 : 0.6}
          fill="white"
          opacity=".72"
        />
      ))}
      <circle cx="385" cy="57" r="44" fill="#fff" opacity=".07" />
      <circle cx="385" cy="57" r="33" fill="#fff" opacity=".09" />
      <circle cx="385" cy="57" r="23" fill="#fff1d1" />
      <g fill="#d1dfff" opacity=".44">
        <path d="M270 77q8-7 22-6 14-19 33-1 11-4 23 4l33 3zM404 110q12-7 24-6 10-14 27-4 9-5 25 6l25 4zM118 110q9-6 37-7 24-22 39-2 10-4 20 4l31 5z" />
      </g>
      <g fill="#4963ac">
        {[...Array(32)].map((_, i) => (
          <rect key={i} x={i * 17} y={126 + ((i * 57) % 34)} width={18} height={65} />
        ))}
      </g>
      <g fill="#293f83">
        <path d="M145 166v-25h9v-13h6q0-15 18-22l3-10 2 10q18 7 18 22h6v13h9v25zM112 167V94l-5-3 9-12 9 12-5 3v73zM445 175l6-81-4-5h5l3-33 4 33h5l-4 5 7 81z" />
        {[...Array(19)].map((_, i) => (
          <use key={i} href="#tree" x={i * 30} y={171 - (i % 3) * 4} />
        ))}
      </g>
      <g fill="#162e69">
        <path
          fillRule="evenodd"
          d="M249 182v-12h8V98h-4V87h11V75h14V64h30v11h14v12h11v11h-4v72h8v12zM277 175v-39a16 16 0 0 1 32 0v39z"
        />
        <path
          fill="#365193"
          d="M261 100h64v6h-64zM264 111h7v54h-7zM315 111h7v54h-7zM258 89h70v4h-70zM284 69h18v4h-18z"
        />
        <path d="M0 170q120 4 220 1t300-5v34H0z" />
        {[...Array(9)].map((_, i) => (
          <use key={i} href="#tree" x={350 + i * 23} y={181 - (i % 2) * 6} />
        ))}
      </g>
      {[...Array(14)].map((_, i) => (
        <g key={i} transform={'translate(' + (i * 41 + 8) + ' 171)'}>
          <path stroke="#142b65" strokeWidth="2" d="M0 0v-15" />
          <circle cy="-16" r="4" fill="#ffcc88" opacity=".2" />
          <circle cy="-16" r="1.7" fill="#ffda94" />
        </g>
      ))}
      <path fill="url(#fade)" d="M0 0h228v200H0z" />
    </svg>
  );
}

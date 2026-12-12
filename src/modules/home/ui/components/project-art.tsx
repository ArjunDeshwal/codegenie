const palettes = [
  ["#e8e6ff", "#593dc4"],
  ["#d7f3e7", "#087354"],
  ["#ffe5d6", "#bb4420"],
  ["#dfeeff", "#2452b3"],
  ["#fbe1ee", "#a32c68"],
  ["#fff0be", "#985407"],
];

const marks = [
  <g key="bloom">
    {Array.from({ length: 10 }, (_, i) => (
      <ellipse key={i} cy="-13" rx="5.5" ry="10" transform={`rotate(${36 * i})`} />
    ))}
  </g>,
  <g key="layers">
    {[-10, 0, 10].map(y => <path key={y} transform={`translate(0 ${y})`} d="M0-10 21 0 0 10-21 0Z" />)}
  </g>,
  <g key="orbit" fill="none" stroke="currentColor" strokeWidth="3">
    {[0, 60, 120].map(a => <ellipse key={a} rx="9" ry="22" transform={`rotate(${a})`} />)}
  </g>,
  <g key="tiles">
    {[0, 90, 180, 270].map(a => <path key={a} transform={`rotate(${a})`} d="M2 2H21V21H18Q2 21 2 5Z" />)}
  </g>,
  <g key="rays">
    {Array.from({ length: 12 }, (_, i) => (
      <rect key={i} width="4.5" height="16" rx="2" x="-2" y="-22" transform={`rotate(${30 * i})`} />
    ))}
  </g>,
  <path key="wave" d="M-22 1Q-11-11 0 1T22 1V9Q11 21 0 9T-22 9ZM-22-12Q-11-24 0-12T22-12V-4Q11 8 0-4T-22-4Z" />,
];

// Use the immutable ID so edits and sorting never change a project's identity.
export function projectArt(id: string) {
  let hash = 2166136261;
  for (const char of id) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619);
  const index = (hash >>> 0) % palettes.length;
  const [paper, ink] = palettes[index];
  const mark = marks[index];
  return { paper, ink, mark };
}

export function ProjectArt({ art }: { art: ReturnType<typeof projectArt> }) {
  return (
    <div aria-hidden="true" style={{ color: art.ink }}>
      <svg viewBox="0 0 200 144" className="pointer-events-none absolute top-0 right-0 h-full opacity-[0.14]" fill="none" stroke="currentColor" strokeWidth=".8">
        {Array.from({ length: 13 }, (_, i) => (
          <path key={i} d={`M${14+i*9} -5 Q${-6+i*13} 52 128 ${46+i*5} T225 160`} />
        ))}
      </svg>
      <svg viewBox="-25 -25 50 50" fill="currentColor" className="relative size-11 motion-safe:transition-transform motion-safe:group-hover:rotate-6">
        {art.mark}
      </svg>
    </div>
  );
}

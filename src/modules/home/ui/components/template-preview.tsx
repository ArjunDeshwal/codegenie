import type { PROJECT_TEMPLATES } from "@/constants";

type Title = (typeof PROJECT_TEMPLATES)[number]["title"];

const designs = {
  "SaaS launch page": {
    paper: "#172f28", ink: "#eff9dd", backing: "#b7cbb7", brand: "◈  Canopy",
    art: <>
      <text x="18" y="73" fontSize="24" fontFamily="Georgia">More time</text>
      <text x="18" y="98" fontSize="24" fontFamily="Georgia" fontStyle="italic">to think.</text>
      <rect x="18" y="120" width="58" height="17" rx="8" fill="#d5ef8b"/>
      <text x="29" y="131" fontSize="7" fill="#172f28">Get started</text>
      {Array.from({length:22}, (_,i) => (
        <ellipse key={i} cx="216" cy="99" rx="37" ry="73" transform={`rotate(${i*8} 216 99)`} stroke="#d5ef8b" strokeWidth=".8" fill="none"/>
      ))}
    </>,
  },
  "Analytics cockpit": {
    paper: "#fffdf8", ink: "#262638", backing: "#c0bfe8", brand: "◒  Orbit",
    art: <>
      <text x="18" y="53" fontSize="9">Monthly revenue</text>
      <text x="17" y="78" fontSize="23" fontWeight="600">$48,260</text>
      <text x="112" y="76" fontSize="10" fill="#147a54">↗ 18.2%</text>
      {[35,24,42,26,50,42,35,62,47,48,68,59,77,62,80,92,73,101].map((h,i) =>
        <rect key={i} x={18+i*14} y={158-h*.8} width="10" height={h*.8} rx="2" fill={i>13?"#5243bf":"#bdb7f7"}/>
      )}
    </>,
  },
  "Team command center": {
    paper: "#f6f5f1", ink: "#292821", backing: "#eac6a4", brand: "▧  Studio / Projects",
    art: <>
      <text x="16" y="56" fontSize="17" fontWeight="600">Product launch</text>
      {["Planned","In progress","Done"].map((label,i) => (
        <g key={label} transform={`translate(${16+i*85} 76)`}>
          <circle cx="3" cy="-2" r="3" fill={["#9989cb","#e68638","#5a9977"][i]}/>
          <text x="10" fontSize="8">{label}</text>
          {[0,1].map(j => <g key={j} transform={`translate(0 ${8+j*42})`}>
            <rect width="77" height="37" rx="4" fill="white" stroke="#dedcd4"/>
            <text x="6" y="14" fontSize="8">{["Wireframes","User testing","Brand assets","Landing page","Research","Copy"][i*2+j]}</text>
            <rect x="6" y="23" width="23" height="6" rx="3" fill={["#d5ccff","#ffd6a9","#b7e4ce"][i]}/>
            <circle cx="65" cy="26" r="5" fill={j?"#77948b":"#cb8c64"}/>
          </g>)}
        </g>
      ))}
    </>,
  },
  "Creator portfolio": {
    paper: "#ff7146", ink: "#261c16", backing: "#f3d4bd", brand: "Mira Lee   /   Design",
    art: <>
      <text x="13" y="96" fontSize="50" letterSpacing="-3" fontFamily="Georgia" fontStyle="italic">Studio</text>
      <text x="18" y="122" fontSize="10">Art direction &amp; identity</text>
      <text x="18" y="157" fontSize="8">Selected work  ↓</text>
      {Array.from({length:12},(_,i)=><ellipse key={i} cx="216" cy="66" rx="11" ry="32" transform={`rotate(${i*30} 216 98)`}/>)}
      <circle cx="216" cy="98" r="13" fill="#ffe5a7"/>
    </>,
  },
  "AI support desk": {
    paper: "#202633", ink: "#f5f5fc", backing: "#b5ccdb", brand: "◉  Relay / Inbox",
    art: <>
      <path d="M104 31V180" stroke="#48505e"/>
      {["Alex Chen","Asha Rao","Sam Davis","Lin Park"].map((name,i)=><g key={name} transform={`translate(17 ${53+i*32})`}>
        <circle r="7" fill={["#b4caff","#eac3ad","#dab5ee","#97ceb2"][i]}/>
        <text x="13" fontSize="8">{name}</text><path d="M13 7h47" stroke="#657185" strokeWidth="2"/>
      </g>)}
      <rect x="117" y="48" width="121" height="26" rx="7" fill="#394051"/>
      <text x="126" y="64" fontSize="8">Can I update my plan?</text>
      <rect x="145" y="84" width="128" height="26" rx="7" fill="#adccfa"/>
      <text x="155" y="100" fontSize="8" fill="#202633">Yes, under billing settings.</text>
      <rect x="117" y="135" width="156" height="27" rx="5" stroke="#616b7d" fill="none"/>
      <text x="126" y="152" fontSize="8">Reply…</text>
    </>,
  },
  "Curated storefront": {
    paper: "#fff9eb", ink: "#493a2a", backing: "#d8ceaf", brand: "Forma   /   Objects",
    art: <>
      <text x="16" y="58" fontSize="22" fontFamily="Georgia">Desk collection</text>
      {["Lamp","Vase","Clock"].map((label,i)=><g key={label} transform={`translate(${16+i*87} 69)`}>
        <rect width="80" height="78" fill={["#e6d4b9","#dedfd0","#ecd5c9"][i]}/>
        <text y="92" fontSize="9">{label}</text>
      </g>)}
      <path d="M33 106a23 23 0 0 1 46 0h-21v23h12v4H42v-4h12v-23z" fill="#c85934"/>
      <path d="M130 85h26q-10 10 0 19t0 29h-26q-10-20 0-29t0-19" fill="#67795b"/>
      <circle cx="230" cy="108" r="24"/><path d="M230 90v18l13 6" fill="none" stroke="#fff9eb" strokeWidth="2"/>
    </>,
  },
};

export function TemplatePreview({title, stacked = false}: {title: Title; stacked?: boolean}) {
  const design = designs[title];
  return (
    <span className={stacked ? "block" : "block overflow-hidden rounded-xl px-[8%] pt-[8%]"} style={{backgroundColor: stacked ? undefined : design.backing}}>
      <svg aria-hidden="true" viewBox="0 0 288 180" fill={design.ink} fontFamily="Arial, sans-serif"
        style={{backgroundColor:design.paper}}
        className={`block w-full shadow-lg ${stacked ? "rounded-lg" : "rounded-t-lg motion-safe:transition-transform motion-safe:group-hover:-translate-y-1"}`}>
        <text x="16" y="20" fontSize="10" fontWeight="bold">{design.brand}</text>
        <path d="M0 31H288" stroke={design.ink} opacity=".14"/>
        <path d="M250 14h20m-20 5h20" stroke={design.ink} strokeWidth="1.5"/>
        {design.art}
      </svg>
    </span>
  );
}

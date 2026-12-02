const PINE = "#2f5d45";
const BERRY = "#c45c26";
const GOLD = "#c9a227";
const CREAM = "#f7f3ea";
const SOFT = "#e2eee6";

type Motif = { key: string; match: RegExp; art: React.ReactNode };

const MOTIFS: Motif[] = [
  {
    key: "blanket",
    match: /毯|被|睡袋|保暖/,
    art: (
      <g>
        <rect x="118" y="78" width="174" height="108" rx="14" fill={CREAM} stroke={PINE} strokeWidth="5" />
        <path d="M118 112h174M118 146h174" stroke={BERRY} strokeWidth="10" />
        <path d="M152 78v108M188 78v108M224 78v108M260 78v108" stroke={SOFT} strokeWidth="6" />
        <path d="M132 70h146" stroke={PINE} strokeWidth="8" strokeLinecap="round" />
      </g>
    ),
  },
  {
    key: "tent",
    match: /帳|帳篷|天幕/,
    art: (
      <g>
        <path d="M205 52 118 186h174z" fill={CREAM} stroke={PINE} strokeWidth="5" />
        <path d="M205 52v134" stroke={PINE} strokeWidth="5" />
        <path d="M176 186 205 118l29 68" fill={SOFT} stroke={PINE} strokeWidth="4" />
        <path d="M118 186h174" stroke={PINE} strokeWidth="6" strokeLinecap="round" />
      </g>
    ),
  },
  {
    key: "lantern",
    match: /頭燈|燈|手電筒|營燈|提燈/,
    art: (
      <g>
        <rect x="186" y="48" width="38" height="18" rx="6" fill={PINE} />
        <path d="M205 48V36" stroke={PINE} strokeWidth="5" strokeLinecap="round" />
        <rect x="164" y="66" width="82" height="96" rx="16" fill={CREAM} stroke={PINE} strokeWidth="5" />
        <ellipse cx="205" cy="114" rx="24" ry="28" fill={GOLD} opacity="0.85" />
        <path d="M176 90h58M176 138h58" stroke={SOFT} strokeWidth="5" />
      </g>
    ),
  },
  {
    key: "thermos",
    match: /保溫|水壺|壺|瓶|杯|馬克|咖啡|茶/,
    art: (
      <g>
        <rect x="176" y="48" width="58" height="22" rx="8" fill={PINE} />
        <rect x="168" y="68" width="74" height="118" rx="18" fill={CREAM} stroke={PINE} strokeWidth="5" />
        <path d="M168 108h74" stroke={BERRY} strokeWidth="10" />
        <path d="M242 96h18a16 16 0 0 1 0 32h-18" fill="none" stroke={PINE} strokeWidth="5" />
      </g>
    ),
  },
  {
    key: "mug",
    match: /杯|馬克/,
    art: (
      <g>
        <path d="M250 96h30a26 26 0 0 1 0 52h-30z" fill={SOFT} stroke={PINE} strokeWidth="5" />
        <rect x="150" y="80" width="106" height="92" rx="16" fill={CREAM} stroke={PINE} strokeWidth="5" />
        <path d="M150 112h106" stroke={BERRY} strokeWidth="9" />
        <circle cx="203" cy="146" r="12" fill={BERRY} />
        <path
          d="M186 64c0-10 10-10 10-20M210 60c0-10 10-10 10-20"
          stroke={PINE}
          strokeWidth="5"
          strokeLinecap="round"
          fill="none"
        />
      </g>
    ),
  },
  {
    key: "scarf",
    match: /圍巾|毛線|披肩|帽/,
    art: (
      <g>
        <rect x="174" y="118" width="34" height="68" rx="14" fill="#d97848" stroke={PINE} strokeWidth="5" />
        <rect x="208" y="118" width="34" height="52" rx="14" fill={BERRY} stroke={PINE} strokeWidth="5" />
        <path d="M180 154h22" stroke={CREAM} strokeWidth="5" strokeLinecap="round" />
        <path d="M214 144h22" stroke={CREAM} strokeWidth="5" strokeLinecap="round" />
        <path d="M181 186v12M191 186v12M201 186v12" stroke={PINE} strokeWidth="4" strokeLinecap="round" />
        <path d="M215 170v12M225 170v12M235 170v12" stroke={PINE} strokeWidth="4" strokeLinecap="round" />
        <ellipse cx="205" cy="90" rx="55" ry="41" fill="none" stroke={PINE} strokeWidth="38" />
        <ellipse cx="205" cy="90" rx="55" ry="41" fill="none" stroke={BERRY} strokeWidth="28" />
        <ellipse
          cx="205"
          cy="90"
          rx="55"
          ry="41"
          fill="none"
          stroke={CREAM}
          strokeWidth="4"
          strokeDasharray="13 11"
          opacity="0.6"
        />
      </g>
    ),
  },
  {
    key: "candle",
    match: /蠟燭|香氛|精油|擴香/,
    art: (
      <g>
        <ellipse cx="205" cy="190" rx="62" ry="12" fill={SOFT} />
        <rect x="160" y="104" width="90" height="86" rx="12" fill={CREAM} stroke={PINE} strokeWidth="5" />
        <ellipse cx="205" cy="104" rx="45" ry="11" fill={SOFT} stroke={PINE} strokeWidth="5" />
        <path d="M205 100V82" stroke={PINE} strokeWidth="5" strokeLinecap="round" />
        <path d="M205 48c16 16 14 25 0 34-14-9-16-18 0-34z" fill={GOLD} stroke={PINE} strokeWidth="4" />
        <path d="M176 140h58" stroke={BERRY} strokeWidth="7" strokeLinecap="round" />
      </g>
    ),
  },
  {
    key: "book",
    match: /書|筆記|手帳|日誌|文具|筆/,
    art: (
      <g>
        <rect x="140" y="70" width="132" height="116" rx="10" fill={PINE} />
        <rect x="152" y="70" width="120" height="116" rx="8" fill={CREAM} stroke={PINE} strokeWidth="5" />
        <path d="M176 100h74M176 122h74M176 144h50" stroke="#b9c9bd" strokeWidth="6" strokeLinecap="round" />
        <path d="M236 70v54l-14-12-14 12V70z" fill={BERRY} />
      </g>
    ),
  },
  {
    key: "flower",
    match: /花|植|盆栽|乾燥/,
    art: (
      <g>
        <path d="M205 186v-62" stroke={PINE} strokeWidth="6" strokeLinecap="round" />
        <path
          d="M205 150c-22-4-34-18-34-18s18-8 34 6M205 136c20-6 30-22 30-22s-18-6-30 10"
          fill={SOFT}
          stroke={PINE}
          strokeWidth="4"
        />
        {[
          [205, 82],
          [179, 100],
          [231, 100],
          [191, 68],
          [219, 68],
        ].map(([x, y]) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r="18" fill={BERRY} stroke={PINE} strokeWidth="4" />
        ))}
        <circle cx="205" cy="86" r="11" fill={GOLD} />
        <path d="M172 186h66" stroke={PINE} strokeWidth="6" strokeLinecap="round" />
      </g>
    ),
  },
  {
    key: "headphones",
    match: /耳機|音響|喇叭|藍牙/,
    art: (
      <g>
        <path
          d="M144 150v-22a61 61 0 0 1 122 0v22"
          fill="none"
          stroke={PINE}
          strokeWidth="8"
          strokeLinecap="round"
        />
        <rect x="128" y="138" width="34" height="56" rx="16" fill={BERRY} stroke={PINE} strokeWidth="5" />
        <rect x="248" y="138" width="34" height="56" rx="16" fill={BERRY} stroke={PINE} strokeWidth="5" />
      </g>
    ),
  },
  {
    key: "plush",
    match: /熊|玩偶|娃娃|抱枕|枕/,
    art: (
      <g>
        <circle cx="166" cy="92" r="22" fill="#c98a5a" stroke={PINE} strokeWidth="5" />
        <circle cx="244" cy="92" r="22" fill="#c98a5a" stroke={PINE} strokeWidth="5" />
        <rect x="150" y="80" width="110" height="104" rx="46" fill="#dba272" stroke={PINE} strokeWidth="5" />
        <circle cx="186" cy="124" r="6" fill={PINE} />
        <circle cx="224" cy="124" r="6" fill={PINE} />
        <path d="M190 148c8 8 22 8 30 0" stroke={PINE} strokeWidth="5" strokeLinecap="round" fill="none" />
        <circle cx="205" cy="137" r="8" fill={PINE} />
      </g>
    ),
  },
  {
    key: "sweet",
    match: /巧克力|餅|糖|甜|蛋糕|曲奇/,
    art: (
      <g>
        <circle cx="178" cy="124" r="44" fill="#d9a06a" stroke={PINE} strokeWidth="5" />
        <circle cx="238" cy="140" r="42" fill="#c98f58" stroke={PINE} strokeWidth="5" />
        {[
          [166, 110],
          [192, 132],
          [170, 142],
          [230, 126],
          [252, 148],
          [228, 158],
        ].map(([x, y]) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r="7" fill="#5b3220" />
        ))}
      </g>
    ),
  },
];

const DEFAULT_ART = (
  <g>
    <rect x="140" y="104" width="130" height="86" rx="10" fill={CREAM} stroke={PINE} strokeWidth="5" />
    <rect x="130" y="82" width="150" height="30" rx="8" fill={SOFT} stroke={PINE} strokeWidth="5" />
    <path d="M205 82v108" stroke={BERRY} strokeWidth="12" />
    <path
      d="M205 82c-30 0-42-10-38-24 4-13 26-7 38 24zM205 82c30 0 42-10 38-24-4-13-26-7-38 24z"
      fill={BERRY}
      stroke={PINE}
      strokeWidth="4"
    />
  </g>
);

export default function GiftArt({ gift }: { gift: string }) {
  const motif = MOTIFS.find((candidate) => candidate.match.test(gift));
  return (
    <svg className="gift-art" viewBox="0 0 410 240" role="img" aria-label={`${gift}的示意插圖`}>
      <rect width="410" height="240" fill={CREAM} />
      {[
        [48, 54],
        [356, 44],
        [72, 186],
        [346, 180],
        [206, 28],
      ].map(([x, y]) => (
        <path
          key={`${x}-${y}`}
          d={`M${x} ${y - 9}l2.6 6.4 6.4 2.6-6.4 2.6L${x} ${y + 9}l-2.6-6.4L${x - 9} ${y}l6.4-2.6z`}
          fill={GOLD}
          opacity="0.55"
        />
      ))}
      <ellipse cx="205" cy="200" rx="92" ry="14" fill={SOFT} />
      {motif ? motif.art : DEFAULT_ART}
    </svg>
  );
}

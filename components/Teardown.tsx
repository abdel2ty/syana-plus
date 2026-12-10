// Generic phone laid out in parts on a silicone repair mat: display, board, back cover.
// Each part sits in its own recessed zone with a label, so the mat reads as a tray, not a puzzle.
const ZONES: string[] = ['الشاشة', 'البوردة والبطارية', 'الضهر والكاميرا'];
const P = 156, W = 148, H = 304; // column pitch, cell width/height: wide gaps so the three drawings breathe
const dx = (i:number) => (P-120)*i + W/2 - 60; // centre each original 120-wide drawing in its cell
type P = {onPick?:(part:string)=>void; active?:string};
export function TeardownArt({onPick, active}:P) {
  const tap = (n:string) => onPick ? { role:'button', tabIndex:0, 'aria-label':n, 'aria-pressed':active===n, onClick:() => onPick(n), onKeyDown:(e:any) => (e.key==='Enter' || e.key===' ') && (e.preventDefault(), onPick(n)) } : {};
  const zone = (i:number) => {
    const name = ZONES[i], x = i*P;
    return <g key={name} className={'part' + (active===name ? ' on' : '')} {...tap(name)}>
      <rect className="lip" x={x} y="1.6" width={W} height={H} rx="14"/>
      <rect className="zone" x={x} y="0" width={W} height={H} rx="14"/>
      <text className="zlabel" x={x+W/2} y="24" textAnchor="middle">{name}</text></g>;
  };
  return <>
    {/* zones first (background of each tap target) */}
    {[0,1,2].map(zone)}
    {/* display assembly and its flex cables */}
    <g transform={`translate(${dx(0)} 34)`} className="art" pointerEvents="none"><rect x="10" y="10" width="100" height="220" rx="17"/><rect x="16" y="16" width="88" height="208" rx="12"/>
      <rect x="43" y="21" width="34" height="9" rx="4.5"/><circle cx="70" cy="25.5" r="2.5"/><circle cx="53" cy="25.5" r="1.6"/><path d="M24 25h10M86 25h10"/><rect x="45" y="214" width="30" height="3" rx="1.5"/>
      <path d="M26 60L62 24M26 84L50 60" opacity=".5"/>
      <path d="M38 230v14h20v10M43 230v9h20v15M54 254h13v8H54zM57 258h7M78 230v8M74 238h18v9H74zM83 247v7"/></g>
    {/* chassis: board, cameras, battery, speaker, port */}
    <g transform={`translate(${dx(1)} 34)`} className="art" pointerEvents="none"><rect x="130" y="10" width="100" height="220" rx="17"/><rect x="134" y="14" width="92" height="212" rx="13" opacity=".6"/>
      <path d="M139 20h82v66h-30v-18h-52z"/>
      <circle cx="154" cy="36" r="10"/><circle cx="154" cy="36" r="5"/><circle cx="154" cy="57" r="8"/><circle cx="154" cy="57" r="3.5"/>
      <rect x="171" y="27" width="24" height="24" rx="2"/><rect x="176" y="32" width="14" height="14"/>
      <path d="M171 31h-4M171 37h-4M171 43h-4M195 31h4M195 37h4M195 43h4M175 27v-4M183 27v-4M191 27v-4"/>
      <rect x="202" y="26" width="14" height="18"/><rect x="198" y="52" width="18" height="12"/><rect x="198" y="70" width="18" height="10"/>
      <path d="M172 58h18M172 63h18M178 51v7M184 51v7"/>
      <rect x="141" y="92" width="64" height="94" rx="5"/><path d="M158 92v-8h16v8M150 112h40M150 119h28M150 166h46"/><path d="M176 130l-9 17h10l-8 17"/>
      <path d="M211 92v96M216 92v96M211 92l-8-8M216 188v8h-12" />
      <rect x="140" y="194" width="30" height="26" rx="4"/><path d="M146 201h18M146 207h18M146 213h18"/>
      <rect x="174" y="210" width="22" height="9" rx="4.5"/><path d="M180 214.5h10M185 210v-14h-8"/>
      <rect x="201" y="200" width="20" height="16" rx="8"/><circle cx="143" cy="88" r="2"/><circle cx="220" cy="90" r="2"/><circle cx="174" cy="190" r="2"/><circle cx="144" cy="19" r="2"/><circle cx="217" cy="222" r="2"/><rect x="126" y="44" width="4" height="9" rx="1.5"/><rect x="126" y="62" width="4" height="15" rx="1.5"/><rect x="126" y="83" width="4" height="15" rx="1.5"/><rect x="230" y="70" width="4" height="28" rx="1.5"/><rect x="230" y="122" width="4" height="22" rx="1.5"/><circle cx="232" cy="152" r="1.2"/><path d="M130 104h4M226 104h4M130 178h4M226 178h4M134 40h-4M226 40h4"/><rect x="174" y="223" width="22" height="4" rx="2"/><circle cx="166" cy="225" r="1.1"/><circle cx="204" cy="225" r="1.1"/></g>
    {/* back cover with camera cutout and charging coil */}
    <g transform={`translate(${dx(2)} 34)`} className="art" pointerEvents="none"><rect x="250" y="10" width="100" height="220" rx="17"/><rect x="259" y="19" width="42" height="46" rx="11"/>
      <circle cx="273" cy="33" r="8"/><circle cx="273" cy="52" r="8"/><circle cx="290" cy="42" r="4"/>
      {[34,29,24,19,14].map(r => <circle key={r} cx="300" cy="132" r={r}/>)}
      <path d="M296 166v30h-14M304 166v38h-22M270 193h12v14h-12z"/><circle cx="300" cy="132" r="4"/><circle cx="293" cy="25" r="1.4"/><path d="M251 74h98M251 216h98"/><rect x="246" y="46" width="4" height="9" rx="1.5"/><rect x="246" y="64" width="4" height="15" rx="1.5"/><rect x="246" y="85" width="4" height="15" rx="1.5"/><rect x="350" y="72" width="4" height="28" rx="1.5"/><rect x="288" y="224" width="24" height="4" rx="2"/><circle cx="270" cy="226" r="1.1"/><circle cx="276" cy="226" r="1.1"/><circle cx="324" cy="226" r="1.1"/><circle cx="330" cy="226" r="1.1"/></g>
  </>;
}
export default function Teardown(p:P) {
  return <svg className="teardown" viewBox="0 0 460 308" role={p.onPick ? "group" : "img"} aria-label="موبايل مفكوك على ترابيزة الصيانة"><TeardownArt {...p}/></svg>;
}

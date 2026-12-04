import type { ComponentProps } from "react"

/** Illustration palette only; interactive UI continues using semantic CSS tokens. */
export const art = {
  ink: "#392c2b", woodDark: "#62432f", wood: "#a46e47", woodLight: "#dba474",
  cream: "#fff0d3", skin: "#eab281", skinLight: "#ffe0af", red: "#af3e3e",
  coral: "#da6c6c", rose: "#cd5656", gold: "#e9ac51", goldLight: "#fff0ae",
  earth: "#74634f", rock: "#9e8773", rockLight: "#cbb49a", rockShade: "#564e49",
  grass: "#778a3d", grassLight: "#b4bd56", grassDark: "#4f6737", leaf: "#8eaa50",
  water: "#9bbdb0", waterLight: "#e2e6c7", night: "#26334b",
} as const

const assetRoot = "/assets/story"
export function StoryImage({name, ...props}: Omit<ComponentProps<"image">, "href"> & {name: string}) {
  return <image href={`${assetRoot}/${name}.webp`} preserveAspectRatio="none" {...props}/>
}

export function Stone({ x, y, lit = false, scale = 1 }: {x: number; y: number; lit?: boolean; scale?: number}) {
  return <g transform={`translate(${x} ${y}) scale(${scale})`}>
    <path d="M-3.5 1.2L-2.7-1.2 2.3-1.9 4-.3 3.4 1.5 0 2.1Z" fill={art.rockShade}/>
    <path d="M-3.5.6L-2.7-1.6 2.3-2.1 4-.4 2.6.9-1 1.3Z" fill={lit ? art.goldLight : art.rockLight}/>
    <path d="M-2.6-1.3L1.8-1.8 2.5-1.1-.8-.6Z" fill={lit ? art.cream : '#e1c9ad'} opacity=".82"/>
    <path d="M.2.1h1.5v.3H.2z" fill={art.rock} opacity=".6"/>
  </g>
}

export function Lantern({x,y,lit=true,phase=0}: {x:number;y:number;lit?:boolean;phase?:number}) {
  return <g transform={`translate(${x} ${y})`}>
    <path d="M-3 1h6v1h-6zm1-1v-7h4v7z" fill={art.rockShade}/>
    <path d="M-3-7h6v1h-6zM-4-13h8l-2-3h-4z" fill={art.woodDark}/>
    <rect x="-2.8" y="-12" width="5.6" height="5" fill={art.wood}/>
    <rect x="-1.9" y="-11.3" width="3.8" height="3.8" fill={lit?art.goldLight:art.ink}/>
    {lit&&<g opacity={.12+Math.sin(phase)*.025}><circle cy="-9.5" r="8" fill={art.gold}/><circle cy="-9.5" r="5" fill={art.goldLight}/></g>}
    <path d="M-.35-12h.7v5h-.7zM-3-9.6h6v.5h-6z" fill={art.woodDark}/>
    <path d="M-2-15h3v.65h-3z" fill={art.woodLight}/>
  </g>
}

export function Cottage({x,y,restored, scale=1}: {x:number;y:number;restored:boolean;scale?:number}) {
  const roof = restored ? art.red : art.woodDark
  return <g transform={`translate(${x} ${y}) scale(${scale})`}>
    <path d="M-9 10L8 8 15 12 1 14Z" fill={art.ink} opacity=".18"/>
    <path d="M-6-6L7-6 12-3 12 10 7 13-6 10Z" fill={art.woodDark}/>
    <path d="M-5-5H7V11H-5Z" fill={art.cream}/><path d="M7-5L11-2V10L7 11Z" fill={art.woodLight}/>
    <path d="M-8-4L0-15 9-12 14-3 7-1 0-10-6-1Z" fill={art.woodDark}/>
    <path d="M-8-4L0-14 7-4 5-3 0-10-6-2Z" fill={roof}/><path d="M0-14L9-11 14-3 7-4Z" fill={restored ? art.coral : art.wood}/>
    {Array.from({length:4},(_,i)=><path key={i} d={`M${-6+i*1.7} ${-5-i*1.65}h3`} stroke={art.woodLight} opacity=".55" strokeWidth=".45"/>)}
    <path d="M-5-4v15M6-3v14M-5 4h11" stroke={art.wood} strokeWidth=".75"/>
    {[-3.3,2.2].map((wx,i)=><g key={i} transform={`translate(${wx} -1)`}><rect width="3.6" height="4.4" fill={art.woodDark}/><rect x=".5" y=".5" width="2.6" height="3.4" fill={restored?art.goldLight:art.ink}/><path d="M1.8 0v4.4M0 2.2h3.6" stroke={art.wood} strokeWidth=".4"/></g>)}
    <rect x="-1.2" y="5.2" width="3.8" height="5.8" fill={art.woodDark}/><rect x="-.6" y="5.8" width="2.6" height="4.8" fill={art.wood}/><rect x="1" y="8.1" width=".55" height=".55" fill={art.goldLight}/>
    <path d="M-6 11h14v1.3H-6z" fill={art.rockShade}/><path d="M-5 11h12v.6H-5z" fill={art.rockLight}/>
    {restored&&<g transform="translate(-10 7)"><path d="M-4 0h7v.9h-7zM-3-2h1v5h-1zM0-2h1v5H0zM3-2h1v5H3z" fill={art.woodLight}/></g>}
  </g>
}

export function CameraIsland({x,y,size,lit=false,branches=false,project=false,phase=0}: {x:number;y:number;size:number;lit?:boolean;branches?:boolean;project?:boolean;phase?:number}) {
  const s=Math.max(1,size)
  return <g transform={`translate(${x} ${y})`}>
    <ellipse cy={s*.85+5} rx={s*.85} ry={2} fill={art.ink} opacity=".12"/>
    <path d={`M${-s} 0 L${-s*.73} ${s*.5} ${-s*.35} ${s*.81} 0 ${s*1.02} ${s*.39} ${s*.72} ${s*.77} ${s*.37} ${s} 0Z`} fill={art.rockShade}/>
    <path d={`M${-s} 0 L${-s*.73} ${s*.5} ${-s*.35} ${s*.81} 0 ${s*1.02} ${-s*.1} ${s*.28}Z`} fill={art.rock}/>
    <path d={`M${s} 0 L${s*.39} ${s*.72} 0 ${s*1.02} ${s*.18} ${s*.24}Z`} fill={art.earth}/>
    <path d={`M${-s} 0L${-s*.7} ${-s*.3} 0 ${-s*.44} ${s*.75} ${-s*.25} ${s} 0 ${s*.55} ${s*.2} ${-s*.6} ${s*.2}Z`} fill={lit?art.grassLight:art.grass}/>
    {Array.from({length:Math.min(16,Math.ceil(s*2))},(_,i)=><rect key={i} x={-s*.82+i*(s*1.6)/Math.min(16,Math.ceil(s*2))} y={-.4+(i%3)*.35} width={.7} height={.7+(i%3)*.45} fill={i%2?art.grassDark:art.grassLight}/>)}
    {project&&<g>
      <path d={`M${s*.42} ${s*.08}v${s*.72}l-${s*.08} ${s*.22}v-${s*.8}Z`} fill="#a5d3d5" opacity=".85"/>
      <path d={`M${s*.44} ${s*.14+((phase%1)*s*.25)}v${s*.22}`} stroke="#f0f6df" strokeWidth=".55"/>
      <StoryImage name="sakura" x={-s*.94} y={-s*1.46} width={s*.9} height={s*1.14}/>
      <Cottage x={s*.17} y={-s*.76} restored scale={Math.min(.85,s/14)}/>
    </g>}
    {lit&&!project&&<Lantern x={0} y={-1} phase={phase*6.28}/>}
    {branches&&<g transform={`translate(${s*.55} ${-s*.55})`}><path d="M0 0v-13" stroke={art.woodDark} strokeWidth=".9"/><path d="M.4-12.6L9-13 8-9 9-6 .4-6Z" fill={art.red}/><path d="M2-11l2 2 2-2M4-9v2" fill="none" stroke={art.cream} strokeWidth=".75"/></g>}
  </g>
}

export function WoodenBridge({built,total}: {built:number;total:number}) {
  if(built<=0||total<=0)return null
  const count=Math.max(1,Math.floor(total)), span=68, w=span/count
  const height=(slot:number)=>132-5*Math.sin(Math.PI*(slot+.5)/count)
  const slots=Array.from({length:Math.min(count,Math.floor(built))},(_,i)=>i%2===0?i/2:count-1-(i-1)/2).sort((a,b)=>a-b)
  return <g>
    {slots.map(slot=>{
      const x=137+slot*w,y=height(slot)
      return <g key={slot} transform={`translate(${x} ${y})`}>
        <path d={`M0 4h${w+.2}v3H0Z`} fill={art.woodDark}/>
        <path d={`M0 0h${w+.15}v4H0Z`} fill={art.wood}/>
        <path d={`M0 .15h${Math.max(.1,w-.22)}v.8H0Z`} fill={art.woodLight}/>
        <path d={`M${Math.max(.05,w*.85)} .4v3.3`} stroke={art.woodDark} strokeWidth=".3"/>
      </g>
    })}
    {slots.filter(slot=>slot%Math.max(1,Math.round(count/7))===0).map(slot=>{
      const x=137+slot*w,y=height(slot)
      const next=slots.find(v=>v>slot&&v%Math.max(1,Math.round(count/7))===0)
      const connected=next!==undefined&&slots.includes(slot+1)&&slots.filter(v=>v>=slot&&v<=next).length===next-slot+1
      return <g key={slot} transform={`translate(${x} ${y})`}>
        <path d="M0-7h2.1V5H0Z" fill={art.woodDark}/><path d="M.4-7h.7V4H.4Z" fill={art.woodLight}/>
        {connected&&next!==undefined&&<path d={`M1-6 Q${(next-slot)*w/2} -4 ${(next-slot)*w+1} ${height(next)-y-6}`} stroke={art.woodDark} strokeWidth="1.1" fill="none"/>}
      </g>
    })}
  </g>
}

export function PixelFlower({color}: {color:string}){
  return <g><path d="M0 1v-6m0 4-2-2m2 1 2-2" stroke={art.grassDark} strokeWidth=".75" fill="none"/><path d="M-1.2-6.5h2.4v1.1h1.2v2.3H1.2V-2h-2.4v-1.1h-1.2v-2.3h1.2Z" fill={color}/><path d="M-1.8-5.2h1.2v1h-1.2zM.2-6h1.1v1H.2z" fill={art.cream} opacity=".48"/><rect x="-.55" y="-4.8" width="1.1" height="1.1" fill={art.gold}/></g>
}

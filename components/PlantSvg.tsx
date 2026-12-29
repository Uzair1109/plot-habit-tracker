import type { GrowthStage } from '@/lib/streaks';
export type PlantType = 'bonsai' | 'cactus' | 'monstera' | 'fern';

interface Props { type: PlantType; stage: GrowthStage; className?: string }
const ink = '#1A1A1A';
const sage = '#4A6741';

export function PlantSvg({ type, stage, className }: Props) {
  const soil = <path d="M18 91H102" stroke={ink} strokeWidth="1.4" strokeLinecap="round" />;
  const seed = <g><path d="M60 91V82" stroke={sage} strokeWidth="2" strokeLinecap="round"/><ellipse cx="60" cy="79" rx="5" ry="3" fill={sage}/></g>;
  const bonsai = <g>
    {stage >= 1 && <path d="M60 88V55" stroke={ink} strokeWidth="2.2" fill="none"/>}
    {stage >= 2 && <><path d="M60 68L42 55M60 62L78 48" stroke={ink} strokeWidth="1.8" fill="none"/><path d="M42 55L34 52M78 48L86 44" stroke={ink} strokeWidth="1.5"/></>}
    {stage >= 1 && <ellipse cx="60" cy="49" rx="17" ry="9" fill={sage}/>}
    {stage >= 2 && <><ellipse cx="39" cy="52" rx="11" ry="7" fill={sage}/><ellipse cx="81" cy="44" rx="12" ry="8" fill={sage}/></>}
    {stage >= 3 && <><ellipse cx="57" cy="35" rx="17" ry="10" fill={sage}/><path d="M60 38V17" stroke={ink} strokeWidth="2"/></>}
  </g>;
  const cactus = <g>
    {stage >= 1 && <path d="M60 89V65Q60 58 66 58Q72 58 72 65V70" stroke={sage} strokeWidth="7" strokeLinecap="round" fill="none"/>}
    {stage >= 2 && <path d="M60 75V51Q60 43 53 43Q46 43 46 51V57" stroke={sage} strokeWidth="7" strokeLinecap="round" fill="none"/>}
    {stage >= 3 && <path d="M60 56V31Q60 20 68 20Q76 20 76 31V38" stroke={sage} strokeWidth="8" strokeLinecap="round" fill="none"/>}
    {stage >= 2 && <path d="M42 51L39 48M48 46L45 43M68 60L72 57M66 69L70 66" stroke={ink} strokeWidth="1"/>}
  </g>;
  const monstera = <g>
    {stage >= 1 && <path d="M60 89V65" stroke={ink} strokeWidth="1.8"/>}
    {stage >= 1 && <path d="M60 68C43 64 40 49 51 44C59 41 63 53 60 68Z" fill={sage}/>}
    {stage >= 2 && <><path d="M60 77C77 72 84 58 74 51C65 46 59 60 60 77Z" fill={sage}/><path d="M60 65L49 50M60 77L74 57" stroke="#F9F9F7" strokeWidth="1.2"/></>}
    {stage >= 3 && <><path d="M60 58C48 47 51 29 64 27C77 25 79 42 60 58Z" fill={sage}/><path d="M60 57L65 31" stroke="#F9F9F7" strokeWidth="1.2"/></>}
  </g>;
  const fern = <g>
    {stage >= 1 && <path d="M60 89Q60 67 60 58" stroke={ink} strokeWidth="1.8" fill="none"/>}
    {stage >= 1 && <><path d="M60 76L48 68M60 70L71 61" stroke={sage} strokeWidth="2"/><path d="M48 68L43 61M48 68L39 69M71 61L77 54M71 61L81 62" stroke={sage} strokeWidth="3" strokeLinecap="round"/></>}
    {stage >= 2 && <><path d="M60 61Q52 43 48 38M60 61Q69 42 75 36" stroke={sage} strokeWidth="2" fill="none"/><path d="M49 43L41 39M52 49L42 48M70 44L79 39M67 51L78 50" stroke={sage} strokeWidth="3" strokeLinecap="round"/></>}
    {stage >= 3 && <><path d="M60 59Q59 37 60 19" stroke={sage} strokeWidth="2"/><path d="M60 29L49 23M60 37L72 29M60 45L48 39" stroke={sage} strokeWidth="3" strokeLinecap="round"/></>}
  </g>;
  return <svg className={className} viewBox="0 0 120 104" role="img" aria-label={`${type} plant, growth stage ${stage}`} xmlns="http://www.w3.org/2000/svg">
    {soil}
    {stage === 0 ? seed : type === 'bonsai' ? bonsai : type === 'cactus' ? cactus : type === 'monstera' ? monstera : fern}
  </svg>;
}

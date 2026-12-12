import { useEffect,useState } from 'react'
import { supabase } from '../../../services/supabaseClient'
import { fetchVigilanteInbox } from '../../vigilante/admin/vigilanteAdminService'
import { getModerationQueue } from '../../moderation/reportingService'
import { AdminGlyph,type AdminGlyphName } from './AdminVisuals'

type Item={key:'support'|'vigilante'|'reports';count:number|null}
type Target='support'|'vigilante'|'reports'

// «Requiere atención»: what is waiting for an admin, counted from the same
// sources the inboxes read. A source that fails or is not allowed stays out.
export function AdminAttention({lang,onOpen,canSeeReports}:{lang:'es'|'en';onOpen:(target:Target)=>void;canSeeReports:boolean}){
 const l=(es:string,en:string)=>lang==='es'?es:en
 const [items,setItems]=useState<Item[]|null>(null)
 useEffect(()=>{
  let live=true
  const count=async(task:()=>Promise<number>)=>{try{return await task()}catch{return null}}
  void Promise.all([
   count(async()=>{
    const {count:open,error}=await supabase.from('pazo_support_tickets').select('id',{count:'exact',head:true}).in('status',['open','reviewing'])
    if(error)throw error
    return open??0
   }),
   count(async()=>(await fetchVigilanteInbox()).drafts.length),
   canSeeReports?count(async()=>(await getModerationQueue()).length):Promise.resolve(null),
  ]).then(([support,vigilante,reports])=>{
   if(live)setItems([{key:'support',count:support},{key:'vigilante',count:vigilante},{key:'reports',count:reports}])
  })
  return ()=>{live=false}
 },[canSeeReports])
 const labels:Record<Target,[string,AdminGlyphName]>={
  support:[l('Casos de soporte sin resolver','Unresolved support cases'),'search'],
  vigilante:[l('Borradores de Vigilante por revisar','Vigilante drafts to review'),'alert'],
  reports:[l('Denuncias pendientes','Pending reports'),'alert'],
 }
 const shown=(items??[]).filter(item=>item.count!==null)
 const waiting=shown.filter(item=>(item.count??0)>0)
 return <section aria-label={l('Requiere atención','Needs attention')} className="pazo-admin-attention rounded-[20px] bg-white p-4 shadow-[0_4px_15px_rgba(32,78,74,0.045)]">
  <h3 className="text-[15px] font-black text-[#162B29]">{l('Requiere atención','Needs attention')}</h3>
  {items===null&&<p role="status" className="mt-2 text-[13px] text-[#5C7470]">{l('Revisando pendientes…','Checking what is waiting…')}</p>}
  {items!==null&&shown.length===0&&<p className="mt-2 text-[13px] text-[#5C7470]">{l('No se pudieron consultar los pendientes.','Could not check what is waiting.')}</p>}
  {items!==null&&shown.length>0&&waiting.length===0&&<p className="mt-2 flex items-center gap-2 text-[13px] font-bold text-[#166D54]"><AdminGlyph name="check" size={17}/>{l('Todo al día','All caught up')}</p>}
  {waiting.length>0&&<ul className="mt-2 grid gap-2 lg:grid-cols-3">
   {waiting.map(item=><li key={item.key}><button type="button" onClick={()=>onOpen(item.key)}
    className="flex min-h-[52px] w-full items-center gap-3 rounded-[14px] bg-[#FBF1DA] px-3 text-left text-[13px] font-bold text-[#5B3A0C] hover:bg-[#F6E6BE] focus-visible:bg-[#E1E53F]">
    <AdminGlyph name={labels[item.key][1]} size={18}/>
    <span className="min-w-0 flex-1">{labels[item.key][0]}</span>
    <span className="shrink-0 text-[18px] font-black">{item.count}</span>
    <span aria-hidden="true" className="shrink-0"><AdminGlyph name="chevron" size={15}/></span>
   </button></li>)}
  </ul>}
 </section>
}

import { useMemo,useState,type ReactNode } from 'react'
import type { AdminUser } from '../adminDashboardService'
import { useWideAdmin } from '../adminLayout'
import { AdminGlyph } from './AdminVisuals'

type SortKey='recent'|'active'|'pets'|'email'
const date=(raw:string,lang:'es'|'en')=>new Date(raw).toLocaleDateString(lang==='es'?'es-US':'en-US',{year:'numeric',month:'short',day:'numeric'})

// Accounts of the loaded page: search and order on the phone as compact rows
// that open their details, and as a sortable table on a desktop. The search
// only covers the page already loaded (the server pages 30 at a time).
export function AdminAccountBrowser({lang,users,methodOf,details}:{lang:'es'|'en';users:AdminUser[];methodOf:(user:AdminUser)=>string;details:(user:AdminUser)=>ReactNode}){
 const l=(es:string,en:string)=>lang==='es'?es:en
 const wide=useWideAdmin()
 const [query,setQuery]=useState('')
 const [sort,setSort]=useState<SortKey>('recent')
 const [open,setOpen]=useState<string|null>(null)
 const rows=useMemo(()=>{
  const needle=query.trim().toLocaleLowerCase()
  const found=needle?users.filter(u=>(u.email??'').toLocaleLowerCase().includes(needle)||u.pets.some(p=>p.name.toLocaleLowerCase().includes(needle))):users
  const order:Record<SortKey,(a:AdminUser,b:AdminUser)=>number>={
   recent:(a,b)=>b.created_at.localeCompare(a.created_at),
   active:(a,b)=>b.active_days_30-a.active_days_30,
   pets:(a,b)=>b.pets.length-a.pets.length,
   email:(a,b)=>(a.email??'~').localeCompare(b.email??'~'),
  }
  return [...found].sort(order[sort])
 },[users,query,sort])
 const days=(u:AdminUser)=>u.active_days_30+' '+(u.active_days_30===1?l('día activo','active day'):l('días activos','active days'))
 const toggle=(id:string)=>setOpen(current=>current===id?null:id)
 const sortLabels:[SortKey,string][]=[['recent',l('Más recientes','Newest')],['active',l('Más activas','Most active')],['pets',l('Con más mascotas','Most pets')],['email',l('Correo A–Z','Email A–Z')]]
 return <div className="pazo-admin-accounts space-y-3">
  <div className="flex flex-wrap items-center gap-2">
   <label className="min-w-0 flex-1 basis-56">
    <span className="sr-only">{l('Buscar por correo o mascota','Search by email or pet')}</span>
    <input type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder={l('Buscar por correo o mascota','Search by email or pet')}
     className="min-h-11 w-full rounded-[14px] bg-[#F1F4EA] px-4 text-[13px] font-semibold text-[#204E4A] placeholder:text-[#6B827C] focus-visible:bg-[#FBFCD9]"/>
   </label>
   {!wide&&<label className="shrink-0">
    <span className="sr-only">{l('Ordenar cuentas','Sort accounts')}</span>
    <select value={sort} onChange={e=>setSort(e.target.value as SortKey)} className="min-h-11 rounded-[14px] bg-[#F1F4EA] px-3 text-[12px] font-bold text-[#204E4A] focus-visible:bg-[#E1E53F]">
     {sortLabels.map(([key,label])=><option key={key} value={key}>{label}</option>)}
    </select>
   </label>}
  </div>
  <p className="text-[11px] font-semibold text-[#5C7470]">{query?l(`${rows.length} de ${users.length} en esta página`,`${rows.length} of ${users.length} on this page`):l('La búsqueda cubre la página cargada.','Search covers the loaded page.')}</p>
  {rows.length===0&&<p className="ac-empty">{l('Ninguna cuenta coincide.','No account matches.')}</p>}
  {wide?<table className="w-full table-fixed border-separate border-spacing-y-1 text-left text-[13px]">
   <thead><tr className="text-[11px] text-[#536E64]">
    {([['email',l('Cuenta','Account'),'w-[38%]'],['recent',l('Alta','Joined'),''],['active',l('Días activos (30)','Active days (30)'),''],['pets',l('Mascotas','Pets'),''],[null,l('Registro','Sign-up'),'']] as [SortKey|null,string,string][]).map(([key,label,width])=>
     <th key={label} scope="col" className={'px-3 pb-1 font-bold '+width} aria-sort={key&&sort===key?(key==='email'?'ascending':'descending'):undefined}>
      {key?<button type="button" onClick={()=>setSort(key)} className={'rounded-full px-2 py-1 hover:bg-[#EDF3E8] focus-visible:bg-[#E1E53F] '+(sort===key?'bg-[#E9EFDF] text-[#204E4A]':'')}>{label}{sort===key?(key==='email'?' ↑':' ↓'):''}</button>:<span className="px-2">{label}</span>}
     </th>)}
   </tr></thead>
   <tbody>{rows.map(u=>[
    <tr key={u.user_id} className="bg-[#F6F8F2]">
     <td className="rounded-l-[12px] px-3 py-2"><button type="button" aria-expanded={open===u.user_id} onClick={()=>toggle(u.user_id)} className="flex w-full min-w-0 items-center gap-2 rounded-lg text-left font-extrabold text-[#253E35] hover:underline focus-visible:bg-[#E1E53F]">
      <span className="shrink-0" aria-hidden="true"><AdminGlyph name="chevron" size={14}/></span><span className="truncate">{u.email||l('Sin correo visible','No visible email')}</span></button></td>
     <td className="px-3 py-2">{date(u.created_at,lang)}</td>
     <td className="px-3 py-2">{u.active_days_30}</td>
     <td className="px-3 py-2">{u.pets.length}</td>
     <td className="rounded-r-[12px] px-3 py-2">{methodOf(u)}</td>
    </tr>,
    open===u.user_id&&<tr key={u.user_id+'-details'}><td colSpan={5} className="px-1 pb-2"><div className="space-y-3 rounded-[14px] bg-[#F6F8F2] p-3">{details(u)}</div></td></tr>,
   ])}</tbody>
  </table>:<ul className="space-y-2">{rows.map(u=><li key={u.user_id} className="rounded-[16px] bg-[#F6F8F2]">
   <button type="button" aria-expanded={open===u.user_id} onClick={()=>toggle(u.user_id)} className="flex min-h-[60px] w-full items-center gap-2.5 rounded-[16px] px-3 py-2 text-left focus-visible:bg-[#E1E53F]">
    <span className="ac-avatar shrink-0" aria-hidden="true">{(u.email||'?').slice(0,1).toUpperCase()}</span>
    <span className="min-w-0 flex-1">
     <span className="block truncate text-[13px] font-extrabold text-[#253E35]">{u.email||l('Sin correo visible','No visible email')}</span>
     <small className="block truncate text-[11px] text-[#536E64]">{date(u.created_at,lang)} · {days(u)} · {u.pets.length} {u.pets.length===1?l('mascota','pet'):l('mascotas','pets')}</small>
    </span>
    <span className={'shrink-0 transition-transform '+(open===u.user_id?'rotate-90':'')} aria-hidden="true"><AdminGlyph name="chevron" size={15}/></span>
   </button>
   {open===u.user_id&&<div className="space-y-3 px-3 pb-3">{details(u)}</div>}
  </li>)}</ul>}
 </div>
}

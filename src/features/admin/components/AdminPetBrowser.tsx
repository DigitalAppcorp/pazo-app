import { useMemo,useState,type ReactNode } from 'react'
import type { AdminUser } from '../adminDashboardService'
import { useWideAdmin } from '../adminLayout'
import { sharedPetUrl } from '../../profile/sharedPetRoute'
import { AdminGlyph } from './AdminVisuals'

type SortKey='name'|'species'|'owner'
type Row={owner:string|null;id:string;name:string;species:string}

// Pets of the loaded account page: search and order; compact rows on the
// phone, a sortable table on a desktop. Each opens the public profile.
export function AdminPetBrowser({lang,users}:{lang:'es'|'en';users:AdminUser[]}){
 const l=(es:string,en:string)=>lang==='es'?es:en
 const wide=useWideAdmin()
 const [query,setQuery]=useState('')
 const [sort,setSort]=useState<SortKey>('name')
 const all=useMemo<Row[]>(()=>users.flatMap(u=>u.pets.map(p=>({owner:u.email,id:p.id,name:p.name,species:p.species}))),[users])
 const rows=useMemo(()=>{
  const needle=query.trim().toLocaleLowerCase()
  const found=needle?all.filter(p=>[p.name,p.species,p.owner??''].some(v=>v.toLocaleLowerCase().includes(needle))):all
  return [...found].sort((a,b)=>(a[sort]??'~').localeCompare(b[sort]??'~'))
 },[all,query,sort])
 const link=(p:Row,children:ReactNode,className:string)=><a href={sharedPetUrl(window.location.origin,p.id)} target="_blank" rel="noopener noreferrer"
  aria-label={l(`Ver perfil público de ${p.name} en otra pestaña`,`View ${p.name}'s public profile in another tab`)} className={className}>{children}</a>
 const sortLabels:[SortKey,string][]=[['name',l('Nombre','Name')],['species',l('Especie','Species')],['owner',l('Correo de la cuenta','Account email')]]
 return <div className="pazo-admin-pets space-y-3">
  <div className="flex flex-wrap items-center gap-2">
   <label className="min-w-0 flex-1 basis-56">
    <span className="sr-only">{l('Buscar mascota, especie o correo','Search pet, species or email')}</span>
    <input type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder={l('Buscar mascota, especie o correo','Search pet, species or email')}
     className="min-h-11 w-full rounded-[14px] bg-[#F1F4EA] px-4 text-[13px] font-semibold text-[#204E4A] placeholder:text-[#6B827C] focus-visible:bg-[#FBFCD9]"/>
   </label>
   {!wide&&<label className="shrink-0">
    <span className="sr-only">{l('Ordenar mascotas','Sort pets')}</span>
    <select value={sort} onChange={e=>setSort(e.target.value as SortKey)} className="min-h-11 rounded-[14px] bg-[#F1F4EA] px-3 text-[12px] font-bold text-[#204E4A] focus-visible:bg-[#E1E53F]">
     {sortLabels.map(([key,label])=><option key={key} value={key}>{label}</option>)}
    </select>
   </label>}
  </div>
  {all.length>0&&rows.length===0&&<p className="ac-empty">{l('Ninguna mascota coincide.','No pet matches.')}</p>}
  {wide?rows.length>0&&<table className="w-full table-fixed border-separate border-spacing-y-1 text-left text-[13px]">
   <thead><tr className="text-[11px] text-[#536E64]">{sortLabels.map(([key,label])=><th key={key} scope="col" className="px-3 pb-1 font-bold" aria-sort={sort===key?'ascending':undefined}>
    <button type="button" onClick={()=>setSort(key)} className={'rounded-full px-2 py-1 hover:bg-[#EDF3E8] focus-visible:bg-[#E1E53F] '+(sort===key?'bg-[#E9EFDF] text-[#204E4A]':'')}>{label}{sort===key?' ↑':''}</button>
   </th>)}<th scope="col" className="w-36 px-3 pb-1 font-bold">{l('Perfil','Profile')}</th></tr></thead>
   <tbody>{rows.map(p=><tr key={p.id} className="bg-[#F6F8F2]">
    <td className="rounded-l-[12px] px-3 py-2 font-extrabold text-[#253E35]"><span className="block truncate">{p.name}</span></td>
    <td className="px-3 py-2">{p.species}</td>
    <td className="px-3 py-2"><span className="block truncate">{p.owner||l('Sin correo','No email')}</span></td>
    <td className="rounded-r-[12px] px-3 py-2">{link(p,<>{l('Ver perfil','View profile')}<AdminGlyph name="chevron" size={14}/></>,'inline-flex min-h-9 items-center gap-1 rounded-full px-3 font-bold text-[#204E4A] hover:bg-[#EDF3E8] focus-visible:bg-[#E1E53F]')}</td>
   </tr>)}</tbody>
  </table>:<ul className="ac-rows">{rows.map(p=><li key={p.id}>
   {link(p,<>
    <span className="ac-avatar" aria-hidden="true"><AdminGlyph name="paw" size={19}/></span>
    <div className="ac-row-main"><p>{p.name}</p><small className="truncate">{p.species} · {p.owner||l('Sin correo','No email')}</small></div>
    <span aria-hidden="true" className="ml-auto shrink-0"><AdminGlyph name="chevron" size={16}/></span>
   </>,'flex min-h-11 items-center gap-3 rounded-xl px-2 py-2 text-[#204E4A] outline-none hover:bg-[#EDF3E8] focus-visible:bg-[#E1E53F]')}
  </li>)}</ul>}
 </div>
}

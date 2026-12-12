// Direct, bookmarkable entry to the admin panel (PO OK 12-dic-2026).
// `#/admin/panel` opens the last section used; `#/admin/panel/<section>` opens
// that one. `#/admin/vigilante` stays the Vigilante notice link.
export const ADMIN_PANEL_HASH='#/admin/panel'
const LAST_SECTION_KEY='pazo_admin_last_section_v1'

export const ADMIN_SECTIONS=['summary','users','pets','finance','activity','marketing','behavior','content','ideas','places','infra','reports','paypal','support','gifts','maintenance','vigilante'] as const
export type AdminSection=typeof ADMIN_SECTIONS[number]

const isSection=(value:string):value is AdminSection=>(ADMIN_SECTIONS as readonly string[]).includes(value)

/** null when the hash is not the panel route; '' for the bare route. */
export function adminPanelHashSection(hash:string):AdminSection|''|null{
 const clean=hash.split('?')[0].replace(/\/+$/,'')
 if(clean===ADMIN_PANEL_HASH)return ''
 if(!clean.startsWith(ADMIN_PANEL_HASH+'/'))return null
 const value=clean.slice(ADMIN_PANEL_HASH.length+1)
 return isSection(value)&&value!=='reports'?value:''
}

export function lastAdminSection():AdminSection{
 try{
  const saved=localStorage.getItem(LAST_SECTION_KEY)??''
  return isSection(saved)&&saved!=='reports'?saved:'summary'
 }catch{return 'summary'}
}

/** Keeps the address bookmarkable and remembers the section for next time. */
export function rememberAdminSection(section:string){
 if(!isSection(section)||section==='reports'||typeof window==='undefined')return
 try{localStorage.setItem(LAST_SECTION_KEY,section)}catch{/* private mode */}
 const next=ADMIN_PANEL_HASH+'/'+section
 if(window.location.hash!==next)history.replaceState(history.state,'',window.location.pathname+window.location.search+next)
}

export function openAdminPanel(){
 if(typeof window!=='undefined')window.location.hash=ADMIN_PANEL_HASH
}

export function leaveAdminPanelRoute(){
 if(typeof window==='undefined'||adminPanelHashSection(window.location.hash)===null)return
 history.replaceState(history.state,'',window.location.pathname+window.location.search)
}

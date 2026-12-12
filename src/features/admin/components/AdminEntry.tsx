import { useEffect,useState,type ReactNode } from 'react'
import { checkAdmin } from '../adminDashboardService'
import { isModerator } from '../../moderation/reportingService'
import { ModeratorQueue } from '../../moderation/ModeratorQueue'
import { AdminDashboard } from './AdminDashboard'
import { adminPanelHashSection,lastAdminSection,leaveAdminPanelRoute,openAdminPanel,type AdminSection } from '../adminRoute'

// One owner for the admin panel, mounted once in the app shell, so the panel
// opens from the header, from a saved link or from «Mi mascota» alike.
export function AdminEntry({enabled,lang,children}:{enabled:boolean;lang:'es'|'en';children:(open:(()=>void)|null)=>ReactNode}){
 const [admin,setAdmin]=useState(false)
 const [moderator,setModerator]=useState(false)
 const [section,setSection]=useState<AdminSection|null>(null)
 const [reports,setReports]=useState(false)
 // Results of a previous account never outlive its sign-out.
 const isAdmin=enabled&&admin,canModerate=enabled&&moderator
 useEffect(()=>{
  let live=true
  if(!enabled)return
  void checkAdmin().then(value=>{if(live)setAdmin(value)}).catch(()=>{if(live)setAdmin(false)})
  void isModerator().then(value=>{if(live)setModerator(value)}).catch(()=>{if(live)setModerator(false)})
  return ()=>{live=false}
 },[enabled])
 useEffect(()=>{
  if(!isAdmin)return
  const sync=()=>{
   const wanted=adminPanelHashSection(window.location.hash)
   if(wanted!==null)setSection(wanted||lastAdminSection())
  }
  sync()
  window.addEventListener('hashchange',sync)
  return ()=>window.removeEventListener('hashchange',sync)
 },[isAdmin])
 const close=()=>{leaveAdminPanelRoute();setSection(null)}
 return <>
  {children(isAdmin?openAdminPanel:null)}
  {isAdmin&&section&&<AdminDashboard lang={lang} initialSection={section} onClose={close}
    onOpenReports={canModerate?()=>{close();setReports(true)}:undefined}/>}
  {canModerate&&reports&&<ModeratorQueue lang={lang} onClose={()=>setReports(false)}/>}
 </>
}

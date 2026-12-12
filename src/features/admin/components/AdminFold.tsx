import type { ReactNode } from 'react'
import { useWideAdmin } from '../adminLayout'
import { AdminGlyph,type AdminGlyphName } from './AdminVisuals'

// On a phone a long block starts closed behind one tappable row; on a
// desktop it is shown as before.
export function AdminFold({title,icon,hint,children}:{title:string;icon:AdminGlyphName;hint?:string;children:ReactNode}){
 const wide=useWideAdmin()
 if(wide)return <>{children}</>
 return <details className="pazo-admin-fold group rounded-[20px] bg-white shadow-[0_4px_15px_rgba(32,78,74,0.045)]">
  <summary className="flex min-h-[56px] cursor-pointer list-none items-center gap-3 rounded-[20px] px-4 text-[14px] font-extrabold text-[#204E4A] outline-none focus-visible:bg-[#E1E53F] [&::-webkit-details-marker]:hidden">
   <span className="ac-avatar shrink-0" aria-hidden="true"><AdminGlyph name={icon} size={18}/></span>
   <span className="min-w-0 flex-1"><span className="block truncate">{title}</span>{hint&&<small className="block truncate text-[11px] font-semibold text-[#5C7470]">{hint}</small>}</span>
   <span className="shrink-0 transition-transform group-open:rotate-90" aria-hidden="true"><AdminGlyph name="chevron" size={16}/></span>
  </summary>
  <div className="space-y-4 px-2 pb-2">{children}</div>
 </details>
}

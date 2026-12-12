import { useEffect,useState } from 'react'

// Phone vs desktop split used by the admin panel (Tailwind `lg`).
const WIDE='(min-width: 1024px)'
export function useWideAdmin(){
 const [wide,setWide]=useState(()=>typeof window!=='undefined'&&window.matchMedia?.(WIDE).matches===true)
 useEffect(()=>{
  const query=window.matchMedia?.(WIDE)
  if(!query)return
  const sync=()=>setWide(query.matches)
  query.addEventListener('change',sync)
  return ()=>query.removeEventListener('change',sync)
 },[])
 return wide
}

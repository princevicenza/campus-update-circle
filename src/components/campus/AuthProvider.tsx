import { createContext,useContext,useEffect,useState,type ReactNode } from 'react';
import type { User } from '@supabase/supabase-js';
import { useRouter } from '@tanstack/react-router';
import { useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
const AuthContext=createContext<{user:User|null;ready:boolean}>({user:null,ready:false});
export const useStudent=()=>useContext(AuthContext);
export function AuthProvider({children}:{children:ReactNode}) {
 const [user,setUser]=useState<User|null>(null);const [ready,setReady]=useState(false);const router=useRouter();const qc=useQueryClient();
 useEffect(()=>{let active=true;void supabase.auth.getUser().then(({data})=>{if(active){setUser(data.user);setReady(true);}});
 const {data:{subscription}}=supabase.auth.onAuthStateChange((event,session)=>{if(!['SIGNED_IN','SIGNED_OUT','USER_UPDATED'].includes(event))return;setUser(session?.user??null);setReady(true);void router.invalidate();if(event!=='SIGNED_OUT')void qc.invalidateQueries();});
 return()=>{active=false;subscription.unsubscribe();};},[router,qc]);
 return <AuthContext.Provider value={{user,ready}}>{children}</AuthContext.Provider>;
}

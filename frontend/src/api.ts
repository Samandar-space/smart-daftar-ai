const API = import.meta.env.VITE_API_URL || '/api';

export async function api(path:string, options:RequestInit={}){
 const token=localStorage.getItem('smart_token');
 let res: Response;
 try {
  res=await fetch(API+path,{...options,headers:{'Content-Type':'application/json',...(token?{Authorization:`Bearer ${token}`}:{}),...options.headers}});
 } catch {
  throw new Error('Serverga ulanib bo‘lmadi. API server ishlayotganini tekshiring.');
 }
 if(!res.ok){const body=await res.json().catch(()=>({message:'Xato yuz berdi'}));throw new Error(body.message||'Xato yuz berdi')}
 return res.status===204?null:res.json();
}
export const uzMoney=(n:number)=>new Intl.NumberFormat('uz-UZ').format(Math.round(n))+' UZS';

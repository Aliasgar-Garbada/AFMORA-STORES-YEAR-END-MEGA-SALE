import { supabase } from './supabase.js';
export async function createSpin(name,mobile,amount){if(!supabase)throw Error('Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env.local.');const {data,error}=await supabase.rpc('create_spin',{p_name:name,p_mobile:mobile,p_sale_amount:amount});if(error)throw Error(error.message);return data}
export async function getSnapshot(password){if(!supabase)return {counter:0,records:[]};const {data,error}=await supabase.rpc('get_admin_customers',{p_password:password});if(error)throw Error(error.message);return {counter:data.counter,records:data.records||[]}}
export async function deleteAllCustomerData(password){if(!supabase)throw Error('Supabase is not configured.');const {data,error}=await supabase.rpc('delete_all_customer_data',{p_password:password});if(error)throw Error(error.message);return data}
export function adminLogin(u,p){return u==='admin'&&p==='admin2026'}

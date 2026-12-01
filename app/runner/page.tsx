'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { supabase } from '../../lib/supabase';

type FoodLinkOrder = {
  id: string; customer_id: string; customer_name: string; order_type: string;
  restaurant_name: string; pickup_location: string; delivery_address: string;
  items: { name: string; quantity: number; price: number }[];
  food_subtotal: number; delivery_fee: number; delivery_total: number;
  status: string; runner_id: string | null; runner_name: string | null;
  created_at: string;
};
const money = (n: number) => `₦${Number(n || 0).toLocaleString('en-NG')}`;
const nextStatus: Record<string, { next: string; label: string }> = {
  accepted: { next: 'going_to_pickup', label: 'Heading to pickup' },
  going_to_pickup: { next: 'picked_up', label: 'Food collected' },
  picked_up: { next: 'on_the_way', label: 'On the way to customer' },
  on_the_way: { next: 'arrived', label: 'Arrived at customer' },
  arrived: { next: 'delivered', label: 'Mark delivered' },
};
const statusText: Record<string,string> = {
  accepted:'Order accepted', going_to_pickup:'Heading to pickup',
  picked_up:'Food collected', on_the_way:'On the way to customer',
  arrived:'Arrived at customer', delivered:'Delivered',
};

export default function RunnerDashboard() {
  const [user,setUser]=useState<User|null>(null);
  const [runnerName,setRunnerName]=useState('FoodLink Runner');
  const [isRunner,setIsRunner]=useState(false);
  const [registering,setRegistering]=useState(false);
  const [orders,setOrders]=useState<FoodLinkOrder[]>([]);
  const [loading,setLoading]=useState(true);
  const [busyId,setBusyId]=useState('');
  const [message,setMessage]=useState('');
  const [tab,setTab]=useState<'available'|'active'|'completed'>('available');

  const loadOrders=useCallback(async()=>{
    const {data,error}=await supabase.from('foodlink_orders').select('*').order('created_at',{ascending:false});
    if(error) setMessage(`Order load error: ${error.message}`);
    else setOrders((data||[]) as FoodLinkOrder[]);
    setLoading(false);
  },[]);

  useEffect(()=>{
    let active=true;
    async function init(){
      const {data}=await supabase.auth.getUser();
      if(!active)return;
      if(!data.user){setLoading(false);setMessage('Sign in first, then open the runner dashboard.');return;}
      setUser(data.user);
      const name=data.user.user_metadata?.full_name||data.user.email?.split('@')[0]||'FoodLink Runner';
      setRunnerName(name);
      const {data:runnerProfile}=await supabase.from('foodlink_runners').select('user_id').eq('user_id',data.user.id).maybeSingle();
      const registered=!!runnerProfile;
      setIsRunner(registered);
      if (!registered) { setLoading(false); return; }
      await loadOrders();
      const channel=supabase.channel(`runner-orders-live-${data.user.id}`)
        .on('postgres_changes',{event:'*',schema:'public',table:'foodlink_orders'},()=>void loadOrders())
        .subscribe();
      return ()=>{void supabase.removeChannel(channel);};
    }
    let cleanup:(()=>void)|undefined;
    void init().then(result=>{cleanup=result;});
    return ()=>{active=false;cleanup?.();};
  },[loadOrders]);

  const available=orders.filter(o=>o.status==='placed'&&!o.runner_id);
  const activeOrders=orders.filter(o=>o.runner_id===user?.id&&o.status!=='delivered'&&o.status!=='cancelled');
  const completed=orders.filter(o=>o.runner_id===user?.id&&o.status==='delivered');
  const shown=tab==='available'?available:tab==='active'?activeOrders:completed;

  async function registerAsRunner(){
    if(!user)return;
    setRegistering(true);setMessage('');
    const {error}=await supabase.from('foodlink_runners').insert({user_id:user.id,display_name:runnerName,is_active:true});
    setRegistering(false);
    if(error){setMessage(`Runner registration failed: ${error.message}`);return;}
    window.location.reload();
  }

  async function acceptOrder(order:FoodLinkOrder){
    if(!user)return;
    setBusyId(order.id);setMessage('');
    const {data,error}=await supabase.from('foodlink_orders')
      .update({runner_id:user.id,runner_name:runnerName,status:'accepted',updated_at:new Date().toISOString()})
      .eq('id',order.id).eq('status','placed').is('runner_id',null).select('id').maybeSingle();
    setBusyId('');
    if(error){setMessage(`Could not accept order: ${error.message}`);return;}
    if(!data){setMessage('Another runner accepted this order. Refreshing requests.');await loadOrders();return;}
    setMessage(`You accepted order #${order.id.slice(0,8)}.`);
    setTab('active');await loadOrders();
  }

  async function updateStatus(order:FoodLinkOrder,status:string){
    if(!user)return;
    setBusyId(order.id);setMessage('');
    const {error}=await supabase.from('foodlink_orders')
      .update({status,updated_at:new Date().toISOString()})
      .eq('id',order.id).eq('runner_id',user.id);
    setBusyId('');
    if(error){setMessage(`Status update failed: ${error.message}`);return;}
    setMessage(`Order status updated: ${statusText[status]||status}.`);
    await loadOrders();
  }

  return <main className="runner-page">
    <header className="runner-nav"><Link href="/app" className="runner-brand">food<span>link</span><small>RUNNER PORTAL</small></Link><div><Link href="/app">Customer site</Link><Link href="/orders">My orders</Link></div></header>
    <section className="runner-wrap">
      <div className="runner-hello"><div><p className="runner-eyebrow">FOODLINK DELIVERY NETWORK</p><h1>Runner <em>dashboard.</em></h1><p>Accept food-fetching requests and update customers as you deliver.</p></div><div className="runner-avatar">🏍️</div></div>
      {!user&&!loading&&<div className="runner-message">{message} <Link href="/runner/login">Runner sign in ↗</Link></div>}
      {user&&<div className="runner-user">Signed in as <b>{runnerName}</b> <span>· {isRunner?'Runner account':'Customer account'}</span></div>}
      {message&&user&&<div className="runner-message">{message}</div>}
      {user&&!isRunner&&<div className="runner-register"><div><h2>Become a FoodLink runner</h2><p>Register this account as a runner to receive food-fetching requests and update deliveries.</p></div><button disabled={registering} onClick={()=>void registerAsRunner()}>{registering?'Registering…':'Register as runner ↗'}</button></div>}
      {isRunner&&<div className="runner-tabs">
        <button className={tab==='available'?'active':''} onClick={()=>setTab('available')}>Available <b>{available.length}</b></button>
        <button className={tab==='active'?'active':''} onClick={()=>setTab('active')}>My deliveries <b>{activeOrders.length}</b></button>
        <button className={tab==='completed'?'active':''} onClick={()=>setTab('completed')}>Completed <b>{completed.length}</b></button>
      </div>}
      {isRunner&&(loading?<p>Loading requests…</p>:shown.length===0?<div className="runner-empty"><span>📦</span><h2>{tab==='available'?'No requests right now':'Nothing here yet'}</h2><p>{tab==='available'?'New customer orders will appear here automatically.':'Orders you accept will show in this section.'}</p><button onClick={()=>void loadOrders()}>Refresh requests</button></div>:<div className="runner-orders">
        {shown.map(order=><article className="runner-order-card" key={order.id}>
          <div className="runner-order-head"><div><span className="runner-order-type">{order.order_type==='group'?'GROUP REQUEST':'INDIVIDUAL REQUEST'} · #{order.id.slice(0,8)}</span><h2>{order.restaurant_name}</h2><p>Customer: {order.customer_name}</p></div><strong>{money(order.delivery_fee)}<small>delivery fee</small></strong></div>
          <div className="runner-order-route"><div><span>1</span><section><b>Pickup</b><p>{order.pickup_location}</p></section></div><div><span>2</span><section><b>Deliver to</b><p>{order.delivery_address}</p></section></div></div>
          <div className="runner-order-items"><b>Food to fetch</b>{(order.items||[]).map((item,i)=><p key={i}>{item.quantity}× {item.name} <span>{money(item.price*item.quantity)}</span></p>)}<div className="runner-food-total">Food estimate <b>{money(order.food_subtotal)}</b></div></div>
          {tab==='available'?<button className="runner-primary" disabled={busyId===order.id||!user} onClick={()=>void acceptOrder(order)}>{busyId===order.id?'Accepting…':'Accept delivery request ↗'}</button>:<div className="runner-active-footer"><span className="runner-status">{statusText[order.status]||order.status}</span>{nextStatus[order.status]&&<button className="runner-primary" disabled={busyId===order.id} onClick={()=>void updateStatus(order,nextStatus[order.status].next)}>{busyId===order.id?'Updating…':nextStatus[order.status].label+' →'}</button>}</div>}
        </article>)}
      </div>)}
      <p className="runner-disclaimer">Prototype: status updates are shared with the customer. This version does not use live GPS navigation or process payments.</p>
    </section>
    <style jsx global>{`
      .runner-page{min-height:100vh;background:#f7f3eb;color:#20201e;padding:0 5%;font-family:'DM Sans',sans-serif}
      .runner-nav{height:76px;border-bottom:1px solid #e5ddd4;display:flex;align-items:center;justify-content:space-between}.runner-brand{font:800 22px Manrope;color:#20201e;text-decoration:none}.runner-brand>span{color:#f07836}.runner-brand small{display:block;font:800 8px 'DM Sans';letter-spacing:1.5px;color:#858980;margin-top:3px}.runner-nav>div{display:flex;gap:20px}.runner-nav>div a{font-size:12px;color:#555;text-decoration:none;font-weight:700}
      .runner-wrap{max-width:1050px;margin:45px auto}.runner-hello{display:flex;align-items:center;justify-content:space-between;gap:20px}.runner-eyebrow{font-size:10px;font-weight:800;letter-spacing:1.5px;color:#f07836}.runner-hello h1{font:800 clamp(38px,5vw,58px)/1.05 Manrope;letter-spacing:-2px;margin:13px 0}.runner-hello h1 em{font-style:normal;color:#f07836}.runner-hello p:last-child{font-size:14px;color:#777;line-height:1.5}.runner-avatar{width:90px;height:90px;border-radius:25px;background:#ffe2cf;display:grid;place-items:center;font-size:42px}
      .runner-user{font-size:12px;color:#777;margin:20px 0}.runner-user b{color:#20201e}.runner-user span{color:#f07836}
      .runner-register{display:flex;align-items:center;justify-content:space-between;gap:20px;background:white;border:1px solid #e9e3da;border-radius:16px;padding:22px;margin:22px 0}
      .runner-register h2{font:800 20px Manrope;margin:0 0 8px}.runner-register p{font-size:12px;color:#777;line-height:1.5;margin:0}
      .runner-register button{border:0;background:#2f6848;color:white;padding:13px 17px;border-radius:9px;font-size:11px;font-weight:800;white-space:nowrap}
      .runner-register button:disabled{opacity:.6}
      .runner-message{background:#fff0e7;color:#8d4b2d;padding:12px 15px;border-radius:10px;font-size:12px;margin:15px 0}.runner-message a{color:#8d4b2d;font-weight:800}
      .runner-tabs{display:flex;gap:8px;border-bottom:1px solid #e4ded5;margin:28px 0 20px}.runner-tabs button{border:0;background:transparent;padding:14px 16px;color:#777;font-size:12px;font-weight:800;border-bottom:3px solid transparent}.runner-tabs button.active{color:#2f6848;border-bottom-color:#f07836}.runner-tabs b{background:#e9e9e2;border-radius:20px;padding:3px 7px;margin-left:6px;font-size:10px}
      .runner-orders{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:17px}.runner-order-card{background:white;border:1px solid #e9e3da;border-radius:17px;padding:22px}.runner-order-head{display:flex;justify-content:space-between;gap:10px}.runner-order-type{font-size:9px;font-weight:800;letter-spacing:1px;color:#f07836}.runner-order-head h2{font:800 21px Manrope;margin:8px 0}.runner-order-head p{font-size:11px;color:#777;margin:0}.runner-order-head>strong{font:800 18px Manrope;color:#2f6848;white-space:nowrap}.runner-order-head>strong small{display:block;font:500 9px 'DM Sans';color:#888;text-align:right;margin-top:3px}
      .runner-order-route{margin:18px 0;padding:15px;background:#f7f5ef;border-radius:11px;display:grid;gap:14px}.runner-order-route>div{display:flex;align-items:flex-start;gap:10px}.runner-order-route>div>span{width:22px;height:22px;border-radius:50%;background:#d5f178;color:#2f6848;font-size:10px;font-weight:800;display:grid;place-items:center;flex-shrink:0}.runner-order-route b{font-size:11px}.runner-order-route p{font-size:11px;color:#777;margin:4px 0 0;line-height:1.4}
      .runner-order-items{font-size:11px;color:#555}.runner-order-items> b{display:block;color:#20201e;margin-bottom:10px}.runner-order-items p{display:flex;justify-content:space-between;gap:10px;margin:7px 0}.runner-order-items p span{white-space:nowrap}.runner-food-total{border-top:1px solid #eee;padding-top:10px;margin-top:10px;display:flex;justify-content:space-between;color:#777}.runner-food-total b{color:#20201e}
      .runner-primary{border:0;background:#2f6848;color:white;padding:13px 16px;border-radius:9px;font-size:11px;font-weight:800;width:100%;margin-top:18px}.runner-primary:disabled{opacity:.6}.runner-active-footer{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:16px}.runner-active-footer .runner-primary{width:auto;margin:0}.runner-status{font-size:11px;font-weight:800;color:#2f6848}
      .runner-empty{text-align:center;padding:55px 20px;background:white;border:1px solid #e9e3da;border-radius:17px}.runner-empty>span{font-size:36px}.runner-empty h2{font:800 22px Manrope}.runner-empty p{font-size:12px;color:#777}.runner-empty button{border:1px solid #dfe3d7;background:white;color:#2f6848;padding:10px 15px;border-radius:8px;font-weight:800;font-size:11px}.runner-disclaimer{font-size:10px;color:#888;margin:25px 0 45px;line-height:1.6}
      @media(max-width:750px){.runner-page{padding:0 18px}.runner-register{align-items:flex-start;flex-direction:column}.runner-orders{grid-template-columns:1fr}.runner-order-card{padding:17px}.runner-nav>div{gap:10px}.runner-nav>div a{font-size:10px}.runner-tabs{overflow:auto}.runner-tabs button{white-space:nowrap;padding:12px 10px}.runner-avatar{width:60px;height:60px;font-size:30px;border-radius:17px}}
    `}</style>
  </main>;
}

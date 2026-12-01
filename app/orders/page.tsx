'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { supabase } from '../../lib/supabase';

type FoodLinkOrder = {
  id: string;
  customer_id: string;
  customer_name: string;
  order_type: 'individual' | 'group';
  restaurant_name: string;
  pickup_location: string;
  delivery_address: string;
  items: { name: string; quantity: number; price: number }[];
  food_subtotal: number;
  delivery_fee: number;
  delivery_total: number;
  status: string;
  runner_name: string | null;
  created_at: string;
  updated_at: string;
};

const steps = [
  ['placed', 'Order placed'],
  ['accepted', 'Runner accepted'],
  ['going_to_pickup', 'Runner heading to pickup'],
  ['picked_up', 'Food collected'],
  ['on_the_way', 'On the way to you'],
  ['arrived', 'Runner has arrived'],
  ['delivered', 'Delivered'],
];

const money = (n: number) => `₦${Number(n || 0).toLocaleString('en-NG')}`;

export default function CustomerOrdersPage() {
  const [user, setUser] = useState<User | null>(null);
  const [orders, setOrders] = useState<FoodLinkOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');

  const loadOrders = useCallback(async (uid: string) => {
    const { data, error } = await supabase
      .from('foodlink_orders')
      .select('*')
      .eq('customer_id', uid)
      .order('created_at', { ascending: false });
    if (error) setMessage(error.message);
    else setOrders((data || []) as FoodLinkOrder[]);
    setLoading(false);
  }, []);

  useEffect(() => {
    let active = true;
    async function init() {
      const { data } = await supabase.auth.getUser();
      if (!active) return;
      if (!data.user) {
        setMessage('Please sign in to view your orders.');
        setLoading(false);
        return;
      }
      setUser(data.user);
      await loadOrders(data.user.id);
      const channel = supabase
        .channel(`customer-orders-${data.user.id}`)
        .on('postgres_changes', {
          event: '*', schema: 'public', table: 'foodlink_orders',
          filter: `customer_id=eq.${data.user.id}`,
        }, () => void loadOrders(data.user!.id))
        .subscribe();
      return () => { void supabase.removeChannel(channel); };
    }
    let cleanup: (() => void) | undefined;
    void init().then(result => { cleanup = result; });
    return () => { active = false; cleanup?.(); };
  }, [loadOrders]);

  return (
    <main className="tracking-page">
      <header className="tracking-nav">
        <Link href="/app" className="tracking-brand">food<span>link</span></Link>
        <nav><Link href="/app">Order food</Link><Link href="/runner">Runner portal</Link></nav>
      </header>
      <section className="tracking-wrap">
        <p className="tracking-eyebrow">YOUR FOODLINK ORDERS</p>
        <h1>Orders <em>in motion.</em></h1>
        <p className="tracking-intro">Follow your runner from order acceptance to delivery.</p>
        {message && <div className="tracking-message">{message}</div>}
        {!user && !loading && <Link className="tracking-action" href="/login">Sign in</Link>}
        {loading ? <p>Loading your orders…</p> : (
          <div className="tracking-list">
            {orders.length === 0 ? (
              <div className="tracking-empty"><h2>No orders yet</h2><p>Your placed orders will appear here.</p><Link href="/app">Browse food ↗</Link></div>
            ) : orders.map(order => {
              const activeIndex = Math.max(0, steps.findIndex(s => s[0] === order.status));
              return (
                <article className="tracking-card" key={order.id}>
                  <div className="tracking-card-top">
                    <div><span className="tracking-tag">{order.order_type === 'group' ? 'GROUP ORDER' : 'INDIVIDUAL ORDER'}</span><h2>{order.restaurant_name}</h2><p>Order #{order.id.slice(0, 8)}</p></div>
                    <strong>{money(order.delivery_total)}</strong>
                  </div>
                  <div className="tracking-details">
                    <p><b>Pickup:</b> {order.pickup_location}</p>
                    <p><b>Deliver to:</b> {order.delivery_address}</p>
                    <p><b>Runner:</b> {order.runner_name || 'Waiting for a runner to accept'}</p>
                    <p><b>Items:</b> {(order.items || []).map(i => `${i.quantity}× ${i.name}`).join(', ')}</p>
                  </div>
                  <div className="tracking-status"><span className="tracking-current">STATUS: {steps.find(s => s[0] === order.status)?.[1] || order.status.replace(/_/g, ' ')}</span>
                    <div className="tracking-progress"><span style={{ width: `${order.status === 'cancelled' ? 0 : (activeIndex/(steps.length-1))*100}%` }} /></div>
                    <div className="tracking-steps">
                      {steps.map((step, i) => <div className={`tracking-step ${i <= activeIndex ? 'done' : ''}`} key={step[0]}><i>{i < activeIndex ? '✓' : i+1}</i><span>{step[1]}</span></div>)}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
      <style jsx global>{`
        .tracking-page{min-height:100vh;background:#f7f3eb;color:#20201e;font-family:'DM Sans',sans-serif;padding:0 5%}
        .tracking-nav{height:76px;display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid #e5ddd4}
        .tracking-brand{font:800 23px Manrope,sans-serif;color:#20201e;text-decoration:none}.tracking-brand span{color:#f07836}
        .tracking-nav nav{display:flex;gap:22px}.tracking-nav nav a{font-size:13px;color:#555;text-decoration:none;font-weight:700}
        .tracking-wrap{max-width:900px;margin:48px auto}.tracking-eyebrow{color:#f07836;font-size:11px;font-weight:800;letter-spacing:1.6px}
        .tracking-wrap h1{font:800 clamp(38px,5vw,58px)/1.05 Manrope,sans-serif;letter-spacing:-2px;margin:12px 0}.tracking-wrap h1 em{font-style:normal;color:#f07836}
        .tracking-intro{color:#777;font-size:15px;margin-bottom:28px}.tracking-message{padding:12px;background:#fff0e7;border-radius:9px;color:#8d4b2d;margin-bottom:15px}
        .tracking-list{display:grid;gap:18px}.tracking-card,.tracking-empty{background:white;border:1px solid #e9e3da;border-radius:18px;padding:24px}
        .tracking-card-top{display:flex;justify-content:space-between;gap:16px}.tracking-tag{font-size:10px;letter-spacing:1px;color:#f07836;font-weight:800}
        .tracking-card h2{font:800 22px Manrope;margin:7px 0}.tracking-card-top p{font-size:11px;color:#888;margin:0}.tracking-card-top>strong{font:800 20px Manrope;color:#2f6848}
        .tracking-details{padding:17px 0;border-bottom:1px solid #eee;color:#666;font-size:12px;line-height:1.5}.tracking-details p{margin:5px 0}.tracking-details b{color:#20201e}
        .tracking-status{padding-top:18px}.tracking-current{font-size:11px;font-weight:800;color:#2f6848;letter-spacing:.7px}
        .tracking-progress{height:5px;background:#edf0e8;border-radius:8px;margin:12px 0 17px;overflow:hidden}.tracking-progress span{display:block;height:100%;background:#f07836;border-radius:8px;transition:width .3s}
        .tracking-steps{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:6px}.tracking-step{display:flex;flex-direction:column;align-items:center;text-align:center;gap:7px;color:#a1a39c;font-size:9px;line-height:1.3}
        .tracking-step i{width:24px;height:24px;border-radius:50%;display:grid;place-items:center;background:#f0f0eb;font-style:normal;font-weight:800}.tracking-step.done{color:#2f6848}.tracking-step.done i{background:#d5f178}
        .tracking-empty{text-align:center;padding:45px}.tracking-empty p{color:#777}.tracking-empty a,.tracking-action{display:inline-block;background:#2f6848;color:white;text-decoration:none;padding:12px 17px;border-radius:9px;font-size:12px;font-weight:800}
        @media(max-width:650px){.tracking-page{padding:0 18px}.tracking-nav nav{gap:10px}.tracking-nav nav a{font-size:10px}.tracking-card{padding:17px}.tracking-steps{gap:2px}.tracking-step{font-size:8px}.tracking-step i{width:20px;height:20px}.tracking-card-top{flex-direction:column}.tracking-card-top>strong{font-size:17px}}
      `}</style>
    </main>
  );
}

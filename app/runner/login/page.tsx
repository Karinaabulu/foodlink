'use client';

import Link from 'next/link';
import { useState } from 'react';
import { supabase } from '../../../lib/supabase';

export default function RunnerLoginPage() {
  const [isSignup, setIsSignup] = useState(true);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMessage('');
    setLoading(true);

    if (isSignup) {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            full_name: name.trim(),
            account_type: 'runner',
          },
        },
      });

      if (error) {
        setMessage(error.message);
      } else if (data.session) {
        window.location.href = '/runner';
      } else {
        setMessage('Account created. Check your email to verify it, then log in here.');
        setIsSignup(false);
      }
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) setMessage(error.message);
      else window.location.href = '/runner';
    }

    setLoading(false);
  }

  return (
    <main className="runner-auth-page">
      <header className="runner-auth-nav">
        <Link href="/" className="runner-auth-brand">food<span>link</span><small>RUNNER PORTAL</small></Link>
        <Link href="/login">Customer sign in ↗</Link>
      </header>

      <section className="runner-auth-card">
        <p className="runner-auth-eyebrow">FOODLINK DELIVERY NETWORK</p>
        <h1>{isSignup ? 'Join the runner network.' : 'Welcome back, runner.'}</h1>
        <p className="runner-auth-intro">
          {isSignup
            ? 'Create a runner account with your personal email. You do not need a school email to apply.'
            : 'Sign in with the email you used for your runner account.'}
        </p>

        <form onSubmit={handleSubmit}>
          {isSignup && (
            <label>
              Full name
              <input required autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Your full name" />
            </label>
          )}
          <label>
            Email address
            <input required type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Your personal email" />
          </label>
          <label>
            Password
            <input required type="password" minLength={6} autoComplete={isSignup ? 'new-password' : 'current-password'} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="At least 6 characters" />
          </label>
          <button type="submit" disabled={loading}>
            {loading ? 'Please wait…' : isSignup ? 'Create runner account ↗' : 'Sign in to runner portal ↗'}
          </button>
        </form>

        {message && <p className="runner-auth-message" role="status">{message}</p>}

        <p className="runner-auth-toggle">
          {isSignup ? 'Already have a runner account?' : 'New to the runner network?'}{' '}
          <button type="button" onClick={() => { setIsSignup(!isSignup); setMessage(''); }}>
            {isSignup ? 'Sign in' : 'Create account'}
          </button>
        </p>
        <p className="runner-auth-note">Creating an account is an application to join. Register as a runner from the dashboard to access delivery requests in this prototype.</p>
      </section>

      <style jsx global>{`
        .runner-auth-page{min-height:100vh;background:#f7f3eb;color:#20201e;padding:0 5%;font-family:'DM Sans',sans-serif}
        .runner-auth-nav{height:76px;border-bottom:1px solid #e5ddd4;display:flex;align-items:center;justify-content:space-between;gap:18px}
        .runner-auth-brand{font:800 22px Manrope;color:#20201e;text-decoration:none}.runner-auth-brand>span{color:#f07836}.runner-auth-brand small{display:block;font:800 8px 'DM Sans';letter-spacing:1.5px;color:#858980;margin-top:3px}
        .runner-auth-nav>a:last-child{font-size:12px;color:#555;text-decoration:none;font-weight:700}
        .runner-auth-card{width:100%;max-width:480px;margin:58px auto;background:#fff;border:1px solid #e9e3da;border-radius:20px;padding:clamp(24px,5vw,40px);box-shadow:0 18px 50px rgba(35,31,25,.05)}
        .runner-auth-eyebrow{font-size:10px;font-weight:800;letter-spacing:1.5px;color:#f07836;margin:0 0 14px}
        .runner-auth-card h1{font:800 clamp(30px,5vw,42px)/1.1 Manrope;letter-spacing:-1.5px;margin:0 0 12px}
        .runner-auth-intro{font-size:13px;line-height:1.6;color:#777;margin:0 0 25px}
        .runner-auth-card form{display:grid;gap:16px}.runner-auth-card label{display:grid;gap:8px;font-size:12px;font-weight:800;color:#333}
        .runner-auth-card input{width:100%;box-sizing:border-box;border:1px solid #e2ded6;background:#fbfaf7;border-radius:10px;padding:14px;font:500 14px 'DM Sans',sans-serif;color:#20201e;outline:none}
        .runner-auth-card input:focus{border-color:#f07836;box-shadow:0 0 0 3px rgba(240,120,54,.12)}
        .runner-auth-card form>button{border:0;border-radius:10px;background:#2f6848;color:#fff;padding:15px;font-size:12px;font-weight:800;margin-top:5px;cursor:pointer}
        .runner-auth-card form>button:disabled{opacity:.6;cursor:wait}
        .runner-auth-message{background:#fff0e7;color:#8d4b2d;padding:12px 14px;border-radius:10px;font-size:12px;line-height:1.5;margin:18px 0 0}
        .runner-auth-toggle{font-size:12px;color:#777;margin:22px 0 0}.runner-auth-toggle button{border:0;background:transparent;color:#2f6848;font:800 12px 'DM Sans',sans-serif;cursor:pointer;padding:0}
        .runner-auth-note{font-size:10px;line-height:1.6;color:#929087;margin:18px 0 0}
        @media(max-width:600px){.runner-auth-page{padding:0 18px}.runner-auth-card{margin:32px auto}.runner-auth-nav{height:68px}}
      `}</style>
    </main>
  );
}

'use client';

import { useState } from 'react';
import { supabase } from '../../lib/supabase';

export default function LoginPage() {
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
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            full_name: name,
          },
        },
      });

      if (error) {
        setMessage(error.message);
      } else {
        setMessage(
          'Account created! Check your email for a verification link.'
        );
      }
    } else {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) {
        setMessage(error.message);
      } else {
        window.location.href = '/';
      }
    }

    setLoading(false);
  }

  return (
    <main style={{
      minHeight: '100vh',
      display: 'grid',
      placeItems: 'center',
      padding: 24,
      background: '#101014',
      color: '#fff',
      fontFamily: 'Arial, sans-serif',
    }}>
      <section style={{
        width: '100%',
        maxWidth: 420,
        padding: 32,
        borderRadius: 20,
        background: '#1b1b22',
        border: '1px solid #33333d',
      }}>
        <h1 style={{ fontSize: 32, marginBottom: 8 }}>
          {isSignup ? 'Join FoodLink' : 'Welcome back'}
        </h1>

        <p style={{ color: '#b7b7c3', marginBottom: 24 }}>
          {isSignup
            ? 'Create your student account to order together.'
            : 'Log in to continue to your food orders.'}
        </p>

        <form onSubmit={handleSubmit}>
          {isSignup && (
            <label style={{ display: 'block', marginBottom: 16 }}>
              Full name
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your full name"
                style={inputStyle}
              />
            </label>
          )}

          <label style={{ display: 'block', marginBottom: 16 }}>
            Email
            <input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@pau.edu.ng"
              style={inputStyle}
            />
          </label>

          <label style={{ display: 'block', marginBottom: 20 }}>
            Password
            <input
              required
              type="password"
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 6 characters"
              style={inputStyle}
            />
          </label>

          <button
            type="submit"
            disabled={loading}
            style={{
              width: '100%',
              padding: 14,
              border: 0,
              borderRadius: 12,
              background: '#d7ff64',
              color: '#151515',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            {loading
              ? 'Please wait...'
              : isSignup
              ? 'Create account'
              : 'Log in'}
          </button>
        </form>

        {message && (
          <p style={{ marginTop: 18, color: '#d7ff64' }}>
            {message}
          </p>
        )}

        <p style={{ marginTop: 24, color: '#b7b7c3' }}>
          {isSignup ? 'Already have an account?' : 'New to FoodLink?'}{' '}
          <button
            type="button"
            onClick={() => {
              setIsSignup(!isSignup);
              setMessage('');
            }}
            style={{
              background: 'none',
              border: 0,
              color: '#d7ff64',
              cursor: 'pointer',
              fontWeight: 700,
            }}
          >
            {isSignup ? 'Log in' : 'Sign up'}
          </button>
        </p>
      </section>
    </main>
  );
}

const inputStyle: React.CSSProperties = {
  display: 'block',
  width: '100%',
  boxSizing: 'border-box',
  marginTop: 8,
  padding: 13,
  borderRadius: 10,
  border: '1px solid #41414d',
  background: '#111116',
  color: '#fff',
  outline: 'none',
};

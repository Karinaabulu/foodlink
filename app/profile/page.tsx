'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { useRouter } from 'next/navigation';
import { supabase } from '../../lib/supabase';

export default function ProfilePage() {
  const router = useRouter();

  const [user, setUser] = useState<User | null>(null);
  const [fullName, setFullName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    async function loadProfile() {
      const { data, error } = await supabase.auth.getUser();

      if (error || !data.user) {
        router.replace('/login');
        return;
      }

      const currentUser = data.user;

      setUser(currentUser);
      setFullName(currentUser.user_metadata?.full_name ?? '');
      setPhoneNumber(currentUser.user_metadata?.phone_number ?? '');
      setLoading(false);
    }

    loadProfile();
  }, [router]);

  async function saveProfile(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!user) return;

    setSaving(true);
    setMessage('');

    const { data, error } = await supabase.auth.updateUser({
      data: {
        full_name: fullName.trim(),
        phone_number: phoneNumber.trim(),
      },
    });

    if (error) {
      setMessage(error.message);
      setSaving(false);
      return;
    }

    if (data.user) {
      setUser(data.user);
    }

    setMessage('Profile updated successfully.');
    setSaving(false);
  }

  async function signOut() {
    const { error } = await supabase.auth.signOut();

    if (error) {
      setMessage('Could not sign out. Please try again.');
      return;
    }

    router.push('/');
  }

  const initials =
    fullName.trim().length > 0
      ? fullName
          .trim()
          .split(/\s+/)
          .slice(0, 2)
          .map(part => part[0].toUpperCase())
          .join('')
      : user?.email?.[0]?.toUpperCase() ?? 'S';

  if (loading) {
    return (
      <main className="profile-page">
        <p className="profile-loading">Loading your profile...</p>
      </main>
    );
  }

  return (
    <main className="profile-page">
      <header className="profile-nav">
        <Link href="/app" className="profile-brand">
          <span className="profile-brand-mark">↗</span>
          <span>
            food<span>link</span>
            <small>PAU COMMUNITY</small>
          </span>
        </Link>

        <Link href="/app" className="profile-back-link">
          ← Back to ordering
        </Link>
      </header>

      <section className="profile-content">
        <div className="profile-heading">
          <span className="profile-eyebrow">YOUR ACCOUNT</span>
          <h1>
            Your <em>profile.</em>
          </h1>
          <p>
            Keep your FoodLink account details up to date.
          </p>
        </div>

        <section className="profile-card">
          <div className="profile-user">
            <div className="profile-avatar">{initials}</div>

            <div>
              <h2>{fullName.trim() || 'FoodLink student'}</h2>
              <p>{user?.email}</p>
            </div>
          </div>

          <div className="profile-divider" />

          <form onSubmit={saveProfile} className="profile-form">
            <label htmlFor="fullName">Full name</label>
            <input
              id="fullName"
              type="text"
              value={fullName}
              onChange={event => setFullName(event.target.value)}
              placeholder="Enter your full name"
              maxLength={80}
            />

            <label htmlFor="phoneNumber">Phone number</label>
            <input
              id="phoneNumber"
              type="tel"
              value={phoneNumber}
              onChange={event => setPhoneNumber(event.target.value)}
              placeholder="Enter your phone number"
              maxLength={20}
            />

            <label htmlFor="email">Email address</label>
            <input
              id="email"
              type="email"
              value={user?.email ?? ''}
              readOnly
            />

            <p className="profile-note">
              Your email is linked to your account and cannot be edited here.
            </p>

            {message && (
              <p className="profile-message" role="status">
                {message}
              </p>
            )}

            <button
              type="submit"
              className="profile-save-button"
              disabled={saving}
            >
              {saving ? 'Saving...' : 'Save changes ↗'}
            </button>
          </form>
        </section>

        <button
          type="button"
          onClick={signOut}
          className="profile-signout-button"
        >
          Sign out
        </button>

        <p className="profile-demo-note">
          FoodLink is a class prototype. Profile details are saved to your
          Supabase account metadata and are not used for real deliveries.
        </p>
      </section>

      <style jsx>{`
        .profile-page {
          min-height: 100vh;
          background: #f8f5ef;
          color: #24231f;
          padding: 0 6%;
        }

        .profile-nav {
          min-height: 90px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          border-bottom: 1px solid #e5dfd5;
          gap: 20px;
        }

        .profile-brand {
          display: flex;
          align-items: center;
          gap: 10px;
          color: #24231f;
          text-decoration: none;
          font-size: 22px;
          font-weight: 800;
          line-height: 1;
        }

        .profile-brand > span:last-child > span {
          color: #f07836;
        }

        .profile-brand small {
          display: block;
          margin-top: 6px;
          font-size: 9px;
          letter-spacing: 2px;
          font-weight: 700;
        }

        .profile-brand-mark {
          display: grid;
          place-items: center;
          width: 38px;
          height: 38px;
          background: #f07836;
          color: white;
          border-radius: 12px;
        }

        .profile-back-link {
          color: #555149;
          text-decoration: none;
          font-size: 14px;
          font-weight: 600;
        }

        .profile-content {
          width: 100%;
          max-width: 620px;
          margin: 60px auto;
        }

        .profile-heading {
          margin-bottom: 30px;
        }

        .profile-eyebrow {
          color: #f07836;
          font-size: 11px;
          font-weight: 800;
          letter-spacing: 2px;
        }

        .profile-heading h1 {
          margin: 12px 0;
          font-size: clamp(38px, 7vw, 58px);
          line-height: 1;
          letter-spacing: -2px;
        }

        .profile-heading h1 em {
          color: #f07836;
          font-family: Georgia, serif;
          font-weight: 500;
        }

        .profile-heading p {
          color: #777168;
          line-height: 1.6;
        }

        .profile-card {
          padding: 30px;
          background: white;
          border: 1px solid #e9e3da;
          border-radius: 22px;
          box-shadow: 0 12px 35px rgba(40, 30, 15, 0.04);
        }

        .profile-user {
          display: flex;
          align-items: center;
          gap: 16px;
        }

        .profile-avatar {
          width: 58px;
          height: 58px;
          display: grid;
          place-items: center;
          flex-shrink: 0;
          border-radius: 18px;
          background: #f07836;
          color: white;
          font-size: 20px;
          font-weight: 800;
        }

        .profile-user h2 {
          margin: 0 0 6px;
          font-size: 20px;
        }

        .profile-user p {
          margin: 0;
          color: #827b72;
          font-size: 13px;
          overflow-wrap: anywhere;
        }

        .profile-divider {
          height: 1px;
          background: #eee9e1;
          margin: 26px 0;
        }

        .profile-form {
          display: flex;
          flex-direction: column;
        }

        .profile-form label {
          margin: 16px 0 8px;
          font-size: 13px;
          font-weight: 700;
        }

        .profile-form input {
          width: 100%;
          box-sizing: border-box;
          padding: 14px 15px;
          border: 1px solid #e4ded5;
          border-radius: 11px;
          background: #fffdf9;
          color: #24231f;
          font: inherit;
          outline: none;
        }

        .profile-form input:focus {
          border-color: #f07836;
          box-shadow: 0 0 0 3px rgba(240, 120, 54, 0.12);
        }

        .profile-form input[readonly] {
          background: #f4f1eb;
          color: #777168;
        }

        .profile-note {
          margin: 8px 0 0;
          color: #827b72;
          font-size: 12px;
          line-height: 1.5;
        }

        .profile-message {
          margin: 18px 0 0;
          color: #6a6a38;
          font-size: 13px;
          line-height: 1.5;
        }

        .profile-save-button {
          margin-top: 24px;
          padding: 15px 18px;
          border: 0;
          border-radius: 12px;
          background: #f07836;
          color: white;
          font: inherit;
          font-weight: 800;
          cursor: pointer;
          transition: transform 150ms ease, opacity 150ms ease;
        }

        .profile-save-button:hover {
          transform: translateY(-1px);
        }

        .profile-save-button:disabled {
          opacity: 0.6;
          cursor: wait;
        }

        .profile-signout-button {
          margin-top: 18px;
          padding: 12px 0;
          border: 0;
          background: transparent;
          color: #8b4430;
          font: inherit;
          font-weight: 700;
          cursor: pointer;
        }

        .profile-demo-note {
          margin-top: 25px;
          color: #827b72;
          font-size: 12px;
          line-height: 1.6;
        }

        .profile-loading {
          padding: 60px 0;
          text-align: center;
          color: #777168;
        }

        @media (max-width: 600px) {
          .profile-page {
            padding: 0 5%;
          }

          .profile-nav {
            min-height: 75px;
          }

          .profile-content {
            margin: 40px auto;
          }

          .profile-card {
            padding: 22px;
          }

          .profile-back-link {
            font-size: 12px;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .profile-save-button {
            transition: none;
          }
        }
      `}</style>
    </main>
  );
}
'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';

const steps = [
  {
    number: '01',
    icon: '🍔',
    title: 'Choose your craving',
    description: 'Browse food spots and pick what you feel like eating.',
  },
  {
    number: '02',
    icon: '👥',
    title: 'Order with your people',
    description: 'Join an existing group or start one with your friends.',
  },
  {
    number: '03',
    icon: '🛵',
    title: 'Share the delivery',
    description: 'Coordinate one delivery and split the fee together.',
  },
];

const features = [
  {
    icon: '↗',
    title: 'Delivery, together',
    description:
      'Bring individual cravings into one coordinated group order.',
  },
  {
    icon: '₦',
    title: 'Share the cost',
    description:
      'Make delivery more manageable by sharing the fee with other students.',
  },
  {
    icon: '✳',
    title: 'More food options',
    description:
      'Discover food spots beyond the usual campus choices.',
  },
];

export default function LandingPage() {
  const [user, setUser] = useState<User | null>(null);
  const [studentName, setStudentName] = useState('');
  const [authLoading, setAuthLoading] = useState(true);

  useEffect(() => {
    async function loadUser() {
      const { data, error } = await supabase.auth.getUser();

      if (!error && data.user) {
        setUser(data.user);

        const name =
          data.user.user_metadata?.full_name ||
          data.user.email?.split('@')[0] ||
          'Student';

        setStudentName(name);
      }

      setAuthLoading(false);
    }

    loadUser();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      const currentUser = session?.user ?? null;

      setUser(currentUser);

      if (currentUser) {
        setStudentName(
          currentUser.user_metadata?.full_name ||
            currentUser.email?.split('@')[0] ||
            'Student'
        );
      } else {
        setStudentName('');
      }

      setAuthLoading(false);
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  async function handleSignOut() {
    const { error } = await supabase.auth.signOut();

    if (error) {
      alert('Could not sign out. Please try again.');
    }
  }

  return (
    <main className="landing-page">
      <header className="landing-nav">
        <Link href="/" className="landing-brand">
          <span className="landing-brand-mark">↗</span>
          <span>
            food<span>link</span>
            <small>PAU COMMUNITY</small>
          </span>
        </Link>

        <nav className="landing-nav-links">
          <a href="#how-it-works">How it works</a>
          <a href="#why-foodlink">Why FoodLink</a>
        </nav>

        {authLoading ? (
          <span className="landing-nav-cta">Loading...</span>
        ) : user ? (
          <div className="landing-account-actions">
            <span className="landing-student-greeting">
              Hi, {studentName}
            </span>

            <button
              type="button"
              onClick={handleSignOut}
              className="landing-nav-cta landing-signout-button"
            >
              Sign out
            </button>
          </div>
        ) : (
          <Link href="/login" className="landing-nav-cta">
            Sign in <span>↗</span>
          </Link>
        )}
      </header>

      <section className="landing-hero">
        <div className="landing-hero-copy">
          <div className="landing-eyebrow">
            <span />
            MADE FOR THE PAU COMMUNITY
          </div>

          <h1>
            Your cravings.
            <br />
            <em>Your people.</em>
            <br />
            One delivery.
          </h1>

          <p>
            Want food from outside the gate? FoodLink brings students
            together to coordinate group orders and share delivery costs.
          </p>

          <div className="landing-hero-actions">
            <Link href="/app" className="landing-primary-button">
              Start ordering <span>↗</span>
            </Link>

            <a href="#how-it-works" className="landing-secondary-button">
              How it works <span>↓</span>
            </a>
          </div>

          <div className="landing-hero-caption">
            <div className="landing-avatar-stack">
              <span>F</span>
              <span>L</span>
              <span>+</span>
            </div>
            <p>
              Good food is better
              <br />
              when it’s shared.
            </p>
          </div>
        </div>

        <div className="landing-hero-visual">
          <div className="landing-visual-circle" />
          <div className="landing-visual-spark spark-a">✳</div>
          <div className="landing-visual-spark spark-b">✦</div>

          <div className="landing-food-card">
            <div className="landing-food-card-top">
              <span>YOUR GROUP ORDER</span>
              <span className="landing-live-dot">● LIVE DEMO</span>
            </div>

            <div className="landing-food-main">
              <div className="landing-food-emoji">🍗</div>
              <div>
                <h3>Chicken & cravings</h3>
                <p>Bring your order together</p>
              </div>
            </div>

            <div className="landing-food-divider" />

            <div className="landing-food-row">
              <span>Delivery fee</span>
              <b>Shared</b>
            </div>

            <div className="landing-food-row">
              <span>Group ordering</span>
              <b>More convenient</b>
            </div>

            <div className="landing-food-card-bottom">
              <span>Made for campus life</span>
              <span>↗</span>
            </div>
          </div>

          <div className="landing-floating-food food-one">🍔</div>
          <div className="landing-floating-food food-two">🍟</div>

          <div className="landing-floating-note">
            <span>₦</span>
            <div>
              <b>Split the delivery</b>
              <small>Order as a group</small>
            </div>
          </div>
        </div>
      </section>

      <section className="landing-marquee">
        <span>GOOD FOOD</span>
        <span>✳</span>
        <span>SHARED DELIVERY</span>
        <span>✳</span>
        <span>PAU COMMUNITY</span>
        <span>✳</span>
      </section>

      <section className="landing-how" id="how-it-works">
        <div className="landing-section-heading">
          <div>
            <div className="landing-eyebrow">THREE SIMPLE STEPS</div>
            <h2>
              From craving
              <br />
              to <em>group order.</em>
            </h2>
          </div>

          <p>
            FoodLink makes it easier to coordinate food orders with
            people around you.
          </p>
        </div>

        <div className="landing-steps">
          {steps.map(step => (
            <article className="landing-step-card" key={step.number}>
              <div className="landing-step-top">
                <span>{step.number}</span>
                <span className="landing-step-icon">{step.icon}</span>
              </div>

              <h3>{step.title}</h3>
              <p>{step.description}</p>
              <div className="landing-step-arrow">↗</div>
            </article>
          ))}
        </div>
      </section>

      <section className="landing-benefits" id="why-foodlink">
        <div className="landing-benefits-copy">
          <div className="landing-eyebrow">
            <span />
            WHY FOODLINK?
          </div>

          <h2>
            Less delivery
            <br />
            stress.
            <br />
            <em>More food joy.</em>
          </h2>

          <p>
            Instead of everyone arranging delivery separately,
            FoodLink helps students bring their orders together.
          </p>

          <Link href="/app" className="landing-primary-button">
            Explore the demo <span>↗</span>
          </Link>
        </div>

        <div className="landing-benefit-list">
          {features.map((feature, index) => (
            <article className="landing-benefit-item" key={feature.title}>
              <div className="landing-benefit-icon">{feature.icon}</div>

              <div>
                <span className="landing-benefit-number">
                  0{index + 1}
                </span>
                <h3>{feature.title}</h3>
                <p>{feature.description}</p>
              </div>

              <span className="landing-benefit-arrow">↗</span>
            </article>
          ))}
        </div>
      </section>

      <section className="landing-cta">
        <div className="landing-cta-decoration">✳</div>

        <div className="landing-eyebrow">YOUR NEXT CRAVING STARTS HERE</div>

        <h2>
          Don’t order
          <br />
          <em>alone.</em>
        </h2>

        <p>
          Find your people. Pick your food. Make it a group order.
        </p>

        <Link href="/app" className="landing-cta-button">
          Let’s get food <span>↗</span>
        </Link>

        <div className="landing-cta-footnote">
          FoodLink · A student innovation prototype
        </div>
      </section>

      <footer className="landing-footer">
        <Link href="/" className="landing-brand">
          <span className="landing-brand-mark">↗</span>
          <span>
            food<span>link</span>
            <small>PAU COMMUNITY</small>
          </span>
        </Link>

        <p>Good food. Shared delivery. Better together.</p>

        <div className="landing-footer-actions">
          <Link href="/app" className="landing-footer-link">
            Open ordering demo ↗
          </Link>
          <Link href="/runner/login" className="landing-footer-link">
            Want to deliver? Become a runner ↗
          </Link>
        </div>
      </footer>

      <style jsx global>{`
        .landing-page {
          --landing-ink: #20201e;
          --landing-cream: #f7f3eb;
          --landing-orange: #f06b45;
          --landing-muted: #77736c;
          background: var(--landing-cream);
          color: var(--landing-ink);
          min-height: 100vh;
          overflow: hidden;
          font-family: inherit;
        }

        .landing-page * {
          box-sizing: border-box;
        }

        .landing-nav {
          width: min(1240px, calc(100% - 64px));
          margin: 0 auto;
          min-height: 88px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 24px;
          border-bottom: 1px solid rgba(32, 32, 30, 0.1);
        }

        .landing-brand {
          display: inline-flex;
          align-items: center;
          gap: 10px;
          color: var(--landing-ink);
          text-decoration: none;
          font-size: 23px;
          font-weight: 800;
          letter-spacing: -1.2px;
          line-height: 1;
        }

        .landing-brand > span:last-child > span {
          color: var(--landing-orange);
        }

        .landing-brand small {
          display: block;
          margin-top: 6px;
          font-size: 8px;
          letter-spacing: 2px;
          font-weight: 700;
        }

        .landing-brand-mark {
          display: grid;
          place-items: center;
          width: 36px;
          height: 36px;
          border-radius: 11px;
          background: var(--landing-orange);
          color: white;
          font-size: 21px;
          letter-spacing: 0;
        }

        .landing-nav-links {
          display: flex;
          align-items: center;
          gap: 34px;
        }

        .landing-nav-links a {
          text-decoration: none;
          color: var(--landing-ink);
          font-size: 13px;
          font-weight: 600;
          opacity: 0.75;
        }

        .landing-nav-links a:hover {
          opacity: 1;
        }

        .landing-nav-cta {
          display: inline-flex;
          align-items: center;
          gap: 18px;
          padding: 13px 18px;
          border-radius: 8px;
          background: var(--landing-ink);
          color: white;
          text-decoration: none;
          font-size: 13px;
          font-weight: 700;
        }

        .landing-nav-cta span {
          color: #ff9a72;
          font-size: 17px;
        }

        .landing-account-actions {
          display: flex;
          align-items: center;
          gap: 12px;
        }

        .landing-student-greeting {
          font-size: 12px;
          font-weight: 700;
          color: var(--landing-ink);
        }

        .landing-signout-button {
          border: 0;
          cursor: pointer;
          font-family: inherit;
        }

        .landing-hero {
          width: min(1240px, calc(100% - 64px));
          margin: 0 auto;
          min-height: 600px;
          padding: 72px 0 64px;
          display: grid;
          grid-template-columns: 1fr 1fr;
          align-items: center;
          gap: 48px;
        }

        .landing-eyebrow {
          display: flex;
          align-items: center;
          gap: 9px;
          color: var(--landing-muted);
          font-size: 10px;
          letter-spacing: 2px;
          font-weight: 800;
        }

        .landing-eyebrow > span {
          width: 7px;
          height: 7px;
          border-radius: 50%;
          background: var(--landing-orange);
        }

        .landing-hero h1 {
          margin: 24px 0 20px;
          font-size: clamp(54px, 6.5vw, 88px);
          line-height: 0.99;
          letter-spacing: -5px;
          font-weight: 850;
        }

        .landing-hero h1 em,
        .landing-section-heading h2 em,
        .landing-benefits h2 em,
        .landing-cta h2 em {
          color: var(--landing-orange);
          font-family: Georgia, serif;
          font-weight: 500;
        }

        .landing-hero-copy > p {
          max-width: 430px;
          color: var(--landing-muted);
          font-size: 15px;
          line-height: 1.8;
        }

        .landing-hero-actions {
          display: flex;
          align-items: center;
          gap: 25px;
          flex-wrap: wrap;
          margin-top: 30px;
        }

        .landing-primary-button,
        .landing-secondary-button {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 25px;
          text-decoration: none;
          font-size: 13px;
          font-weight: 750;
          border-radius: 8px;
          transition: transform 0.2s ease;
        }

        .landing-primary-button:hover,
        .landing-secondary-button:hover,
        .landing-cta-button:hover {
          transform: translateY(-2px);
        }

        .landing-primary-button {
          padding: 16px 20px;
          background: var(--landing-orange);
          color: white;
        }

        .landing-primary-button span {
          font-size: 18px;
        }

        .landing-secondary-button {
          color: var(--landing-ink);
        }

        .landing-secondary-button span {
          color: var(--landing-orange);
          font-size: 18px;
        }

        .landing-hero-caption {
          display: flex;
          align-items: center;
          gap: 15px;
          margin-top: 46px;
        }

        .landing-avatar-stack {
          display: flex;
          padding-left: 5px;
        }

        .landing-avatar-stack span {
          display: grid;
          place-items: center;
          width: 31px;
          height: 31px;
          margin-left: -5px;
          border: 2px solid var(--landing-cream);
          border-radius: 50%;
          background: #e7c4a9;
          color: var(--landing-ink);
          font-size: 10px;
          font-weight: 800;
        }

        .landing-avatar-stack span:nth-child(2) {
          background: #c9d4bd;
        }

        .landing-avatar-stack span:nth-child(3) {
          background: #e5b5a5;
        }

        .landing-hero-caption p {
          margin: 0;
          font-size: 11px;
          line-height: 1.5;
          color: var(--landing-muted);
        }

        .landing-hero-visual {
          position: relative;
          min-height: 430px;
          display: grid;
          place-items: center;
        }

        .landing-visual-circle {
          position: absolute;
          width: min(420px, 100%);
          aspect-ratio: 1;
          border-radius: 50%;
          background: #f1dfce;
        }

        .landing-food-card {
          position: relative;
          z-index: 2;
          width: min(380px, 90%);
          padding: 24px;
          border-radius: 18px;
          background: white;
          box-shadow: 0 25px 70px rgba(66, 48, 33, 0.12);
          transform: rotate(-3deg);
        }

        .landing-food-card-top,
        .landing-food-row,
        .landing-food-card-bottom {
          display: flex;
          align-items: center;
          justify-content: space-between;
        }

        .landing-food-card-top {
          font-size: 9px;
          font-weight: 800;
          letter-spacing: 1.3px;
          color: var(--landing-muted);
        }

        .landing-live-dot {
          color: #67966a;
          font-size: 8px;
          letter-spacing: 0.5px;
        }

        .landing-food-main {
          display: flex;
          align-items: center;
          gap: 15px;
          margin: 26px 0;
        }

        .landing-food-emoji {
          display: grid;
          place-items: center;
          width: 70px;
          height: 70px;
          border-radius: 15px;
          background: #fff0e8;
          font-size: 37px;
        }

        .landing-food-main h3 {
          margin: 0 0 7px;
          font-size: 17px;
          letter-spacing: -0.5px;
        }

        .landing-food-main p {
          margin: 0;
          color: var(--landing-muted);
          font-size: 11px;
        }

        .landing-food-divider {
          height: 1px;
          background: #eee9e2;
          margin-bottom: 17px;
        }

        .landing-food-row {
          margin: 12px 0;
          font-size: 12px;
        }

        .landing-food-row span {
          color: var(--landing-muted);
        }

        .landing-food-row b {
          font-size: 12px;
        }

        .landing-food-card-bottom {
          margin-top: 23px;
          padding-top: 16px;
          border-top: 1px solid #eee9e2;
          font-size: 10px;
          color: var(--landing-muted);
        }

        .landing-food-card-bottom span:last-child {
          color: var(--landing-orange);
          font-size: 18px;
        }

        .landing-floating-food {
          position: absolute;
          z-index: 3;
          display: grid;
          place-items: center;
          width: 72px;
          height: 72px;
          border-radius: 22px;
          background: white;
          box-shadow: 0 12px 35px rgba(66, 48, 33, 0.12);
          font-size: 38px;
        }

        .food-one {
          top: 25px;
          right: 10%;
          transform: rotate(10deg);
        }

        .food-two {
          bottom: 28px;
          left: 8%;
          transform: rotate(-12deg);
        }

        .landing-visual-spark {
          position: absolute;
          color: var(--landing-orange);
          font-size: 32px;
        }

        .spark-a {
          top: 45px;
          left: 10%;
        }

        .spark-b {
          right: 5%;
          bottom: 55px;
          color: #d8a45c;
        }

        .landing-floating-note {
          position: absolute;
          z-index: 4;
          right: 0;
          bottom: 75px;
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 13px 16px;
          border-radius: 12px;
          background: var(--landing-ink);
          color: white;
          box-shadow: 0 14px 35px rgba(0, 0, 0, 0.15);
        }

        .landing-floating-note > span {
          display: grid;
          place-items: center;
          width: 35px;
          height: 35px;
          border-radius: 9px;
          background: var(--landing-orange);
          font-size: 18px;
          font-weight: 800;
        }

        .landing-floating-note b,
        .landing-floating-note small {
          display: block;
        }

        .landing-floating-note b {
          font-size: 11px;
        }

        .landing-floating-note small {
          margin-top: 4px;
          color: #c9c4bc;
          font-size: 9px;
        }

        .landing-marquee {
          display: flex;
          justify-content: space-around;
          align-items: center;
          gap: 20px;
          padding: 22px 30px;
          background: var(--landing-ink);
          color: white;
          font-size: 11px;
          letter-spacing: 2px;
          font-weight: 800;
        }

        .landing-marquee span:nth-child(even) {
          color: var(--landing-orange);
          font-size: 18px;
        }

        .landing-how,
        .landing-benefits {
          width: min(1240px, calc(100% - 64px));
          margin: 0 auto;
          padding: 100px 0;
        }

        .landing-section-heading {
          display: flex;
          align-items: flex-end;
          justify-content: space-between;
          gap: 30px;
          margin-bottom: 45px;
        }

        .landing-section-heading h2,
        .landing-benefits h2 {
          margin: 17px 0 0;
          font-size: clamp(40px, 5vw, 64px);
          line-height: 1.04;
          letter-spacing: -3px;
        }

        .landing-section-heading > p {
          max-width: 330px;
          margin: 0 0 5px;
          color: var(--landing-muted);
          font-size: 14px;
          line-height: 1.8;
        }

        .landing-steps {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 18px;
        }

        .landing-step-card {
          position: relative;
          min-height: 250px;
          padding: 27px;
          border: 1px solid #e8e1d8;
          border-radius: 14px;
          background: rgba(255, 255, 255, 0.4);
        }

        .landing-step-top {
          display: flex;
          align-items: center;
          justify-content: space-between;
          color: var(--landing-muted);
          font-size: 11px;
          font-weight: 800;
        }

        .landing-step-icon {
          display: grid;
          place-items: center;
          width: 52px;
          height: 52px;
          border-radius: 15px;
          background: #f1e2d4;
          font-size: 26px;
        }

        .landing-step-card h3 {
          margin: 30px 0 10px;
          font-size: 20px;
          letter-spacing: -0.7px;
        }

        .landing-step-card p {
          max-width: 270px;
          margin: 0;
          color: var(--landing-muted);
          font-size: 13px;
          line-height: 1.7;
        }

        .landing-step-arrow {
          position: absolute;
          right: 25px;
          bottom: 24px;
          color: var(--landing-orange);
          font-size: 20px;
        }

        .landing-benefits {
          display: grid;
          grid-template-columns: 0.9fr 1.1fr;
          gap: 90px;
          align-items: center;
          border-top: 1px solid #e8e1d8;
        }

        .landing-benefits-copy > p {
          max-width: 380px;
          margin: 22px 0 28px;
          color: var(--landing-muted);
          font-size: 14px;
          line-height: 1.8;
        }

        .landing-benefit-list {
          border-top: 1px solid #e5ddd4;
        }

        .landing-benefit-item {
          display: grid;
          grid-template-columns: 50px 1fr 20px;
          gap: 18px;
          align-items: start;
          padding: 25px 0;
          border-bottom: 1px solid #e5ddd4;
        }

        .landing-benefit-icon {
          display: grid;
          place-items: center;
          width: 45px;
          height: 45px;
          border-radius: 12px;
          background: #f1e2d4;
          color: var(--landing-orange);
          font-size: 22px;
          font-weight: 800;
        }

        .landing-benefit-number {
          color: var(--landing-orange);
          font-size: 9px;
          letter-spacing: 1px;
          font-weight: 800;
        }

        .landing-benefit-item h3 {
          margin: 7px 0;
          font-size: 19px;
          letter-spacing: -0.5px;
        }

        .landing-benefit-item p {
          max-width: 370px;
          margin: 0;
          color: var(--landing-muted);
          font-size: 12px;
          line-height: 1.7;
        }

        .landing-benefit-arrow {
          color: var(--landing-orange);
          font-size: 18px;
        }

        .landing-cta {
          position: relative;
          overflow: hidden;
          padding: 90px 24px;
          text-align: center;
          background: var(--landing-orange);
          color: white;
        }

        .landing-cta .landing-eyebrow {
          justify-content: center;
          color: rgba(255, 255, 255, 0.75);
        }

        .landing-cta .landing-eyebrow > span {
          background: white;
        }

        .landing-cta h2 {
          margin: 22px 0 15px;
          font-size: clamp(55px, 7vw, 86px);
          line-height: 0.95;
          letter-spacing: -5px;
        }

        .landing-cta h2 em {
          color: var(--landing-ink);
        }

        .landing-cta > p {
          margin: 0 auto 28px;
          max-width: 420px;
          color: rgba(255, 255, 255, 0.8);
          font-size: 14px;
          line-height: 1.7;
        }

        .landing-cta-button {
          display: inline-flex;
          align-items: center;
          gap: 30px;
          padding: 17px 23px;
          border-radius: 8px;
          background: var(--landing-ink);
          color: white;
          text-decoration: none;
          font-size: 13px;
          font-weight: 800;
          transition: transform 0.2s ease;
        }

        .landing-cta-button span {
          font-size: 18px;
        }

        .landing-cta-footnote {
          margin-top: 40px;
          color: rgba(255, 255, 255, 0.65);
          font-size: 10px;
          letter-spacing: 1px;
        }

        .landing-cta-decoration {
          position: absolute;
          top: 35px;
          right: 9%;
          color: rgba(255, 255, 255, 0.18);
          font-size: 100px;
        }

        .landing-footer {
          width: min(1240px, calc(100% - 64px));
          min-height: 100px;
          margin: 0 auto;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 25px;
        }

        .landing-footer > p {
          color: var(--landing-muted);
          font-size: 11px;
        }

        .landing-footer-actions {
          display: flex;
          align-items: center;
          justify-content: flex-end;
          gap: 18px;
          flex-wrap: wrap;
        }

        .landing-footer-link {
          color: var(--landing-ink);
          text-decoration: none;
          font-size: 11px;
          font-weight: 800;
        }

        @media (max-width: 850px) {
          .landing-nav,
          .landing-hero,
          .landing-how,
          .landing-benefits,
          .landing-footer {
            width: min(100% - 40px, 650px);
          }

          .landing-nav {
            min-height: 75px;
          }

          .landing-nav-links {
            display: none;
          }

          .landing-hero {
            grid-template-columns: 1fr;
            padding: 60px 0 45px;
            gap: 20px;
          }

          .landing-hero h1 {
            font-size: clamp(54px, 11vw, 78px);
          }

          .landing-hero-visual {
            min-height: 390px;
          }

          .landing-section-heading {
            align-items: flex-start;
            flex-direction: column;
          }

          .landing-steps {
            grid-template-columns: 1fr;
          }

          .landing-step-card {
            min-height: 220px;
          }

          .landing-benefits {
            grid-template-columns: 1fr;
            gap: 45px;
          }

          .landing-marquee {
            justify-content: center;
            flex-wrap: wrap;
            font-size: 9px;
          }

          .landing-footer {
            padding: 25px 0;
            flex-wrap: wrap;
          }
        }

        @media (max-width: 500px) {
          .landing-nav-cta {
            padding: 12px;
            gap: 8px;
            font-size: 11px;
          }

          .landing-brand {
            font-size: 20px;
          }

          .landing-hero h1 {
            letter-spacing: -3px;
          }

          .landing-hero-visual {
            min-height: 330px;
          }

          .landing-food-card {
            padding: 18px;
          }

          .landing-floating-food {
            width: 55px;
            height: 55px;
            font-size: 29px;
            border-radius: 16px;
          }

          .landing-floating-note {
            right: -5px;
            bottom: 25px;
          }

          .landing-how,
          .landing-benefits {
            padding: 70px 0;
          }

          .landing-section-heading h2,
          .landing-benefits h2 {
            letter-spacing: -2px;
          }

          .landing-cta {
            padding: 75px 20px;
          }

          .landing-cta h2 {
            letter-spacing: -3px;
          }

          .landing-footer {
            align-items: flex-start;
            flex-direction: column;
            gap: 15px;
          }

          .landing-footer > p {
            margin: 0;
          }
        }
      `}</style>
    </main>
  );
}

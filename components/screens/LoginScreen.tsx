'use client';

import { useState } from 'react';
import { useStore } from '@/lib/store';
import { getPlanConfig } from '@/lib/plans';

export default function LoginScreen() {
  const { state, dispatch } = useStore();
  const [email, setEmail] = useState('');
  const [pass, setPass] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const completeSignIn = (name: string, userEmail: string) => {
    const plan = getPlanConfig(state.settings.subscriptionLevel);
    dispatch({ type: 'SET_USER', user: { name, email: userEmail } });
    dispatch({ type: 'SET_AUTHENTICATED', isAuthenticated: true });
    dispatch({ type: 'SET_SCREEN', screen: plan.hasMultiSite ? 'multiSite' : 'dashboard' });
  };

  const login = async () => {
    if (!email || !pass) {
      setError('Please enter both email and password');
      return;
    }
    setError('');
    setLoading(true);
    await new Promise(resolve => setTimeout(resolve, 350));

    if (email === 'test@cpsl.co.uk' && pass === 'demo123456') {
      completeSignIn('Muhammad Ashhar', email);
    } else {
      setError('Invalid credentials. Use test@cpsl.co.uk / demo123456 or Demo Login.');
      setLoading(false);
    }
  };

  const demoLogin = async () => {
    setError('');
    setLoading(true);
    await new Promise(resolve => setTimeout(resolve, 300));
    completeSignIn('Demo User', 'test@cpsl.co.uk');
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'radial-gradient(ellipse at 50% 30%, rgba(26,127,232,0.12) 0%, var(--bg) 65%)' }}>
      <div style={{ position: 'fixed', inset: 0, backgroundImage: 'linear-gradient(rgba(26,127,232,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(26,127,232,0.03) 1px, transparent 1px)', backgroundSize: '40px 40px', pointerEvents: 'none' }} />

      <div style={{ position: 'relative', background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 16, padding: 40, width: 410, boxShadow: '0 32px 80px rgba(0,0,0,0.6)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 24 }}>
          <div style={{ width: 44, height: 44, background: 'var(--accent)', borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 900, fontSize: 18, color: '#fff' }}>
            C
          </div>
          <div>
            <div style={{ fontSize: 20, fontWeight: 800 }}>CPSL Platform</div>
            <div style={{ fontSize: 11, color: 'var(--muted)', letterSpacing: 0.8 }}>Cyber-Physical Security Layer</div>
          </div>
        </div>

        <div style={{ background: 'rgba(26,127,232,0.08)', border: '1px solid rgba(26,127,232,0.25)', borderRadius: 8, padding: '8px 12px', marginBottom: 20, fontSize: 11, color: 'var(--accent)', display: 'flex', alignItems: 'center', gap: 8 }}>
          <span>🛡</span>
          <span>Incident Reconstruction Engine — TRL 4 Interactive Prototype</span>
        </div>

        <div style={{ marginBottom: 14 }}>
          <label style={{ fontSize: 11, fontWeight: 600, color: 'var(--muted)', letterSpacing: 0.8, textTransform: 'uppercase', display: 'block', marginBottom: 6 }}>Email</label>
          <input
            value={email}
            onChange={e => setEmail(e.target.value)}
            style={{ width: '100%', background: 'var(--surface2)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text)', padding: '10px 14px', outline: 'none', fontSize: 13 }}
            type="email"
            placeholder="you@cpsl.co.uk"
          />
        </div>

        <div style={{ marginBottom: 22 }}>
          <label style={{ fontSize: 11, fontWeight: 600, color: 'var(--muted)', letterSpacing: 0.8, textTransform: 'uppercase', display: 'block', marginBottom: 6 }}>Password</label>
          <input
            value={pass}
            onChange={e => setPass(e.target.value)}
            style={{ width: '100%', background: 'var(--surface2)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text)', padding: '10px 14px', outline: 'none', fontSize: 13 }}
            type="password"
            placeholder="••••••••"
            onKeyDown={e => e.key === 'Enter' && login()}
          />
        </div>

        {error && (
          <div style={{ background: 'rgba(220,38,38,0.1)', border: '1px solid rgba(220,38,38,0.3)', borderRadius: 8, padding: '10px 12px', marginBottom: 16, fontSize: 12, color: '#ef4444' }}>
            {error}
          </div>
        )}

        <button
          onClick={login}
          disabled={loading}
          style={{ width: '100%', background: loading ? 'rgba(26,127,232,0.6)' : 'var(--accent)', color: '#fff', border: 'none', borderRadius: 8, padding: 12, fontWeight: 700, fontSize: 14, cursor: loading ? 'not-allowed' : 'pointer', marginBottom: 10 }}
        >
          {loading ? 'Signing in...' : 'Sign In →'}
        </button>

        <button
          onClick={demoLogin}
          disabled={loading}
          style={{ width: '100%', background: 'rgba(26,127,232,0.2)', color: 'var(--accent)', border: '1px solid rgba(26,127,232,0.4)', borderRadius: 8, padding: 12, fontWeight: 700, fontSize: 14, cursor: loading ? 'not-allowed' : 'pointer' }}
        >
          {loading ? 'Loading...' : '🎭 Demo Login'}
        </button>

        <div style={{ textAlign: 'center', marginTop: 14, fontSize: 11, color: 'var(--muted)' }}>
          Shared site terminal friendly · Edge-only raw video &amp; logs
        </div>
      </div>
    </div>
  );
}

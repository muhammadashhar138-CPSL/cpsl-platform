'use client';

import { useState } from 'react';
import { useStore, AlertRule } from '@/lib/store';
import { Domain, Severity } from '@/lib/types';
import AppLayout from '../AppLayout';

export default function AlertRulesScreen() {
  const { state, dispatch } = useStore();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState('');
  const [severity, setSeverity] = useState<Severity>('high');
  const [threshold, setThreshold] = useState(75);
  const [domains, setDomains] = useState<Domain[]>(['cctv', 'access']);

  const toggle = (id: string) => dispatch({ type: 'TOGGLE_RULE', id });

  const startNew = () => {
    setEditingId(null);
    setName('');
    setSeverity('high');
    setThreshold(75);
    setDomains(['cctv', 'access']);
    setShowForm(true);
  };

  const startEdit = (rule: AlertRule) => {
    setEditingId(rule.id);
    setName(rule.name);
    setSeverity(rule.severity);
    setThreshold(rule.threshold);
    setDomains(rule.domains);
    setShowForm(true);
  };

  const toggleDomain = (d: Domain) => {
    setDomains(prev => (prev.includes(d) ? (prev.length > 1 ? prev.filter(x => x !== d) : prev) : [...prev, d]));
  };

  const saveRule = () => {
    if (!name.trim()) return;
    if (editingId) {
      const existing = state.alertRules.find(r => r.id === editingId);
      dispatch({
        type: 'UPDATE_RULE',
        rule: { id: editingId, name: name.trim(), severity, threshold, domains, enabled: existing?.enabled ?? true },
      });
    } else {
      dispatch({
        type: 'ADD_RULE',
        rule: { id: `r-${Date.now()}`, name: name.trim(), severity, threshold, domains, enabled: true },
      });
    }
    setShowForm(false);
  };

  const sevColor: Record<string, string> = { critical: 'var(--danger)', high: 'var(--warn)', medium: 'var(--accent)' };
  const sevBg: Record<string, string> = { critical: 'rgba(239,68,68,0.12)', high: 'rgba(245,158,11,0.12)', medium: 'rgba(26,127,232,0.12)' };
  const domColor: Record<string, string> = { cctv: '#1a7fe8', access: '#22c55e', machine: '#f59e0b', network: '#ef4444' };

  return (
    <AppLayout active="alertRules">
      <div style={{ flex: 1, padding: '28px 32px', overflowY: 'auto' }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 24 }}>
          <div>
            <div style={{ fontSize: 22, fontWeight: 800, marginBottom: 4 }}>Alert Rules &amp; Suspicion Chain Thresholds</div>
            <div style={{ fontSize: 13, color: 'var(--muted)' }}>
              Configure cross-domain rules and calibrated probability thresholds (saved locally)
            </div>
          </div>
          <button
            onClick={startNew}
            style={{ background: 'var(--accent)', color: '#fff', border: 'none', borderRadius: 8, padding: '9px 18px', fontWeight: 600, fontSize: 13, cursor: 'pointer' }}
          >
            + New Rule
          </button>
        </div>

        {showForm && (
          <div style={{ background: 'var(--surface)', border: '1px solid var(--accent)', borderRadius: 12, padding: 20, marginBottom: 20 }}>
            <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 14 }}>{editingId ? 'Edit Alert Rule' : 'Create Cross-Domain Rule'}</div>
            <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr', gap: 12, marginBottom: 14 }}>
              <div>
                <label style={{ fontSize: 11, color: 'var(--muted)', display: 'block', marginBottom: 5 }}>Rule Name</label>
                <input value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Forced Door + Unknown VLAN Device" style={{ width: '100%', background: 'var(--surface2)', border: '1px solid var(--border)', borderRadius: 7, color: 'var(--text)', padding: '8px 12px', outline: 'none', fontSize: 13 }} />
              </div>
              <div>
                <label style={{ fontSize: 11, color: 'var(--muted)', display: 'block', marginBottom: 5 }}>Severity</label>
                <select value={severity} onChange={e => setSeverity(e.target.value as Severity)} style={{ width: '100%', background: 'var(--surface2)', border: '1px solid var(--border)', borderRadius: 7, color: 'var(--text)', padding: '8px 12px', fontSize: 13 }}>
                  <option value="critical">Critical</option>
                  <option value="high">High</option>
                  <option value="medium">Medium</option>
                </select>
              </div>
              <div>
                <label style={{ fontSize: 11, color: 'var(--muted)', display: 'block', marginBottom: 5 }}>Confidence Threshold (%)</label>
                <input type="number" min={50} max={99} value={threshold} onChange={e => setThreshold(Number(e.target.value))} style={{ width: '100%', background: 'var(--surface2)', border: '1px solid var(--border)', borderRadius: 7, color: 'var(--text)', padding: '8px 12px', fontSize: 13 }} />
              </div>
            </div>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 14 }}>
              <span style={{ fontSize: 11, color: 'var(--muted)' }}>Domains:</span>
              {(['cctv', 'access', 'machine', 'network'] as Domain[]).map(d => (
                <button
                  key={d}
                  onClick={() => toggleDomain(d)}
                  style={{
                    padding: '4px 10px',
                    fontSize: 11,
                    fontWeight: 700,
                    borderRadius: 6,
                    cursor: 'pointer',
                    border: `1px solid ${domains.includes(d) ? domColor[d] : 'var(--border)'}`,
                    background: domains.includes(d) ? `${domColor[d]}20` : 'var(--surface2)',
                    color: domains.includes(d) ? domColor[d] : 'var(--muted)',
                  }}
                >
                  {d.toUpperCase()}
                </button>
              ))}
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button onClick={saveRule} style={{ background: 'var(--accent)', color: '#fff', border: 'none', borderRadius: 7, padding: '8px 18px', fontWeight: 600, fontSize: 13, cursor: 'pointer' }}>
                {editingId ? 'Save Changes' : 'Create Rule'}
              </button>
              <button onClick={() => setShowForm(false)} style={{ background: 'var(--surface2)', border: '1px solid var(--border)', color: 'var(--text)', borderRadius: 7, padding: '8px 18px', fontSize: 13, cursor: 'pointer' }}>
                Cancel
              </button>
            </div>
          </div>
        )}

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {state.alertRules.map(rule => (
            <div key={rule.id} style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 12, padding: '16px 18px', opacity: rule.enabled ? 1 : 0.55 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                <div onClick={() => toggle(rule.id)} style={{ width: 42, height: 24, borderRadius: 12, background: rule.enabled ? 'var(--ok)' : 'var(--border)', position: 'relative', cursor: 'pointer', transition: 'background 0.2s', flexShrink: 0 }}>
                  <div style={{ position: 'absolute', top: 3, left: rule.enabled ? 21 : 3, width: 18, height: 18, borderRadius: '50%', background: '#fff', transition: 'left 0.2s' }} />
                </div>

                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 5 }}>
                    <span style={{ fontSize: 14, fontWeight: 700 }}>{rule.name}</span>
                    <span style={{ fontSize: 10, fontWeight: 700, padding: '2px 7px', borderRadius: 4, background: sevBg[rule.severity], color: sevColor[rule.severity] }}>{rule.severity.toUpperCase()}</span>
                    {rule.enabled && <span style={{ fontSize: 10, color: 'var(--ok)', fontWeight: 600 }}>● Active</span>}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <div style={{ display: 'flex', gap: 5 }}>
                      {rule.domains.map(d => (
                        <span key={d} style={{ fontSize: 10, padding: '2px 7px', borderRadius: 5, background: `${domColor[d]}18`, color: domColor[d], fontWeight: 600 }}>{d.toUpperCase()}</span>
                      ))}
                    </div>
                    <span style={{ fontSize: 11, color: 'var(--muted)' }}>Threshold: {rule.threshold}% confidence</span>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 8 }}>
                  <button onClick={() => startEdit(rule)} style={{ background: 'var(--surface2)', border: '1px solid var(--border)', color: 'var(--text)', borderRadius: 6, padding: '5px 12px', fontSize: 11, cursor: 'pointer' }}>
                    Edit
                  </button>
                  <button onClick={() => dispatch({ type: 'DELETE_RULE', id: rule.id })} style={{ background: 'var(--surface2)', border: '1px solid var(--border)', color: 'var(--danger)', borderRadius: 6, padding: '5px 12px', fontSize: 11, cursor: 'pointer' }}>
                    Delete
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </AppLayout>
  );
}

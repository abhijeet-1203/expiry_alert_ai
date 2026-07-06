/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Settings, Shield, User as UserIcon, Building2, BellRing, Key, CheckCircle, Radio } from 'lucide-react';
import { User, UserRole } from '../types';

interface SettingsTabProps {
  user: User;
  onUpdateUser: (updated: Partial<User>) => void;
}

export default function SettingsTab({ user, onUpdateUser }: SettingsTabProps) {
  const [name, setName] = useState(user.name);
  const [department, setDepartment] = useState(user.department);
  const [email, setEmail] = useState(user.email);
  const [phone, setPhone] = useState('+91 98765 43210');
  const [twoFactor, setTwoFactor] = useState(true);
  const [emailAlerts, setEmailAlerts] = useState(true);
  const [savedMessage, setSavedMessage] = useState(false);

  const availableRoles: Array<{ role: UserRole; desc: string }> = [
    { role: 'Super Admin', desc: 'Complete root read/write access. Enabled to purge records permanently, view statutory logs, audit risk indicators.' },
    { role: 'Compliance Manager', desc: 'Standard compliance management. Modify metadata, register records, archive docs, view AI forecasting models.' },
    { role: 'Department Manager', desc: 'Departmental operational authority. Read and edit departmental agreements. Track alert intervals.' },
    { role: 'Auditor', desc: 'Read-only static access to complete historical registers, compliance dials, and cryptographic logs. Restricted modifications.' },
    { role: 'Employee', desc: 'Standard staff profile. View owned agreements and track personal task assignments.' },
    { role: 'Read Only User', desc: 'Secured restricted lookup. Zero write permission.' },
  ];

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateUser({ name, department, email });
    setSavedMessage(true);
    setTimeout(() => setSavedMessage(false), 2000);
  };

  return (
    <div id="settings_tab_panel" className="p-6 space-y-6 overflow-y-auto max-h-[calc(100vh-4rem)] bg-slate-950 text-slate-100 font-sans">
      
      <div className="flex items-center gap-2.5 pb-4 border-b border-slate-800/60">
        <Settings className="w-5 h-5 text-blue-400" />
        <div>
          <h1 className="text-base font-bold font-display text-white">Security & Corporate Administration</h1>
          <p className="text-[10px] text-slate-500">Configure corporate identity profiles and simulate statutory Role-Based Access Controls (RBAC)</p>
        </div>
      </div>

      <div className="grid md:grid-cols-3 gap-6">
        
        {/* Left Column: Personal Profile Metadata Forms */}
        <div className="md:col-span-1 space-y-5">
          
          <div className="bg-slate-900 border border-slate-800/80 p-5 rounded-xl shadow-lg space-y-4">
            <h3 className="text-xs font-semibold text-white font-mono uppercase tracking-wider flex items-center gap-1.5 pb-2.5 border-b border-slate-800/50">
              <UserIcon className="w-4 h-4 text-blue-400" /> Identity Profile
            </h3>

            {savedMessage && (
              <div className="p-2 bg-emerald-500/15 border border-emerald-500/20 text-emerald-400 text-xs rounded font-mono flex items-center gap-1">
                <CheckCircle className="w-3.5 h-3.5" /> Identity parameters synced!
              </div>
            )}

            <form onSubmit={handleSaveProfile} className="space-y-4 text-xs">
              <div>
                <label className="block text-[10px] font-mono text-slate-400 mb-1 uppercase">Full Name</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-slate-200 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[10px] font-mono text-slate-400 mb-1 uppercase">Corporate Email</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-slate-200 focus:outline-none font-mono"
                />
              </div>

              <div>
                <label className="block text-[10px] font-mono text-slate-400 mb-1 uppercase">Department Division</label>
                <div className="relative">
                  <Building2 className="absolute left-2.5 top-2 w-3.5 h-3.5 text-slate-500" />
                  <input
                    type="text"
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    className="w-full pl-8 pr-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-slate-200 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-mono text-slate-400 mb-1 uppercase">Direct Phone Line</label>
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-slate-200 focus:outline-none font-mono"
                />
              </div>

              <button
                id="save_settings_profile_btn"
                type="submit"
                className="w-full py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg text-xs font-semibold transition-all shadow-md"
              >
                Save Identity Parameters
              </button>
            </form>
          </div>

          <div className="bg-slate-900 border border-slate-800/80 p-5 rounded-xl shadow-lg space-y-4 text-xs">
            <h3 className="text-xs font-semibold text-white font-mono uppercase tracking-wider flex items-center gap-1.5 pb-2.5 border-b border-slate-800/50">
              <BellRing className="w-4 h-4 text-indigo-400" /> Warning Channels
            </h3>
            
            <div className="space-y-3">
              <label className="flex items-center gap-3 cursor-pointer">
                <input 
                  type="checkbox" 
                  checked={emailAlerts} 
                  onChange={(e) => setEmailAlerts(e.target.checked)}
                  className="w-4 h-4 text-blue-500 bg-slate-950 border-slate-800 rounded focus:ring-blue-500"
                />
                <div>
                  <span className="font-semibold text-slate-200 block">Deliver Corporate Email Warnings</span>
                  <span className="text-[10px] text-slate-500 font-mono">Dispatches alerts 30, 15, and 7 days prior to expiry.</span>
                </div>
              </label>

              <label className="flex items-center gap-3 cursor-pointer">
                <input 
                  type="checkbox" 
                  checked={twoFactor} 
                  onChange={(e) => setTwoFactor(e.target.checked)}
                  className="w-4 h-4 text-blue-500 bg-slate-950 border-slate-800 rounded focus:ring-blue-500"
                />
                <div>
                  <span className="font-semibold text-slate-200 block">Enforce 2FA Authorization</span>
                  <span className="text-[10px] text-slate-500 font-mono">Requires secure TOTP verification on critical document purges.</span>
                </div>
              </label>
            </div>
          </div>

          {/* Firebase Active Integration Card */}
          <div className="bg-slate-900 border border-slate-800/80 p-5 rounded-xl shadow-lg space-y-4 text-xs animate-fade-in">
            <h3 className="text-xs font-semibold text-white font-mono uppercase tracking-wider flex items-center gap-2 pb-2.5 border-b border-slate-800/50">
              <span className="flex h-2 w-2 relative">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
              </span>
              Firebase Integration
            </h3>
            
            <div className="space-y-2.5 font-sans text-slate-400">
              <div className="flex justify-between items-center text-[11px] pb-1 border-b border-slate-800/40">
                <span className="text-slate-500">Cloud Status</span>
                <span className="text-emerald-400 font-semibold font-mono text-[10px]">CONNECTED</span>
              </div>
              <div className="flex justify-between items-center text-[11px] pb-1 border-b border-slate-800/40">
                <span className="text-slate-500">Project ID</span>
                <span className="text-slate-200 font-mono text-[10px]">expiry-alert-26-a9703</span>
              </div>
              <div className="flex justify-between items-center text-[11px] pb-1 border-b border-slate-800/40">
                <span className="text-slate-500">Firestore DB ID</span>
                <span className="text-slate-200 font-mono text-[10px] truncate max-w-[130px]" title="ai-studio-expiryalertai-e1cb5b1d-9658-48f0-8457-1594fdad0eda">
                  ai-studio-expiryalertai...
                </span>
              </div>
              <div className="flex justify-between items-center text-[11px]">
                <span className="text-slate-500">Security Rules</span>
                <span className="text-blue-400 font-mono text-[10px]">firestore.rules (Active)</span>
              </div>
              <p className="text-[10px] text-slate-500 leading-normal pt-1.5 font-mono">
                * All active document, log, and user registry modifications are synced automatically to Firestore in real-time.
              </p>
            </div>
          </div>

        </div>

        {/* Right Column: Statutory Role-Based Access Controls (RBAC) Switcher (Takes 2 Columns) */}
        <div className="md:col-span-2 bg-slate-900 border border-slate-800/80 p-5 rounded-xl shadow-lg space-y-4">
          <div className="flex items-center justify-between pb-2.5 border-b border-slate-800/50">
            <h3 className="text-xs font-semibold text-white font-mono uppercase tracking-wider flex items-center gap-1.5">
              <Shield className="w-4 h-4 text-rose-400" /> Statutory Role-Based Access Control (RBAC)
            </h3>
            <span className="text-[9px] font-mono bg-rose-500/10 text-rose-400 border border-rose-500/15 px-2 py-0.5 rounded">
              Auditable Settings
            </span>
          </div>
          
          <p className="text-xs text-slate-400 leading-relaxed">
            Reviewers and auditors can simulate the entire application's operational boundaries by dynamically switching system roles. 
            Modifying authorization settings will instantly restrict page-actions, tables, and security logs dynamically.
          </p>

          <div className="grid sm:grid-cols-2 gap-3.5 pt-2">
            {availableRoles.map((item) => {
              const isCurrent = user.role === item.role;
              return (
                <button
                  key={item.role}
                  id={`role_switch_${item.role.replace(/\s+/g, '_')}`}
                  onClick={() => onUpdateUser({ role: item.role })}
                  className={`p-3.5 text-left rounded-xl border transition-all flex items-start gap-3 relative overflow-hidden ${
                    isCurrent 
                      ? 'bg-blue-500/10 border-blue-500/40 text-white' 
                      : 'bg-slate-950 border-slate-800 hover:border-slate-700 text-slate-400 hover:text-slate-300'
                  }`}
                >
                  <div className="mt-0.5 shrink-0">
                    <Radio className={`w-4 h-4 ${isCurrent ? 'text-blue-400 animate-pulse' : 'text-slate-600'}`} />
                  </div>
                  <div className="space-y-1">
                    <span className="text-xs font-bold font-sans block">{item.role}</span>
                    <p className="text-[10px] leading-normal text-slate-500 font-sans truncate-3-lines">{item.desc}</p>
                  </div>
                  {isCurrent && (
                    <div className="absolute right-0 top-0 bg-blue-500 text-[8px] text-white font-bold font-mono px-1.5 py-0.5 rounded-bl">
                      ACTIVE
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>

      </div>

    </div>
  );
}

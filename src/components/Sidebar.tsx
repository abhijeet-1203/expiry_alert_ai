/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { 
  Shield, 
  LayoutDashboard, 
  FileText, 
  Calendar, 
  TrendingUp, 
  History, 
  MessageSquare, 
  Settings, 
  LogOut,
  UserCheck
} from 'lucide-react';
import { User } from '../types';

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  user: User;
  onLogout: () => void;
}

export default function Sidebar({ activeTab, setActiveTab, user, onLogout }: SidebarProps) {
  const menuItems = [
    { id: 'dashboard', name: 'Executive Dashboard', icon: LayoutDashboard },
    { id: 'records', name: 'Compliance Vault', icon: FileText },
    { id: 'calendar', name: 'Calendar & Timelines', icon: Calendar },
    { id: 'forecast', name: 'Predictive Forecast', icon: TrendingUp },
    { id: 'logs', name: 'Audit Logs', icon: History },
    { id: 'assistant', name: 'AI Compliance Chat', icon: MessageSquare },
  ];

  // Helper to color code user role tag
  const getRoleBadgeColor = (role: string) => {
    switch (role) {
      case 'Super Admin':
        return 'bg-rose-500/10 text-rose-400 border border-rose-500/20';
      case 'Compliance Manager':
        return 'bg-blue-500/10 text-blue-400 border border-blue-500/20';
      case 'Department Manager':
        return 'bg-purple-500/10 text-purple-400 border border-purple-500/20';
      case 'Auditor':
        return 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20';
      default:
        return 'bg-slate-500/10 text-slate-400 border border-slate-500/20';
    }
  };

  return (
    <div id="sidebar_main" className="w-64 bg-slate-950 border-r border-slate-800/80 flex flex-col justify-between h-screen shrink-0 text-slate-300 font-sans z-20">
      
      {/* Brand Header */}
      <div>
        <div className="p-6 border-b border-slate-800/50 flex items-center gap-3">
          <div className="p-1.5 bg-blue-500/10 rounded-lg border border-blue-500/20 text-blue-400">
            <Shield className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-display font-bold text-sm text-white tracking-wide leading-none">Expiry Alert AI</h1>
            <span className="text-[10px] font-mono text-slate-500 tracking-wider uppercase mt-1 block">Enterprise SaaS</span>
          </div>
        </div>

        {/* Navigation Menu */}
        <nav className="p-4 space-y-1 mt-4">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                id={`sidebar_tab_${item.id}`}
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-xs font-medium transition-all text-left ${
                  isActive 
                    ? 'bg-blue-500/10 text-blue-400 border border-blue-500/20 font-semibold' 
                    : 'text-slate-400 hover:text-white hover:bg-slate-900/60 border border-transparent'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-blue-400' : 'text-slate-400'}`} />
                <span>{item.name}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* User profile & controls footer */}
      <div className="p-4 border-t border-slate-800/60 bg-slate-950/80">
        
        {/* User Identity Card */}
        <div className="mb-4 bg-slate-900/40 p-3 rounded-lg border border-slate-800/40">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center text-white text-xs font-bold shrink-0 shadow-md">
              {user.name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <h4 className="text-xs font-semibold text-white truncate leading-none">{user.name}</h4>
              <p className="text-[10px] text-slate-500 truncate font-mono mt-1">{user.email}</p>
            </div>
          </div>
          
          <div className="mt-2.5 flex flex-wrap gap-1 items-center justify-between">
            <span className={`text-[9px] font-mono font-semibold px-2 py-0.5 rounded-md ${getRoleBadgeColor(user.role)}`}>
              {user.role}
            </span>
            <span className="text-[9px] text-slate-500 font-medium truncate max-w-[100px]" title={user.department}>
              {user.department}
            </span>
          </div>
        </div>

        {/* Secondary controls */}
        <div className="space-y-1">
          <button
            id="sidebar_tab_settings"
            onClick={() => setActiveTab('settings')}
            className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg text-[11px] font-medium transition-all text-left ${
              activeTab === 'settings' 
                ? 'bg-slate-800 text-white font-semibold' 
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
            }`}
          >
            <Settings className="w-3.5 h-3.5 text-slate-500" />
            <span>Settings & Access Profiles</span>
          </button>
          
          <button
            id="sidebar_logout_btn"
            onClick={onLogout}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-[11px] font-medium text-rose-400 hover:text-rose-300 hover:bg-rose-500/5 transition-all text-left"
          >
            <LogOut className="w-3.5 h-3.5 text-rose-400" />
            <span>Sign Out Vault</span>
          </button>
        </div>

      </div>

    </div>
  );
}

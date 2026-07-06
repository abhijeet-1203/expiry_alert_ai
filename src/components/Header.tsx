/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  Bell, 
  Search, 
  Sparkles, 
  User as UserIcon, 
  HelpCircle, 
  ChevronDown, 
  ShieldAlert,
  CalendarDays,
  CheckCircle,
  Clock,
  Command
} from 'lucide-react';
import { User, SystemNotification } from '../types';

interface HeaderProps {
  activeTab: string;
  user: User;
  notifications: SystemNotification[];
  onMarkNotificationRead: (id?: string) => void;
  onNaturalSearch: (query: string) => void;
  onSelectDocument: (docId: string) => void;
}

export default function Header({ 
  activeTab, 
  user, 
  notifications, 
  onMarkNotificationRead,
  onNaturalSearch,
  onSelectDocument
}: HeaderProps) {
  const [showNotifications, setShowNotifications] = useState(false);
  const [naturalQuery, setNaturalQuery] = useState('');
  const [searchPlaceholder, setSearchPlaceholder] = useState('Search naturally (e.g., "Show contracts expiring this month")');

  // Rotate placeholders for NLP search to guide users on capability
  useEffect(() => {
    const placeholders = [
      'Search naturally (e.g., "Show contracts expiring this month")',
      'Search naturally (e.g., "Which agreements are high risk?")',
      'Search naturally (e.g., "Insurance expiring this week")',
      'Search naturally (e.g., "Show IT department licenses")',
    ];
    let idx = 0;
    const interval = setInterval(() => {
      idx = (idx + 1) % placeholders.length;
      setSearchPlaceholder(placeholders[idx]);
    }, 6000);
    return () => clearInterval(interval);
  }, []);

  const getTabTitle = (tab: string) => {
    switch (tab) {
      case 'dashboard': return 'Executive Compliance Dashboard';
      case 'records': return 'Document Compliance Vault';
      case 'calendar': return 'Interactive Calendar & Timelines';
      case 'forecast': return 'Predictive Forecast & Workloads';
      case 'logs': return 'Statutory Activity Audit Trails';
      case 'assistant': return 'Expiry Alert AI Executive Assistant';
      case 'settings': return 'System Settings & Profiles';
      default: return 'Enterprise Compliance Ledger';
    }
  };

  const unreadCount = notifications.filter(n => !n.isRead).length;

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!naturalQuery.trim()) return;
    onNaturalSearch(naturalQuery);
  };

  const getNotifIcon = (type: string) => {
    switch (type) {
      case 'critical':
        return <ShieldAlert className="w-4 h-4 text-rose-400" />;
      case 'expiry':
        return <Clock className="w-4 h-4 text-amber-400" />;
      case 'renewal':
        return <CheckCircle className="w-4 h-4 text-emerald-400" />;
      default:
        return <Bell className="w-4 h-4 text-blue-400" />;
    }
  };

  return (
    <header id="header_main" className="h-16 border-b border-slate-800/80 bg-slate-950/80 backdrop-blur px-6 flex items-center justify-between shrink-0 font-sans relative z-30">
      
      {/* Title & Path */}
      <div className="flex flex-col">
        <span className="text-[10px] font-mono text-slate-500 uppercase tracking-wider">Expiry Alert AI</span>
        <h2 className="text-sm font-semibold text-white tracking-tight">{getTabTitle(activeTab)}</h2>
      </div>

      {/* Global Natural Language Query Search Bar */}
      <form onSubmit={handleSearchSubmit} className="hidden md:flex items-center w-full max-w-lg mx-6 relative">
        <div className="relative w-full">
          <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-500" />
          <input
            type="text"
            placeholder={searchPlaceholder}
            value={naturalQuery}
            onChange={(e) => setNaturalQuery(e.target.value)}
            className="w-full pl-9 pr-24 py-1.5 bg-slate-900 border border-slate-800 rounded-lg text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-blue-500/60 focus:ring-1 focus:ring-blue-500/20 transition-all font-sans"
          />
          <div className="absolute right-2.5 top-1.5 flex items-center gap-1.5">
            <span className="text-[9px] font-mono bg-slate-800 text-slate-400 px-1.5 py-0.5 rounded border border-slate-700/60 flex items-center gap-0.5">
              <Command className="w-2.5 h-2.5" /> Enter
            </span>
            <span className="text-[9px] font-mono bg-blue-500/10 text-blue-400 border border-blue-500/15 px-1.5 py-0.5 rounded flex items-center gap-0.5">
              <Sparkles className="w-2.5 h-2.5 animate-pulse-slow" /> NLP
            </span>
          </div>
        </div>
      </form>

      {/* Right Tools Panel */}
      <div className="flex items-center gap-4">
        
        {/* Help Center */}
        <button className="text-slate-400 hover:text-white transition-colors" title="Documentation Manual">
          <HelpCircle className="w-4.5 h-4.5" />
        </button>

        {/* Notification bell and Drawer */}
        <div className="relative">
          <button 
            id="notif_bell_btn"
            onClick={() => setShowNotifications(!showNotifications)}
            className="p-1.5 bg-slate-900 border border-slate-800 rounded-lg text-slate-400 hover:text-white transition-all relative"
          >
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 bg-rose-500 text-[9px] font-bold text-white rounded-full flex items-center justify-center border border-slate-950 animate-bounce">
                {unreadCount}
              </span>
            )}
          </button>

          {showNotifications && (
            <div id="notif_dropdown" className="absolute right-0 mt-3.5 w-80 bg-slate-950 border border-slate-800 rounded-xl shadow-2xl overflow-hidden z-50">
              <div className="p-3.5 border-b border-slate-800/80 flex items-center justify-between">
                <span className="text-xs font-semibold text-white flex items-center gap-1.5">
                  <Bell className="w-3.5 h-3.5 text-blue-400" /> Notifications
                </span>
                {unreadCount > 0 && (
                  <button 
                    onClick={() => onMarkNotificationRead()}
                    className="text-[10px] text-blue-400 hover:underline hover:text-blue-300 font-mono"
                  >
                    Mark All Read
                  </button>
                )}
              </div>

              <div className="max-h-72 overflow-y-auto divide-y divide-slate-800/50">
                {notifications.length === 0 ? (
                  <div className="p-6 text-center text-slate-500 text-xs">
                    No notifications or active alerts.
                  </div>
                ) : (
                  notifications.map((n) => (
                    <div 
                      key={n.id} 
                      className={`p-3 text-xs transition-all hover:bg-slate-900/60 flex items-start gap-2.5 ${n.isRead ? 'opacity-60' : 'bg-slate-900/20'}`}
                    >
                      <div className="mt-0.5 shrink-0">
                        {getNotifIcon(n.type)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className={`text-slate-300 leading-normal ${!n.isRead ? 'font-medium' : ''}`}>
                          {n.message}
                        </p>
                        <div className="mt-1.5 flex items-center justify-between text-[10px] text-slate-500">
                          <span className="font-mono">{new Date(n.timestamp).toLocaleTimeString()}</span>
                          {n.docId && (
                            <button 
                              onClick={() => {
                                onSelectDocument(n.docId!);
                                onMarkNotificationRead(n.id);
                                setShowNotifications(false);
                              }}
                              className="text-blue-400 hover:underline hover:text-blue-300 font-medium"
                            >
                              Inspect Record
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
              
              <div className="p-2 border-t border-slate-800/80 bg-slate-950/90 text-center">
                <span className="text-[10px] text-slate-500 font-mono">AUTHORIZED EXPLICIT ALERTS ONLY</span>
              </div>
            </div>
          )}
        </div>

        {/* Quick User Role Badge */}
        <div className="flex items-center gap-2 border border-slate-800 bg-slate-900/50 pl-2.5 pr-3 py-1 rounded-lg">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
          <div className="text-left leading-none">
            <span className="text-[9px] text-slate-500 font-mono block">SECURE ROLE</span>
            <span className="text-[10px] font-semibold text-slate-300 font-sans">{user.role}</span>
          </div>
        </div>

      </div>

    </header>
  );
}

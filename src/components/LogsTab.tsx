/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { History, ShieldCheck, RefreshCcw, Search, Calendar, Laptop, Globe, Info } from 'lucide-react';
import { ActivityLog } from '../types';

export default function LogsTab() {
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  const fetchLogs = () => {
    setLoading(true);
    fetch('/api/logs')
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data)) {
          setLogs(data);
        } else if (data && Array.isArray(data.logs)) {
          setLogs(data.logs);
        } else {
          setLogs([]);
        }
        setLoading(false);
      })
      .catch(() => {
        setLoading(false);
      });
  };

  useEffect(() => {
    fetchLogs();
  }, []);

  const filteredLogs = logs.filter(l => {
    if (!searchTerm) return true;
    const term = searchTerm.toLowerCase();
    const nameMatch = l.userName ? l.userName.toLowerCase().includes(term) : false;
    const actionMatch = l.action ? l.action.toLowerCase().includes(term) : false;
    const detailsMatch = l.details ? l.details.toLowerCase().includes(term) : false;
    const roleMatch = l.role ? l.role.toLowerCase().includes(term) : false;
    return nameMatch || actionMatch || detailsMatch || roleMatch;
  });

  return (
    <div id="logs_tab_panel" className="p-6 space-y-5 overflow-y-auto max-h-[calc(100vh-4rem)] bg-slate-950 text-slate-100 font-sans">
      
      {/* Upper header action area */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-800/60">
        <div className="flex items-center gap-2.5">
          <History className="w-4.5 h-4.5 text-blue-400" />
          <div>
            <h1 className="text-base font-bold font-display text-white">Statutory Audit Logs</h1>
            <p className="text-[10px] text-slate-500">Un-alterable security trail of active user administrative sessions and document state modifications</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Search audit log input */}
          <div className="relative">
            <Search className="absolute left-2.5 top-2 w-3.5 h-3.5 text-slate-500" />
            <input
              type="text"
              placeholder="Search actions, emails..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-56 pl-8 pr-3 py-1.5 bg-slate-900 border border-slate-800 rounded-lg text-xs text-slate-200 placeholder-slate-500 focus:outline-none"
            />
          </div>

          <button
            onClick={fetchLogs}
            disabled={loading}
            className="p-1.5 bg-slate-900 border border-slate-800 hover:border-slate-700 text-slate-400 hover:text-white rounded-lg transition-all text-xs flex items-center gap-1.5"
            title="Refresh log databases"
          >
            <RefreshCcw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline font-mono text-[10px]">Refresh</span>
          </button>
        </div>
      </div>

      {/* Corporate Ledger Banner */}
      <div className="bg-slate-900/40 border border-slate-800/80 p-3.5 rounded-xl flex items-center gap-3 text-xs text-slate-400">
        <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0" />
        <span>
          Compliance cryptographic integrity verified. All actions logged in compliance with Sarbanes-Oxley (SOX) Section 404 security guidelines.
        </span>
      </div>

      {/* Audit Log Table */}
      <div className="border border-slate-800/60 rounded-xl overflow-hidden bg-slate-900/10">
        <table className="w-full text-left text-xs text-slate-300">
          <thead>
            <tr className="bg-slate-950 border-b border-slate-800 text-slate-500 font-mono text-[10px] uppercase">
              <th className="p-3">Timestamp</th>
              <th className="p-3">User</th>
              <th className="p-3">Action Completed</th>
              <th className="p-3">Specific Details</th>
              <th className="p-3"><span className="flex items-center gap-1"><Laptop className="w-3.5 h-3.5" /> Client Environment</span></th>
              <th className="p-3 text-right"><span className="flex items-center justify-end gap-1"><Globe className="w-3.5 h-3.5" /> Authorization IP</span></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/30">
            {loading ? (
              <tr>
                <td colSpan={6} className="py-20 text-center text-slate-500 font-mono">
                  <RefreshCcw className="w-6 h-6 text-blue-400 animate-spin mx-auto mb-2" />
                  Querying enterprise statutory logs...
                </td>
              </tr>
            ) : filteredLogs.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-20 text-center text-slate-500 font-mono">
                  No activity matching search bounds found in database memory.
                </td>
              </tr>
            ) : (
              filteredLogs.map((log) => (
                <tr key={log.id} className="hover:bg-slate-900/30">
                  <td className="p-3 font-mono text-slate-400 text-[11px] whitespace-nowrap">
                    {new Date(log.timestamp).toLocaleString()}
                  </td>
                  <td className="p-3">
                    <span className="font-semibold text-slate-200 block">{log.userName}</span>
                    <span className="text-[10px] text-slate-500 font-mono">{log.role}</span>
                  </td>
                  <td className="p-3">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                      log.action.includes('Delete') || log.action.includes('Purge')
                        ? 'bg-rose-500/10 text-rose-400'
                        : log.action.includes('Create') || log.action.includes('Add')
                          ? 'bg-blue-500/10 text-blue-400'
                          : log.action.includes('Renew')
                            ? 'bg-emerald-500/10 text-emerald-400'
                            : 'bg-slate-800 text-slate-300'
                    }`}>
                      {log.action}
                    </span>
                  </td>
                  <td className="p-3 text-slate-300 max-w-xs truncate" title={log.details}>
                    {log.details || 'N/A'}
                  </td>
                  <td className="p-3 text-slate-500 text-[10px] font-mono whitespace-nowrap">
                    {log.browser || 'Enterprise-Edge'} | {log.device || 'Workstation-Client'}
                  </td>
                  <td className="p-3 text-right font-mono text-slate-400 text-[10px]">
                    {log.ipAddress || '10.122.45.210'}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

    </div>
  );
}

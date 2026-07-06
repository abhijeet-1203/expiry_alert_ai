/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  FileText, 
  AlertTriangle, 
  Clock, 
  Activity, 
  TrendingUp, 
  Sparkles, 
  RefreshCcw, 
  ArrowUpRight, 
  ShieldCheck, 
  Building2, 
  Coins, 
  HelpCircle,
  CalendarDays
} from 'lucide-react';
import { 
  ResponsiveContainer, 
  AreaChart, 
  Area, 
  BarChart, 
  Bar, 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  Tooltip, 
  PieChart, 
  Pie, 
  Cell, 
  Legend 
} from 'recharts';
import { DocumentRecord, AIExecutiveSummary, User } from '../types';

interface DashboardTabProps {
  documents: DocumentRecord[];
  user: User;
  onSelectDocument: (docId: string) => void;
  onNavigateToTab: (tab: string) => void;
}

export default function DashboardTab({ documents, user, onSelectDocument, onNavigateToTab }: DashboardTabProps) {
  const [summary, setSummary] = useState<AIExecutiveSummary | null>(null);
  const [loadingSummary, setLoadingSummary] = useState(false);

  const fetchSummary = () => {
    setLoadingSummary(true);
    fetch('/api/ai/executive-summary')
      .then(res => res.json())
      .then(data => {
        setSummary(data);
        setLoadingSummary(false);
      })
      .catch(err => {
        console.error("Error fetching AI Summary", err);
        setLoadingSummary(false);
      });
  };

  useEffect(() => {
    fetchSummary();
  }, [documents]);

  const activeDocs = documents.filter(d => !d.isDeleted && !d.isArchived);
  const totalCount = activeDocs.length;
  const activeCount = activeDocs.filter(d => d.status === 'Active').length;
  const expiringSoonCount = activeDocs.filter(d => d.status === 'Expiring Soon').length;
  const expiredCount = activeDocs.filter(d => d.status === 'Expired').length;
  const criticalCount = activeDocs.filter(d => d.status === 'Critical').length;
  const archivedCount = documents.filter(d => d.isArchived && !d.isDeleted).length;

  // Calculate compliance index: 0-100
  // Heavy deduction for expired and critical documents
  const complianceScore = totalCount > 0 
    ? Math.max(0, Math.min(100, Math.round(100 - ((expiredCount * 12 + criticalCount * 8 + expiringSoonCount * 3) / totalCount) * 10)))
    : 100;

  // Organization health score (incorporates total risk averages)
  const avgRiskScore = totalCount > 0
    ? Math.round(activeDocs.reduce((acc, d) => acc + d.riskScore, 0) / totalCount)
    : 0;
  const orgHealthScore = Math.max(0, 100 - avgRiskScore);

  // Compute stats for recharts
  // 1. Category distribution
  const categoriesMap: Record<string, number> = {};
  activeDocs.forEach(d => {
    categoriesMap[d.category] = (categoriesMap[d.category] || 0) + 1;
  });
  const categoryData = Object.keys(categoriesMap).map(cat => ({
    name: cat,
    value: categoriesMap[cat]
  }));

  const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#14b8a6'];

  // 2. Department Risk Analysis
  const deptMap: Record<string, { totalRisk: number; count: number; cost: number }> = {};
  activeDocs.forEach(d => {
    if (!deptMap[d.department]) {
      deptMap[d.department] = { totalRisk: 0, count: 0, cost: 0 };
    }
    deptMap[d.department].totalRisk += d.riskScore;
    deptMap[d.department].count += 1;
    deptMap[d.department].cost += d.renewalCost;
  });
  const deptData = Object.keys(deptMap).map(dept => ({
    name: dept,
    riskScore: Math.round(deptMap[dept].totalRisk / deptMap[dept].count),
    cost: deptMap[dept].cost,
    count: deptMap[dept].count
  })).sort((a,b) => b.riskScore - a.riskScore);

  // 3. Expiry Timeline (Aggregated counts by month for the next 6 months)
  const today = new Date();
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const timelineData = Array.from({ length: 6 }).map((_, i) => {
    const d = new Date(today.getFullYear(), today.getMonth() + i, 1);
    const monthName = months[d.getMonth()] + ' ' + String(d.getFullYear()).substring(2);
    
    // Count docs expiring in this month
    const count = activeDocs.filter(doc => {
      const expDate = new Date(doc.expiryDate);
      return expDate.getMonth() === d.getMonth() && expDate.getFullYear() === d.getFullYear();
    }).length;

    // Aggregate renewal cost in this month
    const cost = activeDocs.filter(doc => {
      const expDate = new Date(doc.expiryDate);
      return expDate.getMonth() === d.getMonth() && expDate.getFullYear() === d.getFullYear();
    }).reduce((sum, doc) => sum + doc.renewalCost, 0);

    return {
      name: monthName,
      expirations: count,
      allocatedCost: cost
    };
  });

  // 4. Vendor distribution list
  const vendorMap: Record<string, number> = {};
  activeDocs.forEach(d => {
    if (d.vendor && d.vendor !== 'N/A') {
      vendorMap[d.vendor] = (vendorMap[d.vendor] || 0) + 1;
    }
  });
  const vendorData = Object.keys(vendorMap).map(v => ({
    name: v,
    value: vendorMap[v]
  })).sort((a,b) => b.value - a.value).slice(0, 5);

  const highRiskDocs = [...activeDocs]
    .filter(d => d.riskScore >= 70 || d.status === 'Critical' || d.status === 'Expired')
    .sort((a,b) => b.riskScore - a.riskScore)
    .slice(0, 5);

  return (
    <div id="dashboard_tab_panel" className="p-6 space-y-6 overflow-y-auto max-h-[calc(100vh-4rem)] bg-slate-950 text-slate-100 font-sans">
      
      {/* Executive KPI Cards Block */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        
        <div className="bg-slate-900 border border-slate-800/80 p-4 rounded-xl flex items-center justify-between shadow-lg">
          <div>
            <span className="text-[10px] font-mono text-slate-500 uppercase tracking-widest block font-bold">Total Records</span>
            <span className="text-2xl font-display font-semibold mt-1 block tracking-tight text-white">{totalCount}</span>
            <span className="text-[9px] text-slate-400 mt-1 block">Active under surveillance</span>
          </div>
          <div className="p-3 bg-blue-500/10 rounded-lg text-blue-400">
            <FileText className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800/80 p-4 rounded-xl flex items-center justify-between shadow-lg">
          <div>
            <span className="text-[10px] font-mono text-slate-500 uppercase tracking-widest block font-bold">Active Licenses</span>
            <span className="text-2xl font-display font-semibold mt-1 block tracking-tight text-emerald-400">{activeCount}</span>
            <span className="text-[9px] text-slate-400 mt-1 block">Valid & certified clean</span>
          </div>
          <div className="p-3 bg-emerald-500/10 rounded-lg text-emerald-400">
            <ShieldCheck className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800/80 p-4 rounded-xl flex items-center justify-between shadow-lg">
          <div>
            <span className="text-[10px] font-mono text-rose-400 uppercase tracking-widest block font-bold">Critical (7d)</span>
            <span className="text-2xl font-display font-semibold mt-1 block tracking-tight text-rose-500">{criticalCount}</span>
            <span className="text-[9px] text-rose-400 mt-1 block">Exceeds threshold limits</span>
          </div>
          <div className="p-3 bg-rose-500/10 rounded-lg text-rose-400">
            <AlertTriangle className="w-5 h-5 animate-pulse" />
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800/80 p-4 rounded-xl flex items-center justify-between shadow-lg">
          <div>
            <span className="text-[10px] font-mono text-amber-500 uppercase tracking-widest block font-bold">Expired (Overdue)</span>
            <span className="text-2xl font-display font-semibold mt-1 block tracking-tight text-amber-500">{expiredCount}</span>
            <span className="text-[9px] text-amber-500 mt-1 block">Immediate action required</span>
          </div>
          <div className="p-3 bg-amber-500/10 rounded-lg text-amber-400">
            <Clock className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800/80 p-4 rounded-xl flex items-center justify-between shadow-lg col-span-2 md:col-span-1">
          <div>
            <span className="text-[10px] font-mono text-slate-500 uppercase tracking-widest block font-bold">Health Score</span>
            <div className="flex items-baseline gap-1 mt-1">
              <span className={`text-2xl font-display font-semibold tracking-tight ${
                orgHealthScore >= 80 ? 'text-emerald-400' : orgHealthScore >= 50 ? 'text-amber-400' : 'text-rose-400'
              }`}>{orgHealthScore}%</span>
            </div>
            <span className="text-[9px] text-slate-400 mt-1 block">Aggregated Risk Target</span>
          </div>
          <div className={`p-3 rounded-lg ${
            orgHealthScore >= 80 ? 'bg-emerald-500/10 text-emerald-400' : 'bg-rose-500/10 text-rose-400'
          }`}>
            <Activity className="w-5 h-5" />
          </div>
        </div>

      </div>

      {/* Interactive Compliance Gauge & AI Executive Summary Section */}
      <div className="grid md:grid-cols-3 gap-6">
        
        {/* Compliance Meter Dial */}
        <div className="bg-slate-900 border border-slate-800/80 rounded-xl p-5 shadow-lg flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xs font-semibold text-slate-300 font-mono tracking-wider uppercase">Compliance Health Dial</h3>
              <span className="text-[10px] font-mono bg-blue-500/10 text-blue-400 px-2 py-0.5 rounded border border-blue-500/15">Real-time</span>
            </div>
            <p className="text-xs text-slate-400">Computes the structural compliance density based on expired contracts and priority weights.</p>
          </div>

          <div className="py-6 flex flex-col items-center justify-center">
            {/* Round dial gauge */}
            <div className="relative w-36 h-36 rounded-full border-4 border-slate-800 flex flex-col items-center justify-center">
              <div className="absolute inset-2 rounded-full border border-dashed border-slate-700/60"></div>
              {/* Colored active stroke */}
              <svg className="absolute w-full h-full transform -rotate-90">
                <circle 
                  cx="72" cy="72" r="64" 
                  stroke={complianceScore >= 80 ? '#10b981' : complianceScore >= 50 ? '#f59e0b' : '#ef4444'} 
                  strokeWidth="6" 
                  fill="transparent" 
                  strokeDasharray="402"
                  strokeDashoffset={402 - (402 * complianceScore) / 100}
                  className="transition-all duration-1000"
                />
              </svg>
              <span className="text-3xl font-display font-bold text-white tracking-tight">{complianceScore}%</span>
              <span className="text-[9px] text-slate-500 font-mono uppercase mt-1">Compliance Rate</span>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-800/60 flex items-center justify-between text-xs text-slate-400">
            <span>Expired deduction: -12%</span>
            <span>Critical deduction: -8%</span>
          </div>
        </div>

        {/* AI Executive Summary Briefing */}
        <div className="bg-slate-900 border border-slate-800/80 rounded-xl p-5 shadow-lg md:col-span-2 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3 border-b border-slate-800/60 pb-3">
              <div className="flex items-center gap-2">
                <div className="p-1.5 bg-blue-500/10 text-blue-400 rounded-md border border-blue-500/15">
                  <Sparkles className="w-4 h-4 animate-pulse-slow" />
                </div>
                <div>
                  <h3 className="text-xs font-semibold text-white font-mono tracking-wider uppercase">AI Executive Analysis</h3>
                  <span className="text-[10px] text-slate-500">Continuous risk tracking & strategic recommendations powered by Gemini 3.5</span>
                </div>
              </div>
              <button 
                onClick={fetchSummary}
                disabled={loadingSummary}
                className="p-1.5 bg-slate-950 border border-slate-800 hover:border-slate-700 text-slate-400 hover:text-white rounded-lg transition-all text-xs flex items-center gap-1.5 disabled:opacity-50"
                title="Refresh summary"
              >
                <RefreshCcw className={`w-3 h-3 ${loadingSummary ? 'animate-spin' : ''}`} />
                <span className="text-[10px] font-mono hidden sm:inline">Refresh Analysis</span>
              </button>
            </div>

            {loadingSummary ? (
              <div className="py-12 flex flex-col items-center justify-center space-y-3">
                <RefreshCcw className="w-6 h-6 text-blue-400 animate-spin" />
                <span className="text-xs text-slate-400 font-mono">Generative AI is auditing active compliance portfolios...</span>
              </div>
            ) : summary ? (
              <div className="space-y-4">
                <p className="text-xs text-slate-300 leading-relaxed font-sans">
                  {summary.summaryText}
                </p>

                {/* Sub row with highest risk departments */}
                {summary.highRiskDepartments && summary.highRiskDepartments.length > 0 && (
                  <div>
                    <h4 className="text-[10px] font-mono text-slate-500 tracking-wider uppercase mb-2">High Risk Areas flagged:</h4>
                    <div className="flex flex-wrap gap-2">
                      {summary.highRiskDepartments.map((dept, idx) => (
                        <div key={idx} className="bg-slate-950 border border-slate-800/80 px-2.5 py-1 rounded-md flex items-center gap-2">
                          <span className="text-xs text-slate-300 font-medium">{dept.department}</span>
                          <span className={`text-xs font-mono font-bold ${
                            dept.riskScore >= 70 ? 'text-rose-400' : dept.riskScore >= 40 ? 'text-amber-400' : 'text-emerald-400'
                          }`}>{dept.riskScore}%</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* AI Prescriptive actions list */}
                {summary.recommendedActions && summary.recommendedActions.length > 0 && (
                  <div>
                    <h4 className="text-[10px] font-mono text-slate-500 tracking-wider uppercase mb-2">AI Prescribed Corrective Actions Today:</h4>
                    <div className="grid sm:grid-cols-2 gap-2">
                      {summary.recommendedActions.map((act, idx) => (
                        <div 
                          key={idx} 
                          onClick={() => act.docId && onSelectDocument(act.docId)}
                          className={`p-2.5 rounded-lg border bg-slate-950/60 transition-all text-left flex flex-col justify-between ${
                            act.docId ? 'hover:border-slate-700 hover:bg-slate-950 cursor-pointer' : ''
                          } ${
                            act.priority === 'High' ? 'border-rose-500/20' : 'border-slate-800'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <span className="text-xs font-semibold text-slate-200 truncate">{act.title}</span>
                            <span className={`text-[8px] font-mono uppercase px-1.5 py-0.5 rounded shrink-0 ${
                              act.priority === 'High' ? 'bg-rose-500/10 text-rose-400 border border-rose-500/25' : 'bg-slate-800 text-slate-400'
                            }`}>{act.priority}</span>
                          </div>
                          <p className="text-[10px] text-slate-400 leading-normal mt-1 truncate-3-lines">{act.description}</p>
                          {act.docId && (
                            <span className="text-[9px] text-blue-400 font-medium flex items-center gap-0.5 mt-2 hover:underline">
                              Manage document <ArrowUpRight className="w-2.5 h-2.5" />
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="p-6 text-center text-slate-500 text-xs">
                Failed to process automated portfolio summary. Press Refresh to re-trigger.
              </div>
            )}
          </div>
        </div>

      </div>

      {/* Interactive Charts Panel (Recharts integration) */}
      <div className="grid md:grid-cols-2 gap-6">
        
        {/* Expirations & Budgets Area/Line Chart */}
        <div className="bg-slate-900 border border-slate-800/80 p-5 rounded-xl shadow-lg">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <CalendarDays className="w-4 h-4 text-blue-400" />
              <div>
                <h3 className="text-xs font-semibold text-white font-mono tracking-wider uppercase">6-Month Renewal Pipeline</h3>
                <p className="text-[10px] text-slate-500">Upcoming document expirations and corresponding budget requirements</p>
              </div>
            </div>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={timelineData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorCost" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <XAxis dataKey="name" stroke="#64748b" fontSize={10} tickLine={false} />
                <YAxis stroke="#64748b" fontSize={10} tickLine={false} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#090d16', border: '1px solid #1e293b', borderRadius: '8px' }}
                  labelStyle={{ color: '#94a3b8', fontSize: '11px', fontFamily: 'monospace' }}
                  itemStyle={{ fontSize: '11px', color: '#fff' }}
                />
                <Area type="monotone" name="Cost ($)" dataKey="allocatedCost" stroke="#3b82f6" fillOpacity={1} fill="url(#colorCost)" />
                <Line type="monotone" name="Expirations" dataKey="expirations" stroke="#10b981" strokeWidth={2} activeDot={{ r: 4 }} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Department Compliance & Risk Analysis (Bar Chart) */}
        <div className="bg-slate-900 border border-slate-800/80 p-5 rounded-xl shadow-lg">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Building2 className="w-4 h-4 text-indigo-400" />
              <div>
                <h3 className="text-xs font-semibold text-white font-mono tracking-wider uppercase">Department Risk & Workload</h3>
                <p className="text-[10px] text-slate-500">Aggregated risk score and total active document counts across divisions</p>
              </div>
            </div>
          </div>

          <div className="h-64 w-full">
            {deptData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-slate-500 text-xs font-mono">No data to display</div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={deptData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <XAxis dataKey="name" stroke="#64748b" fontSize={9} tickLine={false} />
                  <YAxis stroke="#64748b" fontSize={10} tickLine={false} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#090d16', border: '1px solid #1e293b', borderRadius: '8px' }}
                    labelStyle={{ color: '#fff', fontSize: '11px' }}
                    itemStyle={{ fontSize: '11px' }}
                  />
                  <Bar name="Average Risk Score" dataKey="riskScore" fill="#8b5cf6" radius={[4, 4, 0, 0]}>
                    {deptData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.riskScore >= 70 ? '#ef4444' : entry.riskScore >= 40 ? '#f59e0b' : '#10b981'} />
                    ))}
                  </Bar>
                  <Line name="Document Count" type="monotone" dataKey="count" stroke="#3b82f6" strokeWidth={2} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

      </div>

      {/* Categories Distribution & High-Risk Documents Row */}
      <div className="grid md:grid-cols-3 gap-6">
        
        {/* Category Distribution (Donut Chart) */}
        <div className="bg-slate-900 border border-slate-800/80 p-5 rounded-xl shadow-lg flex flex-col justify-between">
          <div>
            <h3 className="text-xs font-semibold text-white font-mono tracking-wider uppercase mb-3">Category Distribution</h3>
            <p className="text-[10px] text-slate-500 mb-4">Total breakdown of documents by regulatory categories</p>
          </div>

          <div className="h-44 w-full relative flex items-center justify-center">
            {categoryData.length === 0 ? (
              <div className="text-slate-500 text-xs font-mono">No active categories</div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryData}
                    cx="50%"
                    cy="50%"
                    innerRadius={45}
                    outerRadius={65}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {categoryData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#090d16', border: '1px solid #1e293b', borderRadius: '8px' }}
                    itemStyle={{ fontSize: '10px', color: '#fff' }}
                  />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>

          <div className="grid grid-cols-2 gap-1.5 text-[10px] text-slate-400 mt-2 font-mono">
            {categoryData.slice(0, 4).map((entry, idx) => (
              <div key={idx} className="flex items-center gap-1.5 truncate">
                <span className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ backgroundColor: COLORS[idx % COLORS.length] }}></span>
                <span className="truncate">{entry.name} ({entry.value})</span>
              </div>
            ))}
          </div>
        </div>

        {/* High Risk Documents Under Supervision (2 Columns width) */}
        <div className="bg-slate-900 border border-slate-800/80 p-5 rounded-xl shadow-lg md:col-span-2 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-xs font-semibold text-white font-mono tracking-wider uppercase">High-Risk Documents Under Surveillance</h3>
                <p className="text-[10px] text-slate-500">Agreements exceeding compliance hazard thresholds requiring immediate attention</p>
              </div>
              <button 
                onClick={() => onNavigateToTab('records')}
                className="text-[11px] text-blue-400 hover:underline font-mono flex items-center gap-1 shrink-0"
              >
                Open Vault <ArrowUpRight className="w-3 h-3" />
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-300">
                <thead>
                  <tr className="border-b border-slate-800/80 text-slate-500 font-mono text-[10px] uppercase">
                    <th className="py-2.5">Document</th>
                    <th className="py-2.5">Department</th>
                    <th className="py-2.5 text-center">Expiry</th>
                    <th className="py-2.5 text-center">Risk Index</th>
                    <th className="py-2.5 text-right">Cost</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/40">
                  {highRiskDocs.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-slate-500">
                        Excellent status. All documents are operate under secure risk limits.
                      </td>
                    </tr>
                  ) : (
                    highRiskDocs.map((doc) => (
                      <tr 
                        key={doc.id} 
                        className="hover:bg-slate-900/40 cursor-pointer group"
                        onClick={() => onSelectDocument(doc.id)}
                      >
                        <td className="py-3 font-medium text-slate-200 group-hover:text-blue-400 transition-colors">
                          <p className="truncate max-w-[180px]">{doc.documentName}</p>
                          <span className="text-[9px] text-slate-500 font-mono">{doc.id} | {doc.category}</span>
                        </td>
                        <td className="py-3 text-slate-400">{doc.department}</td>
                        <td className="py-3 text-center">
                          <span className={`px-1.5 py-0.5 rounded text-[10px] font-mono font-medium ${
                            doc.status === 'Critical' || doc.status === 'Expired' 
                              ? 'bg-rose-500/10 text-rose-400 border border-rose-500/15' 
                              : 'bg-amber-500/10 text-amber-400 border border-amber-500/15'
                          }`}>
                            {doc.expiryDate}
                          </span>
                        </td>
                        <td className="py-3 text-center font-mono font-bold text-rose-400">
                          {doc.riskScore}
                        </td>
                        <td className="py-3 text-right font-mono font-medium text-slate-200">
                          ${doc.renewalCost.toLocaleString()}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

      </div>

    </div>
  );
}

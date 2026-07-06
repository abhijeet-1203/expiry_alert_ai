/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  TrendingUp, 
  Sparkles, 
  Coins, 
  Building2, 
  AlertTriangle, 
  HelpCircle, 
  Activity, 
  FileText, 
  ChevronRight, 
  ArrowUpRight,
  Zap
} from 'lucide-react';
import { DocumentRecord } from '../types';

interface ForecastTabProps {
  documents: DocumentRecord[];
  onSelectDocument: (docId: string) => void;
}

export default function ForecastTab({ documents, onSelectDocument }: ForecastTabProps) {
  const activeDocs = documents.filter(d => !d.isDeleted && !d.isArchived);
  
  // Forecast statistics calculations
  const today = new Date();

  // Helper to filter documents expiring in N days
  const getDocsInThreshold = (days: number) => {
    return activeDocs.filter(d => {
      const exp = new Date(d.expiryDate);
      const diffTime = exp.getTime() - today.getTime();
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      return diffDays >= 0 && diffDays <= days;
    });
  };

  const docs30 = getDocsInThreshold(30);
  const docs60 = getDocsInThreshold(60);
  const docs90 = getDocsInThreshold(90);

  const cost30 = docs30.reduce((acc, d) => acc + d.renewalCost, 0);
  const cost60 = docs60.reduce((acc, d) => acc + d.renewalCost, 0);
  const cost90 = docs90.reduce((acc, d) => acc + d.renewalCost, 0);

  // Department forecasting allocations
  const deptMap: Record<string, { count: number; cost: number; avgRisk: number }> = {};
  activeDocs.forEach(d => {
    if (!deptMap[d.department]) {
      deptMap[d.department] = { count: 0, cost: 0, avgRisk: 0 };
    }
    deptMap[d.department].count += 1;
    deptMap[d.department].cost += d.renewalCost;
    deptMap[d.department].avgRisk += d.riskScore;
  });

  const deptForecast = Object.keys(deptMap).map(dept => ({
    name: dept,
    count: deptMap[dept].count,
    cost: deptMap[dept].cost,
    avgRisk: Math.round(deptMap[dept].avgRisk / deptMap[dept].count)
  })).sort((a,b) => b.cost - a.cost);

  // Highest risk expiring documents forecast
  const upcomingRiskExpiring = [...activeDocs]
    .filter(d => {
      const exp = new Date(d.expiryDate);
      return exp >= today;
    })
    .sort((a,b) => b.riskScore - a.riskScore)
    .slice(0, 5);

  return (
    <div id="forecast_tab_panel" className="p-6 space-y-6 overflow-y-auto max-h-[calc(100vh-4rem)] bg-slate-950 text-slate-100 font-sans">
      
      {/* Intro prompt info */}
      <div className="bg-gradient-to-r from-blue-950/40 via-indigo-950/20 to-slate-950 border border-blue-500/15 p-5 rounded-2xl flex items-center justify-between">
        <div className="space-y-1 max-w-xl">
          <div className="flex items-center gap-2 text-blue-400">
            <Sparkles className="w-4.5 h-4.5 animate-pulse-slow" />
            <span className="text-xs font-semibold font-mono uppercase tracking-widest">Predictive Intelligence Forecast</span>
          </div>
          <h2 className="text-sm font-semibold text-white tracking-tight">Active Liability & Resource Planning</h2>
          <p className="text-xs text-slate-400 leading-relaxed">
            Continuously audits financial pipelines, workloads, and department risk factors over a 30, 60, and 90-day time scope to prevent compliance breaches.
          </p>
        </div>
        <div className="p-3 bg-blue-500/10 text-blue-400 rounded-xl border border-blue-500/15 hidden md:block">
          <TrendingUp className="w-6 h-6" />
        </div>
      </div>

      {/* Threshold Metric cards */}
      <div className="grid md:grid-cols-3 gap-5 font-sans">
        
        {/* 30 Days Forecast */}
        <div className="bg-slate-900 border border-slate-800/80 p-4.5 rounded-xl flex flex-col justify-between space-y-4">
          <div className="flex items-start justify-between">
            <div>
              <span className="text-[10px] font-mono text-slate-500 uppercase tracking-wider block font-bold">30-Day Pipeline</span>
              <span className="text-xl font-semibold mt-1 block tracking-tight text-white">{docs30.length} Records Expiring</span>
            </div>
            <span className="text-[10px] font-mono bg-rose-500/10 text-rose-400 px-2 py-0.5 rounded border border-rose-500/15 font-bold">CRITICAL PHASE</span>
          </div>

          <div className="pt-2 border-t border-slate-800/50 flex items-center justify-between">
            <div>
              <span className="text-[9px] font-mono text-slate-500 uppercase block">RENEWAL EXPENDITURE</span>
              <span className="text-lg font-bold text-rose-400 font-mono">${cost30.toLocaleString()}</span>
            </div>
            <div className="p-2 bg-rose-500/10 text-rose-400 rounded-lg">
              <Coins className="w-4 h-4" />
            </div>
          </div>
        </div>

        {/* 60 Days Forecast */}
        <div className="bg-slate-900 border border-slate-800/80 p-4.5 rounded-xl flex flex-col justify-between space-y-4">
          <div className="flex items-start justify-between">
            <div>
              <span className="text-[10px] font-mono text-slate-500 uppercase tracking-wider block font-bold">60-Day Pipeline</span>
              <span className="text-xl font-semibold mt-1 block tracking-tight text-white">{docs60.length} Records Expiring</span>
            </div>
            <span className="text-[10px] font-mono bg-amber-500/10 text-amber-400 px-2 py-0.5 rounded border border-amber-500/15 font-bold">WARNING PHASE</span>
          </div>

          <div className="pt-2 border-t border-slate-800/50 flex items-center justify-between">
            <div>
              <span className="text-[9px] font-mono text-slate-500 uppercase block">RENEWAL EXPENDITURE</span>
              <span className="text-lg font-bold text-amber-400 font-mono">${cost60.toLocaleString()}</span>
            </div>
            <div className="p-2 bg-amber-500/10 text-amber-400 rounded-lg">
              <Coins className="w-4 h-4" />
            </div>
          </div>
        </div>

        {/* 90 Days Forecast */}
        <div className="bg-slate-900 border border-slate-800/80 p-4.5 rounded-xl flex flex-col justify-between space-y-4">
          <div className="flex items-start justify-between">
            <div>
              <span className="text-[10px] font-mono text-slate-500 uppercase tracking-wider block font-bold">90-Day Pipeline</span>
              <span className="text-xl font-semibold mt-1 block tracking-tight text-white">{docs90.length} Records Expiring</span>
            </div>
            <span className="text-[10px] font-mono bg-blue-500/10 text-blue-400 px-2 py-0.5 rounded border border-blue-500/15 font-bold">SECURE SCOPE</span>
          </div>

          <div className="pt-2 border-t border-slate-800/50 flex items-center justify-between">
            <div>
              <span className="text-[9px] font-mono text-slate-500 uppercase block">RENEWAL EXPENDITURE</span>
              <span className="text-lg font-bold text-blue-400 font-mono">${cost90.toLocaleString()}</span>
            </div>
            <div className="p-2 bg-blue-500/10 text-blue-400 rounded-lg">
              <Coins className="w-4 h-4" />
            </div>
          </div>
        </div>

      </div>

      {/* Breakdown Rows: Department forecasts and high-risk expirations */}
      <div className="grid md:grid-cols-2 gap-6">
        
        {/* Department Forecast & Budget Allocation list */}
        <div className="bg-slate-900 border border-slate-800/80 p-5 rounded-xl shadow-lg flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 mb-3">
              <Building2 className="w-4.5 h-4.5 text-blue-400" />
              <h3 className="text-xs font-semibold text-white font-mono uppercase tracking-wider">Department Liability Forecast</h3>
            </div>
            <p className="text-[10px] text-slate-500 mb-4">Total financial obligations allocated across functional corporate groups</p>

            <div className="space-y-4 max-h-[350px] overflow-y-auto pr-1">
              {deptForecast.length === 0 ? (
                <div className="text-center py-12 text-slate-500 text-xs font-mono">No data allocated</div>
              ) : (
                deptForecast.map((dept, idx) => {
                  const maxCost = Math.max(...deptForecast.map(d => d.cost));
                  const pct = maxCost > 0 ? (dept.cost / maxCost) * 100 : 0;
                  return (
                    <div key={idx} className="space-y-1.5 text-xs">
                      <div className="flex items-center justify-between font-medium">
                        <span className="text-slate-200">{dept.name} ({dept.count} contracts)</span>
                        <span className="text-slate-300 font-mono">${dept.cost.toLocaleString()}</span>
                      </div>
                      
                      {/* Interactive visual progress bar */}
                      <div className="w-full bg-slate-950 rounded-full h-1.5 overflow-hidden">
                        <div 
                          className={`h-full rounded-full transition-all duration-1000 ${
                            dept.avgRisk >= 70 ? 'bg-rose-500' : dept.avgRisk >= 40 ? 'bg-amber-500' : 'bg-blue-500'
                          }`}
                          style={{ width: `${pct}%` }}
                        ></div>
                      </div>

                      <div className="flex items-center justify-between text-[10px] text-slate-500 font-mono">
                        <span>Average Risk: {dept.avgRisk}%</span>
                        <span>Scope share: {Math.round(pct)}%</span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          <div className="pt-3 border-t border-slate-800/60 mt-4 text-center">
            <span className="text-[9px] text-slate-500 font-mono uppercase">Financial forecast computed in real-time</span>
          </div>
        </div>

        {/* Highest Risk Expiring Documents Forecast list */}
        <div className="bg-slate-900 border border-slate-800/80 p-5 rounded-xl shadow-lg flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 mb-3">
              <Zap className="w-4.5 h-4.5 text-rose-400 animate-pulse" />
              <h3 className="text-xs font-semibold text-white font-mono uppercase tracking-wider">Top Liability Risk Expirations</h3>
            </div>
            <p className="text-[10px] text-slate-500 mb-4">Agreements with high compliance hazard scores scheduled to terminate</p>

            <div className="space-y-3 max-h-[350px] overflow-y-auto pr-1">
              {upcomingRiskExpiring.length === 0 ? (
                <div className="text-center py-12 text-slate-500 text-xs font-mono">No risk documents expiring</div>
              ) : (
                upcomingRiskExpiring.map((doc, idx) => (
                  <div 
                    key={idx}
                    onClick={() => onSelectDocument(doc.id)}
                    className="p-3 rounded-lg border border-slate-800 bg-slate-950/40 hover:bg-slate-950 cursor-pointer transition-all text-left flex items-start justify-between group"
                  >
                    <div className="min-w-0 flex-1">
                      <h4 className="text-xs font-semibold text-slate-200 truncate group-hover:text-blue-400 transition-colors">
                        {doc.documentName}
                      </h4>
                      <p className="text-[10px] text-slate-500 font-mono mt-1">{doc.department} | Expiry: {doc.expiryDate}</p>
                    </div>

                    <div className="text-right shrink-0">
                      <span className={`text-xs font-bold font-mono ${
                        doc.riskScore >= 70 ? 'text-rose-400' : 'text-amber-400'
                      }`}>Risk: {doc.riskScore}%</span>
                      <span className="text-[10px] font-mono text-emerald-400 font-medium block mt-1">${doc.renewalCost.toLocaleString()}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="pt-3 border-t border-slate-800/60 mt-4 text-center">
            <span className="text-[9px] text-slate-500 font-mono uppercase">Under active prediction modelling</span>
          </div>
        </div>

      </div>

    </div>
  );
}

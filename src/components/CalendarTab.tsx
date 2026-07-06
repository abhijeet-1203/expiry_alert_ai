/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { 
  Calendar as CalendarIcon, 
  ChevronLeft, 
  ChevronRight, 
  Clock, 
  AlertTriangle, 
  ArrowUpRight, 
  Info,
  CalendarDays,
  FileText
} from 'lucide-react';
import { DocumentRecord } from '../types';

interface CalendarTabProps {
  documents: DocumentRecord[];
  onSelectDocument: (docId: string) => void;
}

export default function CalendarTab({ documents, onSelectDocument }: CalendarTabProps) {
  const activeDocs = documents.filter(d => !d.isDeleted && !d.isArchived);

  // Calendar States (showing current month/year grid)
  const today = new Date();
  const [currentMonth, setCurrentMonth] = useState(today.getMonth());
  const [currentYear, setCurrentYear] = useState(today.getFullYear());

  const months = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const daysOfWeek = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  // Calculate days in the current month
  const getDaysInMonth = (month: number, year: number) => {
    return new Date(year, month + 1, 0).getDate();
  };

  // Calculate the first day of the month (0 = Sunday, 6 = Saturday)
  const getFirstDayOfMonth = (month: number, year: number) => {
    return new Date(year, month, 1).getDay();
  };

  const daysInMonth = getDaysInMonth(currentMonth, currentYear);
  const firstDayIndex = getFirstDayOfMonth(currentMonth, currentYear);

  // Generate calendar cells (padding previous month days if necessary)
  const calendarCells: Array<{ day: number | null; dateString: string | null }> = [];
  
  for (let i = 0; i < firstDayIndex; i++) {
    calendarCells.push({ day: null, dateString: null });
  }

  for (let day = 1; day <= daysInMonth; day++) {
    const dStr = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    calendarCells.push({ day, dateString: dStr });
  }

  // Helper to get active documents expiring on a specific date string
  const getExpirationsOnDate = (dateStr: string) => {
    return activeDocs.filter(d => d.expiryDate === dateStr);
  };

  const handlePrevMonth = () => {
    if (currentMonth === 0) {
      setCurrentMonth(11);
      setCurrentYear(currentYear - 1);
    } else {
      setCurrentMonth(currentMonth - 1);
    }
  };

  const handleNextMonth = () => {
    if (currentMonth === 11) {
      setCurrentMonth(0);
      setCurrentYear(currentYear + 1);
    } else {
      setCurrentMonth(currentMonth + 1);
    }
  };

  const getPriorityBorder = (p: string) => {
    switch (p) {
      case 'Critical': return 'border-l-rose-500 bg-rose-500/5 text-rose-400';
      case 'High': return 'border-l-amber-500 bg-amber-500/5 text-amber-400';
      case 'Medium': return 'border-l-blue-500 bg-blue-500/5 text-blue-400';
      default: return 'border-l-slate-600 bg-slate-900/40 text-slate-400';
    }
  };

  // Group chronologically for the Timeline View (next 90 days)
  const timelineDocs = [...activeDocs]
    .filter(d => {
      const exp = new Date(d.expiryDate);
      const diffTime = exp.getTime() - today.getTime();
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      return diffDays >= -30 && diffDays <= 90; // expiring within next 90 days or expired last 30 days
    })
    .sort((a,b) => new Date(a.expiryDate).getTime() - new Date(b.expiryDate).getTime());

  return (
    <div id="calendar_tab_panel" className="p-6 space-y-6 overflow-y-auto max-h-[calc(100vh-4rem)] bg-slate-950 text-slate-100 font-sans">
      
      {/* Upper Grid Layout: Calendar on Left, Upcoming Alerts Timeline list on Right */}
      <div className="grid lg:grid-cols-3 gap-6">
        
        {/* Interactive Calendar Month Grid (Takes 2 Columns) */}
        <div className="bg-slate-900 border border-slate-800/80 p-5 rounded-xl shadow-lg lg:col-span-2 flex flex-col justify-between">
          <div>
            {/* Header controls */}
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-800/60">
              <div className="flex items-center gap-2">
                <CalendarDays className="w-4.5 h-4.5 text-blue-400" />
                <h3 className="text-xs font-semibold text-white font-mono uppercase tracking-wider">Expiry Calendar Ledger</h3>
              </div>
              
              <div className="flex items-center gap-2.5">
                <button 
                  onClick={handlePrevMonth}
                  className="p-1.5 bg-slate-950 border border-slate-800 hover:border-slate-700 text-slate-400 hover:text-white rounded-lg transition-all"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <span className="text-xs font-bold text-slate-200 font-mono tracking-wide min-w-[120px] text-center">
                  {months[currentMonth]} {currentYear}
                </span>
                <button 
                  onClick={handleNextMonth}
                  className="p-1.5 bg-slate-950 border border-slate-800 hover:border-slate-700 text-slate-400 hover:text-white rounded-lg transition-all"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Calendar Grid */}
            <div className="grid grid-cols-7 gap-1.5 text-center">
              {/* Days of week headers */}
              {daysOfWeek.map(d => (
                <div key={d} className="text-[10px] font-mono text-slate-500 uppercase tracking-widest py-1 font-semibold">{d}</div>
              ))}

              {/* Day cells */}
              {calendarCells.map((cell, idx) => {
                const expirations = cell.dateString ? getExpirationsOnDate(cell.dateString) : [];
                const hasExpirations = expirations.length > 0;
                const isDayToday = cell.dateString === today.toISOString().substring(0, 10);

                return (
                  <div 
                    key={idx}
                    className={`min-h-[80px] p-1.5 border border-slate-800/40 rounded-lg text-left flex flex-col justify-between transition-all ${
                      cell.day === null ? 'bg-slate-950/20 opacity-30 border-transparent' : 'bg-slate-900/60'
                    } ${isDayToday ? 'ring-1 ring-blue-500/50 bg-blue-500/5 border-blue-500/20' : ''}`}
                  >
                    <div className="flex justify-between items-center text-[10px] font-mono font-semibold">
                      <span className={isDayToday ? 'text-blue-400' : 'text-slate-400'}>
                        {cell.day}
                      </span>
                      {hasExpirations && (
                        <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse"></span>
                      )}
                    </div>

                    <div className="space-y-1 mt-1 flex-1 overflow-y-auto max-h-[55px]">
                      {expirations.slice(0, 2).map(doc => (
                        <div 
                          key={doc.id}
                          onClick={() => onSelectDocument(doc.id)}
                          className={`text-[9px] px-1 py-0.5 rounded border-l-2 truncate cursor-pointer hover:brightness-110 font-sans tracking-tight leading-none ${getPriorityBorder(doc.priority)}`}
                          title={`${doc.documentName} (${doc.id})`}
                        >
                          {doc.documentName}
                        </div>
                      ))}
                      {expirations.length > 2 && (
                        <div className="text-[8px] text-slate-500 text-center font-mono font-medium">
                          +{expirations.length - 2} more
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="pt-4 border-t border-slate-800/60 mt-4 flex items-center justify-between text-[10px] text-slate-500 font-mono">
            <span>Click any calendar item to open inspection side panel.</span>
            <div className="flex gap-3">
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded bg-rose-500"></span> Critical</span>
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded bg-amber-500"></span> High</span>
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded bg-blue-500"></span> Medium</span>
            </div>
          </div>
        </div>

        {/* Vertical Timeline View (Takes 1 Column) */}
        <div className="bg-slate-900 border border-slate-800/80 p-5 rounded-xl shadow-lg flex flex-col justify-between h-full">
          <div>
            <h3 className="text-xs font-semibold text-white font-mono uppercase tracking-wider mb-1">Chronological Expiry Pipeline</h3>
            <p className="text-[10px] text-slate-500 mb-4">Immediate statutory terminations structured chronologically</p>

            <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
              {timelineDocs.length === 0 ? (
                <div className="py-20 text-center text-slate-500 text-xs font-mono">
                  No expiring documents in current timeframe limits.
                </div>
              ) : (
                timelineDocs.map((doc) => {
                  const isPast = new Date(doc.expiryDate) < today;
                  return (
                    <div 
                      key={doc.id}
                      onClick={() => onSelectDocument(doc.id)}
                      className={`p-3 rounded-lg border bg-slate-950/40 hover:bg-slate-950 transition-all cursor-pointer text-left flex gap-3 items-start group ${
                        isPast ? 'border-rose-500/20' : 'border-slate-800'
                      }`}
                    >
                      <div className="mt-0.5 shrink-0">
                        {doc.status === 'Critical' || doc.status === 'Expired' ? (
                          <AlertTriangle className="w-4 h-4 text-rose-400" />
                        ) : (
                          <Clock className="w-4 h-4 text-amber-400" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between text-[10px] font-mono mb-1 text-slate-400">
                          <span className={isPast ? 'text-rose-400 font-bold' : 'text-slate-300'}>{doc.expiryDate}</span>
                          <span className="text-[9px] uppercase px-1 rounded bg-slate-900 text-slate-500 border border-slate-800">{doc.priority}</span>
                        </div>
                        <h4 className="text-xs font-medium text-slate-200 truncate group-hover:text-blue-400 transition-colors">
                          {doc.documentName}
                        </h4>
                        <div className="mt-1.5 flex items-center justify-between text-[9px] text-slate-500 font-mono">
                          <span>{doc.department}</span>
                          <span className="text-emerald-400 font-bold">${doc.renewalCost.toLocaleString()}</span>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          <div className="pt-3 border-t border-slate-800/60 mt-3 text-center">
            <span className="text-[9px] text-slate-500 font-mono uppercase tracking-widest">AUTHORIZED CHRONO LEDGER VIEW</span>
          </div>
        </div>

      </div>

    </div>
  );
}

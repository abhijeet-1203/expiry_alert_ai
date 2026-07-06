/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  FileText, 
  Plus, 
  Search, 
  Filter, 
  Trash2, 
  Archive, 
  Clock, 
  Sparkles, 
  ChevronRight, 
  AlertCircle, 
  RefreshCcw, 
  CheckCircle, 
  User as UserIcon, 
  Tag, 
  Building2, 
  Coins, 
  X, 
  Eye, 
  ArrowLeftRight, 
  Calendar,
  AlertTriangle,
  Upload,
  FileSpreadsheet,
  Download,
  Check,
  Zap,
  HelpCircle
} from 'lucide-react';
import { DocumentRecord, User, UserRole } from '../types';

interface RecordsTabProps {
  documents: DocumentRecord[];
  user: User;
  onRefreshDocs: () => void;
  selectedDocId: string | null;
  setSelectedDocId: (id: string | null) => void;
  onUpdateDocumentStatus: (id: string, action: 'archive' | 'restore' | 'delete' | 'renew' | 'purge') => void;
  onBulkImport: (csvContent: string) => void;
}

export default function RecordsTab({ 
  documents, 
  user, 
  onRefreshDocs, 
  selectedDocId, 
  setSelectedDocId,
  onUpdateDocumentStatus,
  onBulkImport
}: RecordsTabProps) {
  // General Table States
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDept, setSelectedDept] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedPriority, setSelectedPriority] = useState('');
  const [showArchived, setShowArchived] = useState(false);
  const [sortBy, setSortBy] = useState<'expiryDate' | 'renewalCost' | 'riskScore' | 'documentName'>('expiryDate');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');

  // Form Creation/Editing States
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [formDocId, setFormDocId] = useState<string | null>(null);
  
  // Document field states
  const [docName, setDocName] = useState('');
  const [docCategory, setDocCategory] = useState('Regulatory Certifications');
  const [docDept, setDocDept] = useState('Enterprise Compliance');
  const [docVendor, setDocVendor] = useState('');
  const [docOwner, setDocOwner] = useState(user.name);
  const [docExpiry, setDocExpiry] = useState('');
  const [docCost, setDocCost] = useState('15000');
  const [docPriority, setDocPriority] = useState<'Low' | 'Medium' | 'High' | 'Critical'>('Medium');
  const [docNotes, setDocNotes] = useState('');
  const [docContentText, setDocContentText] = useState(''); // Simulated file text for OCR extraction
  const [customCategory, setCustomCategory] = useState('');

  // Automatically calculate priority from expiry date based on enterprise thresholds
  useEffect(() => {
    if (docExpiry) {
      const today = new Date();
      const expiry = new Date(docExpiry);
      if (!isNaN(expiry.getTime())) {
        const diffTime = expiry.getTime() - today.getTime();
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        if (diffDays <= 30) {
          setDocPriority('Critical');
        } else if (diffDays <= 90) {
          setDocPriority('High');
        } else if (diffDays <= 180) {
          setDocPriority('Medium');
        } else {
          setDocPriority('Low');
        }
      }
    }
  }, [docExpiry]);

  // AI Inspection Panel States
  const [activeAnalysisTab, setActiveAnalysisTab] = useState<'kpi' | 'reminders' | 'duplicates' | 'ocr'>('kpi');
  const [riskLoading, setRiskLoading] = useState(false);
  const [riskResult, setRiskResult] = useState<{
    riskScore: number;
    riskCategory: string;
    reasoning: string;
    regulatoryImpact: string;
    mitigationStrategy: string;
    businessImpactAnalysis?: string;
    delayProbability?: string;
    predictedDelayDays?: number;
  } | null>(null);

  const [reminderLoading, setReminderLoading] = useState(false);
  const [reminderSchedule, setReminderSchedule] = useState<Array<{
    alertDate: string;
    recipientRole: string;
    channel: string;
    urgency: string;
    message: string;
  }> | null>(null);

  const [ocrLoading, setOcrLoading] = useState(false);
  const [ocrExtractedData, setOcrExtractedData] = useState<{
    documentName?: string;
    category?: string;
    renewalCost?: number;
    expiryDate?: string;
    priority?: string;
    vendor?: string;
    confidenceScore?: number;
    extractedMetadata?: Record<string, string>;
  } | null>(null);

  const [duplicateCheckLoading, setDuplicateCheckLoading] = useState(false);
  const [detectedDuplicates, setDetectedDuplicates] = useState<Array<{
    existingRecordId: string;
    existingRecordName: string;
    confidence: number;
    matchedFields: string[];
  }> | null>(null);

  // Bulk Import File States
  const [showImportDialog, setShowImportDialog] = useState(false);
  const [importCsvInput, setImportCsvInput] = useState('');
  const [importedStatusMessage, setImportedStatusMessage] = useState('');

  // Handle document selection change to pull AI statistics
  const activeSelectedDoc = documents.find(d => d.id === selectedDocId);

  useEffect(() => {
    if (activeSelectedDoc) {
      setRiskResult(null);
      setReminderSchedule(null);
      setDetectedDuplicates(null);
      setOcrExtractedData(null);
      setActiveAnalysisTab('kpi');
    }
  }, [selectedDocId]);

  // Load Risk & Delay Prediction using standard express API
  const fetchAIRiskAnalysis = (id: string) => {
    setRiskLoading(true);
    fetch(`/api/ai/risk-analysis/${id}`)
      .then(res => res.json())
      .then(data => {
        setRiskResult(data);
        setRiskLoading(false);
      })
      .catch(() => {
        setRiskLoading(false);
      });
  };

  // Load Smart Reminders
  const fetchAISmartReminders = (id: string) => {
    setReminderLoading(true);
    fetch(`/api/ai/reminders-schedule/${id}`)
      .then(res => res.json())
      .then(data => {
        setReminderSchedule(data.schedule || []);
        setReminderLoading(false);
      })
      .catch(() => {
        setReminderLoading(false);
      });
  };

  // Trigger simulated duplicate detection
  const triggerDuplicateDetection = (id: string) => {
    setDuplicateCheckLoading(true);
    fetch(`/api/ai/duplicate-detect/${id}`)
      .then(res => res.json())
      .then(data => {
        setDetectedDuplicates(data.duplicates || []);
        setDuplicateCheckLoading(false);
      })
      .catch(() => {
        setDuplicateCheckLoading(false);
      });
  };

  // Filter calculations
  const departments = Array.from(new Set(documents.map(d => d.department)));
  const categories = Array.from(new Set(documents.map(d => d.category)));

  const filteredDocs = documents
    .filter(doc => {
      // Soft deletion status
      if (doc.isDeleted) return false;
      
      // Archived filter
      if (showArchived) {
        if (!doc.isArchived) return false;
      } else {
        if (doc.isArchived) return false;
      }

      // Dropdowns
      if (selectedDept && doc.department !== selectedDept) return false;
      if (selectedStatus && doc.status !== selectedStatus) return false;
      if (selectedCategory && doc.category !== selectedCategory) return false;
      if (selectedPriority && doc.priority !== selectedPriority) return false;

      // Text search
      if (searchQuery) {
        const query = searchQuery.toLowerCase();
        return (
          doc.documentName.toLowerCase().includes(query) ||
          doc.id.toLowerCase().includes(query) ||
          doc.vendor.toLowerCase().includes(query) ||
          doc.owner.toLowerCase().includes(query) ||
          (doc.notes && doc.notes.toLowerCase().includes(query))
        );
      }

      return true;
    })
    .sort((a, b) => {
      let valA: any = a[sortBy];
      let valB: any = b[sortBy];

      if (typeof valA === 'string') {
        valA = valA.toLowerCase();
        valB = valB.toLowerCase();
      }

      if (valA < valB) return sortOrder === 'asc' ? -1 : 1;
      if (valA > valB) return sortOrder === 'asc' ? 1 : -1;
      return 0;
    });

  // Export compliant CSV file download client-side
  const handleExportCSV = () => {
    const headers = ['ID', 'DocumentName', 'Category', 'Department', 'Vendor', 'Owner', 'ExpiryDate', 'RenewalCost', 'Priority', 'Status', 'RiskScore'];
    const rows = filteredDocs.map(d => [
      d.id,
      `"${d.documentName.replace(/"/g, '""')}"`,
      d.category,
      d.department,
      `"${d.vendor.replace(/"/g, '""')}"`,
      d.owner,
      d.expiryDate,
      d.renewalCost,
      d.priority,
      d.status,
      d.riskScore
    ]);

    const csvContent = "data:text/csv;charset=utf-8," 
      + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `ExpiryAlertAI_Compliance_Report_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Submit standard document create/update fields
  const handleSaveDocument = (e: React.FormEvent) => {
    e.preventDefault();
    if (!docName || !docExpiry) {
      alert("Please fill in Document Name and Expiry Date.");
      return;
    }

    const payload = {
      documentName: docName,
      category: docCategory === 'Other' ? (customCategory || 'Other') : docCategory,
      department: docDept,
      vendor: docVendor || 'N/A',
      owner: docOwner || user.name,
      expiryDate: docExpiry,
      renewalCost: Number(docCost),
      priority: docPriority,
      notes: docNotes,
      simulatedFileText: docContentText
    };

    const url = isEditMode && formDocId ? `/api/documents/${formDocId}` : '/api/documents';
    const method = isEditMode ? 'PUT' : 'POST';

    fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    })
      .then(res => res.json())
      .then(data => {
        if (data.success) {
          setIsFormOpen(false);
          setIsEditMode(false);
          setFormDocId(null);
          onRefreshDocs();
          if (data.document) {
            setSelectedDocId(data.document.id);
          }
        } else {
          alert("Error: " + data.error);
        }
      })
      .catch(err => {
        alert("Operation failed due to API connectivity");
      });
  };

  // Set values to edit document
  const openEditForm = (doc: DocumentRecord) => {
    setIsEditMode(true);
    setFormDocId(doc.id);
    setDocName(doc.documentName);
    
    const predefinedCategories = [
      "Regulatory Certifications",
      "SaaS Subscriptions",
      "Hardware Maintenance agreements",
      "Office Lease deeds",
      "Statutory Board Resolutions",
      "Nondisclosure Agreements",
      "Consulting Agreements"
    ];
    if (predefinedCategories.includes(doc.category)) {
      setDocCategory(doc.category);
      setCustomCategory('');
    } else {
      setDocCategory('Other');
      setCustomCategory(doc.category);
    }

    setDocDept(doc.department);
    setDocVendor(doc.vendor);
    setDocOwner(doc.owner);
    setDocExpiry(doc.expiryDate);
    setDocCost(String(doc.renewalCost));
    setDocPriority(doc.priority);
    setDocNotes(doc.notes || '');
    setIsFormOpen(true);
  };

  const openCreateForm = () => {
    setIsEditMode(false);
    setFormDocId(null);
    setDocName('');
    setDocCategory('Regulatory Certifications');
    setCustomCategory('');
    setDocDept(user.department || 'Enterprise Compliance');
    setDocVendor('');
    setDocOwner(user.name);
    setDocExpiry('');
    setDocCost('15000');
    setDocPriority('Medium');
    setDocNotes('');
    setDocContentText('');
    setIsFormOpen(true);
  };

  // OCR Upload handler which reads any file as Base64 and posts to `/api/ai/ocr-extract`
  const handleOcrFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setOcrLoading(true);
    setOcrExtractedData(null);

    const reader = new FileReader();
    reader.onload = (evt) => {
      const dataUrl = evt.target?.result as string || '';
      const commaIndex = dataUrl.indexOf(',');
      const base64Data = commaIndex !== -1 ? dataUrl.substring(commaIndex + 1) : '';

      fetch('/api/ai/ocr-extract', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          base64Data, 
          mimeType: file.type || 'application/octet-stream', 
          fileName: file.name 
        })
      })
        .then(res => res.json())
        .then(data => {
          if (data.success && data.metadata) {
            setOcrExtractedData(data.metadata);
            
            // Autofill document fields!
            if (data.metadata.documentName) {
              setDocName(data.metadata.documentName);
            } else {
              setDocName(file.name.substring(0, file.name.lastIndexOf('.')) || file.name);
            }
 
            const predefinedCategories = [
              "Regulatory Certifications",
              "SaaS Subscriptions",
              "Hardware Maintenance agreements",
              "Office Lease deeds",
              "Statutory Board Resolutions",
              "Nondisclosure Agreements",
              "Consulting Agreements"
            ];
            
            if (data.metadata.category) {
              if (predefinedCategories.includes(data.metadata.category)) {
                setDocCategory(data.metadata.category);
                setCustomCategory('');
              } else {
                setDocCategory('Other');
                setCustomCategory(data.metadata.category);
              }
            }
            
            if (data.metadata.vendor) setDocVendor(data.metadata.vendor);
            if (data.metadata.renewalCost !== undefined && data.metadata.renewalCost !== null) setDocCost(String(data.metadata.renewalCost));
            if (data.metadata.priority) setDocPriority(data.metadata.priority);
            if (data.metadata.notes) setDocNotes(data.metadata.notes);
            if (data.metadata.department) setDocDept(data.metadata.department);
 
            if (data.extractedText) {
               setDocContentText(data.extractedText);
            } else {
               setDocContentText(`[Extracted Binary Meta / Analyzed ${file.name}]`);
            }
          } else {
            alert("Warning: AI Extraction ran into an issue (" + (data.error || "empty response") + "). Please verify the fields and enter values manually.");
            // Set reasonable default values without overwriting expiry or cost
            setDocName(file.name.substring(0, file.name.lastIndexOf('.')) || file.name);
            setDocVendor("Extracted Vendor");
            setDocPriority("Medium");
            setDocDept("Compliance");
          }
          setOcrLoading(false);
        })
        .catch((err) => {
          console.error("OCR API error:", err);
          alert("Network or Server error occurred during extraction. Please fill in the metadata manually.");
          setDocName(file.name.substring(0, file.name.lastIndexOf('.')) || file.name);
          setDocVendor("Draft Vendor");
          setOcrLoading(false);
        });
    };
    reader.readAsDataURL(file);
  };

  const handleCustomBulkImport = () => {
    if (!importCsvInput.trim()) return;
    onBulkImport(importCsvInput);
    setImportCsvInput('');
    setImportedStatusMessage('Import dispatched successfully! Documents loaded into memory.');
    setTimeout(() => {
      setShowImportDialog(false);
      setImportedStatusMessage('');
    }, 2000);
  };

  // Helper colors
  const getPriorityColor = (p: string) => {
    switch (p) {
      case 'Critical': return 'text-rose-500 bg-rose-500/10 border border-rose-500/20';
      case 'High': return 'text-amber-500 bg-amber-500/10 border border-amber-500/20';
      case 'Medium': return 'text-blue-500 bg-blue-500/10 border border-blue-500/20';
      default: return 'text-slate-400 bg-slate-400/10 border border-slate-400/20';
    }
  };

  const getStatusColor = (s: string) => {
    switch (s) {
      case 'Critical': return 'text-rose-400 bg-rose-500/15';
      case 'Expired': return 'text-amber-400 bg-amber-500/15';
      case 'Expiring Soon': return 'text-orange-400 bg-orange-500/15';
      default: return 'text-emerald-400 bg-emerald-500/15';
    }
  };

  // Role permissions checker
  const canModify = (role: UserRole) => {
    return role === 'Super Admin' || role === 'Compliance Manager' || role === 'Department Manager';
  };

  return (
    <div id="records_tab_panel" className="flex h-[calc(100vh-4rem)] bg-slate-950 text-slate-100 font-sans relative">
      
      {/* Left: Main Vault Records List */}
      <div className="flex-1 p-6 flex flex-col h-full overflow-hidden">
        
        {/* Action Header bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-5 pb-4 border-b border-slate-800/60">
          <div className="flex items-center gap-3">
            <h1 className="text-base font-bold font-display text-white">Compliance Records Registry</h1>
            <span className="text-xs text-slate-500 font-mono bg-slate-900 border border-slate-800 px-2.5 py-0.5 rounded-full">
              {filteredDocs.length} of {documents.filter(d => !d.isDeleted).length} records displayed
            </span>
          </div>

          <div className="flex items-center gap-2">
            
            <button
              id="show_archived_toggle"
              onClick={() => setShowArchived(!showArchived)}
              className={`px-3 py-1.5 border rounded-lg text-xs font-medium font-mono flex items-center gap-1.5 transition-all ${
                showArchived 
                  ? 'bg-amber-500/15 border-amber-500/30 text-amber-400' 
                  : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
              }`}
            >
              <Archive className="w-3.5 h-3.5" />
              <span>{showArchived ? 'Viewing Archived' : 'Show Archives'}</span>
            </button>

            <button
              id="import_csv_dialog_btn"
              onClick={() => setShowImportDialog(true)}
              className="p-1.5 bg-slate-900 border border-slate-800 hover:border-slate-700 text-slate-400 hover:text-white rounded-lg transition-all text-xs flex items-center gap-1.5"
              title="Bulk Import compliance database via CSV"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span className="hidden sm:inline font-mono">Bulk Import</span>
            </button>

            <button
              id="export_csv_btn"
              onClick={handleExportCSV}
              className="p-1.5 bg-slate-900 border border-slate-800 hover:border-slate-700 text-slate-400 hover:text-white rounded-lg transition-all text-xs flex items-center gap-1.5"
              title="Export filtered records as CSV standard spreadsheet"
            >
              <Download className="w-4 h-4" />
              <span className="hidden sm:inline font-mono">Export CSV</span>
            </button>

            {canModify(user.role) && (
              <button
                id="create_record_btn"
                onClick={openCreateForm}
                className="px-3.5 py-1.5 bg-blue-500 hover:bg-blue-600 active:scale-[0.98] text-white rounded-lg text-xs font-semibold shadow-lg shadow-blue-500/15 transition-all flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                <span>Add Record</span>
              </button>
            )}

          </div>
        </div>

        {/* Dynamic Filters panel */}
        <div className="bg-slate-900/50 border border-slate-800/80 rounded-xl p-4 mb-4 grid grid-cols-2 md:grid-cols-5 gap-3">
          
          {/* General Search Input */}
          <div className="relative col-span-2 md:col-span-1">
            <Search className="absolute left-2.5 top-2 w-3.5 h-3.5 text-slate-500" />
            <input
              type="text"
              placeholder="Search ID, name, owner..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-blue-500/50"
            />
          </div>

          {/* Department Filter */}
          <div>
            <select
              value={selectedDept}
              onChange={(e) => setSelectedDept(e.target.value)}
              className="w-full px-2.5 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs text-slate-300 focus:outline-none"
            >
              <option value="">All Departments</option>
              {departments.map(d => <option key={d} value={d}>{d}</option>)}
            </select>
          </div>

          {/* Category Filter */}
          <div>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full px-2.5 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs text-slate-300 focus:outline-none"
            >
              <option value="">All Categories</option>
              {categories.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>

          {/* Priority Filter */}
          <div>
            <select
              value={selectedPriority}
              onChange={(e) => setSelectedPriority(e.target.value)}
              className="w-full px-2.5 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs text-slate-300 focus:outline-none"
            >
              <option value="">All Priorities</option>
              <option value="Critical">Critical</option>
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </select>
          </div>

          {/* Status Filter */}
          <div>
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="w-full px-2.5 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs text-slate-300 focus:outline-none"
            >
              <option value="">All Statuses</option>
              <option value="Active">Active</option>
              <option value="Expiring Soon">Expiring Soon</option>
              <option value="Expired">Expired</option>
              <option value="Critical">Critical (Overdue)</option>
            </select>
          </div>

        </div>

        {/* Database List Table */}
        <div className="flex-1 overflow-auto border border-slate-800/60 rounded-xl bg-slate-900/10">
          <table className="w-full text-left text-xs text-slate-300 border-collapse">
            <thead>
              <tr className="bg-slate-950 border-b border-slate-800 text-slate-500 font-mono text-[10px] uppercase tracking-wider sticky top-0 z-10">
                <th className="p-3 text-center w-12">Action</th>
                <th className="p-3">
                  <button onClick={() => { setSortBy('documentName'); setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc'); }} className="flex items-center gap-1 hover:text-white font-mono">
                    Document Name {sortBy === 'documentName' && (sortOrder === 'asc' ? '↑' : '↓')}
                  </button>
                </th>
                <th className="p-3">Department</th>
                <th className="p-3">
                  <button onClick={() => { setSortBy('expiryDate'); setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc'); }} className="flex items-center gap-1 hover:text-white font-mono">
                    Expiry Date {sortBy === 'expiryDate' && (sortOrder === 'asc' ? '↑' : '↓')}
                  </button>
                </th>
                <th className="p-3 text-center">Priority</th>
                <th className="p-3 text-center">Status</th>
                <th className="p-3 text-center">
                  <button onClick={() => { setSortBy('riskScore'); setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc'); }} className="flex items-center gap-1 hover:text-white font-mono">
                    Risk {sortBy === 'riskScore' && (sortOrder === 'asc' ? '↑' : '↓')}
                  </button>
                </th>
                <th className="p-3 text-right">
                  <button onClick={() => { setSortBy('renewalCost'); setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc'); }} className="flex items-center gap-1 hover:text-white font-mono">
                    Renewal Cost {sortBy === 'renewalCost' && (sortOrder === 'asc' ? '↑' : '↓')}
                  </button>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/40">
              {filteredDocs.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-20 text-center text-slate-500 font-mono">
                    No active documents located matching selected constraints.
                  </td>
                </tr>
              ) : (
                filteredDocs.map((doc) => {
                  const isSelected = selectedDocId === doc.id;
                  return (
                    <tr 
                      key={doc.id}
                      onClick={() => setSelectedDocId(doc.id)}
                      className={`cursor-pointer transition-all ${
                        isSelected 
                          ? 'bg-blue-500/10 text-white border-l-2 border-l-blue-500 font-medium' 
                          : 'hover:bg-slate-900/40'
                      }`}
                    >
                      <td className="p-3 text-center">
                        <button 
                          onClick={(e) => { e.stopPropagation(); setSelectedDocId(doc.id); }}
                          className={`p-1.5 rounded-lg border transition-all ${
                            isSelected 
                              ? 'bg-blue-500 border-blue-400 text-white' 
                              : 'bg-slate-900 border-slate-800 text-slate-500 hover:text-white hover:border-slate-700'
                          }`}
                          title="Inspect document analysis"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                      </td>
                      <td className="p-3">
                        <div className="font-semibold text-slate-100 max-w-[200px] truncate">{doc.documentName}</div>
                        <div className="text-[10px] text-slate-500 font-mono flex items-center gap-1 mt-0.5">
                          <span>{doc.id}</span>
                          <span>•</span>
                          <span className="truncate max-w-[120px]">{doc.category}</span>
                        </div>
                      </td>
                      <td className="p-3 text-slate-400">{doc.department}</td>
                      <td className="p-3 font-mono text-[11px] text-slate-200">{doc.expiryDate}</td>
                      <td className="p-3 text-center">
                        <span className={`px-2 py-0.5 rounded-md text-[9px] font-mono font-semibold ${getPriorityColor(doc.priority)}`}>
                          {doc.priority}
                        </span>
                      </td>
                      <td className="p-3 text-center">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-medium ${getStatusColor(doc.status)}`}>
                          {doc.status}
                        </span>
                      </td>
                      <td className="p-3 text-center">
                        <span className={`font-mono font-bold ${
                          doc.riskScore >= 70 ? 'text-rose-400' : doc.riskScore >= 40 ? 'text-amber-400' : 'text-emerald-400'
                        }`}>
                          {doc.riskScore}
                        </span>
                      </td>
                      <td className="p-3 text-right font-mono font-semibold text-slate-200">
                        ${doc.renewalCost.toLocaleString()}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

      </div>

      {/* Right: AI Inspections & Actions Drawer Panel */}
      {activeSelectedDoc ? (
        <div id="inspector_panel" className="w-96 bg-slate-950 border-l border-slate-800 flex flex-col h-full shrink-0 relative z-10 shadow-2xl">
          
          {/* Inspector Header */}
          <div className="p-4 border-b border-slate-800/80 bg-slate-900/30 flex items-center justify-between">
            <div>
              <span className="text-[9px] font-mono text-blue-400 font-semibold uppercase tracking-widest block">Document Inspector</span>
              <h3 className="text-sm font-semibold text-white truncate max-w-[240px] mt-0.5" title={activeSelectedDoc.documentName}>
                {activeSelectedDoc.documentName}
              </h3>
            </div>
            <button 
              onClick={() => setSelectedDocId(null)}
              className="p-1.5 hover:bg-slate-900 text-slate-400 hover:text-white rounded-lg transition-all"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Quick Field Attributes Rows */}
          <div className="p-4 border-b border-slate-800/60 bg-slate-900/10 space-y-2">
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="bg-slate-900/60 p-2 rounded-lg border border-slate-800/40">
                <span className="text-[10px] text-slate-500 font-mono block">DIVISION</span>
                <span className="font-semibold text-slate-200 flex items-center gap-1.5 mt-0.5">
                  <Building2 className="w-3.5 h-3.5 text-blue-400" /> {activeSelectedDoc.department}
                </span>
              </div>
              <div className="bg-slate-900/60 p-2 rounded-lg border border-slate-800/40">
                <span className="text-[10px] text-slate-500 font-mono block">RENEWAL VALUE</span>
                <span className="font-semibold text-emerald-400 flex items-center gap-1.5 mt-0.5 font-mono">
                  <Coins className="w-3.5 h-3.5" /> ${activeSelectedDoc.renewalCost.toLocaleString()}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="bg-slate-900/60 p-2 rounded-lg border border-slate-800/40">
                <span className="text-[10px] text-slate-500 font-mono block">DOCUMENT OWNER</span>
                <span className="font-medium text-slate-300 flex items-center gap-1.5 mt-0.5">
                  <UserIcon className="w-3.5 h-3.5 text-indigo-400" /> {activeSelectedDoc.owner}
                </span>
              </div>
              <div className="bg-slate-900/60 p-2 rounded-lg border border-slate-800/40">
                <span className="text-[10px] text-slate-500 font-mono block">EXPIRATION</span>
                <span className="font-medium text-amber-400 flex items-center gap-1.5 mt-0.5 font-mono">
                  <Calendar className="w-3.5 h-3.5" /> {activeSelectedDoc.expiryDate}
                </span>
              </div>
            </div>

            {activeSelectedDoc.vendor && activeSelectedDoc.vendor !== 'N/A' && (
              <div className="bg-slate-900/30 p-2 rounded-lg border border-slate-800/30 text-xs">
                <span className="text-[10px] text-slate-500 font-mono block">VENDOR PARTNER</span>
                <span className="font-medium text-slate-300 mt-0.5 block">{activeSelectedDoc.vendor}</span>
              </div>
            )}
          </div>

          {/* AI Inspection Navigation tabs */}
          <div className="flex border-b border-slate-800/80 bg-slate-950 font-mono text-[10px]">
            <button
              onClick={() => setActiveAnalysisTab('kpi')}
              className={`flex-1 py-2.5 text-center transition-all border-b-2 ${
                activeAnalysisTab === 'kpi' ? 'text-blue-400 border-b-blue-500 bg-slate-900/30' : 'text-slate-500 border-b-transparent hover:text-slate-300'
              }`}
            >
              AI Risks
            </button>
            <button
              onClick={() => {
                setActiveAnalysisTab('reminders');
                if (!reminderSchedule) fetchAISmartReminders(activeSelectedDoc.id);
              }}
              className={`flex-1 py-2.5 text-center transition-all border-b-2 ${
                activeAnalysisTab === 'reminders' ? 'text-blue-400 border-b-blue-500 bg-slate-900/30' : 'text-slate-500 border-b-transparent hover:text-slate-300'
              }`}
            >
              Alert Engine
            </button>
            <button
              onClick={() => {
                setActiveAnalysisTab('duplicates');
                if (!detectedDuplicates) triggerDuplicateDetection(activeSelectedDoc.id);
              }}
              className={`flex-1 py-2.5 text-center transition-all border-b-2 ${
                activeAnalysisTab === 'duplicates' ? 'text-blue-400 border-b-blue-500 bg-slate-900/30' : 'text-slate-500 border-b-transparent hover:text-slate-300'
              }`}
            >
              Duplicates
            </button>
            <button
              onClick={() => setActiveAnalysisTab('ocr')}
              className={`flex-1 py-2.5 text-center transition-all border-b-2 ${
                activeAnalysisTab === 'ocr' ? 'text-blue-400 border-b-blue-500 bg-slate-900/30' : 'text-slate-500 border-b-transparent hover:text-slate-300'
              }`}
            >
              OCR Extract
            </button>
          </div>

          {/* Tab contents area */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            
            {/* AI Risk Score, Reasoning & predictions */}
            {activeAnalysisTab === 'kpi' && (
              <div className="space-y-4">
                
                {/* Trigger AI Run button */}
                {!riskResult && !riskLoading && (
                  <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-4 text-center space-y-3">
                    <Sparkles className="w-6 h-6 text-blue-400 mx-auto animate-pulse-slow" />
                    <div>
                      <h4 className="text-xs font-semibold text-white font-mono uppercase">AI Risk Audit Available</h4>
                      <p className="text-[10px] text-slate-400 mt-1">Audit statutory risks, predicted delay durations, and regulatory legal impacts.</p>
                    </div>
                    <button
                      id="audit_ai_btn"
                      onClick={() => fetchAIRiskAnalysis(activeSelectedDoc.id)}
                      className="px-4 py-1.5 bg-blue-500 hover:bg-blue-600 text-white text-xs font-semibold rounded-lg transition-all shadow-md inline-flex items-center gap-1.5"
                    >
                      <Sparkles className="w-3.5 h-3.5" /> Execute Audit Engine
                    </button>
                  </div>
                )}

                {riskLoading && (
                  <div className="py-12 text-center space-y-3">
                    <RefreshCcw className="w-6 h-6 text-blue-400 animate-spin mx-auto" />
                    <span className="text-xs text-slate-400 font-mono">Running risk predictive simulations via Gemini...</span>
                  </div>
                )}

                {riskResult && (
                  <div className="space-y-4">
                    
                    {/* Scores cards row */}
                    <div className="grid grid-cols-2 gap-2 font-sans">
                      <div className="bg-slate-900/70 border border-slate-800 p-3 rounded-lg text-center">
                        <span className="text-[9px] font-mono text-slate-500 block uppercase font-bold">AI Risk Score</span>
                        <span className={`text-xl font-bold font-display mt-0.5 block ${
                          riskResult.riskScore >= 70 ? 'text-rose-400' : riskResult.riskScore >= 40 ? 'text-amber-400' : 'text-emerald-400'
                        }`}>{riskResult.riskScore}%</span>
                        <span className="text-[9px] text-slate-400 mt-1 block">{riskResult.riskCategory} Risk</span>
                      </div>

                      <div className="bg-slate-900/70 border border-slate-800 p-3 rounded-lg text-center">
                        <span className="text-[9px] font-mono text-slate-500 block uppercase font-bold">Renewal Delay</span>
                        <span className="text-xl font-bold font-display mt-0.5 block text-indigo-400">
                          {riskResult.predictedDelayDays ? `+${riskResult.predictedDelayDays} Days` : '0 Days'}
                        </span>
                        <span className="text-[9px] text-slate-400 mt-1 block">Prob: {riskResult.delayProbability || 'Low'}</span>
                      </div>
                    </div>

                    {/* Reasoning paragraph */}
                    <div className="bg-slate-900/40 border border-slate-800 p-3 rounded-lg space-y-2 text-xs">
                      <h4 className="font-bold text-slate-200 font-mono text-[10px] uppercase tracking-wider flex items-center gap-1">
                        <AlertTriangle className="w-3.5 h-3.5 text-rose-400" /> Hazard Assessment Reasoning
                      </h4>
                      <p className="text-slate-300 leading-relaxed text-[11px] font-sans">{riskResult.reasoning}</p>
                    </div>

                    {/* Regulatory Impact */}
                    <div className="bg-slate-900/40 border border-slate-800 p-3 rounded-lg space-y-2 text-xs">
                      <h4 className="font-bold text-slate-200 font-mono text-[10px] uppercase tracking-wider flex items-center gap-1">
                        <AlertCircle className="w-3.5 h-3.5 text-amber-400" /> Regulatory Legal Impact
                      </h4>
                      <p className="text-slate-300 leading-relaxed text-[11px] font-sans">{riskResult.regulatoryImpact}</p>
                    </div>

                    {/* Mitigation Strategy */}
                    <div className="bg-slate-900/40 border border-slate-800 p-3 rounded-lg space-y-2 text-xs">
                      <h4 className="font-bold text-slate-200 font-mono text-[10px] uppercase tracking-wider flex items-center gap-1">
                        <CheckCircle className="w-3.5 h-3.5 text-emerald-400" /> Prescribed Mitigation Strategy
                      </h4>
                      <p className="text-slate-300 leading-relaxed text-[11px] font-sans">{riskResult.mitigationStrategy}</p>
                    </div>

                    {riskResult.businessImpactAnalysis && (
                      <div className="bg-slate-900/40 border border-slate-800 p-3 rounded-lg space-y-2 text-xs">
                        <h4 className="font-bold text-slate-200 font-mono text-[10px] uppercase tracking-wider flex items-center gap-1">
                          <Coins className="w-3.5 h-3.5 text-blue-400" /> Business Impact Analysis
                        </h4>
                        <p className="text-slate-300 leading-relaxed text-[11px] font-sans">{riskResult.businessImpactAnalysis}</p>
                      </div>
                    )}

                  </div>
                )}

              </div>
            )}

            {/* Smart reminder scheduler */}
            {activeAnalysisTab === 'reminders' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-semibold text-slate-300 font-mono uppercase">Predictive Alert Engine</h4>
                  <span className="text-[9px] font-mono bg-blue-500/10 text-blue-400 border border-blue-500/15 px-2 py-0.5 rounded">Smart</span>
                </div>

                {reminderLoading && (
                  <div className="py-12 text-center space-y-3">
                    <RefreshCcw className="w-5 h-5 text-blue-400 animate-spin mx-auto" />
                    <span className="text-xs text-slate-400 font-mono">Formulating smart alert intervals based on priority...</span>
                  </div>
                )}

                {reminderSchedule && reminderSchedule.length === 0 && (
                  <div className="p-4 text-center text-slate-500 text-xs">No notifications scheduled.</div>
                )}

                {reminderSchedule && reminderSchedule.map((rem, idx) => (
                  <div key={idx} className="bg-slate-900 border border-slate-800 p-3 rounded-lg relative overflow-hidden">
                    {/* Urgency left bar indicator */}
                    <div className={`absolute left-0 top-0 bottom-0 w-1 ${
                      rem.urgency === 'Critical' ? 'bg-rose-500' : rem.urgency === 'High' ? 'bg-amber-500' : 'bg-blue-500'
                    }`}></div>

                    <div className="pl-2">
                      <div className="flex justify-between items-center text-xs">
                        <span className="font-mono text-[11px] font-semibold text-slate-200">{rem.alertDate}</span>
                        <span className={`text-[8px] font-mono uppercase px-1.5 py-0.5 rounded ${
                          rem.urgency === 'Critical' ? 'bg-rose-500/10 text-rose-400' : rem.urgency === 'High' ? 'bg-amber-500/10 text-amber-400' : 'bg-blue-500/10 text-blue-400'
                        }`}>{rem.urgency}</span>
                      </div>
                      <p className="text-[11px] text-slate-300 mt-2 font-sans leading-normal">{rem.message}</p>
                      <div className="mt-2.5 pt-2.5 border-t border-slate-800/60 flex items-center justify-between text-[9px] text-slate-500 font-mono">
                        <span>Recipient: {rem.recipientRole}</span>
                        <span>Via: {rem.channel}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Duplicates check and resolve */}
            {activeAnalysisTab === 'duplicates' && (
              <div className="space-y-4">
                <h4 className="text-xs font-semibold text-slate-300 font-mono uppercase">Duplicate Record Audit</h4>
                <p className="text-[10px] text-slate-500">Cross-analyzes indices to identify potential redundancies or overlapping agreements.</p>

                {duplicateCheckLoading && (
                  <div className="py-12 text-center space-y-3">
                    <RefreshCcw className="w-5 h-5 text-blue-400 animate-spin mx-auto" />
                    <span className="text-xs text-slate-400 font-mono">Analyzing vector similarity overlaps...</span>
                  </div>
                )}

                {detectedDuplicates && detectedDuplicates.length === 0 && (
                  <div className="bg-emerald-500/10 border border-emerald-500/20 p-4 rounded-xl text-center space-y-2">
                    <CheckCircle className="w-5 h-5 text-emerald-400 mx-auto" />
                    <h5 className="text-xs font-semibold text-emerald-400 font-mono uppercase">Vault clean</h5>
                    <p className="text-[10px] text-slate-400">Zero duplicate entries detected for this compliance record.</p>
                  </div>
                )}

                {detectedDuplicates && detectedDuplicates.map((dup, idx) => (
                  <div key={idx} className="bg-slate-900 border border-slate-800 p-3 rounded-lg space-y-2 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-slate-200 truncate max-w-[180px]" title={dup.existingRecordName}>
                        {dup.existingRecordName}
                      </span>
                      <span className="text-[10px] text-rose-400 font-bold font-mono">
                        {Math.round(dup.confidence * 100)}% Match
                      </span>
                    </div>
                    <p className="text-[10px] text-slate-500">Potential duplicate of: <span className="font-mono text-slate-400">{dup.existingRecordId}</span></p>
                    <div className="flex flex-wrap gap-1 mt-1">
                      {dup.matchedFields.map((f, fIdx) => (
                        <span key={fIdx} className="bg-slate-950 border border-slate-800/80 text-[8px] font-mono text-slate-400 px-1.5 py-0.5 rounded">
                          {f}
                        </span>
                      ))}
                    </div>

                    <div className="pt-2 border-t border-slate-800/60 flex gap-2">
                      <button 
                        onClick={() => setSelectedDocId(dup.existingRecordId)}
                        className="flex-1 py-1 bg-slate-950 hover:bg-slate-900 border border-slate-800 text-slate-300 rounded text-[10px] font-mono"
                      >
                        Inspect Overlap
                      </button>
                      <button 
                        onClick={() => alert(`Merge simulation triggered between ${activeSelectedDoc.id} and ${dup.existingRecordId}`)}
                        className="flex-1 py-1 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 text-rose-400 rounded text-[10px] font-mono font-bold"
                      >
                        Resolve Overlap
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* OCR Extractor & Document Intelligence */}
            {activeAnalysisTab === 'ocr' && (
              <div className="space-y-4">
                <h4 className="text-xs font-semibold text-slate-300 font-mono uppercase">OCR Document Extraction</h4>
                <p className="text-[10px] text-slate-500">
                  Submit real agreement draft text below to predict regulatory priority, category, renewal costs, and expiry periods.
                </p>

                <div className="border border-slate-800 rounded-lg p-3 bg-slate-900/40 space-y-3">
                  <label className="block text-[9px] font-mono text-slate-400 uppercase">Input file text draft</label>
                  <textarea
                    rows={4}
                    placeholder="E.g., 'This Services Agreement is executed on 12th Jan 2026, expiring three years from executing date. Expected licensing subscription values at $45,000 annually payable to IBM corp...'"
                    value={docContentText}
                    onChange={(e) => setDocContentText(e.target.value)}
                    className="w-full p-2 bg-slate-950 border border-slate-800 rounded text-xs text-slate-300 focus:outline-none"
                  />

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => {
                        setOcrLoading(true);
                        setOcrExtractedData(null);
                        fetch('/api/ai/ocr-extract', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({ fileText: docContentText, fileName: activeSelectedDoc.documentName })
                        })
                          .then(res => res.json())
                          .then(data => {
                            if (data.success && data.metadata) {
                              setOcrExtractedData(data.metadata);
                            }
                            setOcrLoading(false);
                          })
                          .catch(() => setOcrLoading(false));
                      }}
                      disabled={ocrLoading || !docContentText.trim()}
                      className="flex-1 py-1.5 bg-blue-500 hover:bg-blue-600 disabled:opacity-50 text-white font-semibold text-xs rounded transition-all flex items-center justify-center gap-1.5"
                    >
                      <Sparkles className="w-3.5 h-3.5" /> Analyze Draft Text
                    </button>
                  </div>
                </div>

                {ocrLoading && (
                  <div className="py-6 text-center space-y-2">
                    <RefreshCcw className="w-4 h-4 text-blue-400 animate-spin mx-auto" />
                    <span className="text-[10px] text-slate-500 font-mono block">Extracting variables...</span>
                  </div>
                )}

                {ocrExtractedData && (
                  <div className="bg-slate-900 border border-slate-800 p-3 rounded-lg space-y-2.5 text-xs">
                    <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                      <span className="font-semibold text-slate-200">Extracted Schema</span>
                      <span className="text-[9px] font-mono text-emerald-400 font-bold bg-emerald-500/10 border border-emerald-500/15 px-2 py-0.5 rounded">
                        Confidence {Math.round((ocrExtractedData.confidenceScore || 0.94) * 100)}%
                      </span>
                    </div>

                    <div className="space-y-1.5 text-[11px]">
                      <div className="flex justify-between">
                        <span className="text-slate-500">Predicted Name:</span>
                        <span className="text-slate-200 font-medium truncate max-w-[150px]">{ocrExtractedData.documentName}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Predicted Category:</span>
                        <span className="text-slate-200 font-medium">{ocrExtractedData.category}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Predicted Cost:</span>
                        <span className="text-emerald-400 font-semibold font-mono">${ocrExtractedData.renewalCost?.toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Predicted Expiry Date:</span>
                        <span className="text-amber-400 font-medium font-mono">{ocrExtractedData.expiryDate}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Predicted Partner:</span>
                        <span className="text-slate-200 font-medium">{ocrExtractedData.vendor}</span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

          </div>

          {/* Action buttons drawer footer */}
          <div className="p-4 border-t border-slate-800/80 bg-slate-950/90 space-y-2.5">
            
            {/* Quick Renew & Quick Archive bar */}
            <div className="grid grid-cols-2 gap-2">
              <button
                id="renew_record_action_btn"
                onClick={() => {
                  if (confirm("Proceed with 1-Year automatic renewal cycle extension?")) {
                    onUpdateDocumentStatus(activeSelectedDoc.id, 'renew');
                  }
                }}
                className="py-1.5 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/25 text-emerald-400 rounded-lg text-xs font-semibold font-mono flex items-center justify-center gap-1 transition-all"
              >
                <Check className="w-3.5 h-3.5" /> Renew Document
              </button>

              <button
                id="archive_record_action_btn"
                onClick={() => {
                  const act = activeSelectedDoc.isArchived ? 'restore' : 'archive';
                  if (confirm(`Proceed with document ${act}?`)) {
                    onUpdateDocumentStatus(activeSelectedDoc.id, act);
                  }
                }}
                className="py-1.5 bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 rounded-lg text-xs font-semibold font-mono flex items-center justify-center gap-1 transition-all"
              >
                <Archive className="w-3.5 h-3.5 text-slate-500" /> 
                {activeSelectedDoc.isArchived ? 'Restore doc' : 'Archive doc'}
              </button>
            </div>

            {/* Edit / Soft Delete bar */}
            {canModify(user.role) && (
              <div className="flex items-center justify-between gap-2">
                <button
                  id="edit_record_action_btn"
                  onClick={() => openEditForm(activeSelectedDoc)}
                  className="flex-1 py-1.5 bg-blue-500/10 hover:bg-blue-500/20 border border-blue-500/20 text-blue-400 rounded-lg text-xs font-semibold font-mono transition-all"
                >
                  Edit Metadata
                </button>

                <button
                  id="delete_record_action_btn"
                  onClick={() => {
                    if (confirm("Proceed with document soft-deletion? You can recover files via Super Admin console.")) {
                      onUpdateDocumentStatus(activeSelectedDoc.id, 'delete');
                    }
                  }}
                  className="p-1.5 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 text-rose-400 rounded-lg transition-all"
                  title="Soft delete this document"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            )}

            {user.role === 'Super Admin' && (
              <button
                id="purge_record_action_btn"
                onClick={() => {
                  if (confirm("CRITICAL WARNING: This completely purges this document record from the enterprise database. This action is irreversible. Proceed?")) {
                    onUpdateDocumentStatus(activeSelectedDoc.id, 'purge');
                  }
                }}
                className="w-full py-1 text-[9px] bg-rose-950/20 hover:bg-rose-950/50 text-rose-500 hover:text-rose-400 border border-rose-900/30 rounded font-mono transition-all"
              >
                Super Admin Purge Record
              </button>
            )}

          </div>

        </div>
      ) : null}

      {/* Center Modal: Form creation / edit drawer */}
      {isFormOpen && (
        <div id="form_modal_overlay" className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div id="form_modal_container" className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-xl shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
            
            <div className="p-4 border-b border-slate-800/80 bg-slate-950/40 flex items-center justify-between">
              <h3 className="text-xs font-semibold text-white font-mono uppercase">
                {isEditMode ? 'Modify Statutory Metadata' : 'Register New Compliance Record'}
              </h3>
              <button 
                onClick={() => setIsFormOpen(false)}
                className="p-1 hover:bg-slate-800 text-slate-400 hover:text-white rounded-lg transition-all"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveDocument} className="p-5 space-y-4 max-h-[75vh] overflow-y-auto">
              
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-mono text-slate-400 mb-1.5 uppercase">Document Title *</label>
                  <input
                    type="text"
                    required
                    placeholder="IBM Cloud Platform Agreement"
                    value={docName}
                    onChange={(e) => setDocName(e.target.value)}
                    className="w-full px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs text-slate-200 focus:outline-none focus:border-blue-500/60"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-mono text-slate-400 mb-1.5 uppercase">Regulatory Category *</label>
                  <select
                    value={docCategory}
                    onChange={(e) => setDocCategory(e.target.value)}
                    className="w-full px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs text-slate-300 focus:outline-none"
                  >
                    <option value="Regulatory Certifications">Regulatory Certifications</option>
                    <option value="SaaS Subscriptions">SaaS Subscriptions</option>
                    <option value="Hardware Maintenance agreements">Hardware Maintenance agreements</option>
                    <option value="Office Lease deeds">Office Lease deeds</option>
                    <option value="Statutory Board Resolutions">Statutory Board Resolutions</option>
                    <option value="Nondisclosure Agreements">Nondisclosure Agreements</option>
                    <option value="Consulting Agreements">Consulting Agreements</option>
                    <option value="Other">Other</option>
                  </select>
                  {docCategory === 'Other' && (
                    <div className="mt-2.5 animate-fade-in">
                      <label className="block text-[10px] font-mono text-slate-400 mb-1.5 uppercase">Specify Custom Category *</label>
                      <input
                        type="text"
                        required
                        placeholder="Enter custom category..."
                        value={customCategory}
                        onChange={(e) => setCustomCategory(e.target.value)}
                        className="w-full px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs text-slate-200 focus:outline-none focus:border-blue-500/60"
                      />
                    </div>
                  )}
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-mono text-slate-400 mb-1.5 uppercase">Assigned Department</label>
                  <select
                    value={docDept}
                    onChange={(e) => setDocDept(e.target.value)}
                    className="w-full px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs text-slate-300 focus:outline-none"
                  >
                    <option value="Enterprise Compliance">Enterprise Compliance</option>
                    <option value="IT Operations">IT Operations</option>
                    <option value="Legal & Corporate Affairs">Legal & Corporate Affairs</option>
                    <option value="Human Resources">Human Resources</option>
                    <option value="Finance & Accounting">Finance & Accounting</option>
                    <option value="Procurement">Procurement</option>
                    <option value="Operations">Operations</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-mono text-slate-400 mb-1.5 uppercase">Third Party Vendor</label>
                  <input
                    type="text"
                    placeholder="IBM Corp, Microsoft, AWS..."
                    value={docVendor}
                    onChange={(e) => setDocVendor(e.target.value)}
                    className="w-full px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs text-slate-200 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-mono text-slate-400 mb-1.5 uppercase">Expiration Date *</label>
                  <input
                    type="date"
                    required
                    value={docExpiry}
                    onChange={(e) => setDocExpiry(e.target.value)}
                    className="w-full px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs text-slate-200 font-mono focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-mono text-slate-400 mb-1.5 uppercase">Annual Renewal Cost ($)</label>
                  <input
                    type="number"
                    value={docCost}
                    onChange={(e) => setDocCost(e.target.value)}
                    className="w-full px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs text-slate-200 font-mono focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-mono text-slate-400 mb-1.5 uppercase">Contract Owner</label>
                  <input
                    type="text"
                    value={docOwner}
                    onChange={(e) => setDocOwner(e.target.value)}
                    className="w-full px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs text-slate-200 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-mono text-slate-400 mb-1.5 uppercase">Priority Weight</label>
                  <select
                    value={docPriority}
                    onChange={(e) => setDocPriority(e.target.value as any)}
                    className="w-full px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs text-slate-300 focus:outline-none"
                  >
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                    <option value="Critical">Critical</option>
                  </select>
                </div>
              </div>

              {/* OCR File Attachment simulator */}
              {!isEditMode && (
                <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[9px] font-mono text-blue-400 font-semibold uppercase tracking-widest flex items-center gap-1">
                      <Zap className="w-3.5 h-3.5 text-blue-400 animate-pulse" /> OCR Auto-extraction Engine
                    </span>
                    <span className="text-[8px] text-slate-500 font-mono">OPTIONAL</span>
                  </div>
                  <p className="text-[10px] text-slate-400">
                    Upload an agreement document (PDF, Word, Image, Excel, CSV, or Text) to let Gemini extract dates, custom categories, vendor, and cost parameters automatically!
                  </p>
                  
                  <div className="flex items-center justify-center w-full">
                    <label className="flex flex-col items-center justify-center w-full h-16 border-2 border-slate-800 border-dashed rounded-lg cursor-pointer bg-slate-900/40 hover:bg-slate-900/80 transition-all">
                      <div className="flex flex-col items-center justify-center pt-2">
                        <Upload className="w-5 h-5 text-slate-500" />
                        <p className="text-[10px] text-slate-500 font-mono mt-1"><span className="font-semibold text-blue-400">Click to upload</span> compliance document</p>
                      </div>
                      <input 
                        type="file" 
                        accept=".txt,.doc,.docx,.pdf,image/*,.csv,.xls,.xlsx" 
                        className="hidden" 
                        onChange={handleOcrFileChange} 
                      />
                    </label>
                  </div>

                  {ocrLoading && (
                    <div className="text-center py-1 flex items-center justify-center gap-1.5 text-[10px] text-slate-400 font-mono">
                      <RefreshCcw className="w-3.5 h-3.5 text-blue-400 animate-spin" /> Analyzing file components...
                    </div>
                  )}

                  {ocrExtractedData && (
                    <div className="text-[10px] text-emerald-400 font-mono bg-emerald-500/10 border border-emerald-500/15 p-2 rounded flex items-center gap-1.5">
                      <Check className="w-3.5 h-3.5" /> Core parameters extracted and synced automatically!
                    </div>
                  )}
                </div>
              )}

              <div>
                <label className="block text-[10px] font-mono text-slate-400 mb-1.5 uppercase">Administrative Notes</label>
                <textarea
                  rows={2}
                  placeholder="Administrative references, internal tickets, legal clauses, or renewal negotiation comments..."
                  value={docNotes}
                  onChange={(e) => setDocNotes(e.target.value)}
                  className="w-full px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs text-slate-200 focus:outline-none"
                />
              </div>

              <div className="pt-4 border-t border-slate-800/60 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsFormOpen(false)}
                  className="px-4 py-2 bg-slate-950 hover:bg-slate-900 text-slate-400 border border-slate-800 rounded-lg text-xs font-mono transition-all"
                >
                  Cancel
                </button>
                <button
                  id="save_document_submit_btn"
                  type="submit"
                  className="px-5 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg text-xs font-semibold transition-all shadow-lg shadow-blue-500/15"
                >
                  {isEditMode ? 'Save Changes' : 'Register Contract'}
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

      {/* CSV Bulk Import Dialog */}
      {showImportDialog && (
        <div id="csv_import_modal_overlay" className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="p-4 border-b border-slate-800/80 bg-slate-950/40 flex items-center justify-between">
              <h3 className="text-xs font-semibold text-white font-mono uppercase">Bulk Import Compliance Records</h3>
              <button onClick={() => setShowImportDialog(false)} className="p-1 hover:bg-slate-800 text-slate-400 hover:text-white rounded-lg transition-all">
                <X className="w-4 h-4" />
              </button>
            </div>
            
            <div className="p-5 space-y-4">
              <p className="text-xs text-slate-400 leading-normal">
                Paste raw comma-separated value spreadsheet data below. Format headers as: <code className="text-blue-400 font-mono">documentName,category,department,vendor,owner,expiryDate,renewalCost,priority,notes</code>.
              </p>

              <textarea
                rows={6}
                placeholder={`IBM Licensing,SaaS Subscriptions,IT Operations,IBM Corp,John Doe,2026-11-20,45000,High,Simulated bulk upload\nMicrosoft Dev,SaaS Subscriptions,IT Operations,Microsoft,Jane Doe,2026-10-15,32000,Medium,Second entry`}
                value={importCsvInput}
                onChange={(e) => setImportCsvInput(e.target.value)}
                className="w-full p-2.5 bg-slate-950 border border-slate-800 rounded-lg text-xs text-slate-300 focus:outline-none font-mono"
              />

              {importedStatusMessage && (
                <div className="p-2 bg-emerald-500/10 border border-emerald-500/15 text-emerald-400 text-xs rounded font-mono">
                  {importedStatusMessage}
                </div>
              )}

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowImportDialog(false)}
                  className="px-4 py-1.5 bg-slate-950 hover:bg-slate-900 border border-slate-800 text-slate-400 rounded text-xs font-mono"
                >
                  Close
                </button>
                <button
                  id="execute_import_btn"
                  onClick={handleCustomBulkImport}
                  className="px-4 py-1.5 bg-blue-500 hover:bg-blue-600 text-white font-semibold rounded text-xs"
                >
                  Run Import Parser
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

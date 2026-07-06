/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { User, DocumentRecord, SystemNotification } from './types';
import AuthView from './components/AuthView';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import DashboardTab from './components/DashboardTab';
import RecordsTab from './components/RecordsTab';
import CalendarTab from './components/CalendarTab';
import ForecastTab from './components/ForecastTab';
import LogsTab from './components/LogsTab';
import AssistantTab from './components/AssistantTab';
import SettingsTab from './components/SettingsTab';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [documents, setDocuments] = useState<DocumentRecord[]>([]);
  const [notifications, setNotifications] = useState<SystemNotification[]>([]);
  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [selectedDocId, setSelectedDocId] = useState<string | null>(null);

  // Load documents and notifications when user authenticates
  const fetchDocuments = () => {
    fetch('/api/documents')
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data)) {
          setDocuments(data);
        } else if (data && Array.isArray(data.documents)) {
          setDocuments(data.documents);
        } else if (data && data.success && Array.isArray(data.documents)) {
          setDocuments(data.documents);
        }
      })
      .catch(err => console.error("Error loading documents", err));
  };

  const fetchNotifications = () => {
    fetch('/api/notifications')
      .then(res => res.json())
      .then(data => {
        if (data.notifications) {
          setNotifications(data.notifications);
        }
      })
      .catch(err => console.error("Error loading notifications", err));
  };

  useEffect(() => {
    if (user) {
      fetchDocuments();
      fetchNotifications();
      // Periodically refresh notifications for dynamic live updates feel
      const interval = setInterval(fetchNotifications, 20000);
      return () => clearInterval(interval);
    }
  }, [user]);

  const handleLoginSuccess = (loggedInUser: User) => {
    setUser(loggedInUser);
    setActiveTab('dashboard');
  };

  const handleLogout = () => {
    setUser(null);
    setDocuments([]);
    setNotifications([]);
  };

  const handleMarkNotificationRead = (id?: string) => {
    fetch('/api/notifications/read', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id })
    })
      .then(res => res.json())
      .then(data => {
        if (data.success) {
          fetchNotifications();
        }
      })
      .catch(err => console.error("Error marking notifications read", err));
  };

  const handleUpdateDocumentStatus = (id: string, action: 'archive' | 'restore' | 'delete' | 'renew' | 'purge') => {
    fetch(`/api/documents/${id}/action`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action })
    })
      .then(res => res.json())
      .then(data => {
        if (data.success) {
          fetchDocuments();
          fetchNotifications();
        } else {
          alert("Action failed: " + data.error);
        }
      })
      .catch(err => console.error("Error updating document action", err));
  };

  const handleBulkImport = (csvContent: string) => {
    fetch('/api/documents/bulk-import', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ csvData: csvContent })
    })
      .then(res => res.json())
      .then(data => {
        if (data.success) {
          fetchDocuments();
          fetchNotifications();
        } else {
          alert("Bulk upload parse error: " + data.error);
        }
      })
      .catch(err => console.error("Error running bulk CSV upload", err));
  };

  // Natural language query search
  const handleNaturalSearch = (query: string) => {
    fetch('/api/ai/natural-search', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query })
    })
      .then(res => res.json())
      .then(data => {
        if (data.success) {
          // Switch to records page
          setActiveTab('records');
          
          if (data.matchedDocIds && data.matchedDocIds.length > 0) {
            // Select first matched document for inspection instantly!
            setSelectedDocId(data.matchedDocIds[0]);
          } else {
            alert("NLP analysis query completed. No specific single document match found, displaying standard registry.");
          }
        } else {
          alert("NLP search engine returned fallback results.");
        }
      })
      .catch(() => {
        // Fallback search manually in local state
        const matched = documents.find(d => 
          d.documentName.toLowerCase().includes(query.toLowerCase()) || 
          d.category.toLowerCase().includes(query.toLowerCase()) ||
          d.department.toLowerCase().includes(query.toLowerCase())
        );
        setActiveTab('records');
        if (matched) {
          setSelectedDocId(matched.id);
        }
      });
  };

  const handleSelectDocument = (docId: string) => {
    setSelectedDocId(docId);
    setActiveTab('records');
  };

  const handleUpdateUser = (updatedFields: Partial<User>) => {
    if (user) {
      setUser({ ...user, ...updatedFields });
    }
  };

  // Render auth panel if user not authenticated
  if (!user) {
    return <AuthView onLoginSuccess={handleLoginSuccess} />;
  }

  // Render main app container
  return (
    <div id="app_shell" className="flex h-screen w-screen overflow-hidden bg-slate-950 font-sans text-slate-100">
      
      {/* Sidebar Navigation */}
      <Sidebar 
        activeTab={activeTab} 
        setActiveTab={setActiveTab} 
        user={user} 
        onLogout={handleLogout} 
      />

      {/* Main Core View Area */}
      <div className="flex-1 flex flex-col h-full overflow-hidden">
        
        {/* Upper Header tool bar */}
        <Header 
          activeTab={activeTab} 
          user={user} 
          notifications={notifications} 
          onMarkNotificationRead={handleMarkNotificationRead}
          onNaturalSearch={handleNaturalSearch}
          onSelectDocument={handleSelectDocument}
        />

        {/* Tab specific Panel renderers */}
        <main className="flex-1 overflow-hidden relative">
          {activeTab === 'dashboard' && (
            <DashboardTab 
              documents={documents} 
              user={user} 
              onSelectDocument={handleSelectDocument} 
              onNavigateToTab={setActiveTab}
            />
          )}

          {activeTab === 'records' && (
            <RecordsTab 
              documents={documents} 
              user={user} 
              onRefreshDocs={fetchDocuments}
              selectedDocId={selectedDocId}
              setSelectedDocId={setSelectedDocId}
              onUpdateDocumentStatus={handleUpdateDocumentStatus}
              onBulkImport={handleBulkImport}
            />
          )}

          {activeTab === 'calendar' && (
            <CalendarTab 
              documents={documents} 
              onSelectDocument={handleSelectDocument} 
            />
          )}

          {activeTab === 'forecast' && (
            <ForecastTab 
              documents={documents} 
              onSelectDocument={handleSelectDocument} 
            />
          )}

          {activeTab === 'logs' && (
            <LogsTab />
          )}

          {activeTab === 'assistant' && (
            <AssistantTab user={user} />
          )}

          {activeTab === 'settings' && (
            <SettingsTab 
              user={user} 
              onUpdateUser={handleUpdateUser} 
            />
          )}
        </main>

      </div>

    </div>
  );
}

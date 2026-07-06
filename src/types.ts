/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type UserRole = 
  | 'Super Admin' 
  | 'Compliance Manager' 
  | 'Department Manager' 
  | 'Employee' 
  | 'Auditor' 
  | 'Read Only User';

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  department: string;
  avatar?: string;
  createdAt: string;
}

export type DocumentStatus = 'Active' | 'Expiring Soon' | 'Expired' | 'Critical';
export type DocumentPriority = 'Low' | 'Medium' | 'High' | 'Critical';

export interface DocumentRecord {
  id: string;
  documentName: string;
  description: string;
  category: string;
  department: string;
  owner: string;
  vendor: string;
  issuingAuthority: string;
  issueDate: string; // YYYY-MM-DD
  expiryDate: string; // YYYY-MM-DD
  renewalDate?: string; // YYYY-MM-DD
  status: DocumentStatus;
  priority: DocumentPriority;
  riskScore: number; // 0 to 100
  estimatedRenewalTime: number; // in days
  renewalCost: number;
  notes: string;
  tags: string[];
  attachmentName?: string;
  attachmentUrl?: string;
  createdBy: string;
  updatedBy: string;
  createdDate: string;
  lastUpdatedDate: string;
  isArchived: boolean;
  isDeleted: boolean;
}

export interface ActivityLog {
  id: string;
  timestamp: string;
  userId: string;
  userName: string;
  role: UserRole;
  action: string;
  device: string;
  browser: string;
  ipAddress: string;
  details?: string;
}

export interface SystemNotification {
  id: string;
  type: 'expiry' | 'critical' | 'renewal' | 'escalation' | 'system';
  message: string;
  severity: 'info' | 'warning' | 'error' | 'success';
  timestamp: string;
  isRead: boolean;
  docId?: string;
  docName?: string;
}

export interface AIExecutiveSummary {
  overallHealthScore: number;
  criticalIssuesCount: number;
  highRiskDepartments: { department: string; riskScore: number }[];
  summaryText: string;
  recommendedActions: {
    title: string;
    description: string;
    priority: 'High' | 'Medium' | 'Low';
    docId?: string;
  }[];
}

export interface DatabaseSchema {
  users: User[];
  documents: DocumentRecord[];
  logs: ActivityLog[];
  notifications: SystemNotification[];
}

export interface RiskAnalysis {
  operationalRisk: number; // 0-100
  financialRisk: number; // 0-100
  complianceRisk: number; // 0-100
  safetyRisk: number; // 0-100
  recommendations: string[];
}

export interface PredictDelayResult {
  probability: number; // 0-100
  confidence: number; // 0-100
  explanation: string;
}

export interface DuplicateRecord {
  primaryId: string;
  duplicateId: string;
  duplicateName: string;
  reason: string;
  similarity: number; // 0-100
}

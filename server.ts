/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from 'express';
import path from 'path';
import fs from 'fs';
import { createServer as createViteServer } from 'vite';
import dotenv from 'dotenv';
import { GoogleGenAI, Type } from '@google/genai';
import mammoth from 'mammoth';
import { 
  DocumentRecord, 
  DocumentStatus,
  DocumentPriority,
  ActivityLog, 
  SystemNotification, 
  User, 
  UserRole,
  AIExecutiveSummary,
  RiskAnalysis,
  PredictDelayResult,
  DuplicateRecord,
  DatabaseSchema
} from './src/types';
import { syncWithFirestore, syncAllToFirestore } from './server_firebase';

// Load environment variables
dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

// Path to file-based database persistence
const DB_FILE = path.join(process.cwd(), 'server_db.json');

// Initial seed data
const initialUsers: User[] = [
  { id: 'usr-1', email: 'ssbansode022@gmail.com', name: 'Abhijeet Bansode', role: 'Super Admin', department: 'Enterprise Compliance', createdAt: new Date().toISOString() },
  { id: 'usr-2', email: 'compliance@company.com', name: 'Ananya Sharma', role: 'Compliance Manager', department: 'Risk & Legal', createdAt: new Date().toISOString() },
  { id: 'usr-3', email: 'operations@company.com', name: 'Rajesh Nair', role: 'Department Manager', department: 'Operations', createdAt: new Date().toISOString() },
  { id: 'usr-4', email: 'auditor@auditfirm.com', name: 'Cynthia Mercer', role: 'Auditor', department: 'External Audit', createdAt: new Date().toISOString() },
  { id: 'usr-5', email: 'employee@company.com', name: 'Vikram Singh', role: 'Employee', department: 'Finance', createdAt: new Date().toISOString() },
  { id: 'usr-6', email: 'guest@company.com', name: 'Read Only User', role: 'Read Only User', department: 'Procurement', createdAt: new Date().toISOString() }
];

// Seed 15 enterprise documents
const getInitialDocuments = (): DocumentRecord[] => {
  const today = new Date();
  
  const formatDateOffset = (days: number): string => {
    const d = new Date();
    d.setDate(today.getDate() + days);
    return d.toISOString().split('T')[0];
  };

  const docs: Omit<DocumentRecord, 'status'>[] = [
    {
      id: 'doc-1001',
      documentName: 'Commercial Property Lease Agreement (HQ)',
      description: 'Corporate head office lease renewal terms and commercial covenants.',
      category: 'Real Estate & Leases',
      department: 'Finance',
      owner: 'Vikram Singh',
      vendor: 'DLF CyberCity Developers',
      issuingAuthority: 'Noida Municipal Corporation',
      issueDate: '2021-08-01',
      expiryDate: formatDateOffset(15), // Expiring in 15 days -> Expiring Soon
      renewalDate: formatDateOffset(-30),
      priority: 'High',
      riskScore: 78,
      estimatedRenewalTime: 45,
      renewalCost: 125000,
      notes: 'Ensure escalation clause is negotiated to be capped at 5% annual increase.',
      tags: ['Lease', 'HQ', 'Critical', 'RealEstate'],
      attachmentName: 'HQ_Lease_Agreement_2021.pdf',
      createdBy: 'ssbansode022@gmail.com',
      updatedBy: 'ssbansode022@gmail.com',
      createdDate: formatDateOffset(-180),
      lastUpdatedDate: formatDateOffset(-5),
      isArchived: false,
      isDeleted: false
    },
    {
      id: 'doc-1002',
      documentName: 'Tata Steel Environmental Safety Permit (Plant 4)',
      description: 'Air and water emission clearance permit for Plant 4 operations.',
      category: 'Environmental Compliance',
      department: 'Compliance',
      owner: 'Ananya Sharma',
      vendor: 'Tata Steel Ltd',
      issuingAuthority: 'Central Pollution Control Board',
      issueDate: '2023-07-01',
      expiryDate: formatDateOffset(3), // Expiring in 3 days -> Critical
      renewalDate: formatDateOffset(-10),
      priority: 'Critical',
      riskScore: 95,
      estimatedRenewalTime: 20,
      renewalCost: 15000,
      notes: 'Missing this deadline would trigger immediate plant shutdown. Inspection logs attached.',
      tags: ['Safety', 'CPCB', 'Environmental', 'Plant4'],
      attachmentName: 'Env_Clearance_Plant4.pdf',
      createdBy: 'ssbansode022@gmail.com',
      updatedBy: 'compliance@company.com',
      createdDate: formatDateOffset(-365),
      lastUpdatedDate: formatDateOffset(-10),
      isArchived: false,
      isDeleted: false
    },
    {
      id: 'doc-1003',
      documentName: 'Commercial Liability Insurance Policy',
      description: 'General liability policy covering business operations and public liability.',
      category: 'Insurance Policy',
      department: 'Finance',
      owner: 'Vikram Singh',
      vendor: 'LIC of India & New India Assurance',
      issuingAuthority: 'Insurance Regulatory and Development Authority (IRDAI)',
      issueDate: '2025-07-01',
      expiryDate: formatDateOffset(-5), // Expired 5 days ago -> Expired
      renewalDate: formatDateOffset(-15),
      priority: 'High',
      riskScore: 88,
      estimatedRenewalTime: 10,
      renewalCost: 45000,
      notes: 'Temporary cover note is being sought from broker. Urgent premium disbursement required.',
      tags: ['Insurance', 'Liability', 'Overdue', 'Finance'],
      attachmentName: 'Liability_Policy_2025_signed.pdf',
      createdBy: 'ssbansode022@gmail.com',
      updatedBy: 'ssbansode022@gmail.com',
      createdDate: formatDateOffset(-370),
      lastUpdatedDate: formatDateOffset(-15),
      isArchived: false,
      isDeleted: false
    },
    {
      id: 'doc-1004',
      documentName: 'AWS Enterprise Support & Cloud Hosting SLA',
      description: 'Enterprise agreement for multi-region cloud hosting and support guarantees.',
      category: 'IT Services & Licenses',
      department: 'IT Operations',
      owner: 'Rajesh Nair',
      vendor: 'Amazon Web Services (AWS)',
      issuingAuthority: 'Amazon Web Services Inc.',
      issueDate: '2023-01-15',
      expiryDate: formatDateOffset(45), // Active (30+ days) -> Active
      renewalDate: formatDateOffset(20),
      priority: 'High',
      riskScore: 42,
      estimatedRenewalTime: 30,
      renewalCost: 240000,
      notes: 'Currently exploring optimization of reserved instances during renewal discussion.',
      tags: ['AWS', 'Cloud', 'SLA', 'Infrastructure'],
      attachmentName: 'AWS_Enterprise_SLA_V3.pdf',
      createdBy: 'ssbansode022@gmail.com',
      updatedBy: 'operations@company.com',
      createdDate: formatDateOffset(-500),
      lastUpdatedDate: formatDateOffset(-60),
      isArchived: false,
      isDeleted: false
    },
    {
      id: 'doc-1005',
      documentName: 'Ernst & Young Advisory Services Mandate',
      description: 'Statutory compliance and advisory retainer contract.',
      category: 'Professional Services',
      department: 'Compliance',
      owner: 'Ananya Sharma',
      vendor: 'Ernst & Young LLP',
      issuingAuthority: 'EY Global',
      issueDate: '2025-01-01',
      expiryDate: formatDateOffset(180), // Active -> Active
      renewalDate: formatDateOffset(150),
      priority: 'Medium',
      riskScore: 18,
      estimatedRenewalTime: 15,
      renewalCost: 85000,
      notes: 'Review performance checklist before authorizing the renewal option next quarter.',
      tags: ['Consulting', 'EY', 'Tax', 'Retainer'],
      attachmentName: 'EY_Services_Mandate_2026.pdf',
      createdBy: 'compliance@company.com',
      updatedBy: 'compliance@company.com',
      createdDate: formatDateOffset(-90),
      lastUpdatedDate: formatDateOffset(-90),
      isArchived: false,
      isDeleted: false
    },
    {
      id: 'doc-1006',
      documentName: 'Accenture SAP S/4HANA Implementation Retainer',
      description: 'Enterprise resource planning digital transformation master services agreement.',
      category: 'IT Services & Licenses',
      department: 'IT Operations',
      owner: 'Rajesh Nair',
      vendor: 'Accenture Services',
      issuingAuthority: 'Accenture India',
      issueDate: '2024-05-10',
      expiryDate: formatDateOffset(25), // Expiring in 25 days -> Expiring Soon
      renewalDate: formatDateOffset(10),
      priority: 'High',
      riskScore: 65,
      estimatedRenewalTime: 40,
      renewalCost: 450000,
      notes: 'Phase 3 deliverables must be verified before payment of renewal milestone.',
      tags: ['SAP', 'Accenture', 'ERP', 'Consultancy'],
      attachmentName: 'Accenture_SAP_MSA.pdf',
      createdBy: 'operations@company.com',
      updatedBy: 'operations@company.com',
      createdDate: formatDateOffset(-400),
      lastUpdatedDate: formatDateOffset(-20),
      isArchived: false,
      isDeleted: false
    },
    {
      id: 'doc-1007',
      documentName: 'Reliance Refinery Boiler Operations License',
      description: 'Statutory operation safety clearance for high-pressure boilers.',
      category: 'Statutory Certification',
      department: 'Compliance',
      owner: 'Ananya Sharma',
      vendor: 'Reliance Industries Ltd',
      issuingAuthority: 'Directorate of Steam Boilers',
      issueDate: '2025-07-10',
      expiryDate: formatDateOffset(6), // Expiring in 6 days -> Critical
      renewalDate: formatDateOffset(1),
      priority: 'Critical',
      riskScore: 92,
      estimatedRenewalTime: 14,
      renewalCost: 12000,
      notes: 'Pressure tests are scheduled for tomorrow morning. Safe working limit verified.',
      tags: ['Refinery', 'Safety', 'License', 'Operations'],
      attachmentName: 'Refinery_Boiler_Lic_2025.pdf',
      createdBy: 'ssbansode022@gmail.com',
      updatedBy: 'compliance@company.com',
      createdDate: formatDateOffset(-100),
      lastUpdatedDate: formatDateOffset(-1),
      isArchived: false,
      isDeleted: false
    },
    {
      id: 'doc-1008',
      documentName: 'Corporate Employee Health Insurance (LIC)',
      description: 'Group medical insurance contract for 5,500 active employees and dependents.',
      category: 'Insurance Policy',
      department: 'Human Resources',
      owner: 'Ananya Sharma',
      vendor: 'Life Insurance Corporation of India',
      issuingAuthority: 'LIC Corporate Division',
      issueDate: '2025-07-15',
      expiryDate: formatDateOffset(28), // Expiring in 28 days -> Expiring Soon
      renewalDate: formatDateOffset(15),
      priority: 'High',
      riskScore: 71,
      estimatedRenewalTime: 30,
      renewalCost: 320000,
      notes: 'Tender floated. Gathering competitive quotes from Star Health and HDFC Ergo.',
      tags: ['LIC', 'Insurance', 'HR', 'EmployeeBenefits'],
      attachmentName: 'LIC_Group_Health_Policy_2025.pdf',
      createdBy: 'ssbansode022@gmail.com',
      updatedBy: 'ssbansode022@gmail.com',
      createdDate: formatDateOffset(-300),
      lastUpdatedDate: formatDateOffset(-10),
      isArchived: false,
      isDeleted: false
    },
    {
      id: 'doc-1009',
      documentName: 'Microsoft Enterprise Software Agreement (M365)',
      description: 'Global volume license keys and cloud storage subscription for standard suites.',
      category: 'IT Services & Licenses',
      department: 'IT Operations',
      owner: 'Rajesh Nair',
      vendor: 'Microsoft Corp',
      issuingAuthority: 'Microsoft India',
      issueDate: '2025-02-15',
      expiryDate: formatDateOffset(240), // Active -> Active
      renewalDate: formatDateOffset(200),
      priority: 'Medium',
      riskScore: 22,
      estimatedRenewalTime: 14,
      renewalCost: 180000,
      notes: 'Auto-renew is toggled off. Manual count of active seats is required by IT asset manager.',
      tags: ['Microsoft', 'Licenses', 'M365', 'IT-Office'],
      attachmentName: 'Microsoft_M365_E5_Agreement.pdf',
      createdBy: 'ssbansode022@gmail.com',
      updatedBy: 'operations@company.com',
      createdDate: formatDateOffset(-140),
      lastUpdatedDate: formatDateOffset(-100),
      isArchived: false,
      isDeleted: false
    },
    {
      id: 'doc-1010',
      documentName: 'Deloitte Statutory Financial Audit retainer',
      description: 'Mandated external audit of consolidated corporate accounts.',
      category: 'Professional Services',
      department: 'Finance',
      owner: 'Vikram Singh',
      vendor: 'Deloitte Touche Tohmatsu',
      issuingAuthority: 'Institute of Chartered Accountants of India',
      issueDate: '2024-09-01',
      expiryDate: formatDateOffset(60), // Active -> Active
      renewalDate: formatDateOffset(45),
      priority: 'High',
      riskScore: 35,
      estimatedRenewalTime: 30,
      renewalCost: 150000,
      notes: 'Draft balance sheets to be submitted to Deloitte by end of this week.',
      tags: ['Audit', 'Deloitte', 'Accounts', 'Finance'],
      attachmentName: 'Deloitte_Audit_Engagement_Letter.pdf',
      createdBy: 'ssbansode022@gmail.com',
      updatedBy: 'ssbansode022@gmail.com',
      createdDate: formatDateOffset(-300),
      lastUpdatedDate: formatDateOffset(-10),
      isArchived: false,
      isDeleted: false
    },
    {
      id: 'doc-1011',
      documentName: 'KPMG Cyber Forensic Retainer Contract',
      description: 'Incident response retainership and system penetration testing mandate.',
      category: 'Professional Services',
      department: 'IT Operations',
      owner: 'Rajesh Nair',
      vendor: 'KPMG Advisory',
      issuingAuthority: 'KPMG India',
      issueDate: '2025-04-10',
      expiryDate: formatDateOffset(120), // Active -> Active
      renewalDate: formatDateOffset(90),
      priority: 'Medium',
      riskScore: 28,
      estimatedRenewalTime: 15,
      renewalCost: 95000,
      notes: 'Biennial penetration test report received. Remediation plan currently in progress.',
      tags: ['Security', 'KPMG', 'PenTest', 'Compliance'],
      attachmentName: 'KPMG_Forensics_Agreement.pdf',
      createdBy: 'ssbansode022@gmail.com',
      updatedBy: 'operations@company.com',
      createdDate: formatDateOffset(-80),
      lastUpdatedDate: formatDateOffset(-80),
      isArchived: false,
      isDeleted: false
    },
    {
      id: 'doc-1012',
      documentName: 'PwC Tax Compliance & Filing SLA',
      description: 'SLA for quarterly commercial GST returns and corporate tax preparation.',
      category: 'Professional Services',
      department: 'Compliance',
      owner: 'Ananya Sharma',
      vendor: 'PricewaterhouseCoopers',
      issuingAuthority: 'Income Tax Department of India',
      issueDate: '2025-06-01',
      expiryDate: formatDateOffset(9), // Expiring in 9 days -> Expiring Soon
      renewalDate: formatDateOffset(5),
      priority: 'High',
      riskScore: 82,
      estimatedRenewalTime: 10,
      renewalCost: 60000,
      notes: 'GST Filing is scheduled. Ensure tax reconciliation registers are shared in a structured format.',
      tags: ['Tax', 'PwC', 'GST', 'Filing'],
      attachmentName: 'PwC_Taxation_SLA_2026.pdf',
      createdBy: 'compliance@company.com',
      updatedBy: 'compliance@company.com',
      createdDate: formatDateOffset(-30),
      lastUpdatedDate: formatDateOffset(-1),
      isArchived: false,
      isDeleted: false
    },
    {
      id: 'doc-1013',
      documentName: 'JSW Steel Environmental ISO 14001 Audit',
      description: 'Compliance certificate and audit validation documentation for steel forge shop.',
      category: 'Statutory Certification',
      department: 'Compliance',
      owner: 'Ananya Sharma',
      vendor: 'JSW Steel Ltd',
      issuingAuthority: 'TUV SUD South Asia',
      issueDate: '2023-08-15',
      expiryDate: formatDateOffset(-15), // Expired 15 days ago -> Expired
      renewalDate: formatDateOffset(-20),
      priority: 'High',
      riskScore: 89,
      estimatedRenewalTime: 25,
      renewalCost: 28000,
      notes: 'Renewal delayed due to non-conformity findings in waste recycling protocol. Re-audit booked.',
      tags: ['ISO', 'JSW', 'Steel', 'NonConformity'],
      attachmentName: 'ISO_14001_JSW_2023.pdf',
      createdBy: 'ssbansode022@gmail.com',
      updatedBy: 'compliance@company.com',
      createdDate: formatDateOffset(-400),
      lastUpdatedDate: formatDateOffset(-20),
      isArchived: false,
      isDeleted: false
    },
    {
      id: 'doc-1014',
      documentName: 'Adani Power Grid Connection License',
      description: 'Grid connectivity and wheeling agreement for distribution facility.',
      category: 'Statutory Certification',
      department: 'Operations',
      owner: 'Rajesh Nair',
      vendor: 'Adani Transmission',
      issuingAuthority: 'State Electricity Regulatory Commission',
      issueDate: '2021-02-10',
      expiryDate: formatDateOffset(20), // Expiring in 20 days -> Expiring Soon
      renewalDate: formatDateOffset(10),
      priority: 'High',
      riskScore: 74,
      estimatedRenewalTime: 30,
      renewalCost: 75000,
      notes: 'Tariff order updates are pending review with counsel before executing renewal options.',
      tags: ['Grid', 'Electricity', 'License', 'Adani'],
      attachmentName: 'Grid_Wheeling_Agreement.pdf',
      createdBy: 'operations@company.com',
      updatedBy: 'operations@company.com',
      createdDate: formatDateOffset(-1800),
      lastUpdatedDate: formatDateOffset(-30),
      isArchived: false,
      isDeleted: false
    },
    {
      id: 'doc-1015',
      documentName: 'Corporate Employee Non-Disclosure Agreement (Master)',
      description: 'Global standard employment NDA covering intellectual property covenants.',
      category: 'Legal Agreements',
      department: 'Human Resources',
      owner: 'Ananya Sharma',
      vendor: 'Internal',
      issuingAuthority: 'Ministry of Corporate Affairs',
      issueDate: '2019-01-01',
      expiryDate: formatDateOffset(3650), // Active -> Active
      renewalDate: formatDateOffset(3600),
      priority: 'Low',
      riskScore: 10,
      estimatedRenewalTime: 1,
      renewalCost: 0,
      notes: 'Master employment covenant. Valid until employment termination or dissolution.',
      tags: ['NDA', 'HR', 'Legal', 'MasterTemplate'],
      attachmentName: 'Global_Master_NDA_Template.pdf',
      createdBy: 'ssbansode022@gmail.com',
      updatedBy: 'ssbansode022@gmail.com',
      createdDate: formatDateOffset(-2000),
      lastUpdatedDate: formatDateOffset(-1000),
      isArchived: false,
      isDeleted: false
    }
  ];

  // Dynamic status mapping based on Expiry Date
  return docs.map(doc => {
    const expDate = new Date(doc.expiryDate);
    const diffDays = Math.ceil((expDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    
    let status: DocumentStatus = 'Active';
    if (diffDays <= 0) {
      status = 'Expired';
    } else if (diffDays <= 7 && (doc.priority === 'High' || doc.priority === 'Critical')) {
      status = 'Critical';
    } else if (diffDays <= 30) {
      status = 'Expiring Soon';
    }
    
    return { ...doc, status };
  });
};

const initialLogs: ActivityLog[] = [
  {
    id: 'log-1',
    timestamp: new Date(Date.now() - 3600000 * 2).toISOString(),
    userId: 'usr-1',
    userName: 'Shubham Bansode',
    role: 'Super Admin',
    action: 'Login',
    device: 'MacBook Pro',
    browser: 'Chrome 125',
    ipAddress: '192.168.1.5',
    details: 'User authenticated successfully via Google OAuth.'
  },
  {
    id: 'log-2',
    timestamp: new Date(Date.now() - 3600000).toISOString(),
    userId: 'usr-1',
    userName: 'Shubham Bansode',
    role: 'Super Admin',
    action: 'Dashboard Access',
    device: 'MacBook Pro',
    browser: 'Chrome 125',
    ipAddress: '192.168.1.5',
    details: 'Executive compliance dashboard metrics computed.'
  }
];

const initialNotifications: SystemNotification[] = [
  {
    id: 'notif-1',
    type: 'critical',
    message: 'CRITICAL: Tata Steel Environmental Safety Permit expires in 3 days. Action is required immediately to avoid plant closure.',
    severity: 'error',
    timestamp: new Date(Date.now() - 1200000).toISOString(),
    isRead: false,
    docId: 'doc-1002',
    docName: 'Tata Steel Environmental Safety Permit (Plant 4)'
  },
  {
    id: 'notif-2',
    type: 'expiry',
    message: 'OVERDUE: Commercial Liability Insurance Policy expired 5 days ago.',
    severity: 'error',
    timestamp: new Date(Date.now() - 1800000).toISOString(),
    isRead: false,
    docId: 'doc-1003',
    docName: 'Commercial Liability Insurance Policy'
  },
  {
    id: 'notif-3',
    type: 'expiry',
    message: 'ALERT: Commercial Property Lease Agreement (HQ) expires in 15 days.',
    severity: 'warning',
    timestamp: new Date(Date.now() - 3600000).toISOString(),
    isRead: false,
    docId: 'doc-1001',
    docName: 'Commercial Property Lease Agreement (HQ)'
  }
];

let cachedDb: DatabaseSchema | null = null;

// Load Database from disk or initialize it
function loadDatabase(): DatabaseSchema {
  if (cachedDb) {
    return cachedDb;
  }
  if (fs.existsSync(DB_FILE)) {
    try {
      const raw = fs.readFileSync(DB_FILE, 'utf8');
      const data = JSON.parse(raw) as DatabaseSchema;
      // Re-evaluate statuses dynamically on server boot based on current dates
      const today = new Date();
      data.documents = data.documents.map(doc => {
        if (doc.isDeleted) return doc;
        const expDate = new Date(doc.expiryDate);
        const diffDays = Math.ceil((expDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
        
        let status: DocumentStatus = 'Active';
        if (diffDays <= 0) {
          status = 'Expired';
        } else if (diffDays <= 7 && (doc.priority === 'High' || doc.priority === 'Critical')) {
          status = 'Critical';
        } else if (diffDays <= 30) {
          status = 'Expiring Soon';
        }
        return { ...doc, status };
      });
      cachedDb = data;
      return cachedDb;
    } catch (e) {
      console.error('Error parsing database. Restoring seed data.', e);
    }
  }

  // Write seeded database
  const db: DatabaseSchema = {
    users: initialUsers,
    documents: getInitialDocuments(),
    logs: initialLogs,
    notifications: initialNotifications
  };
  cachedDb = db;
  saveDatabase(db);
  return db;
}

// Save Database to disk
function saveDatabase(db: DatabaseSchema) {
  cachedDb = db;
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), 'utf8');
    // Asynchronously update Firestore database in background
    syncAllToFirestore(db).catch(err => {
      console.error('[Firebase] Background full sync error during save:', err);
    });
  } catch (e) {
    console.error('Error saving database: ', e);
  }
}

// Lazy initializer for Gemini Client
let aiClient: any = null;
function getAI() {
  if (!aiClient) {
    const key = process.env.GEMINI_API_KEY;
    if (!key) {
      console.warn("Warning: GEMINI_API_KEY is not defined. AI features will run in intelligent simulation fallback mode.");
      return null;
    }
    aiClient = new GoogleGenAI({
      apiKey: key,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
  }
  return aiClient;
}

// Smart local text heuristic date parser
function parseFlexibleDate(str: string): string | null {
  if (!str) return null;
  // Clean string: remove ordinal suffixes "15th", "3rd", and trim
  let clean = str.replace(/(?:st|nd|rd|th),?/gi, '').trim();
  const parsed = new Date(clean);
  if (!isNaN(parsed.getTime())) {
    const yyyy = parsed.getFullYear();
    const mm = String(parsed.getMonth() + 1).padStart(2, '0');
    const dd = String(parsed.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  }
  return null;
}

// Helper to find value based on common keys/labels in a document text
function findValueForLabels(lines: string[], labels: string[]): string | null {
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const lowerLine = line.toLowerCase();
    
    // Check if the current line matches one of the labels exactly or with a colon/dash
    const cleanLower = lowerLine.replace(/[:\-\=]$/, '').trim();
    if (labels.includes(cleanLower)) {
      // The value is likely on the next line or lines
      if (i + 1 < lines.length) {
        const nextLine = lines[i + 1].trim();
        // Check if next line is not another label
        const nextLower = nextLine.toLowerCase().replace(/[:\-\=]$/, '').trim();
        // List of all labels we care about to prevent matching another key as value
        const allKeyLabels = [
          'title', 'document name', 'document title', 'name', 'contract name', 'agreement name', 'subject',
          'company', 'vendor', 'vendor partner', 'partner', 'issued by', 'issued_by', 'issuer', 'organization', 'contractor', 'provider', 'client', 'second party', 'party b', 'party a',
          'contract value', 'contract_value', 'value', 'cost', 'renewal cost', 'renewal value', 'price', 'amount',
          'issue date', 'date of issue', 'issue_date', 'commencement date', 'start date', 'effective date', 'issued',
          'expiry', 'expiry date', 'expiration date', 'expires on', 'expiration', 'end date', 'termination date',
          'renewal notice', 'notice period', 'renewal period', 'notice', 'renewal_notice', 'purpose', 'description'
        ];
        if (!allKeyLabels.includes(nextLower)) {
          return nextLine;
        }
      }
    }

    // Inline match (e.g. "Title: Information Technology...")
    for (const label of labels) {
      if (lowerLine.startsWith(label + ':') || lowerLine.startsWith(label + ' -') || lowerLine.startsWith(label + '=')) {
        const separator = lowerLine.indexOf(':') !== -1 ? ':' : (lowerLine.indexOf('-') !== -1 ? '-' : '=');
        const idx = line.indexOf(separator);
        if (idx !== -1) {
          return line.substring(idx + 1).trim();
        }
      }
    }
  }

  // Fallback regex scan
  const joinedText = lines.join('\n');
  for (const label of labels) {
    const regex = new RegExp(`(?:${label})\\s*[:\\-\\=]\\s*([^\\n\\r]+)`, 'i');
    const match = joinedText.match(regex);
    if (match && match[1]) {
      return match[1].trim();
    }
  }

  return null;
}

// Smart rule-based fallback document metadata extractor
function parseDocumentTextLocally(text: string, fileName: string) {
  const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
  
  // Reasonable defaults
  let documentName = fileName ? fileName.substring(0, fileName.lastIndexOf('.')) || fileName : "Standard Compliance Agreement";
  let category = "Regulatory Certifications";
  let department = "Compliance";
  let priority = "Medium";
  let vendor = "Vendor Solutions Inc.";
  let issuingAuthority = "Internal Compliance";
  let issueDate = new Date().toISOString().split('T')[0];
  let expiryDate: string | undefined = undefined;
  let estimatedRenewalTime = 30;
  let renewalCost: number | undefined = undefined;
  let notes = "Document parsed using smart local text heuristics.";

  // Extract fields using our robust labels helper
  const extName = findValueForLabels(lines, ['title', 'document name', 'document title', 'name', 'contract name', 'agreement name', 'subject']);
  if (extName) {
    documentName = extName;
  }

  const extVendor = findValueForLabels(lines, ['company', 'vendor', 'vendor partner', 'partner', 'issued by', 'issued_by', 'issuer', 'organization', 'contractor', 'provider', 'client', 'second party', 'party b', 'party a']);
  if (extVendor) {
    vendor = extVendor;
    issuingAuthority = extVendor;
  }

  const extIssue = findValueForLabels(lines, ['issue date', 'date of issue', 'issue_date', 'commencement date', 'start date', 'effective date', 'issued']);
  if (extIssue) {
    const dStr = parseFlexibleDate(extIssue);
    if (dStr) issueDate = dStr;
  }

  const extExpiry = findValueForLabels(lines, ['expiry', 'expiry date', 'expiration date', 'expires on', 'expiration', 'end date', 'termination date']);
  if (extExpiry) {
    const dStr = parseFlexibleDate(extExpiry);
    if (dStr) expiryDate = dStr;
  }

  const extCost = findValueForLabels(lines, ['contract value', 'contract_value', 'value', 'cost', 'renewal cost', 'renewal value', 'price', 'amount']);
  if (extCost) {
    let numeric = parseInt(extCost.replace(/[^0-9]/g, ''), 10);
    if (!isNaN(numeric)) {
      if (extCost.includes('₹') || extCost.toLowerCase().includes('inr') || extCost.toLowerCase().includes('rs')) {
        numeric = Math.round(numeric / 80); // Convert INR to USD approx
      }
      renewalCost = numeric;
    }
  }

  const extRenewal = findValueForLabels(lines, ['renewal notice', 'notice period', 'renewal period', 'notice', 'renewal_notice']);
  if (extRenewal) {
    const numeric = parseInt(extRenewal.replace(/[^0-9]/g, ''), 10);
    if (!isNaN(numeric)) {
      estimatedRenewalTime = numeric;
    }
  }

  // Fallbacks for empty titles or placeholders
  if (!extName || documentName === "Standard Compliance Agreement" || documentName === fileName) {
    for (const line of lines.slice(0, 4)) {
      if (line.length > 5 && line.length < 85 && !line.includes(':') && !line.match(/date|status|issued|by|number|cert|active|issue|expiry|company|vendor/i)) {
        documentName = line;
        break;
      }
    }
  }

  // Category mapping based on keywords in whole text or title
  const combinedText = (documentName + " " + text).toLowerCase();
  if (combinedText.includes('iso') || combinedText.includes('certification') || combinedText.includes('audit') || combinedText.includes('compliance') || combinedText.includes('quality management')) {
    category = "Regulatory Certifications";
    department = "Compliance";
    if (!extCost) {
      renewalCost = 0; // Default to 0 for certifications unless explicitly extracted
    }
  } else if (combinedText.includes('saas') || combinedText.includes('software') || combinedText.includes('subscription') || combinedText.includes('license') || combinedText.includes('cloud')) {
    category = "SaaS Subscriptions";
    department = "IT Operations";
    estimatedRenewalTime = 15;
  } else if (combinedText.includes('maintenance') || combinedText.includes('hardware') || combinedText.includes('server') || combinedText.includes('network') || combinedText.includes('infrastructure')) {
    category = "Hardware Maintenance agreements";
    department = "IT Operations";
    estimatedRenewalTime = 20;
  } else if (combinedText.includes('lease') || combinedText.includes('rent') || combinedText.includes('office') || combinedText.includes('property') || combinedText.includes('real estate')) {
    category = "Office Lease deeds";
    department = "Operations";
    estimatedRenewalTime = 30;
  } else if (combinedText.includes('resolution') || combinedText.includes('board') || combinedText.includes('minutes')) {
    category = "Statutory Board Resolutions";
    department = "Legal";
    if (!extCost) renewalCost = 0;
  } else if (combinedText.includes('nda') || combinedText.includes('nondisclosure') || combinedText.includes('confidential')) {
    category = "Nondisclosure Agreements";
    department = "Legal";
    if (!extCost) renewalCost = 0;
  } else if (combinedText.includes('consult') || combinedText.includes('advisor') || combinedText.includes('service agreement')) {
    category = "Consulting Agreements";
    department = "Procurement";
    estimatedRenewalTime = 14;
  }

  // Adjust Priority based on Expiry Date
  if (expiryDate) {
    const today = new Date();
    const expiry = new Date(expiryDate);
    if (!isNaN(expiry.getTime())) {
      const diffTime = expiry.getTime() - today.getTime();
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      if (diffDays <= 30) {
        priority = 'Critical';
      } else if (diffDays <= 90) {
        priority = 'High';
      } else if (diffDays <= 180) {
        priority = 'Medium';
      } else {
        priority = 'Low';
      }
    }
  }

  return {
    documentName,
    category,
    department,
    priority,
    vendor,
    issuingAuthority,
    issueDate,
    expiryDate,
    estimatedRenewalTime,
    renewalCost,
    notes: `Document parsed using smart local text heuristics fallback. Check and verify all values.`
  };
}

// ------------------ API ENDPOINTS ------------------

// Firebase Config API
app.get('/api/firebase-config', (req, res) => {
  try {
    const configPath = path.join(process.cwd(), 'firebase-applet-config.json');
    if (fs.existsSync(configPath)) {
      const raw = fs.readFileSync(configPath, 'utf8');
      return res.json(JSON.parse(raw));
    }
    return res.json({
      apiKey: "AIzaSyCfAKA2fL-aTV5WRkKEpTLMC1nQegybGgY",
      authDomain: "expiry-alert-26-a9703.firebaseapp.com",
      projectId: "expiry-alert-26-a9703",
      storageBucket: "expiry-alert-26-a9703.firebasestorage.app",
      messagingSenderId: "553622522256",
      appId: "1:553622522256:web:80962faea9f7d1a62b0b15",
      measurementId: "G-5LSJSZEEE4"
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to read Firebase config' });
  }
});

// Authentication API
app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body;
  const db = loadDatabase();
  const user = db.users.find(u => u.email.toLowerCase() === email?.trim().toLowerCase());
  
  if (!user) {
    // If doesn't exist, check if it's our boot user or register them
    if (email === 'ssbansode022@gmail.com') {
      const newUser: User = {
        id: 'usr-1',
        email: 'ssbansode022@gmail.com',
        name: 'Shubham Bansode',
        role: 'Super Admin',
        department: 'Enterprise Compliance',
        createdAt: new Date().toISOString()
      };
      db.users.push(newUser);
      saveDatabase(db);
      
      // Log login activity
      addActivityLog(db, 'usr-1', 'Shubham Bansode', 'Super Admin', 'Login', req);
      return res.json({ success: true, user: newUser });
    }
    return res.status(401).json({ error: 'User with this email not registered. Please sign up.' });
  }

  // Log activity
  addActivityLog(db, user.id, user.name, user.role, 'Login', req);
  res.json({ success: true, user });
});

app.post('/api/auth/signup', (req, res) => {
  const { email, name, role, department } = req.body;
  const db = loadDatabase();
  
  if (!email || !name) {
    return res.status(400).json({ error: 'Email and name are required' });
  }

  const existing = db.users.find(u => u.email.toLowerCase() === email.trim().toLowerCase());
  if (existing) {
    return res.status(400).json({ error: 'Email already registered' });
  }

  const newUser: User = {
    id: `usr-${Date.now()}`,
    email: email.trim(),
    name: name.trim(),
    role: role || 'Employee',
    department: department || 'General',
    createdAt: new Date().toISOString()
  };

  db.users.push(newUser);
  saveDatabase(db);

  // Log activity
  addActivityLog(db, newUser.id, newUser.name, newUser.role, 'Signup', req);
  res.json({ success: true, user: newUser });
});

app.post('/api/auth/profile', (req, res) => {
  const { userId, name, department, role } = req.body;
  const db = loadDatabase();
  const userIndex = db.users.findIndex(u => u.id === userId);
  
  if (userIndex === -1) {
    return res.status(404).json({ error: 'User not found' });
  }

  db.users[userIndex].name = name;
  db.users[userIndex].department = department;
  if (role) {
    db.users[userIndex].role = role;
  }
  
  saveDatabase(db);
  addActivityLog(db, userId, name, db.users[userIndex].role, 'Profile Update', req);
  res.json({ success: true, user: db.users[userIndex] });
});

app.post('/api/auth/change-password', (req, res) => {
  const { userId } = req.body;
  const db = loadDatabase();
  const user = db.users.find(u => u.id === userId);
  if (!user) return res.status(404).json({ error: 'User not found' });

  addActivityLog(db, user.id, user.name, user.role, 'Change Password', req);
  res.json({ success: true, message: 'Password changed successfully.' });
});

app.post('/api/auth/reset-password', (req, res) => {
  const { email } = req.body;
  const db = loadDatabase();
  const user = db.users.find(u => u.email.toLowerCase() === email?.trim().toLowerCase());
  
  // Log request
  const tempLog: ActivityLog = {
    id: `log-${Date.now()}`,
    timestamp: new Date().toISOString(),
    userId: user?.id || 'guest',
    userName: user?.name || 'Anonymous',
    role: user?.role || 'Read Only User',
    action: 'Reset Password Request',
    device: req.headers['user-agent']?.substring(0, 50) || 'Unknown',
    browser: parseBrowser(req.headers['user-agent'] || ''),
    ipAddress: req.ip || '127.0.0.1',
    details: `Password reset requested for ${email}`
  };
  db.logs.push(tempLog);
  saveDatabase(db);

  res.json({ success: true, message: `Password reset instructions sent to ${email}` });
});

// Document Records CRUD
app.get('/api/documents', (req, res) => {
  const db = loadDatabase();
  
  // Exclude soft deleted documents
  let docs = db.documents.filter(doc => !doc.isDeleted);

  // Apply filters
  const { search, category, department, owner, status, priority, risk, dateFilter } = req.query;

  if (search) {
    const s = String(search).toLowerCase();
    docs = docs.filter(doc => 
      doc.documentName.toLowerCase().includes(s) ||
      doc.vendor.toLowerCase().includes(s) ||
      doc.issuingAuthority.toLowerCase().includes(s) ||
      doc.owner.toLowerCase().includes(s) ||
      doc.description.toLowerCase().includes(s) ||
      doc.tags.some(t => t.toLowerCase().includes(s))
    );
  }

  if (category) {
    docs = docs.filter(doc => doc.category === category);
  }

  if (department) {
    docs = docs.filter(doc => doc.department === department);
  }

  if (owner) {
    docs = docs.filter(doc => doc.owner === owner);
  }

  if (status) {
    docs = docs.filter(doc => doc.status === status);
  }

  if (priority) {
    docs = docs.filter(doc => doc.priority === priority);
  }

  if (risk) {
    if (risk === 'High') {
      docs = docs.filter(doc => doc.riskScore >= 70);
    } else if (risk === 'Medium') {
      docs = docs.filter(doc => doc.riskScore >= 40 && doc.riskScore < 70);
    } else if (risk === 'Low') {
      docs = docs.filter(doc => doc.riskScore < 40);
    }
  }

  if (dateFilter) {
    const today = new Date();
    const startOfDay = (d: Date) => { d.setHours(0,0,0,0); return d; };
    const endOfDay = (d: Date) => { d.setHours(23,59,59,999); return d; };

    docs = docs.filter(doc => {
      const expDate = new Date(doc.expiryDate);
      const diffTime = expDate.getTime() - today.getTime();
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

      if (dateFilter === 'Today') {
        return diffDays === 0;
      } else if (dateFilter === 'Tomorrow') {
        return diffDays === 1;
      } else if (dateFilter === 'This Week') {
        return diffDays >= 0 && diffDays <= 7;
      } else if (dateFilter === 'This Month') {
        const nextMonthDate = new Date();
        nextMonthDate.setMonth(today.getMonth() + 1);
        return expDate.getMonth() === today.getMonth() && expDate.getFullYear() === today.getFullYear();
      } else if (dateFilter === 'Next Month') {
        const targetMonth = (today.getMonth() + 1) % 12;
        const targetYear = today.getFullYear() + (today.getMonth() + 1 >= 12 ? 1 : 0);
        return expDate.getMonth() === targetMonth && expDate.getFullYear() === targetYear;
      }
      return true;
    });
  }

  res.json({ success: true, documents: docs });
});

// Single Record
app.get('/api/documents/:id', (req, res) => {
  const db = loadDatabase();
  const doc = db.documents.find(d => d.id === req.params.id && !d.isDeleted);
  if (!doc) {
    return res.status(404).json({ error: 'Document not found' });
  }
  res.json(doc);
});

// Add Record
app.post('/api/documents', (req, res) => {
  const db = loadDatabase();
  const data = req.body;

  const id = `doc-${Date.now()}`;
  const todayStr = new Date().toISOString().split('T')[0];

  // Auto status calculation
  const today = new Date();
  const expDate = new Date(data.expiryDate);
  const diffDays = Math.ceil((expDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  
  let status: DocumentStatus = 'Active';
  if (diffDays <= 0) {
    status = 'Expired';
  } else if (diffDays <= 7 && (data.priority === 'High' || data.priority === 'Critical')) {
    status = 'Critical';
  } else if (diffDays <= 30) {
    status = 'Expiring Soon';
  }

  // Calculate default risk score if not provided
  let calculatedRisk = Number(data.riskScore);
  if (isNaN(calculatedRisk)) {
    calculatedRisk = Math.max(0, Math.min(100, 100 - (diffDays > 0 ? diffDays : 0) * 2));
    if (data.priority === 'Critical') calculatedRisk = Math.min(100, calculatedRisk + 25);
    else if (data.priority === 'High') calculatedRisk = Math.min(100, calculatedRisk + 15);
  }

  const newDoc: DocumentRecord = {
    id,
    documentName: data.documentName,
    description: data.description || '',
    category: data.category || 'General',
    department: data.department || 'Operations',
    owner: data.owner || 'System',
    vendor: data.vendor || 'N/A',
    issuingAuthority: data.issuingAuthority || 'N/A',
    issueDate: data.issueDate || todayStr,
    expiryDate: data.expiryDate,
    renewalDate: data.renewalDate || undefined,
    status,
    priority: data.priority || 'Medium',
    riskScore: calculatedRisk,
    estimatedRenewalTime: Number(data.estimatedRenewalTime) || 14,
    renewalCost: Number(data.renewalCost) || 0,
    notes: data.notes || '',
    tags: Array.isArray(data.tags) ? data.tags : [],
    attachmentName: data.attachmentName || undefined,
    attachmentUrl: data.attachmentUrl || undefined,
    createdBy: data.userEmail || 'ssbansode022@gmail.com',
    updatedBy: data.userEmail || 'ssbansode022@gmail.com',
    createdDate: new Date().toISOString(),
    lastUpdatedDate: new Date().toISOString(),
    isArchived: false,
    isDeleted: false
  };

  db.documents.push(newDoc);
  
  // Log Activity
  addActivityLog(db, data.userId || 'usr-1', data.userName || 'Shubham Bansode', (data.userRole || 'Super Admin') as UserRole, 'Record Creation', req, `Created document "${newDoc.documentName}" (ID: ${newDoc.id})`);

  // Generate systemic notification if expiring soon or critical
  if (status === 'Critical' || status === 'Expired' || status === 'Expiring Soon') {
    const isError = status === 'Critical' || status === 'Expired';
    const notif: SystemNotification = {
      id: `notif-${Date.now()}`,
      type: status === 'Critical' ? 'critical' : 'expiry',
      message: `${status.toUpperCase()} ALERT: "${newDoc.documentName}" is ${status === 'Expired' ? 'expired' : 'expiring soon'}. Immediate action recommended.`,
      severity: isError ? 'error' : 'warning',
      timestamp: new Date().toISOString(),
      isRead: false,
      docId: newDoc.id,
      docName: newDoc.documentName
    };
    db.notifications.unshift(notif);
  }

  saveDatabase(db);
  res.json({ success: true, document: newDoc });
});

// Edit Record
app.put('/api/documents/:id', (req, res) => {
  const db = loadDatabase();
  const docIndex = db.documents.findIndex(d => d.id === req.params.id);

  if (docIndex === -1) {
    return res.status(404).json({ error: 'Document not found' });
  }

  const data = req.body;
  const currentDoc = db.documents[docIndex];

  // Re-calculate status
  const today = new Date();
  const expDate = new Date(data.expiryDate || currentDoc.expiryDate);
  const diffDays = Math.ceil((expDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  
  let status: DocumentStatus = 'Active';
  if (diffDays <= 0) {
    status = 'Expired';
  } else if (diffDays <= 7 && ((data.priority || currentDoc.priority) === 'High' || (data.priority || currentDoc.priority) === 'Critical')) {
    status = 'Critical';
  } else if (diffDays <= 30) {
    status = 'Expiring Soon';
  }

  const updatedDoc: DocumentRecord = {
    ...currentDoc,
    documentName: data.documentName ?? currentDoc.documentName,
    description: data.description ?? currentDoc.description,
    category: data.category ?? currentDoc.category,
    department: data.department ?? currentDoc.department,
    owner: data.owner ?? currentDoc.owner,
    vendor: data.vendor ?? currentDoc.vendor,
    issuingAuthority: data.issuingAuthority ?? currentDoc.issuingAuthority,
    issueDate: data.issueDate ?? currentDoc.issueDate,
    expiryDate: data.expiryDate ?? currentDoc.expiryDate,
    renewalDate: data.renewalDate ?? currentDoc.renewalDate,
    status,
    priority: data.priority ?? currentDoc.priority,
    riskScore: data.riskScore !== undefined ? Number(data.riskScore) : currentDoc.riskScore,
    estimatedRenewalTime: data.estimatedRenewalTime !== undefined ? Number(data.estimatedRenewalTime) : currentDoc.estimatedRenewalTime,
    renewalCost: data.renewalCost !== undefined ? Number(data.renewalCost) : currentDoc.renewalCost,
    notes: data.notes ?? currentDoc.notes,
    tags: Array.isArray(data.tags) ? data.tags : currentDoc.tags,
    attachmentName: data.attachmentName ?? currentDoc.attachmentName,
    attachmentUrl: data.attachmentUrl ?? currentDoc.attachmentUrl,
    updatedBy: data.userEmail || 'ssbansode022@gmail.com',
    lastUpdatedDate: new Date().toISOString()
  };

  db.documents[docIndex] = updatedDoc;

  // Log Activity
  addActivityLog(db, data.userId || 'usr-1', data.userName || 'Shubham Bansode', (data.userRole || 'Super Admin') as UserRole, 'Record Updates', req, `Updated document "${updatedDoc.documentName}"`);

  saveDatabase(db);
  res.json({ success: true, document: updatedDoc });
});

// Soft Delete Record
app.delete('/api/documents/:id', (req, res) => {
  const db = loadDatabase();
  const docIndex = db.documents.findIndex(d => d.id === req.params.id);

  if (docIndex === -1) {
    return res.status(404).json({ error: 'Document not found' });
  }

  const { userId, userName, userRole, userEmail } = req.query;
  const doc = db.documents[docIndex];
  doc.isDeleted = true;
  doc.lastUpdatedDate = new Date().toISOString();
  doc.updatedBy = String(userEmail || 'ssbansode022@gmail.com');

  // Log Activity
  addActivityLog(db, String(userId || 'usr-1'), String(userName || 'Shubham Bansode'), (userRole || 'Super Admin') as UserRole, 'Record Deletion', req, `Soft deleted document "${doc.documentName}"`);

  saveDatabase(db);
  res.json({ success: true, message: 'Document soft deleted successfully.' });
});

// Restore Record
app.post('/api/documents/:id/restore', (req, res) => {
  const db = loadDatabase();
  const docIndex = db.documents.findIndex(d => d.id === req.params.id);

  if (docIndex === -1) {
    return res.status(404).json({ error: 'Document not found' });
  }

  const { userId, userName, userRole, userEmail } = req.body;
  const doc = db.documents[docIndex];
  doc.isDeleted = false;
  doc.lastUpdatedDate = new Date().toISOString();
  doc.updatedBy = userEmail || 'ssbansode022@gmail.com';

  addActivityLog(db, userId || 'usr-1', userName || 'Shubham Bansode', (userRole || 'Super Admin') as UserRole, 'Restore', req, `Restored document "${doc.documentName}"`);

  saveDatabase(db);
  res.json({ success: true, document: doc });
});

// Archive Record
app.post('/api/documents/:id/archive', (req, res) => {
  const db = loadDatabase();
  const docIndex = db.documents.findIndex(d => d.id === req.params.id);

  if (docIndex === -1) {
    return res.status(404).json({ error: 'Document not found' });
  }

  const { userId, userName, userRole, userEmail, archive } = req.body;
  const doc = db.documents[docIndex];
  const isArchived = archive !== undefined ? !!archive : !doc.isArchived;
  doc.isArchived = isArchived;
  doc.lastUpdatedDate = new Date().toISOString();
  doc.updatedBy = userEmail || 'ssbansode022@gmail.com';

  addActivityLog(db, userId || 'usr-1', userName || 'Shubham Bansode', (userRole || 'Super Admin') as UserRole, isArchived ? 'Archive' : 'Restore', req, `${isArchived ? 'Archived' : 'Unarchived'} document "${doc.documentName}"`);

  saveDatabase(db);
  res.json({ success: true, document: doc });
});

// Renew Record Action
app.post('/api/documents/:id/renew', (req, res) => {
  const db = loadDatabase();
  const docIndex = db.documents.findIndex(d => d.id === req.params.id);

  if (docIndex === -1) {
    return res.status(404).json({ error: 'Document not found' });
  }

  const { userId, userName, userRole, userEmail, nextExpiryDate, renewalCost } = req.body;
  const doc = db.documents[docIndex];
  
  const prevExpiry = doc.expiryDate;
  const todayStr = new Date().toISOString().split('T')[0];

  // Store original details in log description
  doc.issueDate = todayStr;
  doc.expiryDate = nextExpiryDate;
  doc.renewalDate = todayStr;
  if (renewalCost !== undefined) {
    doc.renewalCost = Number(renewalCost);
  }
  doc.status = 'Active'; // Automatically active upon renewal
  doc.lastUpdatedDate = new Date().toISOString();
  doc.updatedBy = userEmail || 'ssbansode022@gmail.com';

  // Log Activity
  addActivityLog(db, userId || 'usr-1', userName || 'Shubham Bansode', (userRole || 'Super Admin') as UserRole, 'Renewal', req, `Renewed document "${doc.documentName}" (Prior Expiry: ${prevExpiry}, Next Expiry: ${nextExpiryDate}, Cost: $${doc.renewalCost})`);

  // Clear related notifications or add success notification
  const notif: SystemNotification = {
    id: `notif-${Date.now()}`,
    type: 'renewal',
    message: `SUCCESS: "${doc.documentName}" renewed successfully by ${userName || 'Compliance Team'} until ${nextExpiryDate}.`,
    severity: 'success',
    timestamp: new Date().toISOString(),
    isRead: false,
    docId: doc.id,
    docName: doc.documentName
  };
  db.notifications.unshift(notif);

  saveDatabase(db);
  res.json({ success: true, document: doc });
});

// Document Action Multiplexer (Archive, Restore, Delete, Renew, Purge)
app.post('/api/documents/:id/action', (req, res) => {
  const db = loadDatabase();
  const docIndex = db.documents.findIndex(d => d.id === req.params.id);

  if (docIndex === -1) {
    return res.status(404).json({ error: 'Document not found' });
  }

  const { action, userId, userName, userRole, userEmail, nextExpiryDate, renewalCost } = req.body;
  const doc = db.documents[docIndex];
  const todayStr = new Date().toISOString().split('T')[0];

  if (action === 'renew') {
    const prevExpiry = doc.expiryDate;
    let targetExpiry = nextExpiryDate;
    if (!targetExpiry) {
      // Calculate 1 year from current expiry date, or 1 year from today if invalid/not present
      const currExpiryDateObj = new Date(doc.expiryDate);
      if (!isNaN(currExpiryDateObj.getTime())) {
        currExpiryDateObj.setFullYear(currExpiryDateObj.getFullYear() + 1);
        targetExpiry = currExpiryDateObj.toISOString().split('T')[0];
      } else {
        const fallbackDate = new Date();
        fallbackDate.setFullYear(fallbackDate.getFullYear() + 1);
        targetExpiry = fallbackDate.toISOString().split('T')[0];
      }
    }

    doc.issueDate = todayStr;
    doc.expiryDate = targetExpiry;
    doc.renewalDate = todayStr;
    if (renewalCost !== undefined) {
      doc.renewalCost = Number(renewalCost);
    }
    doc.status = 'Active'; // Automatically active upon renewal
    doc.lastUpdatedDate = new Date().toISOString();
    doc.updatedBy = userEmail || 'ssbansode022@gmail.com';

    addActivityLog(db, userId || 'usr-1', userName || 'Shubham Bansode', (userRole || 'Super Admin') as UserRole, 'Renewal', req, `Renewed document "${doc.documentName}" (Prior Expiry: ${prevExpiry}, Next Expiry: ${targetExpiry}, Cost: $${doc.renewalCost})`);

    const notif: SystemNotification = {
      id: `notif-${Date.now()}`,
      type: 'renewal',
      message: `SUCCESS: "${doc.documentName}" renewed successfully by ${userName || 'Compliance Team'} until ${targetExpiry}.`,
      severity: 'success',
      timestamp: new Date().toISOString(),
      isRead: false,
      docId: doc.id,
      docName: doc.documentName
    };
    db.notifications.unshift(notif);

    saveDatabase(db);
    return res.json({ success: true, document: doc });
  } else if (action === 'archive') {
    doc.isArchived = true;
    doc.lastUpdatedDate = new Date().toISOString();
    doc.updatedBy = userEmail || 'ssbansode022@gmail.com';

    addActivityLog(db, userId || 'usr-1', userName || 'Shubham Bansode', (userRole || 'Super Admin') as UserRole, 'Archive', req, `Archived document "${doc.documentName}"`);
    saveDatabase(db);
    return res.json({ success: true, document: doc });
  } else if (action === 'restore') {
    doc.isArchived = false;
    doc.isDeleted = false;
    doc.lastUpdatedDate = new Date().toISOString();
    doc.updatedBy = userEmail || 'ssbansode022@gmail.com';

    addActivityLog(db, userId || 'usr-1', userName || 'Shubham Bansode', (userRole || 'Super Admin') as UserRole, 'Restore', req, `Restored document "${doc.documentName}"`);
    saveDatabase(db);
    return res.json({ success: true, document: doc });
  } else if (action === 'delete') {
    doc.isDeleted = true;
    doc.lastUpdatedDate = new Date().toISOString();
    doc.updatedBy = userEmail || 'ssbansode022@gmail.com';

    addActivityLog(db, userId || 'usr-1', userName || 'Shubham Bansode', (userRole || 'Super Admin') as UserRole, 'Record Deletion', req, `Soft deleted document "${doc.documentName}"`);
    saveDatabase(db);
    return res.json({ success: true, document: doc });
  } else if (action === 'purge') {
    db.documents.splice(docIndex, 1);
    addActivityLog(db, userId || 'usr-1', userName || 'Shubham Bansode', (userRole || 'Super Admin') as UserRole, 'Purge', req, `Permanently purged document "${doc.documentName}"`);
    saveDatabase(db);
    return res.json({ success: true, message: 'Document permanently purged' });
  } else {
    return res.status(400).json({ error: 'Unknown action type' });
  }
});

// Bulk Import Documents
app.post('/api/documents/bulk-import', (req, res) => {
  const db = loadDatabase();
  const { documents, userId, userName, userRole, userEmail } = req.body;

  if (!Array.isArray(documents) || documents.length === 0) {
    return res.status(400).json({ error: 'No documents provided for import.' });
  }

  const imported: DocumentRecord[] = [];
  const todayStr = new Date().toISOString().split('T')[0];
  const today = new Date();

  documents.forEach((d: any, idx) => {
    const id = `doc-${Date.now()}-${idx}`;
    const expDate = new Date(d.expiryDate || todayStr);
    const diffDays = Math.ceil((expDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    
    let status: DocumentStatus = 'Active';
    if (diffDays <= 0) {
      status = 'Expired';
    } else if (diffDays <= 7 && (d.priority === 'High' || d.priority === 'Critical')) {
      status = 'Critical';
    } else if (diffDays <= 30) {
      status = 'Expiring Soon';
    }

    const newDoc: DocumentRecord = {
      id,
      documentName: d.documentName || `Imported Document ${idx + 1}`,
      description: d.description || '',
      category: d.category || 'General',
      department: d.department || 'Operations',
      owner: d.owner || userName || 'System',
      vendor: d.vendor || 'N/A',
      issuingAuthority: d.issuingAuthority || 'N/A',
      issueDate: d.issueDate || todayStr,
      expiryDate: d.expiryDate || todayStr,
      renewalDate: d.renewalDate || undefined,
      status,
      priority: d.priority || 'Medium',
      riskScore: Number(d.riskScore) || (diffDays <= 0 ? 90 : Math.max(10, Math.min(100, 100 - diffDays))),
      estimatedRenewalTime: Number(d.estimatedRenewalTime) || 14,
      renewalCost: Number(d.renewalCost) || 0,
      notes: d.notes || '',
      tags: Array.isArray(d.tags) ? d.tags : (d.tags ? String(d.tags).split(',').map((t: string) => t.trim()) : []),
      createdBy: userEmail || 'ssbansode022@gmail.com',
      updatedBy: userEmail || 'ssbansode022@gmail.com',
      createdDate: new Date().toISOString(),
      lastUpdatedDate: new Date().toISOString(),
      isArchived: false,
      isDeleted: false
    };

    db.documents.push(newDoc);
    imported.push(newDoc);
  });

  // Log Bulk Import
  addActivityLog(db, userId || 'usr-1', userName || 'Shubham Bansode', (userRole || 'Super Admin') as UserRole, 'Upload', req, `Bulk imported ${imported.length} document records via CSV/Excel.`);

  saveDatabase(db);
  res.json({ success: true, count: imported.length, documents: imported });
});

// Notifications API
app.get('/api/notifications', (req, res) => {
  const db = loadDatabase();
  res.json(db.notifications);
});

app.post('/api/notifications/read', (req, res) => {
  const db = loadDatabase();
  const { id } = req.body;

  if (id) {
    const notif = db.notifications.find(n => n.id === id);
    if (notif) notif.isRead = true;
  } else {
    db.notifications.forEach(n => n.isRead = true);
  }

  saveDatabase(db);
  res.json({ success: true });
});

// Logs API
app.get('/api/logs', (req, res) => {
  const db = loadDatabase();
  // Return last 200 logs sorted by newest first
  const sorted = [...db.logs].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  res.json({ success: true, logs: sorted.slice(0, 200) });
});

// Custom logger endpoint
app.post('/api/logs', (req, res) => {
  const db = loadDatabase();
  const { userId, userName, userRole, action, details } = req.body;
  addActivityLog(db, userId || 'usr-1', userName || 'Shubham Bansode', (userRole || 'Super Admin') as UserRole, action, req, details);
  res.json({ success: true });
});

// ------------------ AI AND MACHINE LEARNING ENDPOINTS (GEMINI API) ------------------

// 1. AI Executive Summary Endpoint
app.get('/api/ai/executive-summary', async (req, res) => {
  const db = loadDatabase();
  const activeDocs = db.documents.filter(d => !d.isDeleted && !d.isArchived);
  
  if (activeDocs.length === 0) {
    return res.json({
      overallHealthScore: 100,
      criticalIssuesCount: 0,
      highRiskDepartments: [],
      summaryText: "No document records are currently loaded in the compliance vault. Setup a lease, safety certificate, or insurance document to activate risk scoring.",
      recommendedActions: []
    });
  }

  const expiredCount = activeDocs.filter(d => d.status === 'Expired').length;
  const criticalCount = activeDocs.filter(d => d.status === 'Critical').length;
  const warningCount = activeDocs.filter(d => d.status === 'Expiring Soon').length;

  // Let's call Gemini if API Key is available
  const ai = getAI();
  if (ai) {
    try {
      // Summarize documents list to give Gemini real context
      const docsSummary = activeDocs.map(d => ({
        id: d.id,
        name: d.documentName,
        category: d.category,
        dept: d.department,
        status: d.status,
        expiry: d.expiryDate,
        priority: d.priority,
        cost: d.renewalCost,
        riskScore: d.riskScore
      })).slice(0, 20); // Keep token usage within limits

      const prompt = `Analyze these enterprise document records for compliance risk management. Focus on high-risk departments, critical expirations, financial impacts, and make 3-5 high-priority recommended actions.
      
      Records Dataset:
      ${JSON.stringify(docsSummary, null, 2)}
      
      Current Date: ${new Date().toISOString().split('T')[0]}`;

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
        config: {
          systemInstruction: `You are an expert Chief Compliance Officer and AI Risk Auditor. Analyze the document compliance health of the organization and return a highly structured, valid JSON summary that fits the requested schema. Provide realistic recommendations, prioritizing documents that are 'Critical' or 'Expired'. Make the summaryText professional, strategic, clear, and highly detailed.`,
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              overallHealthScore: { type: Type.INTEGER, description: "Compliance score from 0 (very unsafe) to 100 (fully compliant)" },
              criticalIssuesCount: { type: Type.INTEGER, description: "Number of highly urgent expiring/expired agreements" },
              summaryText: { type: Type.STRING, description: "Detailed 2-3 paragraph professional brief on overall organizational health, high compliance exposure areas, and actions." },
              highRiskDepartments: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    department: { type: Type.STRING },
                    riskScore: { type: Type.INTEGER, description: "Risk value from 0 to 100" }
                  },
                  required: ["department", "riskScore"]
                }
              },
              recommendedActions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    description: { type: Type.STRING },
                    priority: { type: Type.STRING, description: "Must be High, Medium, or Low" },
                    docId: { type: Type.STRING, description: "The ID of the document to address" }
                  },
                  required: ["title", "description", "priority"]
                }
              }
            },
            required: ["overallHealthScore", "criticalIssuesCount", "summaryText", "highRiskDepartments", "recommendedActions"]
          }
        }
      });

      const responseText = response.text;
      if (responseText) {
        return res.json(JSON.parse(responseText.trim()));
      }
    } catch (err) {
      console.error("Gemini executive summary error, using fallback analyzer:", err);
    }
  }

  // Robust algorithmic fallback analyzer in case Gemini key is missing or fails
  const totalWeight = activeDocs.reduce((acc, d) => {
    let weight = 10; // Active
    if (d.status === 'Expired') weight = 90;
    else if (d.status === 'Critical') weight = 80;
    else if (d.status === 'Expiring Soon') weight = 40;
    return acc + weight;
  }, 0);
  
  const avgRisk = activeDocs.length > 0 ? Math.round(totalWeight / activeDocs.length) : 0;
  const overallHealthScore = Math.max(0, 100 - avgRisk);

  // Compute departmental risk averages
  const deptMap: Record<string, { totalRisk: number; count: number }> = {};
  activeDocs.forEach(d => {
    if (!deptMap[d.department]) {
      deptMap[d.department] = { totalRisk: 0, count: 0 };
    }
    let risk = 10;
    if (d.status === 'Expired') risk = 90;
    else if (d.status === 'Critical') risk = 85;
    else if (d.status === 'Expiring Soon') risk = 50;
    
    deptMap[d.department].totalRisk += risk;
    deptMap[d.department].count += 1;
  });

  const highRiskDepartments = Object.keys(deptMap).map(dept => {
    return {
      department: dept,
      riskScore: Math.round(deptMap[dept].totalRisk / deptMap[dept].count)
    };
  }).sort((a,b) => b.riskScore - a.riskScore);

  const recommendedActions = [];
  const criticalAndExpired = activeDocs.filter(d => d.status === 'Critical' || d.status === 'Expired')
    .sort((a, b) => b.riskScore - a.riskScore);

  criticalAndExpired.slice(0, 3).forEach(doc => {
    recommendedActions.push({
      title: `Renew ${doc.documentName}`,
      description: `Urgent attention required. Estimated renewal cost is $${doc.renewalCost.toLocaleString()} taking approximately ${doc.estimatedRenewalTime} days. Owner ${doc.owner} must initiate filing with ${doc.issuingAuthority}.`,
      priority: 'High' as const,
      docId: doc.id
    });
  });

  if (recommendedActions.length === 0) {
    recommendedActions.push({
      title: "Conduct Routine Audit Review",
      description: "Perform active verification of standard administrative licenses and IT vendor SLA terms before the upcoming quarter.",
      priority: 'Low' as const
    });
  }

  const summaryText = `The Expiry Alert AI analysis has assessed ${activeDocs.length} active enterprise records. There are currently ${criticalCount} critical records needing immediate focus, and ${expiredCount} expired documents resulting in high compliance risk. The overall organizational health compliance score stands at ${overallHealthScore}%. Financial risk is heavily concentrated in ${highRiskDepartments[0]?.department || 'General'} department due to overdue commercial renewals. Proactive vendor contact is advised to mitigate penalties and ensure uninterrupted service operations.`;

  res.json({
    overallHealthScore,
    criticalIssuesCount: criticalCount + expiredCount,
    highRiskDepartments: highRiskDepartments.slice(0, 4),
    summaryText,
    recommendedActions
  });
});

// 2. Predict Delay and AI Risk Score Details for a Document
app.get('/api/ai/predict-delay/:id', async (req, res) => {
  const db = loadDatabase();
  const doc = db.documents.find(d => d.id === req.params.id);
  if (!doc) return res.status(404).json({ error: 'Document not found' });

  const today = new Date();
  const expDate = new Date(doc.expiryDate);
  const diffDays = Math.ceil((expDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

  const ai = getAI();
  if (ai) {
    try {
      const prompt = `Analyze the document renewal profile and predict the renewal delay likelihood.
      
      Document Name: ${doc.documentName}
      Category: ${doc.category}
      Department: ${doc.department}
      Owner: ${doc.owner}
      Vendor: ${doc.vendor}
      Authority: ${doc.issuingAuthority}
      Estimated Renewal Process Time: ${doc.estimatedRenewalTime} days
      Priority: ${doc.priority}
      Cost: $${doc.renewalCost}
      Days Remaining until Expiry: ${diffDays} days
      Current Status: ${doc.status}
      Notes: ${doc.notes}`;

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
        config: {
          systemInstruction: "You are a predictive compliance bot. Estimate the probability that this document renewal will be delayed past its expiry date. Provide a realistic confidence level and a highly professional, scannable, and detailed 1-2 sentence explanation including potential compliance impacts.",
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              probability: { type: Type.INTEGER, description: "Probability of delay from 0 to 100" },
              confidence: { type: Type.INTEGER, description: "Confidence level of prediction from 0 to 100" },
              explanation: { type: Type.STRING }
            },
            required: ["probability", "confidence", "explanation"]
          }
        }
      });

      if (response.text) {
        return res.json(JSON.parse(response.text.trim()));
      }
    } catch (err) {
      console.error("Predict delay Gemini error, falling back:", err);
    }
  }

  // Fallback prediction algorithm
  let probability = 10;
  let explanation = "The renewal process appears low-risk. Timely coordination with the vendor should ensure smooth validation.";

  if (diffDays <= 0) {
    probability = 100;
    explanation = "The document is already expired. Retroactive renewals are highly prone to delays due to compliance audits and penal clearing.";
  } else if (diffDays <= doc.estimatedRenewalTime) {
    probability = 85;
    explanation = `High Risk: Remaining days (${diffDays}) is less than estimated renewal processing time (${doc.estimatedRenewalTime} days). Delayed approval from ${doc.issuingAuthority} is highly likely.`;
  } else if (diffDays <= doc.estimatedRenewalTime + 15) {
    probability = 55;
    explanation = `Moderate Risk: Thin safety margin of ${diffDays - doc.estimatedRenewalTime} days. Any minor administrative delay with ${doc.vendor} will cause the permit to expire in active service.`;
  }

  res.json({
    probability,
    confidence: 80,
    explanation
  });
});

// 3. Business Impact Analysis for a Document
app.get('/api/ai/risk-analysis/:id', async (req, res) => {
  const db = loadDatabase();
  const doc = db.documents.find(d => d.id === req.params.id);
  if (!doc) return res.status(404).json({ error: 'Document not found' });

  const today = new Date();
  const expDate = new Date(doc.expiryDate);
  const diffDays = Math.ceil((expDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

  const ai = getAI();
  if (ai) {
    try {
      const prompt = `Perform a comprehensive Business Impact Analysis for this document. Estimate risk percentages (0-100) and compile tailored action recommendations.
      
      Document: ${doc.documentName}
      Category: ${doc.category}
      Department: ${doc.department}
      Owner: ${doc.owner}
      Vendor: ${doc.vendor}
      Estimated Renewal Cost: $${doc.renewalCost}
      Priority: ${doc.priority}
      Remaining Days: ${diffDays} days`;

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
        config: {
          systemInstruction: "You are an enterprise risk analyst. Assess 4 risk vectors: Operational, Financial, Compliance, and Safety. Suggest exactly 3 customized strategic steps. Return valid JSON.",
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              operationalRisk: { type: Type.INTEGER },
              financialRisk: { type: Type.INTEGER },
              complianceRisk: { type: Type.INTEGER },
              safetyRisk: { type: Type.INTEGER },
              recommendations: {
                type: Type.ARRAY,
                items: { type: Type.STRING }
              }
            },
            required: ["operationalRisk", "financialRisk", "complianceRisk", "safetyRisk", "recommendations"]
          }
        }
      });

      if (response.text) {
        return res.json(JSON.parse(response.text.trim()));
      }
    } catch (e) {
      console.error("Gemini risk analysis error, falling back:", e);
    }
  }

  // Fallback risk assessment algorithm
  let operationalRisk = 15, financialRisk = 10, complianceRisk = 20, safetyRisk = 5;
  const recommendations: string[] = [];

  if (doc.priority === 'Critical') {
    operationalRisk = 85; complianceRisk = 90; safetyRisk = doc.category.includes('Safety') ? 95 : 15;
    financialRisk = Math.min(100, Math.round(doc.renewalCost / 5000) + 40);
  } else if (doc.priority === 'High') {
    operationalRisk = 65; complianceRisk = 70; financialRisk = 50;
  } else {
    operationalRisk = 25; complianceRisk = 30; financialRisk = 20;
  }

  if (diffDays <= 0) {
    operationalRisk = Math.min(100, operationalRisk + 15);
    complianceRisk = 100;
  }

  recommendations.push(`Renew immediately to prevent operational cease-and-desist mandates.`);
  recommendations.push(`Allocate and release budget of $${doc.renewalCost.toLocaleString()} to ${doc.vendor}.`);
  recommendations.push(`Contact ${doc.issuingAuthority} directly to seek temporary compliance extension.`);

  res.json({
    operationalRisk,
    financialRisk,
    complianceRisk,
    safetyRisk,
    recommendations
  });
});

// 4. Smart Reminders Schedule
app.get('/api/ai/smart-reminders/:id', (req, res) => {
  const db = loadDatabase();
  const doc = db.documents.find(d => d.id === req.params.id);
  if (!doc) return res.status(404).json({ error: 'Document not found' });

  // Intelligent rules to create adaptive schedules
  const schedule = [];
  const processDays = doc.estimatedRenewalTime;

  if (doc.priority === 'Critical' || doc.priority === 'High') {
    schedule.push({ milestone: "Initial Alert", timeframe: `${processDays + 60} days before expiry`, channel: "Email & In-App", description: "Audit review initiated, request budget allocation." });
    schedule.push({ milestone: "Task Allocation", timeframe: `${processDays + 30} days before expiry`, channel: "In-App Escalation", description: "Assign legal counsel and submit application to vendor." });
    schedule.push({ milestone: "Urgent Follow-up", timeframe: `${processDays + 7} days before expiry`, channel: "Direct SMS & Email", description: "Compliance manager alert. Escalated to department head if unsigned." });
    schedule.push({ milestone: "Terminal Warning", timeframe: "Daily until renewed", channel: "System-wide Blockers", description: "Trigger executive dashboard notification and flag operational risk." });
  } else {
    schedule.push({ milestone: "Standard Notice", timeframe: "60 days before expiry", channel: "Email", description: "Inform owner to prepare standard renewal application." });
    schedule.push({ milestone: "Process Notice", timeframe: "30 days before expiry", channel: "In-App Reminder", description: "Verify documents and submit basic processing forms." });
    schedule.push({ milestone: "Final Reminder", timeframe: "7 days before expiry", channel: "Email & In-App", description: "Final warning check before system marks record as overdue." });
  }

  res.json({
    category: doc.category,
    priority: doc.priority,
    reminderPattern: doc.priority === 'Critical' ? 'Aggressive ABAC Cascade' : 'Standard Quarterly',
    schedule
  });
});

// 5. Intelligent Field Extraction and Smart Field Autocomplete (OCR Mock + AI Field extraction)
app.post('/api/ai/predict-fields', async (req, res) => {
  const { ocrText, documentName } = req.body;
  
  const ai = getAI();
  if (ai && (ocrText || documentName)) {
    try {
      const prompt = `Extract document compliance metadata from the following text or title:
      Input text: ${ocrText || ''}
      Document Name / Title: ${documentName || ''}
      
      Current Date is ${new Date().toISOString().split('T')[0]}. Estimate Issue and Expiry Dates based on context if not explicit. Make standard predictions.`;

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
        config: {
          systemInstruction: "You are an intelligent document analyzer. Extract structural records. Map category to common enterprise departments. Return valid JSON.",
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              documentName: { type: Type.STRING },
              category: { type: Type.STRING },
              department: { type: Type.STRING, enum: ["Finance", "IT Operations", "Compliance", "Human Resources", "Legal", "Operations", "Procurement"] },
              priority: { type: Type.STRING, enum: ["Low", "Medium", "High", "Critical"] },
              vendor: { type: Type.STRING },
              issuingAuthority: { type: Type.STRING },
              issueDate: { type: Type.STRING, description: "YYYY-MM-DD" },
              expiryDate: { type: Type.STRING, description: "YYYY-MM-DD" },
              estimatedRenewalTime: { type: Type.INTEGER, description: "Days needed, e.g. 14" },
              renewalCost: { type: Type.INTEGER, description: "Estimated fee" },
              tags: { type: Type.ARRAY, items: { type: Type.STRING } },
              notes: { type: Type.STRING }
            },
            required: ["documentName", "category", "department", "priority", "vendor", "issuingAuthority", "issueDate", "expiryDate", "estimatedRenewalTime", "renewalCost"]
          }
        }
      });

      if (response.text) {
        return res.json(JSON.parse(response.text.trim()));
      }
    } catch (e) {
      console.error("Gemini field prediction error, using algorithmic prediction:", e);
    }
  }

  // Algorithmic Smart Category and field Prediction Fallback
  const name = documentName || "AWS Enterprise Hosting SLA Contract";
  const predicted = parseDocumentTextLocally(ocrText || documentName || "", name);

  res.json({
    documentName: predicted.documentName,
    category: predicted.category,
    department: predicted.department,
    priority: predicted.priority,
    vendor: predicted.vendor,
    issuingAuthority: predicted.issuingAuthority,
    issueDate: predicted.issueDate,
    expiryDate: predicted.expiryDate,
    estimatedRenewalTime: predicted.estimatedRenewalTime,
    renewalCost: predicted.renewalCost,
    tags: ["Imported", "AI-Extracted", predicted.category],
    notes: "Auto-analyzed by Expiry Alert AI smart text heuristic rules."
  });
});

// AI OCR Document Extractor Endpoint supporting DOCX, PDF, Images, and Text
app.post('/api/ai/ocr-extract', async (req, res) => {
  const { base64Data, mimeType, fileName, fileText } = req.body;
  const ai = getAI();
  
  try {
    let extractedText = '';
    let isMultimodal = false;
    let multimodalPart: any = null;

    if (base64Data) {
      const buffer = Buffer.from(base64Data, 'base64');
      const ext = fileName ? path.extname(fileName).toLowerCase() : '';

      if (mimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' || ext === '.docx') {
        // Parse word document using mammoth
        try {
          const result = await mammoth.extractRawText({ buffer });
          extractedText = result.value || '';
        } catch (err) {
          console.error("Error parsing DOCX with mammoth:", err);
          extractedText = buffer.toString('utf8'); // fallback
        }
      } else if (mimeType === 'application/pdf' || ext === '.pdf') {
        // Send directly as PDF to Gemini
        isMultimodal = true;
        multimodalPart = {
          inlineData: {
            mimeType: 'application/pdf',
            data: base64Data
          }
        };
      } else if (mimeType.startsWith('image/') || ['.png', '.jpg', '.jpeg', '.gif', '.bmp', '.webp'].includes(ext)) {
        // Send directly as Image to Gemini
        isMultimodal = true;
        multimodalPart = {
          inlineData: {
            mimeType: mimeType.startsWith('image/') ? mimeType : 'image/jpeg',
            data: base64Data
          }
        };
      } else {
        // Plain text, CSV, etc.
        extractedText = buffer.toString('utf8');
      }
    } else if (fileText) {
      extractedText = fileText;
    }

    // Default metadata in case of fallback or simulation
    let metadata: any = {
      documentName: fileName ? fileName.substring(0, fileName.lastIndexOf('.')) || fileName : "Annual Supply Agreement",
      category: "Regulatory Certifications",
      department: "Compliance",
      priority: "Medium",
      vendor: "ABC Industrial Solutions Pvt. Ltd.",
      issuingAuthority: "Internal Compliance",
      issueDate: new Date().toISOString().split('T')[0],
      expiryDate: new Date(Date.now() + 365*24*60*60*1000).toISOString().split('T')[0],
      estimatedRenewalTime: 14,
      renewalCost: 15000,
      notes: ""
    };

    if (ai) {
      let contents: any;
      const prompt = `Analyze this document/contract and extract core compliance parameters.
      IMPORTANT: If the document is a "Vendor Contract" or "Agreement":
      - Extract the true Document Title or Name (as documentName, e.g., "Annual Supply Agreement")
      - Extract the vendor or counterparty company name (as vendor, e.g., "ABC Industrial Solutions Pvt. Ltd.")
      - Extract the contract purpose, raw material supply details, or general notes (as notes)
      - Extract the contract value or annual cost as an integer (as renewalCost, e.g., 12000000 or converted to USD/INR depending on the text)
      - Extract the Issue Date (as issueDate, format: YYYY-MM-DD, e.g., "2026-01-01")
      - Extract the Expiration Date (as expiryDate, format: YYYY-MM-DD, e.g., "2026-12-31")
      - Based on the expiration date, calculate priority (priority, enum: Low, Medium, High, Critical)
      - Try to determine the regulatory or contract category (category, e.g. "Vendor Contract" or "SaaS Subscriptions")
      - Assign a matching department (department, enum: Finance, IT Operations, Compliance, Human Resources, Legal, Operations, Procurement)
      
      Current date is ${new Date().toISOString().split('T')[0]}. Exact, accurate, and non-null extraction of variables is required.`;

      if (isMultimodal && multimodalPart) {
        contents = {
          parts: [
            multimodalPart,
            { text: prompt }
          ]
        };
      } else {
        contents = `Document Text:
        ${extractedText}
        
        ${prompt}`;
      }

      try {
        const response = await ai.models.generateContent({
          model: "gemini-3.5-flash",
          contents,
          config: {
            systemInstruction: "You are an expert enterprise compliance and contract auditor. Extract metadata accurately from PDFs, images, DOCX, and texts. Return a highly accurate, clean, valid JSON matching the exact schema properties.",
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                documentName: { type: Type.STRING },
                category: { type: Type.STRING },
                department: { type: Type.STRING, enum: ["Finance", "IT Operations", "Compliance", "Human Resources", "Legal", "Operations", "Procurement"] },
                priority: { type: Type.STRING, enum: ["Low", "Medium", "High", "Critical"] },
                vendor: { type: Type.STRING },
                issuingAuthority: { type: Type.STRING },
                issueDate: { type: Type.STRING },
                expiryDate: { type: Type.STRING, description: "Only extract if explicitly mentioned in the text, format YYYY-MM-DD. Do NOT guess." },
                estimatedRenewalTime: { type: Type.INTEGER },
                renewalCost: { type: Type.INTEGER, description: "The annual cost or contract value. Only extract if explicitly mentioned in the text. Do NOT guess." },
                notes: { type: Type.STRING }
              },
              required: ["documentName", "category", "department", "priority", "vendor"]
            }
          }
        });

        if (response.text) {
          metadata = JSON.parse(response.text.trim());
        }
      } catch (geminiError: any) {
        console.warn("[Gemini API Error] Failed to generate contents. Falling back to intelligent local parser...", geminiError);
        metadata = parseDocumentTextLocally(extractedText, fileName || '');
      }
    } else {
      console.log("[Simulation] Gemini API not configured, running intelligent local parser...");
      metadata = parseDocumentTextLocally(extractedText, fileName || '');
    }

    // Standardize dates to YYYY-MM-DD
    if (metadata.expiryDate) {
      const parsedExpiry = new Date(metadata.expiryDate);
      if (!isNaN(parsedExpiry.getTime())) {
        metadata.expiryDate = parsedExpiry.toISOString().split('T')[0];
      }
    }
    if (metadata.issueDate) {
      const parsedIssue = new Date(metadata.issueDate);
      if (!isNaN(parsedIssue.getTime())) {
        metadata.issueDate = parsedIssue.toISOString().split('T')[0];
      }
    }

    // Dynamic threshold-based Priority Weight override (based on Expiration Date)
    if (metadata.expiryDate) {
      const today = new Date();
      const expiry = new Date(metadata.expiryDate);
      if (!isNaN(expiry.getTime())) {
        const diffTime = expiry.getTime() - today.getTime();
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        if (diffDays <= 30) {
          metadata.priority = 'Critical';
        } else if (diffDays <= 90) {
          metadata.priority = 'High';
        } else if (diffDays <= 180) {
          metadata.priority = 'Medium';
        } else {
          metadata.priority = 'Low';
        }
      }
    }

    return res.json({
      success: true,
      metadata,
      extractedText: extractedText || `[Extracted Binary Stream / Managed by Gemini Multimodal for ${fileName || 'unnamed document'}]`
    });

  } catch (error: any) {
    console.error("OCR Extraction API failed:", error);
    res.status(500).json({ success: false, error: error.message || 'Failed to extract fields.' });
  }
});

// 6. Natural Language Search API
app.post('/api/ai/natural-search', async (req, res) => {
  const { query } = req.body;
  const db = loadDatabase();
  const activeDocs = db.documents.filter(d => !d.isDeleted && !d.isArchived);

  const ai = getAI();
  if (ai && query) {
    try {
      const docsSummary = activeDocs.map(d => ({
        id: d.id,
        name: d.documentName,
        category: d.category,
        dept: d.department,
        status: d.status,
        expiry: d.expiryDate,
        priority: d.priority,
        vendor: d.vendor,
        riskScore: d.riskScore
      }));

      const prompt = `Match the user natural language query to the set of enterprise document records. Return an array of matching document IDs.
      
      Query: "${query}"
      
      Records Dataset:
      ${JSON.stringify(docsSummary, null, 2)}`;

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
        config: {
          systemInstruction: "You are an intelligent data-search translator. Understand standard conditions (e.g. 'expiring this month', 'high risk', 'IT operations', 'AWS') and identify which documents are correct matches. Return exactly a JSON object containing matchingDocIds.",
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              matchingDocIds: {
                type: Type.ARRAY,
                items: { type: Type.STRING }
              }
            },
            required: ["matchingDocIds"]
          }
        }
      });

      if (response.text) {
        const result = JSON.parse(response.text.trim());
        const matched = activeDocs.filter(d => result.matchingDocIds.includes(d.id));
        return res.json({ success: true, documents: matched });
      }
    } catch (err) {
      console.error("Gemini natural search error, falling back:", err);
    }
  }

  // Fallback simple regex matcher for Natural Language Search
  const q = String(query || '').toLowerCase();
  let matched = [...activeDocs];

  if (q.includes('critical') || q.includes('urgent') || q.includes('attention')) {
    matched = matched.filter(d => d.status === 'Critical' || d.priority === 'Critical');
  } else if (q.includes('expire') && (q.includes('this week') || q.includes('week'))) {
    const today = new Date();
    matched = matched.filter(d => {
      const diff = new Date(d.expiryDate).getTime() - today.getTime();
      const diffDays = Math.ceil(diff / (1000 * 60 * 60 * 24));
      return diffDays >= 0 && diffDays <= 7;
    });
  } else if (q.includes('expire') && (q.includes('next month') || q.includes('month'))) {
    const today = new Date();
    matched = matched.filter(d => {
      const expDate = new Date(d.expiryDate);
      return expDate.getMonth() === (today.getMonth() + 1) % 12;
    });
  } else if (q.includes('overdue') || q.includes('expired')) {
    matched = matched.filter(d => d.status === 'Expired');
  } else if (q.includes('high risk') || q.includes('risk')) {
    matched = matched.filter(d => d.riskScore >= 70);
  } else if (q.includes('insurance') || q.includes('lic')) {
    matched = matched.filter(d => d.category.includes('Insurance') || d.documentName.toLowerCase().includes('insurance'));
  } else if (q.includes('lease') || q.includes('property') || q.includes('dlf')) {
    matched = matched.filter(d => d.category.includes('Real Estate') || d.documentName.toLowerCase().includes('lease'));
  } else if (q.includes('finance') || q.includes('money')) {
    matched = matched.filter(d => d.department === 'Finance');
  } else if (q.includes('compliance')) {
    matched = matched.filter(d => d.department === 'Compliance');
  } else if (q.includes('it') || q.includes('aws') || q.includes('microsoft')) {
    matched = matched.filter(d => d.department === 'IT Operations' || d.documentName.toLowerCase().includes('aws') || d.documentName.toLowerCase().includes('microsoft'));
  } else {
    // Standard fuzzy keyword matching
    matched = matched.filter(d => 
      d.documentName.toLowerCase().includes(q) ||
      d.vendor.toLowerCase().includes(q) ||
      d.category.toLowerCase().includes(q) ||
      d.department.toLowerCase().includes(q)
    );
  }

  res.json({ success: true, documents: matched });
});

// 7. Complete AI Interactive Assistant Chat
app.post('/api/ai/assistant', async (req, res) => {
  let { messages, message } = req.body;
  
  // Normalize messages array to handle both single message and list formats
  if (!messages && message) {
    messages = [{ sender: 'user', content: message }];
  } else if (!messages && req.body.text) {
    messages = [{ sender: 'user', content: req.body.text }];
  }

  const db = loadDatabase();
  const activeDocs = db.documents.filter(d => !d.isDeleted && !d.isArchived);

  const ai = getAI();
  if (ai && Array.isArray(messages) && messages.length > 0) {
    try {
      const lastMsg = messages[messages.length - 1].content;
      const history = messages.slice(0, -1).map((m: any) => ({
        role: m.sender === 'user' ? 'user' : 'model',
        parts: [{ text: m.content || m.text || "" }]
      }));

      // Summarize documents list to fit context limit cleanly
      const docsSummary = activeDocs.map(d => ({
        id: d.id,
        name: d.documentName,
        category: d.category,
        dept: d.department,
        status: d.status,
        expiry: d.expiryDate,
        priority: d.priority,
        cost: d.renewalCost,
        riskScore: d.riskScore,
        owner: d.owner,
        vendor: d.vendor,
        notes: d.notes,
        description: d.description
      }));

      // Let's launch generating content with system instructions containing the database
      const prompt = `Database Records context:
      ${JSON.stringify(docsSummary, null, 2)}
      
      User query: ${lastMsg}`;

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
        config: {
          systemInstruction: `You are Expiry Alert AI Assistant, an elite executive compliance intelligence officer. Help the compliance manager analyze their active document base, identify risks, plan upcoming renewals, and compute scores.
          - Speak with extreme clarity, professionalism, and executive conciseness.
          - Support natural tables or lists to organize critical records when requested.
          - Refer directly to actual documents in the context. Never make up document names or vendor names.
          - Keep answers highly focused and tailored directly to the user's question.
          - CRITICAL: Never include trailing tutorial suggestions or placeholder questions (like "Try asking me:") in your response. Answer the query directly and nothing more.`
        }
      });

      if (response.text) {
        return res.json({ success: true, reply: response.text });
      }
    } catch (err) {
      console.error("Gemini Assistant error, using programmatic reply:", err);
    }
  }

  // Programmatic fallback reply if Gemini isn't configured - highly dynamic and handles any queries
  const lastMsg = messages && messages.length > 0 ? (messages[messages.length - 1].content || messages[messages.length - 1].text || "") : "";
  const query = lastMsg.toLowerCase().trim();
  let reply = "";

  if (activeDocs.length === 0) {
    reply = "There are currently no active compliance documents loaded in memory. Please upload or create a new agreement to get started.";
  } else if (!query || query === "hello" || query === "hi" || query === "hey") {
    reply = `Hello! I am the Expiry Alert AI Assistant. I have audited our active compliance ledger:
- **Active Agreements**: ${activeDocs.length} documents
- **Overdue (Expired)**: ${activeDocs.filter(d => d.status === 'Expired').length} records
- **Critical Risk**: ${activeDocs.filter(d => d.status === 'Critical' || d.priority === 'Critical').length} records

How can I help you inspect contract vulnerabilities or check upcoming renewal dates today?`;
  } else {
    // Advanced Local Search and QA Matcher
    const stopwords = [
      'whats', 'what', 'the', 'of', 'is', 'for', 'a', 'an', 'to', 'in', 'on', 'with', 'all', 'show', 'list', 'i', 'want', 'get', 'me', 'can', 'you', 'please', 'tell', 'about', 'contract', 'agreement', 'document', 'documents', 'date', 'dates', 'expiry', 'expired', 'expiration', 'value', 'cost', 'price', 'owner', 'manager', 'vendor', 'partner', 'provider', 'how', 'much', 'who', 'when', 'any', 'some', 'from', 'by', 'are', 'there', 'have'
    ];
    
    // Extract keywords from user query
    const queryWords = query.split(/[^a-zA-Z0-9]+/).filter(w => w.length > 2 && !stopwords.includes(w));

    let bestDoc: any = null;
    let bestDocScore = 0;

    activeDocs.forEach(d => {
      let score = 0;
      const nameLower = d.documentName.toLowerCase();
      const vendorLower = (d.vendor || "").toLowerCase();
      const idLower = d.id.toLowerCase();
      const categoryLower = (d.category || "").toLowerCase();
      const ownerLower = (d.owner || "").toLowerCase();
      const deptLower = (d.department || "").toLowerCase();

      // Direct matches
      if (query.includes(nameLower)) {
        score += 150;
      }
      if (idLower && query.includes(idLower)) {
        score += 120;
      }
      if (vendorLower && query.includes(vendorLower)) {
        score += 80;
      }

      // Keyword matching
      queryWords.forEach(word => {
        if (nameLower.includes(word)) score += 20;
        if (vendorLower.includes(word)) score += 15;
        if (categoryLower.includes(word)) score += 10;
        if (ownerLower.includes(word)) score += 10;
        if (deptLower.includes(word)) score += 10;
      });

      // Special contextual boost for "vendor" or "contract"
      if (query.includes("contract") && (nameLower.includes("contract") || nameLower.includes("agreement"))) score += 5;
      if (query.includes("vendor") && (vendorLower.length > 0 && vendorLower !== "n/a")) score += 5;

      if (score > bestDocScore) {
        bestDocScore = score;
        bestDoc = d;
      }
    });

    // Determine query intent categories
    const isCostQuery = query.includes("cost") || query.includes("value") || query.includes("price") || query.includes("amount") || query.includes("budget") || query.includes("expensive") || query.includes("spend") || query.includes("worth") || query.includes("financial") || query.includes("fee") || query.includes("renewal");
    const isExpiryQuery = query.includes("expire") || query.includes("expiry") || query.includes("expiration") || query.includes("date") || query.includes("when") || query.includes("valid") || query.includes("deadline") || query.includes("timeline") || query.includes("notice") || query.includes("week") || query.includes("day") || query.includes("timeline");
    const isVendorQuery = query.includes("vendor") || query.includes("partner") || query.includes("provider") || query.includes("issuer") || query.includes("authority") || query.includes("company") || query.includes("party");
    const isOwnerQuery = query.includes("owner") || query.includes("who owns") || query.includes("assigned to") || query.includes("manager") || query.includes("who is responsible") || query.includes("responsible");
    const isStatusQuery = query.includes("status") || query.includes("priority") || query.includes("risk") || query.includes("critical") || query.includes("score") || query.includes("health") || query.includes("hazard") || query.includes("overdue") || query.includes("expired");

    // Check for general intents BEFORE matching specific document with a very low score
    const hasAllDocsRequest = query.includes("all document") || query.includes("list all") || query.includes("show all") || query.includes("list documents") || query.includes("directory") || query.includes("all the documents");

    // A. List all documents with expiry dates (e.g. "i want all the documents with expiry dates?")
    if (hasAllDocsRequest && isExpiryQuery) {
      const sortedByExpiry = [...activeDocs].sort((a, b) => new Date(a.expiryDate).getTime() - new Date(b.expiryDate).getTime());
      reply = `### 📅 Active Compliance Agreements & Expiry Dates
Here is the active ledger of all compliance documents sorted by expiration date:

` + sortedByExpiry.map((d, i) => `${i + 1}. **${d.documentName}**
   - **Vendor**: ${d.vendor || 'N/A'}
   - **Expiration Date**: **${d.expiryDate}**
   - **Ledger Status**: **${d.status}** | Priority: **${d.priority}**
   - **Owner**: ${d.owner || 'Unassigned'} (${d.department})`).join('\n\n');
    }
    // B. General list of all documents
    else if (hasAllDocsRequest) {
      reply = `### 📂 Active Compliance Ledger Directory (${activeDocs.length} Records)
Here is the complete registry directory of all active agreements:

` + activeDocs.map((d, i) => `${i + 1}. **${d.documentName}**
   - **Department**: ${d.department} | **Owner**: ${d.owner}
   - **Renewal Value**: **$${(d.renewalCost || 0).toLocaleString()}**
   - **Expiry Date**: **${d.expiryDate}** (Status: **${d.status}**)`).join('\n\n');
    }
    // C. Specific document matching (with high confidence, or if it is the only one)
    else if (bestDoc && bestDocScore >= 15) {
      if (isCostQuery) {
        reply = `The renewal cost/value for **${bestDoc.documentName}** is **$${(bestDoc.renewalCost || 0).toLocaleString()}**. It is managed within the **${bestDoc.department}** division by **${bestDoc.owner || 'N/A'}**.`;
      } else if (isExpiryQuery) {
        reply = `The document **${bestDoc.documentName}** is set to expire on **${bestDoc.expiryDate}**. It was issued on **${bestDoc.issueDate || 'N/A'}**, and its renewal notice period requires action **${bestDoc.estimatedRenewalTime || 30} days** prior to termination.`;
      } else if (isVendorQuery) {
        reply = `The vendor partner associated with **${bestDoc.documentName}** is **${bestDoc.vendor || 'N/A'}** (Issuing Authority: **${bestDoc.issuingAuthority || bestDoc.vendor || 'N/A'}**).`;
      } else if (isOwnerQuery) {
        reply = `The compliance owner responsible for managing **${bestDoc.documentName}** is **${bestDoc.owner || 'Unassigned'}** in the **${bestDoc.department}** division.`;
      } else if (isStatusQuery) {
        reply = `The ledger status for **${bestDoc.documentName}** is **${bestDoc.status}** with a priority level of **${bestDoc.priority}**. Its calculated Compliance Risk Score is **${bestDoc.riskScore}/100**.`;
      } else {
        reply = `### 📄 Document Inspector: ${bestDoc.documentName}
Here is the current active compliance ledger record for this agreement:

- **Vendor Partner**: ${bestDoc.vendor || 'N/A'}
- **Category**: ${bestDoc.category || 'N/A'}
- **Department**: ${bestDoc.department || 'N/A'}
- **Document Owner**: ${bestDoc.owner || 'Unassigned'}
- **Ledger Status**: **${bestDoc.status}** (Priority: ${bestDoc.priority})
- **Expiration Date**: **${bestDoc.expiryDate}** (Issued: ${bestDoc.issueDate || 'N/A'})
- **Renewal Notice Period**: ${bestDoc.estimatedRenewalTime || 30} Days
- **Renewal Value**: **$${(bestDoc.renewalCost || 0).toLocaleString()}**
- **Risk Score**: **${bestDoc.riskScore}/100**
- **Description**: ${bestDoc.description || 'No description provided.'}
- **Notes**: *${bestDoc.notes || 'None recorded.'}*`;
      }
    }
    // D. Match Department
    else {
      let matchedDept = "";
      const departments = ["it operations", "finance", "compliance", "legal", "procurement", "operations", "human resources", "hr"];
      for (const dept of departments) {
        if (query.includes(dept)) {
          matchedDept = dept === "hr" ? "Human Resources" : dept.split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
          if (matchedDept === "It Operations") matchedDept = "IT Operations";
          break;
        }
      }

      if (matchedDept) {
        const deptDocs = activeDocs.filter(d => d.department === matchedDept);
        if (deptDocs.length > 0) {
          const totalCost = deptDocs.reduce((sum, d) => sum + (d.renewalCost || 0), 0);
          const criticalCount = deptDocs.filter(d => d.status === 'Critical' || d.priority === 'Critical').length;
          const expiredCount = deptDocs.filter(d => d.status === 'Expired').length;
          const avgRisk = Math.round(deptDocs.reduce((sum, d) => sum + (d.riskScore || 0), 0) / deptDocs.length);

          reply = `### 🏢 Division Overview: ${matchedDept}
The **${matchedDept}** department currently has **${deptDocs.length}** active compliance documents in the ledger, totaling **$${totalCost.toLocaleString()}** in projected renewal costs.

- **Overdue (Expired)**: ${expiredCount} documents
- **Critical Risk**: ${criticalCount} documents
- **Average Compliance Risk**: ${avgRisk}/100

#### Document Breakdown:
` + deptDocs.map(d => `- **${d.documentName}** (${d.vendor}) - Status: **${d.status}** | Expiry: ${d.expiryDate} | Cost: $${(d.renewalCost || 0).toLocaleString()} (Owner: ${d.owner})`).join('\n');
        } else {
          reply = `No active compliance documents found for the **${matchedDept}** department in our active ledger directory.`;
        }
      }
      // E. Match Owner
      else {
        const owners = Array.from(new Set(activeDocs.map(d => d.owner).filter(Boolean)));
        let matchedOwner = "";
        for (const owner of owners) {
          if (query.includes(owner.toLowerCase())) {
            matchedOwner = owner;
            break;
          }
        }
        if (!matchedOwner && (query.includes("shubham") || query.includes("bansode"))) {
          matchedOwner = "Shubham Bansode";
        }

        if (matchedOwner) {
          const ownerDocs = activeDocs.filter(d => d.owner && d.owner.toLowerCase().includes(matchedOwner.toLowerCase()));
          if (ownerDocs.length > 0) {
            const totalCost = ownerDocs.reduce((sum, d) => sum + (d.renewalCost || 0), 0);
            reply = `### 👤 Owner Portfolio: ${matchedOwner}
**${matchedOwner}** manages **${ownerDocs.length}** active agreements in the compliance database, representing a combined renewal exposure of **$${totalCost.toLocaleString()}**.

#### Managed Agreements:
` + ownerDocs.map(d => `- **${d.documentName}** (${d.department}) - Status: **${d.status}** | Expiry: **${d.expiryDate}** | Cost: $${(d.renewalCost || 0).toLocaleString()}`).join('\n');
          } else {
            reply = `There are currently no active documents assigned to **${matchedOwner}** in the ledger.`;
          }
        }
        // F. Duplicate checks
        else if (query.includes('duplicate') || query.includes('overlap')) {
          const duplicateGroups: { [key: string]: any[] } = {};
          activeDocs.forEach(d => {
            const key = `${d.category} - ${d.vendor}`.toLowerCase();
            if (!duplicateGroups[key]) {
              duplicateGroups[key] = [];
            }
            duplicateGroups[key].push(d);
          });

          const duplicates = Object.entries(duplicateGroups).filter(([key, list]) => list.length > 1);

          if (duplicates.length > 0) {
            reply = `### 🔍 Potential Document Overlap & Duplications Detected
Our automated ledger audit has identified **${duplicates.length}** commercial or compliance overlaps where multiple active agreements exist with the same vendor under matching categories:

` + duplicates.map(([key, list]) => {
              return `- **Vendor / Category Match**: "${list[0].vendor}" under *${list[0].category}*\n` +
                     list.map(d => `  - ID: \`${d.id}\` | **${d.documentName}** (Expiry: ${d.expiryDate}, Cost: $${(d.renewalCost || 0).toLocaleString()})`).join('\n');
            }).join('\n\n') +
            `\n\nConsolidating these during renegotiation will unlock significant volume discounts and simplify administrative overhead.`;
          } else {
            reply = `### 🔍 No Document Overlaps Detected
Our automated audit scanner has not detected any duplicate active agreements with the same vendor under matching categories. Good work on contract hygiene!`;
          }
        }
        // G. General Expiry / Time checks
        else if (isExpiryQuery) {
          const today = new Date();
          const sortedByExpiry = [...activeDocs].sort((a, b) => new Date(a.expiryDate).getTime() - new Date(b.expiryDate).getTime());
          const expiredCount = activeDocs.filter(d => d.status === 'Expired' || new Date(d.expiryDate) < today).length;
          
          reply = `### 📅 Ledger Expiration Timeline
Our active ledger has **${expiredCount}** currently expired agreements. Here are the next upcoming document expirations:

` + sortedByExpiry.slice(0, 5).map((d, i) => `${i + 1}. **${d.documentName}** (${d.department}) - Expiry: **${d.expiryDate}** (Status: **${d.status}**, Owner: ${d.owner})`).join('\n');
        }
        // H. General Budget / Financial checks
        else if (isCostQuery) {
          const totalRenewalBudget = activeDocs.reduce((sum, d) => sum + (d.renewalCost || 0), 0);
          const sortedByCost = [...activeDocs].sort((a, b) => (b.renewalCost || 0) - (a.renewalCost || 0));
          
          reply = `### 💰 Financial Renewal Forecast
The cumulative projected renewal cost for all active compliance records is **$${totalRenewalBudget.toLocaleString()}**.

#### Top Highest Value Contracts:
` + sortedByCost.slice(0, 5).map((d, idx) => 
            `${idx + 1}. **${d.documentName}** (${d.department}) - **$${(d.renewalCost || 0).toLocaleString()}** (Expiry: ${d.expiryDate}, Vendor: ${d.vendor})`
          ).join('\n');
        }
        // I. Risk and critical lists
        else if (isStatusQuery) {
          const expiredCount = activeDocs.filter(d => d.status === 'Expired').length;
          const criticalCount = activeDocs.filter(d => d.status === 'Critical' || d.priority === 'Critical').length;
          const highRiskDocs = [...activeDocs].sort((a, b) => b.riskScore - a.riskScore).slice(0, 3);
          
          reply = `### ⚡ Ledger Risk & Status Audit
Our current risk database lists **${expiredCount} expired** and **${criticalCount} critical** status records.

#### Highest Compliance Risk Documents:
` + highRiskDocs.map((d, i) => `${i + 1}. **${d.documentName}** (${d.department}) - **Risk Score: ${d.riskScore}/100** | Status: **${d.status}** (Expiry: ${d.expiryDate})`).join('\n');
        }
      }
    }
  }

  // J. Programmatic Catch-All Helper / General Overview
  if (!reply) {
    const expiredCount = activeDocs.filter(d => d.status === 'Expired').length;
    const criticalCount = activeDocs.filter(d => d.status === 'Critical' || d.priority === 'Critical').length;
    const score = Math.max(0, 100 - (expiredCount * 8 + criticalCount * 5));
    const totalBudget = activeDocs.reduce((sum, d) => sum + (d.renewalCost || 0), 0);
    
    const today = new Date();
    const sortedByExpiryFuture = activeDocs
      .filter(d => new Date(d.expiryDate) >= today)
      .sort((a, b) => new Date(a.expiryDate).getTime() - new Date(b.expiryDate).getTime());
    const nextExpiring = sortedByExpiryFuture[0];

    reply = `### 📊 Compliance Integrity Report
The Expiry Alert ledger has been fully audited with the following results:
- **Compliance Health Index**: **${score}%**
- **Active Documents**: ${activeDocs.length} records
- **Overdue (Expired)**: ${expiredCount} records
- **Critical Risk**: ${criticalCount} records
- **Total Renewal Exposure**: **$${totalBudget.toLocaleString()}**
- **Next Expiration**: **${nextExpiring ? nextExpiring.documentName : 'None'}** on **${nextExpiring ? nextExpiring.expiryDate : 'N/A'}**`;
  }

  res.json({ success: true, reply });
});

// 8. Duplicate Record Detection Endpoint
app.get('/api/ai/duplicates', (req, res) => {
  const db = loadDatabase();
  const activeDocs = db.documents.filter(d => !d.isDeleted && !d.isArchived);
  
  const duplicates: DuplicateRecord[] = [];
  
  // Rule-based metadata similarity check
  for (let i = 0; i < activeDocs.length; i++) {
    for (let j = i + 1; j < activeDocs.length; j++) {
      const d1 = activeDocs[i];
      const d2 = activeDocs[j];
      
      let similarity = 0;
      let reasons = [];
      
      // Match similar names
      const name1 = d1.documentName.toLowerCase();
      const name2 = d2.documentName.toLowerCase();
      
      if (name1 === name2) {
        similarity += 50;
        reasons.push("Exact matching document name");
      } else if (name1.includes(name2) || name2.includes(name1)) {
        similarity += 35;
        reasons.push("Partial matching document name");
      }
      
      // Match same vendor
      if (d1.vendor && d2.vendor && d1.vendor.toLowerCase() === d2.vendor.toLowerCase() && d1.vendor !== 'N/A') {
        similarity += 25;
        reasons.push(`Same vendor (${d1.vendor})`);
      }
      
      // Match same category and department
      if (d1.category === d2.category) similarity += 10;
      if (d1.department === d2.department) similarity += 10;
      
      // Match same expiry date
      if (d1.expiryDate === d2.expiryDate) {
        similarity += 15;
        reasons.push("Identical expiry date");
      }

      if (similarity >= 60) {
        duplicates.push({
          primaryId: d1.id,
          duplicateId: d2.id,
          duplicateName: d2.documentName,
          reason: reasons.join(", "),
          similarity
        });
      }
    }
  }

  res.json(duplicates);
});

// ------------------ SERVER UTILS ------------------

function addActivityLog(db: DatabaseSchema, userId: string, userName: string, role: UserRole, action: string, req: express.Request, details?: string) {
  const log: ActivityLog = {
    id: `log-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    timestamp: new Date().toISOString(),
    userId,
    userName,
    role,
    action,
    device: req.headers['user-agent']?.substring(0, 50) || 'Unknown',
    browser: parseBrowser(req.headers['user-agent'] || ''),
    ipAddress: req.ip || '127.0.0.1',
    details
  };
  db.logs.push(log);
}

function parseBrowser(agent: string): string {
  if (agent.includes('Chrome')) return 'Chrome';
  if (agent.includes('Safari')) return 'Safari';
  if (agent.includes('Firefox')) return 'Firefox';
  if (agent.includes('Edge')) return 'Edge';
  return 'Browser';
}

// Start Server and mount Vite middleware
async function startServer() {
  // Load Database once on start and trigger Firestore sync
  const localDb = loadDatabase();
  console.log('[Firebase] Starting background Firestore synchronization on boot...');
  syncWithFirestore(localDb).then(syncedDb => {
    cachedDb = syncedDb;
    // Keep local cache file updated
    fs.writeFileSync(DB_FILE, JSON.stringify(syncedDb, null, 2), 'utf8');
    console.log('[Firebase] Synchronized with Firestore successfully.');
  }).catch(err => {
    console.error('[Firebase] Firestore synchronization failed:', err);
  });

  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    // Serve index.html for SPA fallback
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Expiry Alert AI enterprise server listening on http://localhost:${PORT}`);
  });
}

startServer();

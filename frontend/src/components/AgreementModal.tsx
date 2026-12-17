import React, { useState } from 'react';
import {
  FileText,
  Download,
  CheckCircle2,
  X,
  ShieldCheck,
  AlertTriangle,
  UserCheck,
  Eye
} from 'lucide-react';
import './AgreementModal.css';
import { buildAgreementHtml } from '../utils/agreementTemplate';

export type AgreementRoleType = 'SUPER_AGENT' | 'AGENT' | 'WORKER';

interface AgreementModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAccept: () => void;
  isAccepted: boolean;
  roleType: AgreementRoleType;
  applicant: {
    name?: string;
    email?: string;
    phone?: string;
    designation?: string;
    location?: string;
    employeeCode?: string;
    monthlySalary?: number | string;
  };
}

const ROLE_CONFIG: Record<
  AgreementRoleType,
  {
    title: string;
    subtitle: string;
    roleLabel: string;
    clauses: string[];
  }
> = {
  SUPER_AGENT: {
    title: 'Super Agent Agreement & Terms',
    subtitle: 'Area Administrator Appointment, Governance & Group Insurance Policy',
    roleLabel: 'Super Agent (Area Administrator)',
    clauses: [
      'The Super Agent shall oversee regional operations, verify Field Agent onboarding, monitor site compliance, and ensure accurate attendance and payroll reporting within their assigned jurisdiction.',
      'All financial collections, registration fees, and wallet disbursements processed under the Super Agent portal must follow transparent audit trails and union governance rules.'
    ]
  },
  AGENT: {
    title: 'Field Agent Agreement & Terms',
    subtitle: 'Field Agent Enrollment, Operations & Group Insurance Policy',
    roleLabel: 'Field Agent',
    clauses: [
      'The Field Agent shall be responsible for onboarding Union Workers, verifying KYC/identity documents, marking accurate daily site attendance, and coordinating worker welfare claims.',
      'The Field Agent agrees to maintain strict confidentiality of worker records and adhere to all safety, reporting, and ethical standards set by the Labor Union Management System.'
    ]
  },
  WORKER: {
    title: 'Union Worker Agreement & Terms',
    subtitle: 'Worker Enrollment, Welfare Rights & Group Insurance Policy',
    roleLabel: 'Union Worker',
    clauses: [
      'The Union Worker agrees to perform assigned site duties diligently, follow all workplace safety protocols, and maintain verified daily attendance records through authorized agents.',
      'All wages, leave entitlements, and welfare benefits shall be governed by the active site assignment, verified attendance logs, and Labor Union Management System policies.'
    ]
  }
};

const INSURANCE_RULES = [
  {
    num: '1',
    title: 'Group Insurance Coverage (₹2,00,000 – ₹20,00,000)',
    body: 'Active members in good standing are covered from ₹2,00,000 up to ₹20,00,000 under the Union Group Insurance Scheme.'
  },
  {
    num: '2',
    title: 'Policy Exclusions (Suicide, Self-Harm & Murder)',
    body: 'Benefits strictly do NOT apply in cases of suicide, attempted suicide, self-harm, murder, homicide, or criminal acts.',
    isWarning: true
  },
  {
    num: '3',
    title: 'Death Benefit (₹2,00,000 – ₹20,00,000)',
    body: 'Nominee/legal heir is eligible for ₹2,00,000 to ₹20,00,000 compensation upon verified death (excluding Clause 2 causes).'
  },
  {
    num: '4',
    title: 'Permanent Physical Disability (₹2,00,000)',
    body: 'Eligible member receives ₹2,00,000 payout for verified permanent total physical disability during covered duty.'
  },
  {
    num: '5',
    title: 'Eligible Age Limit (18 – 54 Years)',
    body: 'Coverage is strictly restricted to registered members aged 18 to 54 years (inclusive).'
  },
  {
    num: '6',
    title: 'Minimum Tenure (6 Months Service)',
    body: 'Member must complete at least 6 continuous months of active service and verified attendance prior to claim.'
  }
];

export const AgreementModal: React.FC<AgreementModalProps> = ({
  isOpen,
  onClose,
  onAccept,
  isAccepted,
  roleType,
  applicant
}) => {
  const [showPdfPreview, setShowPdfPreview] = useState(false);

  if (!isOpen) return null;

  const handleClose = () => {
    setShowPdfPreview(false);
    onClose();
  };

  const agreementHtml = buildAgreementHtml(
    applicant.name,
    window.location.origin,
    applicant.employeeCode,
    applicant.monthlySalary,
    roleType
  );

  const handleDownloadPdf = () => {
    const printWin = window.open('', '_blank', 'width=960,height=800');
    if (!printWin) return;
    printWin.document.write(
      agreementHtml.replace(
        '</body>',
        '<script>window.onload = () => { setTimeout(() => window.print(), 250); };</script></body>'
      )
    );
    printWin.document.close();
  };

  const config = ROLE_CONFIG[roleType];
  const todayStr = new Date().toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });

  return (
    <div className="agreement-modal-overlay" onClick={handleClose}>
      <div className="agreement-modal-shell" onClick={(e) => e.stopPropagation()}>
        {/* Modal Header */}
        <div className="agreement-modal-header">
          <div className="agreement-header-brand">
            <div className="agreement-header-logo">
              <img src="/logo.png" alt="Labor Union Logo" />
            </div>
            <div>
              <h3>{config.title}</h3>
              <p>{config.subtitle}</p>
            </div>
          </div>
          <button
            type="button"
            className="agreement-close-btn"
            onClick={handleClose}
            aria-label="Close agreement modal"
          >
            <X size={18} />
          </button>
        </div>

        {/* Scrollable Document Body with Watermark */}
        <div className="agreement-modal-body">
          {showPdfPreview ? (
            <iframe
              srcDoc={agreementHtml}
              title="Labor Union Agreement PDF Preview"
              style={{
                width: '100%',
                height: '56vh',
                minHeight: '360px',
                border: '1px solid #cbd5e1',
                borderRadius: '10px',
                background: '#ffffff'
              }}
            />
          ) : (
            <div className="agreement-paper">
            {/* Background Website Logo Watermark */}
            <img
              src="/logo.png"
              alt=""
              aria-hidden="true"
              className="agreement-watermark-logo"
            />

            <div className="agreement-paper-content">
              <div className="agreement-page-badge">
                <ShieldCheck size={14} />
                <span>PAGE 1 • TERMS & CONDITIONS AND GROUP INSURANCE POLICY</span>
              </div>

              {/* Applicant Details Strip */}
              <div className="agreement-applicant-grid">
                <div>
                  <span className="ag-meta-label">Applicant</span>
                  <strong>{applicant.name?.trim() || 'Pending Entry'}</strong>
                </div>
                <div>
                  <span className="ag-meta-label">Role</span>
                  <strong>{config.roleLabel}</strong>
                </div>
                <div>
                  <span className="ag-meta-label">Phone / Email</span>
                  <strong>{applicant.phone || applicant.email || 'Pending Entry'}</strong>
                </div>
                <div>
                  <span className="ag-meta-label">Effective Date</span>
                  <strong>{todayStr}</strong>
                </div>
              </div>

              <p className="agreement-intro">
                This Terms and Conditions Agreement governs the enrollment, operational duties, and group insurance welfare benefits for <strong>{config.roleLabel}</strong> accounts registered under the <strong>Labor Union Management System</strong>. Please review all clauses carefully before proceeding.
              </p>

              {/* 6 Enriched Insurance & Eligibility Rules */}
              <div className="agreement-rules-list">
                {INSURANCE_RULES.map((rule) => (
                  <div
                    key={rule.num}
                    className={`agreement-rule-card ${rule.isWarning ? 'is-warning' : ''}`}
                  >
                    <div className="agreement-rule-title">
                      {rule.isWarning ? (
                        <AlertTriangle size={15} className="rule-icon-warn" />
                      ) : (
                        <FileText size={15} className="rule-icon-info" />
                      )}
                      <span>
                        {rule.num}. {rule.title}
                      </span>
                    </div>
                    <p>{rule.body}</p>
                  </div>
                ))}
              </div>

              {/* Role-Specific Obligations */}
              <div className="agreement-role-section">
                <h4>Role-Specific Obligations ({config.roleLabel})</h4>
                <ul>
                  {config.clauses.map((clause, index) => (
                    <li key={index}>{clause}</li>
                  ))}
                </ul>
              </div>

              {/* Declaration */}
              <div className="agreement-declaration-box">
                <UserCheck size={16} />
                <span>
                  <strong>Declaration:</strong> I confirm that the applicant has read, understood, and agreed to the Terms & Conditions, Insurance Coverage (₹2,00,000 – ₹20,00,000), Exclusions (Suicide/Murder), Age Limit (18–54 years), and Minimum 6-Month Service requirement.
                </span>
              </div>
            </div>
          </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="agreement-modal-footer">
          <div className="agreement-footer-left">
            <button
              type="button"
              className="agreement-btn-outline"
              onClick={handleDownloadPdf}
            >
              <Download size={15} />
              <span>Download Full PDF</span>
            </button>
            <button
              type="button"
              className="agreement-btn-outline"
              onClick={() => setShowPdfPreview((prev) => !prev)}
            >
              <Eye size={15} />
              <span>{showPdfPreview ? 'Back to Summary' : 'Preview PDF'}</span>
            </button>
          </div>

          <div className="agreement-footer-right">
            <button type="button" className="agreement-btn-cancel" onClick={handleClose}>
              Close
            </button>
            <button
              type="button"
              className={`agreement-btn-accept ${isAccepted ? 'accepted' : ''}`}
              onClick={() => {
                onAccept();
                handleClose();
              }}
            >
              <CheckCircle2 size={16} />
              <span>{isAccepted ? 'Agreement Accepted ✓' : 'I Agree & Accept Terms'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};


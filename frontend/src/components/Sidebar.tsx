import React from 'react';
import { useAuth } from '../context/AuthContext';
import {
  LayoutDashboard,
  Building2,
  Users,
  UserCheck,
  CalendarCheck,
  FileText,
  CreditCard,
  Wallet,
  ShieldCheck,
  Headset,
  Phone,
  LogOut,
  ChevronRight,
  QrCode,
  FileSpreadsheet,
  X,
  Settings,
  Coins,
  Banknote,
  Shield,
  PiggyBank
} from 'lucide-react';
import { UserAvatar } from './UserAvatar';
import './Sidebar.css';

interface SidebarProps {
  collapsed: boolean;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  onOpenModal?: (modalType: string) => void;
  setSidebarCollapsed?: (collapsed: boolean | ((prev: boolean) => boolean)) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  collapsed,
  activeTab,
  setActiveTab,
  onOpenModal: _onOpenModal,
  setSidebarCollapsed
}) => {
  const { role, logout, hasPermission } = useAuth();

  const allManagementNav = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, isDashboard: true },
    { id: 'sites', label: 'Sites', icon: Building2 },
    { id: 'admins', label: role === 'ADMIN' ? 'Super Agent Portal' : 'Super Agent', icon: Shield },
    { id: 'agents', label: 'Agents', icon: Users },
    { id: 'workers', label: 'Workers', icon: UserCheck },
    { id: 'agent_incentives', label: 'Agent Incentives', icon: Coins },
    { id: 'my_incentives', label: 'My Incentives', icon: Coins },
    { id: 'worker_qrs', label: 'Worker QRs', icon: QrCode },
    { id: 'site_payments', label: role === 'SUPER_AGENT' ? 'Site Payments' : 'Pay Site Bills', icon: CreditCard },
    { id: 'enquiries', label: 'Enquired', icon: FileSpreadsheet },
    { id: 'attendance', label: 'Attendance', icon: CalendarCheck },
    { id: 'leaves', label: 'Leave Requests', icon: FileText },
    { id: 'my_leaves', label: 'My Leaves', icon: FileText },
    { id: 'wallet', label: 'Wallet', icon: Wallet },
    { id: 'insurance', label: role === 'SUPER_AGENT' ? 'Insurance' : 'My Insurance', icon: ShieldCheck },
    { id: 'sip', label: role === 'WORKER' ? 'My SIP Plan' : 'SIP Welfare', icon: PiggyBank },
    { id: 'agent_salary', label: 'Agent Salaries', icon: CreditCard },
    { id: 'tickets', label: 'Customer Support', icon: Headset },
    { id: 'my_details', label: 'My Details', icon: QrCode }
  ];

  const allMoreNav: Array<{ id: string; label: string; icon: any; badge?: string }> = [
    { id: 'salary_management', label: 'Salary Management', icon: Banknote },
    { id: 'settings', label: 'Settings', icon: Settings }
  ];

  // Role Based Navigation Filtering
  const managementNav = allManagementNav.filter(item => hasPermission(item.id));
  const moreNav = allMoreNav.filter(item => item.id === 'settings' || hasPermission(item.id));

  const handleNavClick = (id: string) => {
    if (id === 'tickets' && role === 'SUPER_AGENT') {
      setActiveTab('support_agents');
    } else {
      setActiveTab(id);
    }

    if (window.innerWidth <= 768 && setSidebarCollapsed) {
      setSidebarCollapsed(true);
    }
  };

  return (
    <aside className={`sidebar ${collapsed ? 'collapsed' : ''}`}>
      {/* Brand Header (Desktop & Mobile Drawer) */}
      <div className="sidebar-brand">
        <div className="brand-logo">
          <img src="/logo.png" alt="Labor Union Logo" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
        </div>
        <div className="brand-text">
          <h2>Labour Union</h2>
          <p>Management System</p>
        </div>
        <button
          className="sidebar-mobile-close-btn"
          onClick={() => setSidebarCollapsed?.(true)}
          title="Close Navigation Menu"
        >
          <X size={18} />
        </button>
      </div>

      {/* Navigation Sections */}
      <div className="sidebar-nav-container">
        {/* MANAGEMENT Section */}
        <div className="nav-section">
          <span className="section-title">MANAGEMENT</span>
          <ul className="nav-list">
            {managementNav.map((item) => {
              const Icon = item.icon;
              const isCustomerSupport = item.id === 'tickets';
              const isChildActive = ['tickets', 'support_agents', 'ticket_calendar', 'support_reports'].includes(activeTab);
              const isAdminItem = item.id === 'admins';
              const isAdminChildActive = ['admins', 'create_admin', 'add_admin'].includes(activeTab);
              const isActive = activeTab === item.id || (isCustomerSupport && isChildActive) || (isAdminItem && isAdminChildActive);

              return (
                <li key={item.id}>
                  <button
                    className={`nav-item ${isActive ? 'active' : ''}`}
                    onClick={() => handleNavClick(item.id)}
                    title={collapsed ? item.label : undefined}
                  >
                    <div className="nav-item-left">
                      <Icon className="nav-icon" size={18} />
                      <span className="nav-label">{item.label}</span>
                    </div>
                    {!item.isDashboard && (
                      <ChevronRight className="nav-arrow" size={16} />
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>

        {/* MORE / SETTINGS Section */}
        {moreNav.length > 0 && (
          <div className="nav-section">
            <div className="sidebar-nav-divider"></div>
            <span className="section-title">MORE</span>
            <ul className="nav-list">
              {moreNav.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <li key={item.id}>
                    <button
                      className={`nav-item ${isActive ? 'active' : ''}`}
                      onClick={() => handleNavClick(item.id)}
                      title={collapsed ? item.label : undefined}
                    >
                      <div className="nav-item-left">
                        <Icon className="nav-icon" size={18} />
                        <span className="nav-label">{item.label}</span>
                      </div>
                      <div className="nav-item-right">
                        {item.badge && <span className="nav-badge-red">{item.badge}</span>}
                        <ChevronRight className="nav-arrow" size={16} />
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        {/* Assigned Agent & Working Site Cards for Worker Role */}
        {!collapsed && role === 'WORKER' && (
          <div className="sidebar-worker-cards-container desktop-only">
            <div className="sidebar-info-card">
              <span className="info-card-title">Assigned Agent</span>
              <div className="info-card-body">
                <UserAvatar
                  src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400&auto=format&fit=crop&q=80"
                  name="Suresh Patel"
                  size={36}
                />
                <div className="info-text">
                  <span className="name">Suresh Patel</span>
                  <span className="code">AGT-1002</span>
                </div>
              </div>
              <button className="contact-agent-btn">
                <Phone size={13} />
                <span>Contact Agent</span>
              </button>
            </div>

            <div className="sidebar-info-card site-card">
              <span className="info-card-title">Working Site</span>
              <div className="info-card-body">
                <div className="site-icon-box">
                  <Building2 size={18} color="#2563EB" />
                </div>
                <div className="info-text">
                  <span className="name">Industrial Area Site</span>
                  <span className="code">Block A, Unit 3</span>
                  <span className="sub-address">Bengaluru, Karnataka</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Sign Out Widget */}
      <div className="sidebar-footer-container">
        <button
          className="sidebar-logout-btn"
          onClick={() => logout()}
          title="Sign Out to Login Screen"
        >
          <LogOut size={16} />
          <span>Sign Out</span>
        </button>
      </div>
    </aside>
  );
};

import React, { useState, useEffect, useMemo } from 'react';
import {
  Plus,
  RefreshCw,
  Download,
  Eye,
  Calendar,
  UserCheck,
  Search
} from 'lucide-react';
import { fetchAttendanceLogsApi, fetchWorkersApi } from '../services/api';
import { getSocket } from '../services/socket';
import type { User as UserType } from '../types';
import {
  StatusBadge,
  MobileListCard,
  ResponsivePagination,
  ListLoadingState
} from '../components/common';
import { UserAvatar } from '../components/UserAvatar';
import './Pages.css';

interface AttendancePageProps {
  user?: UserType | null;
  onOpenModal: (type: string) => void;
  refreshTrigger?: number;
}

export const AttendancePage: React.FC<AttendancePageProps> = ({
  user,
  onOpenModal,
  refreshTrigger
}) => {
  const [allLogs, setAllLogs] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterDate, setFilterDate] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [syncMessage, setSyncMessage] = useState<string | null>(null);

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  const loadAttendanceData = () => {
    setIsLoading(true);
    Promise.all([
      fetchAttendanceLogsApi().catch(() => ({ summary: null, logs: [] })),
      fetchWorkersApi().catch(() => [])
    ]).then(([attendanceRes, workersData]) => {
      const fetchedLogs = Array.isArray(attendanceRes)
        ? attendanceRes
        : attendanceRes.logs || [];
      const isAgent = user?.role === 'AGENT' || user?.role === 'SUPER_AGENT';

      let assignedWorkerIds = new Set<string>();
      let assignedWorkerNames = new Set<string>();

      if (isAgent && user?.id) {
        const myWorkers = workersData.filter(
          (w: any) =>
            String(w.assignedAgentId || w.agentId) === String(user.id) ||
            w.agentName === user.name
        );
        assignedWorkerIds = new Set(myWorkers.map((w: any) => String(w.id)));
        assignedWorkerNames = new Set(
          myWorkers.map((w: any) => (w.name || '').toLowerCase())
        );
      }

      const filteredLogs =
        isAgent && user?.id && assignedWorkerIds.size > 0
          ? fetchedLogs.filter((log: any) => {
              const wId = String(log.workerId || log.worker?.id || '');
              const wName = (
                log.worker?.name ||
                log.workerName ||
                ''
              ).toLowerCase();
              return assignedWorkerIds.has(wId) || assignedWorkerNames.has(wName);
            })
          : fetchedLogs;

      setAllLogs(filteredLogs);
      setIsLoading(false);
    });
  };

  useEffect(() => {
    loadAttendanceData();

    const socket = getSocket();
    const handleUpdate = () => {
      loadAttendanceData();
    };

    socket.on('attendance:updated', handleUpdate);
    socket.on('notification', handleUpdate);

    return () => {
      socket.off('attendance:updated', handleUpdate);
      socket.off('notification', handleUpdate);
    };
  }, [refreshTrigger, user]);

  const logs = useMemo(() => {
    let result = [...allLogs];

    if (filterDate) {
      result = result.filter((l: any) => {
        const rawDate = l.date || l.createdAt;
        if (!rawDate) return false;
        const dStr = new Date(rawDate).toISOString().split('T')[0];
        return dStr === filterDate;
      });
    }

    if (statusFilter !== 'ALL') {
      result = result.filter((l: any) => {
        const st = String(l.status || 'PRESENT').toUpperCase();
        return st === statusFilter;
      });
    }

    if (searchTerm.trim()) {
      const term = searchTerm.trim().toLowerCase();
      result = result.filter((l: any) => {
        const wName = (l.worker?.name || l.workerName || '').toLowerCase();
        const wCode = (
          l.worker?.employeeCode ||
          `WRK-${l.workerId || ''}`
        ).toLowerCase();
        const sName = (
          l.worker?.site?.siteName ||
          l.siteName ||
          ''
        ).toLowerCase();
        return (
          wName.includes(term) || wCode.includes(term) || sName.includes(term)
        );
      });
    }

    return result;
  }, [allLogs, filterDate, statusFilter, searchTerm]);

  useEffect(() => {
    setCurrentPage(1);
  }, [filterDate, statusFilter, searchTerm]);

  const metrics = useMemo(() => {
    const recordsCount = logs.length;
    let totalActiveHrs = 0;
    let totalIdleMins = 0;
    let faceVerifiedCount = 0;

    logs.forEach((l: any) => {
      const st = String(l.status || 'PRESENT').toUpperCase();
      const baseHours =
        typeof l.activeHours === 'number'
          ? l.activeHours
          : st === 'ABSENT'
          ? 0
          : st === 'HALF_DAY'
          ? 4
          : 8;
      const ot = Number(l.overtimeHours || 0);
      totalActiveHrs += baseHours + ot;
      totalIdleMins += Number(l.idleMinutes || 0);
      if (l.faceVerified || l.worker?.avatar) {
        faceVerifiedCount += 1;
      }
    });

    return {
      recordsCount,
      totalActiveHrs,
      totalIdleMins,
      faceVerifiedCount
    };
  }, [logs]);

  const formatTime = (val?: string | null, fallback?: string) => {
    if (!val) return fallback || '--:--';
    const d = new Date(val);
    if (isNaN(d.getTime())) return String(val);
    return d.toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    });
  };

  const getRowHours = (log: any) => {
    const st = String(log.status || 'PRESENT').toUpperCase();
    const ot = Number(log.overtimeHours || 0);
    const active =
      typeof log.activeHours === 'number'
        ? log.activeHours
        : st === 'ABSENT'
        ? 0
        : st === 'HALF_DAY'
        ? 4
        : 8;
    const idleMins = Number(log.idleMinutes || 0);
    const total = active + ot + idleMins / 60;
    return {
      totalHrs: total.toFixed(1),
      activeHrs: (active + ot).toFixed(1),
      idleMins
    };
  };

  const handleResetFilters = () => {
    setSearchTerm('');
    setFilterDate('');
    setStatusFilter('ALL');
  };

  const handleSyncGoogleSheets = () => {
    const headers = [
      'Code',
      'Employee Name',
      'Shift Date',
      'Clock In',
      'Clock Out',
      'Total Hours',
      'Active Hours',
      'Idle Time (min)',
      'Status'
    ];
    const rows = logs.map((log: any) => {
      const workerName =
        log.worker?.name || log.workerName || `Worker #${log.workerId}`;
      const workerCode = log.worker?.employeeCode || `WRK-${log.workerId}`;
      const shiftDate = log.date
        ? new Date(log.date).toLocaleDateString('en-GB')
        : new Date().toLocaleDateString('en-GB');
      const clockIn = formatTime(
        log.clockIn || log.checkInTime || log.createdAt,
        '09:00 AM'
      );
      const clockOut = formatTime(log.clockOut || log.checkOutTime, '--:--');
      const hrs = getRowHours(log);
      return [
        workerCode,
        `"${workerName.replace(/"/g, '""')}"`,
        shiftDate,
        clockIn,
        clockOut,
        `${hrs.totalHrs} hrs`,
        `${hrs.activeHrs} hrs`,
        `${hrs.idleMins} min`,
        log.status || 'PRESENT'
      ].join(',');
    });

    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `workforce-attendance-sheet-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);

    setSyncMessage('Exported CSV ready for Google Sheets!');
    setTimeout(() => setSyncMessage(null), 3000);
  };

  const handleExportPdf = () => {
    const printWin = window.open('', '_blank', 'width=1000,height=750');
    if (!printWin) return;
    const rowsHtml = logs
      .map((log: any) => {
        const workerName =
          log.worker?.name || log.workerName || `Worker #${log.workerId}`;
        const workerCode = log.worker?.employeeCode || `WRK-${log.workerId}`;
        const shiftDate = log.date
          ? new Date(log.date).toLocaleDateString('en-GB')
          : new Date().toLocaleDateString('en-GB');
        const clockIn = formatTime(
          log.clockIn || log.checkInTime || log.createdAt,
          '09:00 AM'
        );
        const clockOut = formatTime(log.clockOut || log.checkOutTime, '--:--');
        const hrs = getRowHours(log);
        return `<tr>
          <td>${workerCode}</td>
          <td>${workerName}</td>
          <td>${shiftDate}</td>
          <td>${clockIn}</td>
          <td>${clockOut}</td>
          <td>${hrs.totalHrs} hrs</td>
          <td style="color:#059669;font-weight:700;">${hrs.activeHrs} hrs</td>
          <td>${hrs.idleMins} min</td>
          <td>${log.status || 'PRESENT'}</td>
        </tr>`;
      })
      .join('');

    printWin.document.write(`<!doctype html>
      <html>
        <head>
          <title>Workforce Attendance Sheet</title>
          <style>
            body { font-family: 'Segoe UI', Arial, sans-serif; padding: 24px; color: #0f172a; }
            h1 { margin: 0 0 4px; font-size: 20px; }
            p { margin: 0 0 16px; color: #64748b; font-size: 12px; }
            table { width: 100%; border-collapse: collapse; font-size: 12px; }
            th, td { border: 1px solid #cbd5e1; padding: 7px 9px; text-align: left; }
            th { background: #f1f5f9; font-weight: 700; }
          </style>
        </head>
        <body>
          <h1>Workforce Attendance Sheet</h1>
          <p>Generated on ${new Date().toLocaleString('en-IN')} • Records: ${logs.length} • Active Hours: ${metrics.totalActiveHrs.toFixed(1)} hrs</p>
          <table>
            <thead>
              <tr>
                <th>Code</th><th>Employee Name</th><th>Shift Date</th><th>Clock In</th>
                <th>Clock Out</th><th>Total Hours</th><th>Active Hours</th><th>Idle Time</th><th>Status</th>
              </tr>
            </thead>
            <tbody>${rowsHtml || '<tr><td colspan="9" style="text-align:center;">No matching shift attendance records logged.</td></tr>'}</tbody>
          </table>
          <script>window.onload = () => { setTimeout(() => window.print(), 200); };</script>
        </body>
      </html>`);
    printWin.document.close();
  };

  const totalItems = logs.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / itemsPerPage));
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = Math.min(startIndex + itemsPerPage, totalItems);
  const paginatedLogs = logs.slice(startIndex, endIndex);

  return (
    <div className="page-wrapper animate-fade-in">
      {/* Top Title & Action Buttons */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          gap: '16px',
          flexWrap: 'wrap',
          marginBottom: '20px'
        }}
      >
        <div>
          <h1
            style={{
              margin: 0,
              fontSize: '24px',
              fontWeight: 800,
              color: '#0F172A',
              letterSpacing: '-0.02em'
            }}
          >
            Workforce Attendance Sheet
          </h1>
          <p style={{ margin: '4px 0 0', fontSize: '13px', color: '#64748B' }}>
            Supervise chronological clocking entries, shift duration tallies, and workforce active rosters.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={() => onOpenModal('mark_attendance')}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '7px',
              padding: '9px 15px',
              borderRadius: '10px',
              border: 'none',
              background: '#2563EB',
              color: '#FFFFFF',
              fontSize: '13px',
              fontWeight: 700,
              cursor: 'pointer'
            }}
          >
            <Plus size={15} />
            <span>Mark Attendance</span>
          </button>

          <button
            type="button"
            onClick={handleSyncGoogleSheets}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '7px',
              padding: '9px 15px',
              borderRadius: '10px',
              border: 'none',
              background: '#10B981',
              color: '#FFFFFF',
              fontSize: '13px',
              fontWeight: 700,
              cursor: 'pointer'
            }}
          >
            <RefreshCw size={15} />
            <span>Sync Google Sheets</span>
          </button>

          <button
            type="button"
            onClick={handleExportPdf}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '7px',
              padding: '9px 15px',
              borderRadius: '10px',
              border: 'none',
              background: '#7C3AED',
              color: '#FFFFFF',
              fontSize: '13px',
              fontWeight: 700,
              cursor: 'pointer'
            }}
          >
            <Download size={15} />
            <span>Export PDF</span>
          </button>
        </div>
      </div>

      {syncMessage && (
        <div
          style={{
            marginBottom: '14px',
            padding: '10px 14px',
            borderRadius: '10px',
            background: '#ECFDF5',
            border: '1px solid #A7F3D0',
            color: '#065F46',
            fontSize: '13px',
            fontWeight: 600
          }}
        >
          {syncMessage}
        </div>
      )}

      {/* 4 KPI Summary Cards */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
          gap: '14px',
          marginBottom: '18px'
        }}
      >
        <div
          style={{
            background: '#FFFFFF',
            border: '1px solid #E2E8F0',
            borderRadius: '14px',
            padding: '16px 20px',
            boxShadow: '0 2px 8px rgba(15, 23, 42, 0.03)'
          }}
        >
          <div style={{ fontSize: '11px', fontWeight: 700, color: '#64748B', letterSpacing: '0.04em' }}>
            RECORDS
          </div>
          <div style={{ fontSize: '26px', fontWeight: 800, color: '#0F172A', marginTop: '6px' }}>
            {metrics.recordsCount}
          </div>
        </div>

        <div
          style={{
            background: '#FFFFFF',
            border: '1px solid #E2E8F0',
            borderRadius: '14px',
            padding: '16px 20px',
            boxShadow: '0 2px 8px rgba(15, 23, 42, 0.03)'
          }}
        >
          <div style={{ fontSize: '11px', fontWeight: 700, color: '#64748B', letterSpacing: '0.04em' }}>
            ACTIVE HOURS
          </div>
          <div style={{ fontSize: '26px', fontWeight: 800, color: '#10B981', marginTop: '6px' }}>
            {metrics.totalActiveHrs.toFixed(1)} hrs
          </div>
        </div>

        <div
          style={{
            background: '#FFFFFF',
            border: '1px solid #E2E8F0',
            borderRadius: '14px',
            padding: '16px 20px',
            boxShadow: '0 2px 8px rgba(15, 23, 42, 0.03)'
          }}
        >
          <div style={{ fontSize: '11px', fontWeight: 700, color: '#64748B', letterSpacing: '0.04em' }}>
            TOTAL IDLE
          </div>
          <div style={{ fontSize: '26px', fontWeight: 800, color: '#0F172A', marginTop: '6px' }}>
            {metrics.totalIdleMins} min
          </div>
        </div>

        <div
          style={{
            background: '#FFFFFF',
            border: '1px solid #E2E8F0',
            borderLeft: '3px solid #10B981',
            borderRadius: '14px',
            padding: '16px 20px',
            boxShadow: '0 2px 8px rgba(15, 23, 42, 0.03)'
          }}
        >
          <div style={{ fontSize: '11px', fontWeight: 700, color: '#64748B', letterSpacing: '0.04em' }}>
            FACE VERIFIED
          </div>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              fontSize: '26px',
              fontWeight: 800,
              color: '#10B981',
              marginTop: '6px'
            }}
          >
            <UserCheck size={22} color="#10B981" />
            <span>{metrics.faceVerifiedCount}</span>
          </div>
        </div>
      </div>

      {/* Filter Bar Card */}
      <div
        style={{
          background: '#FFFFFF',
          border: '1px solid #E2E8F0',
          borderRadius: '14px',
          padding: '14px 16px',
          marginBottom: '18px',
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          flexWrap: 'wrap',
          boxShadow: '0 2px 8px rgba(15, 23, 42, 0.03)'
        }}
      >
        <div
          style={{
            flex: '2 1 240px',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            border: '1px solid #E2E8F0',
            borderRadius: '10px',
            padding: '8px 12px',
            background: '#F8FAFC'
          }}
        >
          <Search size={15} color="#94A3B8" />
          <input
            type="text"
            placeholder="Search employee by name or code..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{
              border: 'none',
              outline: 'none',
              background: 'transparent',
              width: '100%',
              fontSize: '13px',
              color: '#0F172A'
            }}
          />
        </div>

        <input
          type="date"
          value={filterDate}
          onChange={(e) => setFilterDate(e.target.value)}
          style={{
            flex: '1 1 150px',
            padding: '8px 12px',
            borderRadius: '10px',
            border: '1px solid #E2E8F0',
            background: '#F8FAFC',
            fontSize: '13px',
            color: '#0F172A'
          }}
        />

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          style={{
            flex: '1 1 150px',
            padding: '8px 12px',
            borderRadius: '10px',
            border: '1px solid #E2E8F0',
            background: '#F8FAFC',
            fontSize: '13px',
            color: '#0F172A'
          }}
        >
          <option value="ALL">All Status</option>
          <option value="PRESENT">Present</option>
          <option value="LATE">Late</option>
          <option value="ABSENT">Absent</option>
          <option value="HALF_DAY">Half Day</option>
        </select>

        <button
          type="button"
          onClick={handleResetFilters}
          style={{
            padding: '8px 16px',
            borderRadius: '10px',
            border: '1px solid #CBD5E1',
            background: '#FFFFFF',
            color: '#0F172A',
            fontSize: '13px',
            fontWeight: 700,
            cursor: 'pointer'
          }}
        >
          Reset Filters
        </button>
      </div>

      {isLoading ? (
        <ListLoadingState message="Loading attendance logs..." rows={6} />
      ) : (
        <>
          {/* DESKTOP TABLE VIEW (≥ 768px) */}
          <div className="table-desktop-view">
            <div className="table-card">
              <div className="table-responsive">
                <table className="custom-table">
                  <thead>
                    <tr>
                      <th>Face</th>
                      <th>Code</th>
                      <th>Employee Name</th>
                      <th>Shift Date</th>
                      <th>Clock In</th>
                      <th>Clock Out</th>
                      <th>Total Hours</th>
                      <th style={{ color: '#10B981' }}>Active Hours</th>
                      <th>Idle Time</th>
                      <th>Status</th>
                      <th>Continue</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paginatedLogs.length === 0 ? (
                      <tr>
                        <td
                          colSpan={12}
                          style={{
                            textAlign: 'center',
                            padding: '36px 16px',
                            color: '#64748B',
                            fontSize: '13.5px'
                          }}
                        >
                          No matching shift attendance records logged.
                        </td>
                      </tr>
                    ) : (
                      paginatedLogs.map((log: any) => {
                        const workerName =
                          log.worker?.name ||
                          log.workerName ||
                          `Worker #${log.workerId}`;
                        const workerCode =
                          log.worker?.employeeCode || `WRK-${log.workerId}`;
                        const workerId = log.workerId || log.worker?.id || 1;
                        const shiftDate = log.date
                          ? new Date(log.date).toLocaleDateString('en-GB', {
                              day: '2-digit',
                              month: 'short',
                              year: 'numeric'
                            })
                          : log.createdAt
                          ? new Date(log.createdAt).toLocaleDateString('en-GB', {
                              day: '2-digit',
                              month: 'short',
                              year: 'numeric'
                            })
                          : 'Today';
                        const clockIn = formatTime(
                          log.clockIn || log.checkInTime || log.createdAt,
                          '09:00 AM'
                        );
                        const clockOut = formatTime(
                          log.clockOut || log.checkOutTime,
                          '--:--'
                        );
                        const hrs = getRowHours(log);
                        const isActiveShift =
                          !log.clockOut && !log.checkOutTime && log.status !== 'ABSENT';

                        return (
                          <tr key={log.id}>
                            <td>
                              <UserAvatar
                                name={workerName}
                                src={log.worker?.avatar}
                                size={30}
                              />
                            </td>
                            <td style={{ fontWeight: 600, color: '#475569', fontSize: '12.5px' }}>
                              {workerCode}
                            </td>
                            <td>
                              <span
                                className="user-name-bold"
                                style={{
                                  color: '#2563EB',
                                  cursor: 'pointer',
                                  textDecoration: 'underline'
                                }}
                                onClick={() =>
                                  window.open(
                                    `/worker-details?id=${workerId}`,
                                    '_blank'
                                  )
                                }
                                title="Click to open worker profile"
                              >
                                {workerName}
                              </span>
                            </td>
                            <td>{shiftDate}</td>
                            <td>{clockIn}</td>
                            <td>{clockOut}</td>
                            <td>{hrs.totalHrs} hrs</td>
                            <td style={{ color: '#10B981', fontWeight: 700 }}>
                              {hrs.activeHrs} hrs
                            </td>
                            <td>{hrs.idleMins} min</td>
                            <td>
                              <StatusBadge
                                status={log.status || 'PRESENT'}
                                size="sm"
                              />
                            </td>
                            <td>
                              <span
                                style={{
                                  fontSize: '12px',
                                  fontWeight: 600,
                                  color: isActiveShift ? '#059669' : '#64748B'
                                }}
                              >
                                {isActiveShift ? 'Active' : 'Completed'}
                              </span>
                            </td>
                            <td>
                              <button
                                type="button"
                                className="btn-icon-only"
                                title="View Worker Profile"
                                onClick={() =>
                                  window.open(
                                    `/worker-details?id=${workerId}`,
                                    '_blank'
                                  )
                                }
                              >
                                <Eye size={15} />
                              </button>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* MOBILE CARDS VIEW (< 768px) */}
          <div className="card-mobile-view">
            {paginatedLogs.length === 0 ? (
              <div
                style={{
                  background: '#FFFFFF',
                  border: '1px solid #E2E8F0',
                  borderRadius: '12px',
                  padding: '28px 16px',
                  textAlign: 'center',
                  color: '#64748B',
                  fontSize: '13.5px'
                }}
              >
                No matching shift attendance records logged.
              </div>
            ) : (
              paginatedLogs.map((log: any) => {
                const workerName =
                  log.worker?.name ||
                  log.workerName ||
                  `Worker #${log.workerId}`;
                const workerCode =
                  log.worker?.employeeCode || `WRK-${log.workerId}`;
                const siteName =
                  log.worker?.site?.siteName || log.siteName || 'Active Site';
                const shiftDate = log.date
                  ? new Date(log.date).toLocaleDateString('en-GB', {
                      day: '2-digit',
                      month: 'short',
                      year: 'numeric'
                    })
                  : 'Today';
                const hrs = getRowHours(log);

                return (
                  <MobileListCard
                    key={log.id}
                    avatarName={workerName}
                    title={workerName}
                    subtitle={siteName}
                    idBadge={workerCode}
                    status={log.status || 'PRESENT'}
                    metaRows={[
                      {
                        label: 'Shift Date',
                        value: shiftDate,
                        icon: <Calendar size={13} color="#64748B" />
                      },
                      {
                        label: 'Active Hours',
                        value: `${hrs.activeHrs} hrs`
                      },
                      {
                        label: 'Idle Time',
                        value: `${hrs.idleMins} min`
                      }
                    ]}
                    primaryAction={{
                      label: 'Worker Profile',
                      icon: <Eye size={14} />,
                      onClick: () =>
                        window.open(
                          `/worker-details?id=${log.workerId || log.worker?.id || 1}`,
                          '_blank'
                        ),
                      variant: 'outline'
                    }}
                  />
                );
              })
            )}
          </div>

          {logs.length > 0 && (
            <ResponsivePagination
              currentPage={currentPage}
              totalPages={totalPages}
              totalItems={totalItems}
              itemsPerPage={itemsPerPage}
              onPageChange={setCurrentPage}
              onItemsPerPageChange={setItemsPerPage}
            />
          )}
        </>
      )}
    </div>
  );
};

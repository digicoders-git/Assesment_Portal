import React, { useState, useEffect, useRef } from 'react';
import { 
    Users, 
    Building2, 
    BookOpen, 
    Repeat, 
    Calendar, 
    Search, 
    RefreshCw, 
    History, 
    UserCheck, 
    ArrowRight, 
    CheckCircle2, 
    AlertCircle, 
    XCircle,
    User,
    FileText,
    ArrowLeft,
    PhoneCall,
    Clock,
    Phone,
    Filter,
    CalendarCheck,
    CheckCircle,
    Layers,
    UserX,
    ChevronDown
} from 'lucide-react';
import { toast } from 'react-toastify';
import { getAssignmentTrackingApi, getUserLeadReportApi } from '../API/assignment';
import AssignModal from '../Comp/AssignModal';

export default function AssignmentTracking() {
    const [summary, setSummary] = useState([]);
    const [logs, setLogs] = useState([]);
    const [loading, setLoading] = useState(true);
    const [tab, setTab] = useState('summary'); // 'summary' | 'logs'
    const [search, setSearch] = useState('');
    const [selectedUserForAssign, setSelectedUserForAssign] = useState(null);

    // REPORT VIEW STATE
    const [viewMode, setViewMode] = useState('tracking'); // 'tracking' | 'report'
    const [reportUserId, setReportUserId] = useState('');
    const [reportLoading, setReportLoading] = useState(false);
    const [reportData, setReportData] = useState(null);
    const [reportFilters, setReportFilters] = useState({
        startDate: '',
        endDate: '',
        college: '',
        status: '',
        search: ''
    });

    // Searchable Dropdown States for User & College
    const [userSearchText, setUserSearchText] = useState('');
    const [showUserDropdown, setShowUserDropdown] = useState(false);
    const [collegeSearchText, setCollegeSearchText] = useState('');
    const [showCollegeDropdown, setShowCollegeDropdown] = useState(false);

    const userDropdownRef = useRef(null);
    const collegeDropdownRef = useRef(null);

    // Handle outside clicks to close dropdowns
    useEffect(() => {
        const handleClickOutside = (e) => {
            if (userDropdownRef.current && !userDropdownRef.current.contains(e.target)) {
                setShowUserDropdown(false);
            }
            if (collegeDropdownRef.current && !collegeDropdownRef.current.contains(e.target)) {
                setShowCollegeDropdown(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    useEffect(() => {
        fetchTrackingData();
    }, []);

    const fetchTrackingData = async () => {
        setLoading(true);
        try {
            const res = await getAssignmentTrackingApi();
            if (res.success) {
                setSummary(res.summary || []);
                setLogs(res.logs || []);
            }
        } catch (error) {
            toast.error(error.response?.data?.message || 'Failed to fetch tracking data');
        } finally {
            setLoading(false);
        }
    };

    const fetchReport = async (uId = reportUserId, filters = reportFilters) => {
        if (!uId) return;
        setReportLoading(true);
        try {
            const params = {
                userId: uId,
                startDate: filters.startDate || undefined,
                endDate: filters.endDate || undefined,
                college: filters.college || undefined,
                status: filters.status || undefined
            };
            const res = await getUserLeadReportApi(params);
            if (res.success) {
                setReportData(res);
            } else {
                toast.error(res.message || 'Failed to fetch report');
            }
        } catch (error) {
            toast.error(error.response?.data?.message || 'Failed to load user lead report');
        } finally {
            setReportLoading(false);
        }
    };

    // When switching to report view or selecting a user in report view
    const handleOpenReport = (uId = '') => {
        if (uId) {
            setReportUserId(uId);
            const userObj = summary.find(u => String(u._id) === String(uId));
            if (userObj) setUserSearchText(userObj.userName);
            fetchReport(uId, reportFilters);
        } else {
            setReportUserId('');
            setUserSearchText('');
            setReportData(null);
        }
        setViewMode('report');
    };

    const handleUserChangeInReport = (newUserId, userName = '') => {
        setReportUserId(newUserId);
        setUserSearchText(userName);
        setShowUserDropdown(false);
        // Reset college and status filters when changing user
        const resetSubFilters = { ...reportFilters, college: '', status: '' };
        setReportFilters(resetSubFilters);
        setCollegeSearchText('');
        if (newUserId) {
            fetchReport(newUserId, resetSubFilters);
        } else {
            setReportData(null);
        }
    };

    const handleReportFilterApply = () => {
        if (!reportUserId) {
            toast.info("Please select a telecaller user first");
            return;
        }
        fetchReport(reportUserId, reportFilters);
    };

    const handleReportFilterReset = () => {
        const resetF = { startDate: '', endDate: '', college: '', status: '', search: '' };
        setReportFilters(resetF);
        if (reportUserId) {
            fetchReport(reportUserId, resetF);
        }
    };

    const filteredSummary = summary.filter(user => {
        const q = search.toLowerCase();
        return (
            user.userName?.toLowerCase().includes(q) ||
            user.email?.toLowerCase().includes(q) ||
            user.userId?.toLowerCase().includes(q)
        );
    });

    const filteredLogs = logs.filter(log => {
        const q = search.toLowerCase();
        return (
            log.targetName?.toLowerCase().includes(q) ||
            log.targetId?.toLowerCase().includes(q) ||
            log.fromUser?.userName?.toLowerCase().includes(q) ||
            log.toUser?.userName?.toLowerCase().includes(q) ||
            log.performedBy?.userName?.toLowerCase().includes(q) ||
            log.action?.toLowerCase().includes(q)
        );
    });

    // Overview counters
    const totalAssignedColleges = summary.reduce((acc, u) => acc + (u.assignedCollegesCount || 0), 0);
    const totalAssignedAssessments = summary.reduce((acc, u) => acc + (u.assignedAssessmentsCount || 0), 0);
    const totalReassignments = logs.filter(l => l.action === 'reassigned').length;

    // Filter students inside Report view
    const reportStudents = reportData?.students || [];
    const filteredReportStudents = reportStudents.filter(st => {
        if (!reportFilters.search?.trim()) return true;
        const q = reportFilters.search.toLowerCase();
        return (
            st.name?.toLowerCase().includes(q) ||
            String(st.mobile)?.includes(q) ||
            st.college?.toLowerCase().includes(q) ||
            st.code?.toLowerCase().includes(q) ||
            st.course?.toLowerCase().includes(q) ||
            st.currentStatus?.toLowerCase().includes(q)
        );
    });

    // ==========================================
    // VIEW 2: DETAILED USER LEAD TRACKING REPORT
    // ==========================================
    if (viewMode === 'report') {
        const stats = reportData?.stats || {
            totalAssignedLeads: 0,
            callsDone: 0,
            pendingLeads: 0,
            todayCalls: 0,
            totalRemarks: 0,
            assignedCollegesCount: 0,
            assignedAssessmentsCount: 0,
            statusCounts: {}
        };
        const selectedUserObj = summary.find(u => String(u._id) === String(reportUserId)) || reportData?.user;
        const assignments = reportData?.assignments || [];

        return (
            <div className="p-4 sm:p-6 space-y-6 max-w-7xl mx-auto">
                {/* Back Button & Header */}
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-5 rounded-2xl border border-[#E6FFFA] shadow-sm">
                    <div className="flex items-center gap-3">
                        <button
                            onClick={() => setViewMode('tracking')}
                            className="p-2 sm:p-2.5 rounded-xl border border-gray-200 hover:bg-gray-100 text-gray-700 transition-all flex items-center gap-1.5 font-bold text-xs sm:text-sm active:scale-95"
                            title="Back to Tracking Summary"
                        >
                            <ArrowLeft className="h-4 w-4 text-[#319795]" />
                            <span>Back</span>
                        </button>
                        <div>
                            <h1 className="text-xl sm:text-2xl font-bold text-[#2D3748] flex items-center gap-2">
                                <FileText className="h-6 w-6 text-[#319795]" />
                                User Lead Tracking & Performance Report
                            </h1>
                            <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
                                Track assigned leads, colleges, categories, call counts, remarks frequency, and timestamps.
                            </p>
                        </div>
                    </div>

                    <button
                        onClick={() => fetchReport()}
                        className="flex items-center gap-2 px-4 py-2 border border-[#319795] text-[#319795] hover:bg-[#E6FFFA] rounded-xl text-sm font-semibold transition-all active:scale-95"
                    >
                        <RefreshCw className={`h-4 w-4 ${reportLoading ? 'animate-spin' : ''}`} />
                        Refresh Report
                    </button>
                </div>

                {/* Filter Toolbar: User Selector + Date Range + Status + College */}
                <div className="bg-white p-4 sm:p-5 rounded-2xl border border-gray-200 shadow-sm space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 pb-3">
                        <div className="flex items-center gap-2 text-sm font-bold text-gray-700">
                            <Filter className="h-4 w-4 text-[#319795]" />
                            <span>Filter User & Timeline</span>
                        </div>
                        {selectedUserObj && (
                            <div className="flex items-center gap-2 text-xs bg-teal-50 border border-teal-200 text-teal-800 px-3 py-1 rounded-full font-bold">
                                <span>Selected User: {selectedUserObj.userName}</span>
                                <span className="text-gray-400">|</span>
                                <span className="font-normal">{selectedUserObj.email || selectedUserObj.userId}</span>
                            </div>
                        )}
                    </div>

                    {/* Top Row: User + From Date + To Date + Enlarged College Field */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end">
                        {/* Searchable Select User Dropdown */}
                        <div ref={userDropdownRef} className="relative lg:col-span-3">
                            <label className="block text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-1">
                                Select Telecaller User
                            </label>
                            <div className="relative">
                                <input
                                    type="text"
                                    autoComplete="off"
                                    placeholder="Search or pick user..."
                                    value={userSearchText}
                                    onChange={(e) => {
                                        setUserSearchText(e.target.value);
                                        setShowUserDropdown(true);
                                    }}
                                    onFocus={() => setShowUserDropdown(true)}
                                    className="w-full border border-gray-300 rounded-xl px-3 py-2 pr-8 text-sm focus:outline-none focus:border-[#319795] bg-white font-semibold text-gray-800"
                                />
                                <ChevronDown 
                                    className="absolute right-2.5 top-3 h-4 w-4 text-gray-400 cursor-pointer pointer-events-none" 
                                />
                            </div>

                            {showUserDropdown && (
                                <div className="absolute left-0 top-full mt-1 w-full bg-white border border-gray-200 rounded-xl shadow-xl z-30 max-h-56 overflow-y-auto text-xs divide-y divide-gray-50">
                                    <div
                                        onClick={() => handleUserChangeInReport('', '')}
                                        className="px-3 py-2 hover:bg-teal-50 cursor-pointer font-bold text-gray-500"
                                    >
                                        -- Clear / None --
                                    </div>
                                    {summary
                                        .filter(u => {
                                            const q = (userSearchText || '').toLowerCase();
                                            return u.userName?.toLowerCase().includes(q) || u.userId?.toLowerCase().includes(q) || u.email?.toLowerCase().includes(q);
                                        })
                                        .map((u) => (
                                            <div
                                                key={u._id}
                                                onClick={() => handleUserChangeInReport(u._id, u.userName)}
                                                className={`px-3 py-2.5 hover:bg-teal-50 hover:text-teal-800 cursor-pointer flex flex-col ${
                                                    String(reportUserId) === String(u._id) ? 'bg-teal-50 text-teal-800 font-bold' : 'text-gray-700'
                                                }`}
                                            >
                                                <span className="font-semibold text-sm">{u.userName}</span>
                                                <span className="text-[11px] text-gray-400">{u.userId || u.email}</span>
                                            </div>
                                        ))}
                                    {summary.filter(u => {
                                        const q = (userSearchText || '').toLowerCase();
                                        return u.userName?.toLowerCase().includes(q) || u.userId?.toLowerCase().includes(q) || u.email?.toLowerCase().includes(q);
                                    }).length === 0 && (
                                        <div className="px-3 py-3 text-gray-400 italic text-center">No user matches</div>
                                    )}
                                </div>
                            )}
                        </div>

                        {/* Start Date */}
                        <div className="lg:col-span-2">
                            <label className="block text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-1">
                                From Date
                            </label>
                            <input
                                type="date"
                                value={reportFilters.startDate}
                                onChange={(e) => setReportFilters({ ...reportFilters, startDate: e.target.value })}
                                className="w-full border border-gray-300 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-[#319795] bg-white text-gray-700"
                            />
                        </div>

                        {/* End Date */}
                        <div className="lg:col-span-2">
                            <label className="block text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-1">
                                To Date
                            </label>
                            <input
                                type="date"
                                value={reportFilters.endDate}
                                onChange={(e) => setReportFilters({ ...reportFilters, endDate: e.target.value })}
                                className="w-full border border-gray-300 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-[#319795] bg-white text-gray-700"
                            />
                        </div>

                        {/* Searchable College Dropdown (ENLARGED to span 5 columns) */}
                        <div ref={collegeDropdownRef} className="relative lg:col-span-5">
                            <label className="block text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-1">
                                Assigned College / Target
                            </label>
                            <div className="relative">
                                <input
                                    type="text"
                                    autoComplete="off"
                                    placeholder={reportUserId ? "Search or select assigned college..." : "Select user first..."}
                                    disabled={!reportUserId}
                                    value={collegeSearchText || reportFilters.college}
                                    onChange={(e) => {
                                        const val = e.target.value;
                                        setCollegeSearchText(val);
                                        setReportFilters({ ...reportFilters, college: val });
                                        setShowCollegeDropdown(true);
                                    }}
                                    onFocus={() => setShowCollegeDropdown(true)}
                                    className="w-full border border-gray-300 rounded-xl px-3 py-2 pr-8 text-sm focus:outline-none focus:border-[#319795] bg-white text-gray-700 disabled:bg-gray-100 disabled:cursor-not-allowed"
                                />
                                <ChevronDown 
                                    className="absolute right-2.5 top-3 h-4 w-4 text-gray-400 cursor-pointer pointer-events-none" 
                                />
                            </div>

                            {showCollegeDropdown && reportUserId && (
                                <div className="absolute left-0 top-full mt-1 w-full bg-white border border-gray-200 rounded-xl shadow-xl z-30 max-h-60 overflow-y-auto text-xs divide-y divide-gray-50">
                                    <div
                                        onClick={() => {
                                            setCollegeSearchText('');
                                            setReportFilters({ ...reportFilters, college: '' });
                                            setShowCollegeDropdown(false);
                                        }}
                                        className="px-3 py-2.5 hover:bg-teal-50 cursor-pointer font-bold text-gray-500"
                                    >
                                        -- All Assigned Colleges --
                                    </div>
                                    {(reportData?.userColleges || [])
                                        .filter(col => (col || '').toLowerCase().includes((collegeSearchText || '').toLowerCase()))
                                        .map((col, idx) => (
                                            <div
                                                key={idx}
                                                onClick={() => {
                                                    setCollegeSearchText(col);
                                                    setReportFilters({ ...reportFilters, college: col });
                                                    setShowCollegeDropdown(false);
                                                }}
                                                className={`px-3 py-2.5 hover:bg-teal-50 hover:text-teal-800 cursor-pointer whitespace-normal break-words leading-tight ${
                                                    reportFilters.college === col ? 'bg-teal-50 text-teal-800 font-bold' : 'text-gray-700'
                                                }`}
                                                title={col}
                                            >
                                                🏫 {col}
                                            </div>
                                        ))}
                                    {(reportData?.userColleges || []).filter(col => (col || '').toLowerCase().includes((collegeSearchText || '').toLowerCase())).length === 0 && (
                                        <div className="px-3 py-3 text-gray-400 italic text-center">No assigned colleges found</div>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Bottom Row: Search Student + Lead Status + Apply Filters + Reset */}
                    <div className="flex flex-wrap items-center gap-3 pt-2">
                        {/* Search Student Input */}
                        <div className="relative flex-1 min-w-[220px]">
                            <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
                            <input
                                type="text"
                                placeholder="Search student name, mobile, course..."
                                value={reportFilters.search}
                                onChange={(e) => setReportFilters({ ...reportFilters, search: e.target.value })}
                                className="w-full pl-9 pr-4 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-[#319795]"
                            />
                        </div>

                        {/* Status Filter Dropdown */}
                        <div className="w-full sm:w-56 shrink-0">
                            <select
                                value={reportFilters.status}
                                onChange={(e) => setReportFilters({ ...reportFilters, status: e.target.value })}
                                disabled={!reportUserId}
                                className="w-full border border-gray-300 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-[#319795] bg-white text-gray-700 disabled:bg-gray-100 disabled:cursor-not-allowed font-medium"
                            >
                                <option value="">All Statuses ({stats.totalAssignedLeads})</option>
                                <option value="No Status">No Status (Fresh) ({stats.statusCounts?.['No Status'] || 0})</option>
                                {Object.keys(stats.statusCounts || {}).filter(k => k !== 'No Status').map((stKey) => (
                                    <option key={stKey} value={stKey}>
                                        {stKey} ({stats.statusCounts[stKey]})
                                    </option>
                                ))}
                            </select>
                        </div>

                        {/* Apply Filters & Reset Buttons */}
                        <div className="flex items-center gap-2 shrink-0">
                            <button
                                onClick={handleReportFilterApply}
                                disabled={reportLoading}
                                className="px-5 py-2 bg-[#319795] text-white rounded-xl text-sm font-bold hover:bg-teal-700 transition-all shadow-sm active:scale-95 disabled:opacity-50"
                            >
                                Apply Filters
                            </button>
                            <button
                                onClick={handleReportFilterReset}
                                disabled={reportLoading}
                                className="px-4 py-2 border border-gray-300 text-gray-600 rounded-xl text-sm font-semibold hover:bg-gray-100 transition-all active:scale-95 disabled:opacity-50"
                            >
                                Reset
                            </button>
                        </div>
                    </div>
                </div>

                {/* Performance Stat Cards (Assigned, Calls Done, Pending, Today Calls, Total Remarks) */}
                <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4">
                    {/* Card 1: Assigned Leads */}
                    <div className="bg-white p-4 rounded-xl border border-gray-150 shadow-sm flex items-center justify-between">
                        <div>
                            <p className="text-[10px] sm:text-[11px] font-bold text-gray-400 uppercase tracking-wider truncate">Assigned Leads</p>
                            <h3 className="text-xl sm:text-2xl font-extrabold text-[#2D3748] mt-0.5">{stats.totalAssignedLeads}</h3>
                            <p className="text-[10px] sm:text-[11px] text-gray-500 font-medium truncate mt-0.5">Total registered leads</p>
                        </div>
                        <div className="p-2 sm:p-3 bg-teal-50 text-teal-600 rounded-xl shrink-0">
                            <Users className="h-5 w-5 sm:h-6 sm:w-6" />
                        </div>
                    </div>

                    {/* Card 2: Calls Done */}
                    <div className="bg-white p-4 rounded-xl border border-gray-150 shadow-sm flex items-center justify-between">
                        <div>
                            <p className="text-[10px] sm:text-[11px] font-bold text-gray-400 uppercase tracking-wider truncate">Calls Done</p>
                            <h3 className="text-xl sm:text-2xl font-extrabold text-green-600 mt-0.5">{stats.callsDone}</h3>
                            <p className="text-[10px] sm:text-[11px] text-green-700 font-medium truncate mt-0.5">Contacted leads</p>
                        </div>
                        <div className="p-2 sm:p-3 bg-green-50 text-green-600 rounded-xl shrink-0">
                            <CheckCircle className="h-5 w-5 sm:h-6 sm:w-6" />
                        </div>
                    </div>

                    {/* Card 3: Pending Leads */}
                    <div className="bg-white p-4 rounded-xl border border-gray-150 shadow-sm flex items-center justify-between">
                        <div>
                            <p className="text-[10px] sm:text-[11px] font-bold text-gray-400 uppercase tracking-wider truncate">Pending Leads</p>
                            <h3 className="text-xl sm:text-2xl font-extrabold text-amber-600 mt-0.5">{stats.pendingLeads}</h3>
                            <p className="text-[10px] sm:text-[11px] text-amber-700 font-medium truncate mt-0.5">Yet to be contacted</p>
                        </div>
                        <div className="p-2 sm:p-3 bg-amber-50 text-amber-600 rounded-xl shrink-0">
                            <Clock className="h-5 w-5 sm:h-6 sm:w-6" />
                        </div>
                    </div>

                    {/* Card 4: Today Calls */}
                    <div className="bg-white p-4 rounded-xl border border-gray-150 shadow-sm flex items-center justify-between">
                        <div>
                            <p className="text-[10px] sm:text-[11px] font-bold text-gray-400 uppercase tracking-wider truncate">Today Calls</p>
                            <h3 className="text-xl sm:text-2xl font-extrabold text-blue-600 mt-0.5">{stats.todayCalls}</h3>
                            <p className="text-[10px] sm:text-[11px] text-blue-700 font-medium truncate mt-0.5">Calls logged today</p>
                        </div>
                        <div className="p-2 sm:p-3 bg-blue-50 text-blue-600 rounded-xl shrink-0">
                            <CalendarCheck className="h-5 w-5 sm:h-6 sm:w-6" />
                        </div>
                    </div>

                    {/* Card 5: Total Remarks Count */}
                    <div className="bg-white p-4 rounded-xl border border-gray-150 shadow-sm flex items-center justify-between col-span-2 lg:col-span-1">
                        <div>
                            <p className="text-[10px] sm:text-[11px] font-bold text-gray-400 uppercase tracking-wider truncate">Total Remarks Logged</p>
                            <h3 className="text-xl sm:text-2xl font-extrabold text-purple-600 mt-0.5">{stats.totalRemarks}</h3>
                            <p className="text-[10px] sm:text-[11px] text-purple-700 font-medium truncate mt-0.5">Remark interactions</p>
                        </div>
                        <div className="p-2 sm:p-3 bg-purple-50 text-purple-600 rounded-xl shrink-0">
                            <PhoneCall className="h-5 w-5 sm:h-6 sm:w-6" />
                        </div>
                    </div>
                </div>

                {/* User's Target Allocations & Assignment History */}
                <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5 space-y-4">
                    <h2 className="text-base font-bold text-gray-800 flex items-center gap-2">
                        <Layers className="h-5 w-5 text-[#319795]" />
                        Target Allocations (Colleges & Assessments Assigned to {selectedUserObj?.userName})
                    </h2>

                    {assignments.length === 0 ? (
                        <p className="text-xs text-gray-400 italic">No colleges or assessments have been assigned to this user yet.</p>
                    ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                            {assignments.map((item) => (
                                <div key={item._id} className="p-3 bg-gray-50 rounded-xl border border-gray-150 flex flex-col justify-between">
                                    <div>
                                        <div className="flex items-center justify-between mb-1">
                                            <span className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full ${
                                                item.type === 'college' ? 'bg-teal-100 text-teal-800' : 'bg-purple-100 text-purple-800'
                                            }`}>
                                                {item.type}
                                            </span>
                                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                                item.status === 'active' ? 'bg-green-100 text-green-800' : 'bg-amber-100 text-amber-800'
                                            }`}>
                                                {item.status}
                                            </span>
                                        </div>
                                        <h4 className="text-xs font-bold text-gray-800 line-clamp-2" title={item.targetName}>
                                            {item.targetName}
                                        </h4>
                                        {item.targetId && item.type === 'assessment' && (
                                            <p className="text-[10px] text-gray-500 font-mono font-bold mt-0.5">Code: {item.targetId}</p>
                                        )}
                                    </div>
                                    <div className="text-[10px] text-gray-500 border-t border-gray-200 mt-2 pt-1.5 flex justify-between">
                                        <span>Assigned by: <b>{item.assignedBy}</b></span>
                                        <span>{item.assignedAt ? new Date(item.assignedAt).toLocaleDateString() : '-'}</span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* Detailed Student Leads Table */}
                <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
                    <div className="p-4 sm:p-5 border-b border-gray-100 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                        <div>
                            <h3 className="text-base font-bold text-gray-800">
                                Assigned Student Leads ({filteredReportStudents.length})
                            </h3>
                            <p className="text-xs text-gray-400 mt-0.5">
                                Breakdown of leads, current status, and total number of remark touches.
                            </p>
                        </div>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse text-xs sm:text-sm">
                            <thead>
                                <tr className="bg-gray-50 border-b border-gray-100 text-[11px] font-bold text-gray-500 uppercase tracking-wider">
                                    <th className="px-4 py-3">Sr.</th>
                                    <th className="px-4 py-3">Student Name</th>
                                    <th className="px-4 py-3">Mobile</th>
                                    <th className="px-4 py-3">College</th>
                                    <th className="px-4 py-3">Course / Year</th>
                                    <th className="px-4 py-3">Current Status</th>
                                    <th className="px-4 py-3 text-center">Remark Count</th>
                                    <th className="px-4 py-3">Latest Remark Details</th>
                                    <th className="px-4 py-3">Reg. Date</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                                {reportLoading ? (
                                    <tr>
                                        <td colSpan="9" className="px-6 py-12 text-center text-gray-400">
                                            <RefreshCw className="h-6 w-6 animate-spin mx-auto text-[#319795] mb-2" />
                                            Loading user leads data...
                                        </td>
                                    </tr>
                                ) : !reportUserId ? (
                                    <tr>
                                        <td colSpan="9" className="px-6 py-16 text-center text-gray-500">
                                            <Users className="h-10 w-10 mx-auto text-gray-300 mb-3" />
                                            <p className="font-bold text-gray-700 text-sm">No Telecaller Selected</p>
                                            <p className="text-xs text-gray-400 mt-1">Please select a telecaller from the filter dropdown above to view lead performance report.</p>
                                        </td>
                                    </tr>
                                ) : filteredReportStudents.length === 0 ? (
                                    <tr>
                                        <td colSpan="9" className="px-6 py-12 text-center text-gray-400 italic">
                                            No student leads found matching the selected criteria.
                                        </td>
                                    </tr>
                                ) : (
                                    filteredReportStudents.map((st, idx) => (
                                        <tr key={st._id || idx} className="hover:bg-gray-50/50 transition-colors">
                                            <td className="px-4 py-3 font-semibold text-gray-500">{idx + 1}</td>
                                            <td className="px-4 py-3 font-bold text-[#2D3748]">{st.name || '-'}</td>
                                            <td className="px-4 py-3 font-mono text-gray-700">{st.mobile || '-'}</td>
                                            <td className="px-4 py-3 text-gray-600 max-w-[200px] truncate" title={st.college}>
                                                {st.college || '-'}
                                            </td>
                                            <td className="px-4 py-3 text-gray-600 whitespace-nowrap">
                                                {st.course || '-'} {st.year ? `(${st.year})` : ''}
                                            </td>
                                            <td className="px-4 py-3 whitespace-nowrap">
                                                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                                    st.currentStatus === 'No Status'
                                                        ? 'bg-amber-50 text-amber-700 border border-amber-200'
                                                        : 'bg-green-50 text-green-700 border border-green-200'
                                                }`}>
                                                    {st.currentStatus}
                                                </span>
                                            </td>
                                            <td className="px-4 py-3 text-center whitespace-nowrap">
                                                <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${
                                                    st.totalRemarks > 0 ? 'bg-teal-50 text-teal-800 border border-teal-200' : 'bg-gray-100 text-gray-400'
                                                }`}>
                                                    {st.totalRemarks} calls
                                                </span>
                                            </td>
                                            <td className="px-4 py-3 max-w-[240px]">
                                                {st.latestRemarkText !== '-' ? (
                                                    <div>
                                                        <p className="text-xs text-gray-800 line-clamp-1 font-medium" title={st.latestRemarkText}>
                                                            "{st.latestRemarkText}"
                                                        </p>
                                                        <p className="text-[10px] text-gray-400 mt-0.5">
                                                            By {st.latestRemarkBy} {st.latestRemarkAt ? `• ${new Date(st.latestRemarkAt).toLocaleDateString()}` : ''}
                                                        </p>
                                                    </div>
                                                ) : (
                                                    <span className="text-gray-400 text-xs italic">No remark yet</span>
                                                )}
                                            </td>
                                            <td className="px-4 py-3 text-gray-500 whitespace-nowrap text-xs">
                                                {st.createdAt ? new Date(st.createdAt).toLocaleDateString() : '-'}
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        );
    }

    // ==========================================
    // VIEW 1: DEFAULT ASSIGNMENT TRACKING VIEW
    // ==========================================
    return (
        <div className="p-4 sm:p-6 space-y-6 max-w-7xl mx-auto">
            {/* Page Header */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-5 rounded-2xl border border-[#E6FFFA] shadow-sm">
                <div>
                    <h1 className="text-xl sm:text-2xl font-bold text-[#2D3748] flex items-center gap-2">
                        <Repeat className="h-6 w-6 text-[#319795]" />
                        Lead & Target Leads Tracking
                    </h1>
                    <p className="text-sm text-gray-500 mt-1">
                        Monitor assigned Colleges & Assessments per user, reassignment audit trails, and timestamps.
                    </p>
                </div>
                <div className="flex items-center gap-2">
                    {/* Report Tab Button */}
                    <button
                        onClick={() => handleOpenReport()}
                        className="flex items-center gap-2 px-4 py-2 bg-[#319795] text-white hover:bg-teal-700 rounded-xl text-sm font-bold transition-all shadow-sm active:scale-95"
                    >
                        <FileText className="h-4 w-4" />
                        Lead Report
                    </button>
                    <button
                        onClick={fetchTrackingData}
                        className="flex items-center gap-2 px-4 py-2 border border-[#319795] text-[#319795] hover:bg-[#E6FFFA] rounded-xl text-sm font-semibold transition-all active:scale-95"
                    >
                        <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
                        Refresh
                    </button>
                </div>
            </div>

            {/* Stat Summary Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm flex items-center justify-between">
                    <div>
                        <p className="text-xs font-bold text-gray-400 uppercase">Active Telecallers</p>
                        <h3 className="text-2xl font-extrabold text-[#2D3748] mt-1">{summary.length}</h3>
                    </div>
                    <div className="p-3 bg-blue-50 text-blue-600 rounded-xl">
                        <Users className="h-6 w-6" />
                    </div>
                </div>

                <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm flex items-center justify-between">
                    <div>
                        <p className="text-xs font-bold text-gray-400 uppercase">Assigned Colleges</p>
                        <h3 className="text-2xl font-extrabold text-[#2D3748] mt-1">{totalAssignedColleges}</h3>
                    </div>
                    <div className="p-3 bg-teal-50 text-teal-600 rounded-xl">
                        <Building2 className="h-6 w-6" />
                    </div>
                </div>

                <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm flex items-center justify-between">
                    <div>
                        <p className="text-xs font-bold text-gray-400 uppercase">Assigned Assessments</p>
                        <h3 className="text-2xl font-extrabold text-[#2D3748] mt-1">{totalAssignedAssessments}</h3>
                    </div>
                    <div className="p-3 bg-purple-50 text-purple-600 rounded-xl">
                        <BookOpen className="h-6 w-6" />
                    </div>
                </div>

                <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm flex items-center justify-between">
                    <div>
                        <p className="text-xs font-bold text-gray-400 uppercase">Total Reassignments</p>
                        <h3 className="text-2xl font-extrabold text-amber-600 mt-1">{totalReassignments}</h3>
                    </div>
                    <div className="p-3 bg-amber-50 text-amber-600 rounded-xl">
                        <Repeat className="h-6 w-6" />
                    </div>
                </div>
            </div>

            {/* Main Content Tabs & Table */}
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
                {/* Tabs & Search Header */}
                <div className="p-4 sm:p-5 border-b border-gray-100 flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-4">
                    <div className="flex gap-2">
                        <button
                            onClick={() => { setTab('summary'); setSearch(''); }}
                            className={`px-4 py-2 font-semibold text-sm rounded-xl transition-all flex items-center gap-2 ${
                                tab === 'summary'
                                    ? 'bg-[#319795] text-white shadow-sm'
                                    : 'text-gray-600 hover:bg-gray-100'
                            }`}
                        >
                            <Users className="h-4 w-4" />
                            User Allocation Summary
                        </button>
                        <button
                            onClick={() => { setTab('logs'); setSearch(''); }}
                            className={`px-4 py-2 font-semibold text-sm rounded-xl transition-all flex items-center gap-2 ${
                                tab === 'logs'
                                    ? 'bg-[#319795] text-white shadow-sm'
                                    : 'text-gray-600 hover:bg-gray-100'
                            }`}
                        >
                            <History className="h-4 w-4" />
                            Reassignment Audit Logs ({logs.length})
                        </button>
                    </div>

                    <div className="relative sm:w-72">
                        <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
                        <input
                            type="text"
                            placeholder={tab === 'summary' ? 'Search user...' : 'Search log (college, user, action)...'}
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="w-full pl-9 pr-4 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-[#319795] transition-colors"
                        />
                    </div>
                </div>

                {/* TAB 1: User Summary */}
                {tab === 'summary' && (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse text-sm">
                            <thead>
                                <tr className="bg-gray-50/70 border-b border-gray-100 text-xs font-bold text-gray-500 uppercase tracking-wider">
                                    <th className="px-6 py-4">User</th>
                                    <th className="px-6 py-4">Assigned Colleges</th>
                                    <th className="px-6 py-4">Assigned Assessments / Workshops</th>
                                    <th className="px-6 py-4 text-center">Reassignment Events</th>
                                    <th className="px-6 py-4 text-center">Action</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                                {loading ? (
                                    <tr>
                                        <td colSpan="5" className="px-6 py-12 text-center text-gray-400">
                                            <RefreshCw className="h-6 w-6 animate-spin mx-auto text-[#319795] mb-2" />
                                            Loading user assignment summary...
                                        </td>
                                    </tr>
                                ) : filteredSummary.length === 0 ? (
                                    <tr>
                                        <td colSpan="5" className="px-6 py-12 text-center text-gray-400 italic">
                                            No user records found.
                                        </td>
                                    </tr>
                                ) : (
                                    filteredSummary.map((u) => (
                                        <tr key={u._id} className="hover:bg-gray-50/50 transition-colors">
                                            {/* User Info */}
                                            <td className="px-6 py-4">
                                                <div className="flex items-center gap-3">
                                                    <div className="w-9 h-9 rounded-full bg-teal-50 border border-teal-200 flex items-center justify-center font-bold text-[#319795]">
                                                        {u.userName?.charAt(0).toUpperCase()}
                                                    </div>
                                                    <div>
                                                        <p className="font-bold text-[#2D3748]">{u.userName}</p>
                                                        <p className="text-xs text-gray-400">{u.email || u.userId}</p>
                                                    </div>
                                                </div>
                                            </td>

                                            {/* Assigned Colleges */}
                                            <td className="px-6 py-4">
                                                <div className="flex flex-wrap items-center gap-1.5 max-w-xs">
                                                    <span className="font-extrabold text-[#319795] text-xs bg-teal-50 px-2 py-0.5 rounded-full border border-teal-200">
                                                        {u.assignedCollegesCount} Colleges
                                                    </span>
                                                    {u.assignedColleges?.slice(0, 2).map((col, idx) => (
                                                        <span key={idx} className="text-[11px] bg-gray-100 text-gray-600 px-2 py-0.5 rounded truncate max-w-[150px]" title={col}>
                                                            {col}
                                                        </span>
                                                    ))}
                                                    {u.assignedColleges?.length > 2 && (
                                                        <span className="text-[11px] text-gray-400 font-medium">
                                                            +{u.assignedColleges.length - 2} more
                                                        </span>
                                                    )}
                                                </div>
                                            </td>

                                            {/* Assigned Assessments */}
                                            <td className="px-6 py-4">
                                                <div className="flex flex-wrap items-center gap-1.5 max-w-xs">
                                                    <span className="font-extrabold text-purple-600 text-xs bg-purple-50 px-2 py-0.5 rounded-full border border-purple-200">
                                                        {u.assignedAssessmentsCount} Assessments
                                                    </span>
                                                    {u.assignedAssessments?.slice(0, 2).map((ass, idx) => (
                                                        <span key={idx} className="text-[11px] bg-gray-100 text-gray-600 px-2 py-0.5 rounded truncate max-w-[150px]" title={ass.name}>
                                                            {ass.code}
                                                        </span>
                                                    ))}
                                                    {u.assignedAssessments?.length > 2 && (
                                                        <span className="text-[11px] text-gray-400 font-medium">
                                                            +{u.assignedAssessments.length - 2} more
                                                        </span>
                                                    )}
                                                </div>
                                            </td>

                                            {/* Reassignment Count */}
                                            <td className="px-6 py-4 text-center">
                                                <span className={`px-2.5 py-1 rounded-full text-xs font-bold border ${
                                                    u.reassignCount > 0 
                                                        ? 'bg-amber-50 text-amber-700 border-amber-200' 
                                                        : 'bg-gray-50 text-gray-400 border-gray-200'
                                                }`}>
                                                    {u.reassignCount} times
                                                </span>
                                            </td>

                                            {/* Action: Manage / Assign & View Report */}
                                            <td className="px-6 py-4 text-center">
                                                <div className="flex items-center justify-center gap-2">
                                                    <button
                                                        onClick={() => handleOpenReport(u._id)}
                                                        className="px-2.5 py-1.5 bg-indigo-50 border border-indigo-200 text-indigo-700 hover:bg-indigo-100 text-xs font-bold rounded-lg transition-colors shadow-sm flex items-center gap-1"
                                                        title="View user lead report"
                                                    >
                                                        <FileText className="h-3.5 w-3.5" />
                                                        Report
                                                    </button>
                                                    <button
                                                        onClick={() => setSelectedUserForAssign(u)}
                                                        className="px-3 py-1.5 bg-[#319795] text-white text-xs font-bold rounded-lg hover:bg-teal-700 transition-colors shadow-sm flex items-center gap-1"
                                                    >
                                                        <UserCheck className="h-3.5 w-3.5" />
                                                        Manage
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                )}

                {/* TAB 2: Audit Logs */}
                {tab === 'logs' && (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse text-sm">
                            <thead>
                                <tr className="bg-gray-50/70 border-b border-gray-100 text-xs font-bold text-gray-500 uppercase tracking-wider">
                                    <th className="px-6 py-4">Timestamp</th>
                                    <th className="px-6 py-4">Action</th>
                                    <th className="px-6 py-4">Type & Target Name</th>
                                    <th className="px-6 py-4">From User</th>
                                    <th className="px-6 py-4">To User</th>
                                    <th className="px-6 py-4">Performed By</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                                {loading ? (
                                    <tr>
                                        <td colSpan="6" className="px-6 py-12 text-center text-gray-400">
                                            <RefreshCw className="h-6 w-6 animate-spin mx-auto text-[#319795] mb-2" />
                                            Loading audit logs...
                                        </td>
                                    </tr>
                                ) : filteredLogs.length === 0 ? (
                                    <tr>
                                        <td colSpan="6" className="px-6 py-12 text-center text-gray-400 italic">
                                            No audit logs found.
                                        </td>
                                    </tr>
                                ) : (
                                    filteredLogs.map((log) => (
                                        <tr key={log._id} className="hover:bg-gray-50/50 transition-colors">
                                            {/* Timestamp */}
                                            <td className="px-6 py-4 text-xs text-gray-500 whitespace-nowrap">
                                                {new Date(log.createdAt).toLocaleString('en-IN', {
                                                    day: 'numeric',
                                                    month: 'short',
                                                    year: 'numeric',
                                                    hour: '2-digit',
                                                    minute: '2-digit'
                                                })}
                                            </td>

                                            {/* Action Badge */}
                                            <td className="px-6 py-4">
                                                <span className={`px-2.5 py-1 rounded-full text-xs font-bold uppercase inline-flex items-center gap-1 ${
                                                    log.action === 'assigned'
                                                        ? 'bg-green-50 text-green-700 border border-green-200'
                                                        : log.action === 'reassigned'
                                                        ? 'bg-amber-50 text-amber-700 border border-amber-200'
                                                        : 'bg-red-50 text-red-700 border border-red-200'
                                                }`}>
                                                    {log.action === 'assigned' && <CheckCircle2 className="h-3 w-3" />}
                                                    {log.action === 'reassigned' && <Repeat className="h-3 w-3" />}
                                                    {log.action === 'revoked' && <XCircle className="h-3 w-3" />}
                                                    {log.action}
                                                </span>
                                            </td>

                                            {/* Target Name & Type */}
                                            <td className="px-6 py-4">
                                                <div className="flex items-center gap-2">
                                                    <span className={`text-[10px] font-extrabold uppercase px-1.5 py-0.5 rounded ${
                                                        log.type === 'college' ? 'bg-teal-100 text-teal-800' : 'bg-purple-100 text-purple-800'
                                                    }`}>
                                                        {log.type}
                                                    </span>
                                                    <span className="font-semibold text-[#2D3748] truncate max-w-xs" title={log.targetName}>
                                                        {log.targetName}
                                                    </span>
                                                </div>
                                            </td>

                                            {/* From User */}
                                            <td className="px-6 py-4">
                                                {log.fromUser ? (
                                                    <div className="text-xs">
                                                        <span className="font-bold text-gray-700">{log.fromUser.userName}</span>
                                                        <span className="text-gray-400 block text-[11px]">{log.fromUser.userId || log.fromUser.email}</span>
                                                    </div>
                                                ) : (
                                                    <span className="text-gray-400 text-xs">-</span>
                                                )}
                                            </td>

                                            {/* To User */}
                                            <td className="px-6 py-4">
                                                {log.toUser ? (
                                                    <div className="text-xs">
                                                        <span className="font-bold text-teal-700">{log.toUser.userName}</span>
                                                        <span className="text-gray-400 block text-[11px]">{log.toUser.userId || log.toUser.email}</span>
                                                    </div>
                                                ) : (
                                                    <span className="text-gray-400 text-xs">-</span>
                                                )}
                                            </td>

                                            {/* Performed By */}
                                            <td className="px-6 py-4 text-xs font-semibold text-gray-600">
                                                {log.performedBy?.userName || 'Admin'}
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {/* Reassign / Assign Modal */}
            {selectedUserForAssign && (
                <AssignModal
                    isOpen={!!selectedUserForAssign}
                    onClose={() => setSelectedUserForAssign(null)}
                    user={selectedUserForAssign}
                    onSuccess={() => {
                        fetchTrackingData();
                    }}
                />
            )}
        </div>
    );
}

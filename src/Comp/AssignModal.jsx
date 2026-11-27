import React, { useState, useEffect } from 'react';
import { X, Search, CheckCircle2, AlertCircle, RefreshCw, UserCheck, ShieldAlert, Building2, BookOpen } from 'lucide-react';
import { toast } from 'react-toastify';
import Swal from 'sweetalert2';
import { getAssignableItemsApi, assignItemApi, getUserAssignmentsApi, revokeAssignmentApi } from '../API/assignment';

export default function AssignModal({ isOpen, onClose, user, onAssigned }) {
    const [tab, setTab] = useState('college'); // 'college' | 'assessment'
    const [colleges, setColleges] = useState([]);
    const [assessments, setAssessments] = useState([]);
    const [userAssignments, setUserAssignments] = useState([]);
    const [loading, setLoading] = useState(false);
    const [search, setSearch] = useState('');
    const [actionLoadingId, setActionLoadingId] = useState(null);

    useEffect(() => {
        if (isOpen && user?._id) {
            fetchData();
        }
    }, [isOpen, user?._id]);

    const fetchData = async () => {
        setLoading(true);
        try {
            const [itemsRes, userAssRes] = await Promise.all([
                getAssignableItemsApi(),
                getUserAssignmentsApi(user._id)
            ]);

            if (itemsRes.success) {
                setColleges(itemsRes.colleges || []);
                setAssessments(itemsRes.assessments || []);
            }
            if (userAssRes.success) {
                setUserAssignments(userAssRes.assignments || []);
            }
        } catch (error) {
            toast.error(error.response?.data?.message || 'Failed to load assignment data');
        } finally {
            setLoading(false);
        }
    };

    if (!isOpen || !user) return null;

    const handleAssignOrReassign = async (item, isReassign = false) => {
        const itemType = tab;
        const targetId = tab === 'college' ? item.name : item.code;
        const targetName = tab === 'college' ? item.name : `${item.name} (${item.code})`;

        if (isReassign) {
            const result = await Swal.fire({
                title: 'Reassign this item?',
                text: `"${item.name}" is currently assigned to ${item.assignedTo?.userName || 'another user'}. Reassigning will remove it from them and grant it exclusively to ${user.userName}!`,
                icon: 'warning',
                showCancelButton: true,
                confirmButtonColor: '#319795',
                cancelButtonColor: '#e53e3e',
                confirmButtonText: 'Yes, Reassign!'
            });

            if (!result.isConfirmed) return;
        }

        setActionLoadingId(item._id || item.code);
        try {
            const res = await assignItemApi({
                userId: user._id,
                type: itemType,
                targetId,
                targetName
            });

            if (res.success) {
                toast.success(res.message || 'Assigned successfully!');
                await fetchData();
                if (onAssigned) onAssigned();
            } else {
                toast.error(res.message || 'Failed to assign');
            }
        } catch (error) {
            toast.error(error.response?.data?.message || 'Error executing assignment');
        } finally {
            setActionLoadingId(null);
        }
    };

    const handleRevoke = async (assignmentId) => {
        setActionLoadingId(assignmentId);
        try {
            const res = await revokeAssignmentApi(assignmentId);
            if (res.success) {
                toast.success('Assignment revoked successfully');
                await fetchData();
                if (onAssigned) onAssigned();
            } else {
                toast.error(res.message || 'Failed to revoke');
            }
        } catch (error) {
            toast.error(error.response?.data?.message || 'Error revoking assignment');
        } finally {
            setActionLoadingId(null);
        }
    };

    // Filter items according to active tab and search
    const currentList = tab === 'college' ? colleges : assessments;
    const filteredList = currentList.filter(item => {
        const query = search.toLowerCase();
        if (tab === 'college') {
            return item.name?.toLowerCase().includes(query);
        } else {
            return item.name?.toLowerCase().includes(query) || item.code?.toLowerCase().includes(query);
        }
    });

    return (
        <div className="fixed inset-0 bg-gray-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl w-full max-w-2xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden border border-[#E6FFFA]">
                {/* Header */}
                <div className="bg-[#319795] text-white px-6 py-4 flex justify-between items-center shrink-0">
                    <div>
                        <h3 className="font-bold text-lg flex items-center gap-2">
                            <UserCheck className="h-5 w-5" />
                            Assign Data to {user.userName}
                        </h3>
                        <p className="text-xs text-white/80 mt-0.5">
                            {user.email || user.userId} • Scoped leads & telecaller access
                        </p>
                    </div>
                    <button onClick={onClose} className="p-1 rounded-lg hover:bg-white/20 transition-colors">
                        <X className="h-5 w-5" />
                    </button>
                </div>

                {/* Sub-Tabs: College vs Assessment */}
                <div className="flex border-b border-gray-200 bg-gray-50/70 px-6 pt-3 gap-3 shrink-0">
                    <button
                        onClick={() => { setTab('college'); setSearch(''); }}
                        className={`pb-3 px-4 font-semibold text-sm border-b-2 transition-all flex items-center gap-2 ${
                            tab === 'college'
                                ? 'border-[#319795] text-[#319795]'
                                : 'border-transparent text-gray-500 hover:text-gray-700'
                        }`}
                    >
                        <Building2 className="h-4 w-4" />
                        Colleges ({colleges.length})
                    </button>
                    <button
                        onClick={() => { setTab('assessment'); setSearch(''); }}
                        className={`pb-3 px-4 font-semibold text-sm border-b-2 transition-all flex items-center gap-2 ${
                            tab === 'assessment'
                                ? 'border-[#319795] text-[#319795]'
                                : 'border-transparent text-gray-500 hover:text-gray-700'
                        }`}
                    >
                        <BookOpen className="h-4 w-4" />
                        Assessments / Workshops ({assessments.length})
                    </button>
                </div>

                {/* Search Bar */}
                <div className="p-4 border-b border-gray-100 flex gap-2 shrink-0">
                    <div className="relative flex-1">
                        <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
                        <input
                            type="text"
                            placeholder={tab === 'college' ? 'Search college name...' : 'Search assessment name or code...'}
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="w-full pl-9 pr-4 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:border-[#319795] transition-colors"
                        />
                    </div>
                    <button
                        onClick={fetchData}
                        title="Refresh list"
                        className="p-2 border border-gray-200 rounded-lg hover:bg-gray-100 text-gray-600 transition-colors"
                    >
                        <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
                    </button>
                </div>

                {/* Item List */}
                <div className="p-4 flex-1 overflow-y-auto divide-y divide-gray-100">
                    {loading ? (
                        <div className="py-16 text-center text-gray-500 flex flex-col items-center gap-2">
                            <RefreshCw className="h-6 w-6 animate-spin text-[#319795]" />
                            <span className="text-sm">Loading assignable items...</span>
                        </div>
                    ) : filteredList.length === 0 ? (
                        <div className="py-12 text-center text-gray-400 text-sm italic">
                            No {tab === 'college' ? 'colleges' : 'assessments'} match your search.
                        </div>
                    ) : (
                        filteredList.map((item) => {
                            const isAssignedToThisUser = item.isAssigned && String(item.assignedTo?._id) === String(user._id);
                            const isAssignedToOther = item.isAssigned && !isAssignedToThisUser;
                            const isActionPending = actionLoadingId === (item._id || item.code);

                            return (
                                <div key={item._id || item.code} className="py-3 flex items-center justify-between gap-3 hover:bg-gray-50 px-2 rounded-lg transition-colors">
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center gap-2 flex-wrap">
                                            <p className="font-semibold text-sm text-[#2D3748] truncate">{item.name}</p>
                                            {item.code && (
                                                <span className="px-2 py-0.5 bg-gray-100 text-gray-600 rounded text-xs font-mono font-bold">
                                                    {item.code}
                                                </span>
                                            )}
                                            {item.type && (
                                                <span className="px-2 py-0.5 bg-teal-50 text-teal-700 rounded text-[11px] font-medium">
                                                    {item.type}
                                                </span>
                                            )}
                                        </div>

                                        {/* Status badge */}
                                        <div className="mt-1 flex items-center gap-2">
                                            {isAssignedToThisUser ? (
                                                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-green-700 bg-green-50 px-2 py-0.5 rounded border border-green-200">
                                                    <CheckCircle2 className="h-3 w-3" /> Assigned to this user
                                                </span>
                                            ) : isAssignedToOther ? (
                                                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                                                    <AlertCircle className="h-3 w-3" /> Already Assigned to: <strong className="ml-0.5">{item.assignedTo?.userName || 'User'}</strong>
                                                </span>
                                            ) : (
                                                <span className="text-[11px] text-gray-400 italic">
                                                    Not assigned to anyone
                                                </span>
                                            )}
                                        </div>
                                    </div>

                                    {/* Action Button */}
                                    <div className="shrink-0">
                                        {isAssignedToThisUser ? (
                                            <button
                                                disabled={isActionPending}
                                                onClick={() => {
                                                    const match = userAssignments.find(a => 
                                                        a.type === tab && (tab === 'college' ? a.targetName === item.name : a.targetId === item.code)
                                                    );
                                                    if (match) handleRevoke(match._id);
                                                }}
                                                className="px-3 py-1.5 text-xs font-bold text-red-600 border border-red-300 rounded-lg hover:bg-red-50 transition-colors disabled:opacity-50"
                                            >
                                                {isActionPending ? 'Revoking...' : 'Revoke'}
                                            </button>
                                        ) : isAssignedToOther ? (
                                            <button
                                                disabled={isActionPending}
                                                onClick={() => handleAssignOrReassign(item, true)}
                                                className="px-3 py-1.5 text-xs font-bold text-amber-700 bg-amber-50 border border-amber-300 rounded-lg hover:bg-amber-100 transition-colors flex items-center gap-1 disabled:opacity-50"
                                            >
                                                <ShieldAlert className="h-3 w-3" />
                                                {isActionPending ? 'Reassigning...' : 'Reassign to ' + user.userName}
                                            </button>
                                        ) : (
                                            <button
                                                disabled={isActionPending}
                                                onClick={() => handleAssignOrReassign(item, false)}
                                                className="px-3 py-1.5 text-xs font-bold text-white bg-[#319795] rounded-lg hover:bg-[#287977] transition-colors shadow-sm disabled:opacity-50"
                                            >
                                                {isActionPending ? 'Assigning...' : 'Assign'}
                                            </button>
                                        )}
                                    </div>
                                </div>
                            );
                        })
                    )}
                </div>

                {/* Footer */}
                <div className="px-6 py-3 bg-gray-50 border-t border-gray-100 flex justify-between items-center text-xs text-gray-500 shrink-0">
                    <span>Active assignments for this user: <strong>{userAssignments.length}</strong></span>
                    <button
                        onClick={onClose}
                        className="px-4 py-1.5 font-bold text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-100 transition-colors"
                    >
                        Done
                    </button>
                </div>
            </div>
        </div>
    );
}

import React, { useState, useEffect, useRef } from 'react';
import { Search, Edit, X, Download, Loader2, RotateCcw, Phone, MessageCircle, FileSpreadsheet, PhoneCall, CheckCircle, Clock, PieChart, Users, CalendarCheck } from 'lucide-react';
import { toast } from 'react-toastify';
import { getAllStudentsApi, getStudentsByAssessmentApi, updateStudentApi, downloadStudentsByAssessmentApi, downloadStudentsPDFApi, getAcademicDataApi } from '../API/student';
import { getAllAssessmentsApi } from '../API/assesment';
import { getMeApi } from '../API/admin';
import { getStatusesApi } from '../API/status';
import { addRemarkApi } from '../API/remark';
import { getTelecallerStatsApi } from '../API/assignment';
import { OtpVerificationModal } from '../Comp/OtpVerificationModal';
import { MultiAssessmentExportModal } from '../Comp/MultiAssessmentExportModal';
import * as XLSX from 'xlsx';

export function ManageStudents() {
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedAssessment, setSelectedAssessment] = useState(null);
    const [lastFetchedAsmt, setLastFetchedAsmt] = useState(null);
    const [assessmentSearch, setAssessmentSearch] = useState('All Assessments');
    const [showAssessmentDropdown, setShowAssessmentDropdown] = useState(false);
    const [currentPage, setCurrentPage] = useState(1);
    const [loading, setLoading] = useState(true);
    const [exportLoading, setExportLoading] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [students, setStudents] = useState([]);
    const [pagination, setPagination] = useState({
        total: 0,
        totalPages: 1,
        limit: 10
    });
    const [filters, setFilters] = useState({
        college: '',
        course: '',
        year: '',
        status: ''
    });
    const assessmentDropdownRef = useRef(null);
    const collegeDropdownRef = useRef(null);
    const yearDropdownRef = useRef(null);
    const courseDropdownRef = useRef(null);
    const statusDropdownRef = useRef(null);
    const itemsPerPage = 10;

    const [assessments, setAssessments] = useState([]);
    const [isMultiExportModalOpen, setIsMultiExportModalOpen] = useState(false);

    // Remarks & Status States
    const [isRemarkModalOpen, setIsRemarkModalOpen] = useState(false);
    const [activeStudentForRemark, setActiveStudentForRemark] = useState(null);
    const [remarkText, setRemarkText] = useState('');
    const [selectedStatus, setSelectedStatus] = useState('');
    const [statuses, setStatuses] = useState([]);
    const [statusCounts, setStatusCounts] = useState({});
    const [remarkSubmitting, setRemarkSubmitting] = useState(false);

    // Telecaller Header Stats & Academic Autocomplete Options
    const [telecallerStats, setTelecallerStats] = useState(null);
    const [academicColleges, setAcademicColleges] = useState([]);
    const [academicCourses, setAcademicCourses] = useState([]);
    const [academicYears, setAcademicYears] = useState([]);
    const [collegeSuggestions, setCollegeSuggestions] = useState([]);
    const [courseSuggestions, setCourseSuggestions] = useState([]);
    const [yearSuggestions, setYearSuggestions] = useState([]);
    const [showCollegeDropdown, setShowCollegeDropdown] = useState(false);
    const [showCourseDropdown, setShowCourseDropdown] = useState(false);
    const [showYearDropdown, setShowYearDropdown] = useState(false);
    const [showStatusDropdown, setShowStatusDropdown] = useState(false);

    useEffect(() => {
        fetchInitialData();
        fetchUserRole();
    }, []);

    const fetchStatusesForRemarks = async () => {
        try {
            const response = await getStatusesApi();
            if (response.success && response.statuses) {
                setStatuses(response.statuses);
                if (response.statuses.length > 0) {
                    setSelectedStatus(response.statuses[0].name);
                }
            }
        } catch (error) {
            console.error("Failed to fetch statuses:", error);
        }
    };

    const fetchInitialData = async () => {
        // Fetch students immediately so the table renders as fast as possible
        fetchStudents(1);

        // Fetch metadata and stats in parallel in the background
        try {
            const [asmtRes, acadRes, statsRes] = await Promise.all([
                getAllAssessmentsApi().catch(() => ({ success: false })),
                getAcademicDataApi().catch(() => ({ success: false })),
                getTelecallerStatsApi().catch(() => ({ success: false }))
            ]);

            if (asmtRes.success) {
                setAssessments(asmtRes.assessments || []);
            }

            if (acadRes.success) {
                setAcademicColleges(acadRes.colleges || []);
                setAcademicCourses(acadRes.course || []);
                setAcademicYears(acadRes.years || []);
            }

            if (statsRes.success) {
                setTelecallerStats(statsRes.stats || null);
            }

            // Fetch statuses for remarks
            await fetchStatusesForRemarks();
        } catch (error) {
            console.error("Initial Fetch Error:", error);
        }
    };

    const fetchUserRole = async () => {
        try {
            const response = await getMeApi();
            if (response.success && response.admin) {
                setUserRole(response.admin.role);
            }
        } catch (error) {
            console.error("Failed to fetch user role:", error);
        }
    };

    const fetchStudents = async (page = 1, currentFilters = filters, asmt = selectedAssessment) => {
        setLoading(true);
        try {
            let response;
            const commonParams = {
                page,
                limit: itemsPerPage,
                college: currentFilters.college,
                course: currentFilters.course,
                year: currentFilters.year,
                status: currentFilters.status,
                search: searchQuery
            };

            if (asmt) {
                // Fetch students for specific assessment
                response = await getStudentsByAssessmentApi({
                    assesmentCode: asmt.assessmentCode,
                    ...commonParams
                });
                setLastFetchedAsmt(asmt.assessmentCode);
            } else {
                // Fetch all students
                response = await getAllStudentsApi(commonParams);
                setLastFetchedAsmt(null);
            }

            if (response.success) {
                mapAndSetStudents(response.students);
                if (response.statusCounts) {
                    setStatusCounts(response.statusCounts);
                }
                setPagination(response.pagination || { total: 0, totalPages: 1, page: 1, limit: 10 });
                setCurrentPage(response.pagination?.page || 1);
            } else {
                setStudents([]);
                setPagination({ total: 0, totalPages: 1, page: 1, limit: 10 });
                toast.error(response.message || "No students found");
            }
        } catch (error) {
            console.error("Fetch Error:", error);
            setStudents([]);
            setPagination({ total: 0, totalPages: 1, page: 1, limit: 10 });
            toast.error("Failed to fetch students");
        } finally {
            setLoading(false);
        }
    };

    const mapAndSetStudents = (rawStudents) => {
        if (!rawStudents || !Array.isArray(rawStudents)) {
            setStudents([]);
            return;
        }
        const mapped = rawStudents.map(s => ({
            id: s._id,
            name: s.name,
            phone: String(s.mobile),
            email: s.email,
            college: s.college,
            course: s.course,
            year: s.year,
            date: s.createdAt ? new Date(s.createdAt).toLocaleDateString() : 'N/A',
            remarks: s.remarks || [],
            remarksCount: s.remarksCount || 0,
            latestRemark: s.latestRemark || null
        }));
        setStudents(mapped);
    };

    const handleOpenRemarkModal = (studentItem) => {
        setActiveStudentForRemark(studentItem);
        setRemarkText('');
        if (statuses.length > 0) {
            setSelectedStatus(statuses[0].name);
        }
        setIsRemarkModalOpen(true);
    };

    const handleSubmitRemark = async (e) => {
        e.preventDefault();
        if (!remarkText.trim()) {
            toast.warn("Remark text cannot be empty");
            return;
        }
        if (!selectedStatus) {
            toast.warn("Please select a status");
            return;
        }

        setRemarkSubmitting(true);
        try {
            const response = await addRemarkApi({
                studentId: activeStudentForRemark.id,
                text: remarkText.trim(),
                status: selectedStatus
            });

            if (response.success && response.remark) {
                // Normalize the new remark so it has adminName
                const normalizedRemark = {
                    _id: response.remark._id,
                    text: response.remark.text,
                    status: response.remark.status,
                    adminName: response.remark.admin?.userName || "N/A",
                    createdAt: response.remark.createdAt
                };

                // Update local state students list with new remark
                const updatedRemarkList = [normalizedRemark, ...(activeStudentForRemark.remarks || [])];
                const updatedItem = {
                    ...activeStudentForRemark,
                    remarks: updatedRemarkList,
                    remarksCount: updatedRemarkList.length,
                    latestRemark: normalizedRemark
                };
                
                setStudents(prev => prev.map(item => item.id === updatedItem.id ? updatedItem : item));
                
                // Update active item in modal
                setActiveStudentForRemark(updatedItem);
                
                toast.success("Remark added successfully!");
                setIsRemarkModalOpen(false);
            } else {
                toast.error(response.message || "Failed to add remark");
            }
        } catch (error) {
            console.error("Add Remark Error:", error);
            toast.error("Failed to add remark");
        } finally {
            setRemarkSubmitting(false);
        }
    };

    const handleSearchByAssessment = async () => {
        // Trigger fetch with page 1
        fetchStudents(1);
        if (!selectedAssessment || assessmentSearch === 'All Assessments') {
            toast.success("Showing all students");
        } else {
            toast.success(`Filtering by assessment: ${selectedAssessment.assessmentName}`);
        }
    };

    const filteredAssessments = assessments.filter(assessment =>
        assessment.assessmentName?.toLowerCase().includes(assessmentSearch.toLowerCase()) ||
        assessment.assessmentCode?.toLowerCase().includes(assessmentSearch.toLowerCase())
    );

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (
                assessmentDropdownRef.current &&
                !assessmentDropdownRef.current.contains(event.target)
            ) {
                setShowAssessmentDropdown(false);
            }
            if (
                collegeDropdownRef.current &&
                !collegeDropdownRef.current.contains(event.target)
            ) {
                setShowCollegeDropdown(false);
            }
            if (
                yearDropdownRef.current &&
                !yearDropdownRef.current.contains(event.target)
            ) {
                setShowYearDropdown(false);
            }
            if (
                courseDropdownRef.current &&
                !courseDropdownRef.current.contains(event.target)
            ) {
                setShowCourseDropdown(false);
            }
            if (
                statusDropdownRef.current &&
                !statusDropdownRef.current.contains(event.target)
            ) {
                setShowStatusDropdown(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
        };
    }, []);

    const handleFilterChange = (e) => {
        const { name, value } = e.target;
        setFilters(prev => ({ ...prev, [name]: value }));
    };

    const applyFilters = () => {
        fetchStudents(1);
    };

    const resetFilters = () => {
        setFilters({ college: '', course: '', year: '', status: '' });
        setSearchQuery('');
        setAssessmentSearch('All Assessments');
        setSelectedAssessment(null);
        fetchStudents(1, { college: '', course: '', year: '', status: '' }, null);
    };

    const currentStudents = students;

    const handlePageChange = (page) => {
        fetchStudents(page);
    };

    // Edit Modal Logic
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [editingStudent, setEditingStudent] = useState(null);

    // OTP Modal Logic
    const [isOtpModalOpen, setIsOtpModalOpen] = useState(false);
    const [pendingDownload, setPendingDownload] = useState(null);

    // User Role
    const [userRole, setUserRole] = useState(null);

    const handleEditStudent = (student) => {
        setEditingStudent({ ...student });
        setIsEditModalOpen(true);
    };

    const handleSaveStudent = async () => {
        if (!editingStudent.name || !editingStudent.phone || !editingStudent.email || !editingStudent.college || !editingStudent.course || !editingStudent.year) {
            toast.error("All fields are required!");
            return;
        }

        setSubmitting(true);
        try {
            const payload = {
                name: editingStudent.name,
                mobile: editingStudent.phone,
                email: editingStudent.email,
                college: editingStudent.college,
                course: editingStudent.course,
                year: editingStudent.year
            };

            const response = await updateStudentApi(editingStudent.id, payload);

            if (response.success) {
                setStudents(students.map(s => s.id === editingStudent.id ? editingStudent : s));
                setIsEditModalOpen(false);
                toast.success("Student updated successfully!");
            } else {
                toast.error(response.message || "Failed to update student");
            }
        } catch (error) {
            console.error("Update Error:", error);
            toast.error(error.response?.data?.message || "Failed to update student");
        } finally {
            setSubmitting(false);
        }
    };

    const handleDeleteStudent = (student) => {
        // Delete functionality removed
    };

    const requestDownloadWithOtp = (downloadType) => {
        setPendingDownload(downloadType);
        setIsOtpModalOpen(true);
    };

    const handleOtpVerified = async () => {
        if (pendingDownload === 'excel') {
            await downloadExcel();
        } else if (pendingDownload === 'pdf') {
            await downloadPDF();
        } else if (pendingDownload === 'frontendExcel') {
            downloadFrontendExcel();
        }
        setPendingDownload(null);
    };

    const downloadExcel = async () => {
        setExportLoading(true);
        try {
            const code = selectedAssessment?.assessmentCode || null;
            const currentFilters = {
                college: filters.college,
                course: filters.course,
                year: filters.year,
                search: searchQuery
            };

            await downloadStudentsByAssessmentApi(code, currentFilters);
            toast.success("Excel file downloaded!");
        } catch (error) {
            console.error("Export Error:", error);
            toast.error(error.message || "Failed to download Excel file");
        } finally {
            setExportLoading(false);
        }
    };

    const downloadPDF = async () => {
        setExportLoading(true);
        try {
            const code = selectedAssessment?.assessmentCode || null;
            const currentFilters = {
                college: filters.college,
                course: filters.course,
                year: filters.year,
                search: searchQuery
            };

            await downloadStudentsPDFApi(code, currentFilters);
            toast.success("PDF file downloaded!");
        } catch (error) {
            console.error("PDF Export Error:", error);
            toast.error(error.message || "Failed to download PDF file");
        } finally {
            setExportLoading(false);
        }
    };

    const downloadFrontendExcel = () => {
        if (students.length === 0) {
            toast.error("No data to download");
            return;
        }

        const data = students.map((s, i) => ({
            'Sr No.': (currentPage - 1) * itemsPerPage + i + 1,
            'Name': s.name,
            'Phone': s.phone,
            'Email': s.email,
            'College': s.college,
            'Course': s.course,
            'Year': s.year,
            'Registration Date': s.date
        }));

        const ws = XLSX.utils.json_to_sheet(data);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, 'Students');
        XLSX.writeFile(wb, `Students_${new Date().toISOString().split('T')[0]}.xlsx`);
        toast.success("Excel downloaded!");
    };

    return (
        <div className="p-6 space-y-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
                <div className="flex items-center gap-2 text-sm">
                    <span className="text-[#319795] font-semibold">Students</span>
                    <span className="text-gray-400">/</span>
                    <span className="text-[#2D3748]">Manage Students</span>
                </div>
            </div>

            {/* Top Telecaller & Lead Stats Header Cards (2x2 on mobile, 4-cols on lg) */}
            {telecallerStats && (
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
                    {/* Card 1: Assigned Leads */}
                    <div className="bg-white p-3 sm:p-4 rounded-xl border border-gray-150 shadow-sm flex items-center justify-between">
                        <div className="min-w-0">
                            <p className="text-[10px] sm:text-[11px] font-bold text-gray-400 uppercase tracking-wider truncate">Assigned Leads</p>
                            <h3 className="text-lg sm:text-2xl font-extrabold text-[#2D3748] mt-0.5">{telecallerStats.totalLeads ?? 0}</h3>
                            <p className="text-[10px] sm:text-[11px] text-gray-500 mt-0.5 truncate hidden sm:block">Assigned student records</p>
                        </div>
                        <div className="p-2 sm:p-3 bg-teal-50 text-teal-600 rounded-lg sm:rounded-xl shrink-0 ml-2">
                            <Users className="h-4 w-4 sm:h-6 sm:w-6" />
                        </div>
                    </div>

                    {/* Card 2: Calls Done */}
                    <div className="bg-white p-3 sm:p-4 rounded-xl border border-gray-150 shadow-sm flex items-center justify-between">
                        <div className="min-w-0">
                            <p className="text-[10px] sm:text-[11px] font-bold text-gray-400 uppercase tracking-wider truncate">Calls Done</p>
                            <h3 className="text-lg sm:text-2xl font-extrabold text-green-600 mt-0.5">{telecallerStats.connectedCalls ?? 0}</h3>
                            <p className="text-[10px] sm:text-[11px] text-green-700 font-medium mt-0.5 truncate hidden sm:block">Contacted with remarks</p>
                        </div>
                        <div className="p-2 sm:p-3 bg-green-50 text-green-600 rounded-lg sm:rounded-xl shrink-0 ml-2">
                            <PhoneCall className="h-4 w-4 sm:h-6 sm:w-6" />
                        </div>
                    </div>

                    {/* Card 3: Today Calls */}
                    <div className="bg-white p-3 sm:p-4 rounded-xl border border-gray-150 shadow-sm flex items-center justify-between">
                        <div className="min-w-0">
                            <p className="text-[10px] sm:text-[11px] font-bold text-gray-400 uppercase tracking-wider truncate">Today Calls</p>
                            <h3 className="text-lg sm:text-2xl font-extrabold text-blue-600 mt-0.5">{telecallerStats.todayCalls ?? 0}</h3>
                            <p className="text-[10px] sm:text-[11px] text-blue-700 font-medium mt-0.5 truncate hidden sm:block">Calls logged today</p>
                        </div>
                        <div className="p-2 sm:p-3 bg-blue-50 text-blue-600 rounded-lg sm:rounded-xl shrink-0 ml-2">
                            <CalendarCheck className="h-4 w-4 sm:h-6 sm:w-6" />
                        </div>
                    </div>

                    {/* Card 4: Pending Leads */}
                    <div className="bg-white p-3 sm:p-4 rounded-xl border border-gray-150 shadow-sm flex items-center justify-between">
                        <div className="min-w-0">
                            <p className="text-[10px] sm:text-[11px] font-bold text-gray-400 uppercase tracking-wider truncate">Pending Leads</p>
                            <h3 className="text-lg sm:text-2xl font-extrabold text-amber-600 mt-0.5">{telecallerStats.pendingCalls ?? 0}</h3>
                            <p className="text-[10px] sm:text-[11px] text-amber-700 font-medium mt-0.5 truncate hidden sm:block">Yet to be contacted</p>
                        </div>
                        <div className="p-2 sm:p-3 bg-amber-50 text-amber-600 rounded-lg sm:rounded-xl shrink-0 ml-2">
                            <Clock className="h-4 w-4 sm:h-6 sm:w-6" />
                        </div>
                    </div>
                </div>
            )}

            <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 mb-6">
                {/* All Filters In One Single Row */}
                <div className="flex flex-wrap items-end gap-3 sm:gap-4 flex-grow">
                    {/* Assessment Dropdown */}
                    <div ref={assessmentDropdownRef} className="relative w-full sm:w-72 md:w-80 shrink-0">
                        <label className="block text-xs font-semibold text-gray-700 mb-1">Select Assessment</label>
                        <div className="flex gap-2">
                            <div className="relative flex-grow">
                                <input
                                    type="text"
                                    autoComplete="off"
                                    spellCheck="false"
                                    value={assessmentSearch}
                                    onChange={(e) => {
                                        const val = e.target.value;
                                        setAssessmentSearch(val);
                                        if (!val.trim()) {
                                            setSelectedAssessment(null);
                                            setShowAssessmentDropdown(false);
                                            fetchStudents(1, filters, null);
                                        } else {
                                            setShowAssessmentDropdown(true);
                                        }
                                    }}
                                    onFocus={() => {
                                        if (assessmentSearch === 'All Assessments') {
                                            setAssessmentSearch("");
                                        }
                                        setShowAssessmentDropdown(true);
                                    }}
                                    onKeyDown={(e) => e.key === "Enter" && handleSearchByAssessment()}
                                    placeholder="Search assessments..."
                                    className="w-full border border-gray-300 rounded-lg px-3 py-2 pr-12 focus:outline-none focus:border-[#319795] transition-colors bg-white text-xs sm:text-sm h-[40px]"
                                />

                                <button
                                    onClick={handleSearchByAssessment}
                                    className="absolute inset-y-0 right-0 pr-3 flex items-center bg-[#319795] text-white p-1.5 rounded-r-lg hover:bg-teal-700 transition-all active:scale-95"
                                    title="Search Assessment"
                                >
                                    <Search className="h-3.5 w-3.5" />
                                </button>
                                {showAssessmentDropdown && (
                                    <div className="custom-scrollbar absolute z-20 w-full bg-white shadow-xl border border-gray-200 rounded-lg mt-1 max-h-60 overflow-y-auto">
                                        <div
                                            onClick={() => {
                                                setSelectedAssessment(null);
                                                setAssessmentSearch('All Assessments');
                                                setShowAssessmentDropdown(false);
                                                fetchStudents(1, filters, null);
                                            }}
                                            className="px-4 py-2.5 hover:bg-teal-50 hover:text-teal-700 cursor-pointer text-sm border-b font-medium text-gray-600"
                                        >
                                            All Assessments
                                        </div>
                                        {filteredAssessments.map((assessment) => (
                                            <div
                                                key={assessment._id || assessment.assessmentId}
                                                onClick={() => {
                                                    setSelectedAssessment(assessment);
                                                    setAssessmentSearch(assessment.assessmentName);
                                                    setShowAssessmentDropdown(false);
                                                    // Trigger search immediately on assessment select
                                                    fetchStudents(1, filters, assessment);
                                                }}
                                                className="px-4 py-2.5 hover:bg-teal-50 hover:text-teal-700 cursor-pointer text-sm text-gray-700 border-b border-gray-50 last:border-0"
                                            >
                                                <div className="font-semibold text-[#2D3748]">{assessment.assessmentName}</div>
                                                <div className="flex items-center gap-2 mt-1 flex-wrap">
                                                    <span className="text-[10px] text-gray-600 font-mono font-bold bg-gray-100 px-1.5 py-0.5 rounded uppercase border border-gray-200">
                                                        {assessment.assessmentCode}
                                                    </span>
                                                    {assessment.primaryCollege ? (
                                                        <span className="text-[11px] text-teal-800 font-medium whitespace-normal break-words" title={assessment.primaryCollege}>
                                                            🏫 {assessment.primaryCollege}
                                                        </span>
                                                    ) : assessment.remark ? (
                                                        <span className="text-[11px] text-gray-500 italic whitespace-normal break-words">
                                                            {assessment.remark}
                                                        </span>
                                                    ) : null}
                                                </div>
                                            </div>
                                        ))}
                                        {filteredAssessments.length === 0 && (
                                            <div className="px-4 py-3 text-gray-400 text-sm italic">No assessments found</div>
                                        )}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Compact Filters in the Same Row */}
                    <div className="flex items-center bg-zinc-50 border border-gray-300 rounded-xl p-1 gap-0.5 sm:gap-1 shadow-sm shrink-0 h-[40px] relative">
                        {/* College Filter with Autocomplete */}
                        <div ref={collegeDropdownRef} className="relative">
                            <input
                                type="text"
                                name="college"
                                autoComplete="off"
                                spellCheck="false"
                                value={filters.college}
                                onChange={(e) => {
                                    handleFilterChange(e);
                                    const val = e.target.value.toLowerCase();
                                    if (!val.trim()) {
                                        setShowCollegeDropdown(false);
                                        return;
                                    }
                                    const matched = academicColleges.filter(c => (c.collegeName || c.name || '').toLowerCase().includes(val));
                                    setCollegeSuggestions(matched);
                                    setShowCollegeDropdown(matched.length > 0);
                                }}
                                onFocus={() => {
                                    if (filters.college?.trim()) {
                                        const val = filters.college.toLowerCase();
                                        const matched = academicColleges.filter(c => (c.collegeName || c.name || '').toLowerCase().includes(val));
                                        setCollegeSuggestions(matched);
                                        setShowCollegeDropdown(matched.length > 0);
                                    } else {
                                        setCollegeSuggestions(academicColleges);
                                        setShowCollegeDropdown(academicColleges.length > 0);
                                    }
                                }}
                                onKeyDown={(e) => e.key === 'Enter' && applyFilters()}
                                placeholder="College"
                                className="w-20 sm:w-28 bg-transparent border-none px-2 py-1 text-[11px] sm:text-xs font-semibold focus:ring-0 outline-none text-gray-700 placeholder:text-gray-400"
                            />
                            {showCollegeDropdown && collegeSuggestions.length > 0 && (
                                <div className="absolute left-0 top-full mt-1 w-64 max-h-48 overflow-y-auto bg-white border border-gray-200 rounded-lg shadow-xl z-30 text-xs">
                                    {collegeSuggestions.map((col, idx) => {
                                        const cName = col.collegeName || col.name;
                                        return (
                                            <div
                                                key={idx}
                                                onClick={() => {
                                                    const updatedFilters = { ...filters, college: cName };
                                                    setFilters(updatedFilters);
                                                    setShowCollegeDropdown(false);
                                                    // Trigger search immediately on select
                                                    fetchStudents(1, updatedFilters);
                                                }}
                                                className="px-3 py-2 hover:bg-teal-50 hover:text-teal-700 cursor-pointer border-b border-gray-50 last:border-0 font-medium truncate"
                                            >
                                                {cName}
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>

                        <div className="h-4 w-[1px] bg-gray-300 shrink-0"></div>

                        {/* Year Filter with Autocomplete */}
                        <div ref={yearDropdownRef} className="relative">
                            <input
                                type="text"
                                name="year"
                                autoComplete="off"
                                spellCheck="false"
                                value={filters.year}
                                onChange={(e) => {
                                    handleFilterChange(e);
                                    const val = e.target.value.toLowerCase();
                                    if (!val.trim()) {
                                        setShowYearDropdown(false);
                                        return;
                                    }
                                    const matched = academicYears.filter(y => (y.academicYear || y.year || '').toLowerCase().includes(val));
                                    setYearSuggestions(matched);
                                    setShowYearDropdown(matched.length > 0);
                                }}
                                onFocus={() => {
                                    if (filters.year?.trim()) {
                                        const val = filters.year.toLowerCase();
                                        const matched = academicYears.filter(y => (y.academicYear || y.year || '').toLowerCase().includes(val));
                                        setYearSuggestions(matched);
                                        setShowYearDropdown(matched.length > 0);
                                    } else {
                                        setYearSuggestions(academicYears);
                                        setShowYearDropdown(academicYears.length > 0);
                                    }
                                }}
                                onKeyDown={(e) => e.key === 'Enter' && applyFilters()}
                                placeholder="Year"
                                className="w-[42px] sm:w-[50px] bg-transparent border-none px-1 py-1 text-[11px] sm:text-xs font-semibold focus:ring-0 outline-none text-gray-700 placeholder:text-gray-400"
                            />
                            {showYearDropdown && yearSuggestions.length > 0 && (
                                <div className="absolute left-0 top-full mt-1 w-32 max-h-40 overflow-y-auto bg-white border border-gray-200 rounded-lg shadow-xl z-30 text-xs">
                                    {yearSuggestions.map((yr, idx) => {
                                        const yVal = yr.academicYear || yr.year;
                                        return (
                                            <div
                                                key={idx}
                                                onClick={() => {
                                                    const updatedFilters = { ...filters, year: yVal };
                                                    setFilters(updatedFilters);
                                                    setShowYearDropdown(false);
                                                    fetchStudents(1, updatedFilters);
                                                }}
                                                className="px-3 py-1.5 hover:bg-teal-50 hover:text-teal-700 cursor-pointer border-b border-gray-50 last:border-0 font-medium"
                                            >
                                                {yVal}
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>

                        <div className="h-4 w-[1px] bg-gray-300 shrink-0"></div>

                        {/* Course Filter with Autocomplete */}
                        <div ref={courseDropdownRef} className="relative">
                            <input
                                type="text"
                                name="course"
                                autoComplete="off"
                                spellCheck="false"
                                value={filters.course}
                                onChange={(e) => {
                                    handleFilterChange(e);
                                    const val = e.target.value.toLowerCase();
                                    if (!val.trim()) {
                                        setShowCourseDropdown(false);
                                        return;
                                    }
                                    const matched = academicCourses.filter(c => (c.courseName || c.course || '').toLowerCase().includes(val));
                                    setCourseSuggestions(matched);
                                    setShowCourseDropdown(matched.length > 0);
                                }}
                                onFocus={() => {
                                    if (filters.course?.trim()) {
                                        const val = filters.course.toLowerCase();
                                        const matched = academicCourses.filter(c => (c.courseName || c.course || '').toLowerCase().includes(val));
                                        setCourseSuggestions(matched);
                                        setShowCourseDropdown(matched.length > 0);
                                    } else {
                                        setCourseSuggestions(academicCourses);
                                        setShowCourseDropdown(academicCourses.length > 0);
                                    }
                                }}
                                onKeyDown={(e) => e.key === 'Enter' && applyFilters()}
                                placeholder="Course"
                                className="w-[48px] sm:w-[65px] bg-transparent border-none px-1 py-1 text-[11px] sm:text-xs font-semibold focus:ring-0 outline-none text-gray-700 placeholder:text-gray-400"
                            />
                            {showCourseDropdown && courseSuggestions.length > 0 && (
                                <div className="absolute left-0 top-full mt-1 w-40 max-h-40 overflow-y-auto bg-white border border-gray-200 rounded-lg shadow-xl z-30 text-xs">
                                    {courseSuggestions.map((crs, idx) => {
                                        const cVal = crs.courseName || crs.course;
                                        return (
                                            <div
                                                key={idx}
                                                onClick={() => {
                                                    const updatedFilters = { ...filters, course: cVal };
                                                    setFilters(updatedFilters);
                                                    setShowCourseDropdown(false);
                                                    fetchStudents(1, updatedFilters);
                                                }}
                                                className="px-3 py-1.5 hover:bg-teal-50 hover:text-teal-700 cursor-pointer border-b border-gray-50 last:border-0 font-medium truncate"
                                            >
                                                {cVal}
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>

                        <div className="h-4 w-[1px] bg-gray-300 shrink-0"></div>

                        {/* Status Filter with Autocomplete & Dynamic Counts */}
                        <div ref={statusDropdownRef} className="relative">
                            <input
                                type="text"
                                name="status"
                                autoComplete="off"
                                spellCheck="false"
                                value={filters.status}
                                onChange={(e) => {
                                    handleFilterChange(e);
                                    setShowStatusDropdown(true);
                                }}
                                onFocus={() => setShowStatusDropdown(true)}
                                onKeyDown={(e) => e.key === 'Enter' && applyFilters()}
                                placeholder="Status"
                                className="w-[50px] sm:w-[70px] bg-transparent border-none px-1 py-1 text-[11px] sm:text-xs font-semibold focus:ring-0 outline-none text-gray-700 placeholder:text-gray-400"
                            />
                            {showStatusDropdown && (
                                <div className="absolute left-0 top-full mt-1 w-52 max-h-56 overflow-y-auto bg-white border border-gray-200 rounded-lg shadow-xl z-30 text-xs">
                                    <div
                                        onClick={() => {
                                            const updatedFilters = { ...filters, status: '' };
                                            setFilters(updatedFilters);
                                            setShowStatusDropdown(false);
                                            fetchStudents(1, updatedFilters);
                                        }}
                                        className={`px-3 py-2 hover:bg-teal-50 cursor-pointer border-b border-gray-100 flex items-center justify-between font-bold ${
                                            !filters.status ? 'text-[#319795] bg-[#E6FFFA]' : 'text-gray-700'
                                        }`}
                                    >
                                        <span>All Statuses</span>
                                        <span className="text-[10px] bg-gray-100 text-gray-600 px-1.5 py-0.5 rounded-full font-bold">
                                            {pagination.total || 0}
                                        </span>
                                    </div>
                                    {statuses.map((st, idx) => {
                                        const count = statusCounts[st.name] || 0;
                                        return (
                                            <div
                                                key={idx}
                                                onClick={() => {
                                                    const updatedFilters = { ...filters, status: st.name };
                                                    setFilters(updatedFilters);
                                                    setShowStatusDropdown(false);
                                                    fetchStudents(1, updatedFilters);
                                                }}
                                                className={`px-3 py-2 hover:bg-teal-50 cursor-pointer border-b border-gray-50 last:border-0 flex items-center justify-between font-medium ${
                                                    filters.status === st.name ? 'text-[#319795] bg-[#E6FFFA] font-bold' : 'text-gray-700'
                                                }`}
                                            >
                                                <span className="truncate">{st.name}</span>
                                                <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold ${
                                                    count > 0 ? 'bg-teal-100 text-teal-800' : 'bg-gray-100 text-gray-400'
                                                }`}>
                                                    {count}
                                                </span>
                                            </div>
                                        );
                                    })}
                                    {/* No Status option for fresh leads */}
                                    {statusCounts['No Status'] !== undefined && (
                                        <div
                                            onClick={() => {
                                                const updatedFilters = { ...filters, status: 'No Status' };
                                                setFilters(updatedFilters);
                                                setShowStatusDropdown(false);
                                                fetchStudents(1, updatedFilters);
                                            }}
                                            className={`px-3 py-2 hover:bg-teal-50 cursor-pointer flex items-center justify-between font-medium ${
                                                filters.status === 'No Status' ? 'text-[#319795] bg-[#E6FFFA] font-bold' : 'text-gray-500'
                                            }`}
                                        >
                                            <span>No Status (Fresh)</span>
                                            <span className="text-[10px] bg-amber-50 text-amber-700 px-1.5 py-0.5 rounded-full font-bold">
                                                {statusCounts['No Status'] || 0}
                                            </span>
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>

                        <div className="h-6 w-[1px] bg-gray-200 mx-0.5 shrink-0"></div>
                        <div className="flex items-center gap-0.5">
                            <button
                                onClick={applyFilters}
                                disabled={loading}
                                className="bg-[#319795] text-white p-1.5 rounded-lg hover:bg-teal-700 transition-all active:scale-95 disabled:opacity-50 shrink-0"
                                title="Apply Filters"
                            >
                                <Search className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                            </button>
                            <button
                                onClick={resetFilters}
                                disabled={loading}
                                className="text-gray-400 hover:text-red-500 p-1.5 rounded-lg hover:bg-white transition-all active:scale-95 shrink-0"
                                title="Reset Filters"
                            >
                                <RotateCcw className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                            </button>
                        </div>
                    </div>

                    {/* Search Name or Mobile In The Same Row */}
                    <div className="relative flex items-center gap-1.5 shrink-0">
                        <div className="relative">
                            <span className="absolute inset-y-0 left-0 pl-2.5 flex items-center pointer-events-none">
                                <Search className="h-3.5 w-3.5 text-gray-400" />
                            </span>
                            <input
                                type="text"
                                autoComplete="off"
                                spellCheck="false"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                onKeyDown={(e) => e.key === 'Enter' && applyFilters()}
                                placeholder="Name or Mobile..."
                                className="bg-white pl-8 pr-3 py-1.5 border border-gray-300 rounded-lg w-36 sm:w-44 focus:outline-none focus:border-[#319795] text-xs sm:text-sm h-[40px]"
                            />
                        </div>
                        <button
                            onClick={applyFilters}
                            className="bg-[#319795] text-white px-2.5 rounded-lg hover:bg-teal-700 transition-all active:scale-95 h-[40px] font-bold text-xs shadow-sm flex items-center justify-center"
                        >
                            <Search className="h-4 w-4 text-white" />
                        </button>
                    </div>
                </div>

                {/* Right Side: 4 Export Buttons in a 2x2 Grid aligned fully to the right */}
                {userRole === 'admin' && (
                    <div className="grid grid-cols-2 gap-1.5 sm:gap-2 shrink-0 self-end lg:self-center ml-auto">
                        <button
                            onClick={() => setIsMultiExportModalOpen(true)}
                            className="flex items-center justify-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors shadow-sm h-[36px]"
                            title="Select multiple assessments or all college workshops for assessment-wise Excel"
                        >
                            <FileSpreadsheet className="h-3.5 w-3.5" />
                            <span className="truncate">Multiple Asmt Excel</span>
                        </button>
                        <button
                            onClick={() => requestDownloadWithOtp('frontendExcel')}
                            className="flex items-center justify-center gap-1.5 bg-green-600 hover:bg-green-700 text-white px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors shadow-sm h-[36px]"
                            title="Download current page data"
                        >
                            <Download className="h-3.5 w-3.5" />
                            <span>Excel</span>
                        </button>
                        <button
                            onClick={() => requestDownloadWithOtp('excel')}
                            className="flex items-center justify-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors shadow-sm h-[36px]"
                            title="Download all filtered data from server"
                        >
                            <Download className="h-3.5 w-3.5" />
                            <span>All Data</span>
                        </button>
                        <button
                            onClick={() => requestDownloadWithOtp('pdf')}
                            className="flex items-center justify-center gap-1.5 bg-red-600 hover:bg-red-700 text-white px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors shadow-sm h-[36px]"
                            title="Download PDF report"
                        >
                            <Download className="h-3.5 w-3.5" />
                            <span>PDF</span>
                        </button>
                    </div>
                )}
            </div>

            <div className="bg-white rounded-lg border border-[#E6FFFA] overflow-hidden min-h-[400px]">
                {loading ? (
                    <div className="flex flex-col items-center justify-center py-20">
                        <Loader2 className="h-10 w-10 animate-spin text-[#319795] mb-4" />
                        <p className="text-gray-500 font-medium font-inter">Loading students data...</p>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm text-left whitespace-nowrap">
                            <thead className="bg-[#E6FFFA] text-[#2D3748] font-semibold border-b border-[#319795]">
                                <tr>
                                    <th className="px-6 py-4">Sr No.</th>
                                    <th className="px-6 py-4">Name</th>
                                    <th className="px-6 py-4">Phone</th>
                                    {userRole === 'user' ? (
                                        <>
                                            <th className="px-6 py-4">Course</th>
                                            <th className="px-6 py-4">Year</th>
                                            <th className="px-6 py-4">Reg. Date</th>
                                            <th className="px-6 py-4">Status</th>
                                            <th className="px-6 py-4">Remarks</th>
                                            <th className="px-6 py-4">College</th>
                                            <th className="px-6 py-4">Email</th>
                                        </>
                                    ) : (
                                        <>
                                            <th className="px-6 py-4">Email</th>
                                            <th className="px-6 py-4">College</th>
                                            <th className="px-6 py-4">Course</th>
                                            <th className="px-6 py-4">Year</th>
                                            <th className="px-6 py-4">Reg. Date</th>
                                            <th className="px-6 py-4 text-center">Action</th>
                                        </>
                                    )}
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-[#E6FFFA]">
                                {currentStudents.map((student, index) => (
                                    <tr key={student.id} className="hover:bg-gray-50 transition-colors">
                                        <td className="px-6 py-4 text-[#4A5568]">{(currentPage - 1) * itemsPerPage + index + 1}</td>
                                        <td className="px-6 py-4 font-bold text-[#2D3748]">{student.name}</td>
                                        <td className="px-6 py-4 text-[#4A5568]">
                                            <div className="flex items-center gap-2">
                                                <span>{student.phone}</span>
                                                <div className="flex gap-1">
                                                    <a
                                                        href={`tel:${student.phone}`}
                                                        className="p-1 text-blue-600 hover:bg-blue-50 rounded transition-colors"
                                                        title="Call"
                                                    >
                                                        <Phone className="h-3.5 w-3.5" />
                                                    </a>
                                                    <a
                                                        href={`https://wa.me/${student.phone}`}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="p-1 text-green-600 hover:bg-green-50 rounded transition-colors"
                                                        title="WhatsApp"
                                                    >
                                                        <MessageCircle className="h-3.5 w-3.5" />
                                                    </a>
                                                </div>
                                            </div>
                                        </td>

                                        {userRole === 'user' ? (
                                            <>
                                                {/* Course */}
                                                <td className="px-6 py-4 text-[#4A5568]">
                                                    <span className="bg-blue-50 text-blue-600 py-1 px-2 rounded text-xs border border-blue-100 font-medium">
                                                        {student.course}
                                                    </span>
                                                </td>
                                                {/* Year */}
                                                <td className="px-6 py-4 text-[#4A5568]">
                                                    <span className="bg-purple-50 text-purple-600 py-1 px-2 rounded text-xs border border-purple-100 font-medium">
                                                        {student.year}
                                                    </span>
                                                </td>
                                                {/* Reg. Date */}
                                                <td className="px-6 py-4 text-[#718096] text-xs">
                                                    {student.date}
                                                </td>
                                                {/* Status */}
                                                <td className="px-6 py-4">
                                                    {student.latestRemark ? (
                                                        <span className={`inline-flex px-2.5 py-1 rounded-full text-xs font-bold border ${
                                                            student.latestRemark.status === 'Call Connected' ? 'bg-green-50 text-green-700 border-green-200' :
                                                            student.latestRemark.status === 'Busy' ? 'bg-amber-50 text-amber-700 border-amber-200' :
                                                            student.latestRemark.status === 'Not Connected' ? 'bg-rose-50 text-rose-700 border-rose-200' :
                                                            'bg-teal-50 text-teal-700 border-teal-200'
                                                        }`}>
                                                            {student.latestRemark.status}
                                                        </span>
                                                    ) : (
                                                        <span className="text-gray-400 font-medium text-xs">No Status</span>
                                                    )}
                                                </td>
                                                {/* Remarks */}
                                                <td className="px-6 py-4">
                                                    <button
                                                        onClick={() => handleOpenRemarkModal(student)}
                                                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border transition-all active:scale-95 ${
                                                            student.remarksCount > 0
                                                                ? 'bg-teal-50 text-teal-700 border-teal-200 hover:bg-teal-100'
                                                                : 'bg-white text-gray-500 border-gray-200 hover:bg-gray-50'
                                                        }`}
                                                    >
                                                        <MessageCircle className="h-3.5 w-3.5" />
                                                        {student.remarksCount > 0 ? (
                                                            <span>{student.remarksCount} Remark{student.remarksCount > 1 ? 's' : ''}</span>
                                                        ) : (
                                                            <span>+ Add Remark</span>
                                                        )}
                                                    </button>
                                                </td>
                                                {/* College */}
                                                <td className="px-6 py-4 text-[#4A5568]">
                                                    <span className="bg-green-50 text-green-600 py-1 px-2 rounded text-xs border border-green-100 font-medium">
                                                        {student.college}
                                                    </span>
                                                </td>
                                                {/* Email (after College) */}
                                                <td className="px-6 py-4 text-[#4A5568]">{student.email}</td>
                                            </>
                                        ) : (
                                            <>
                                                <td className="px-6 py-4 text-[#4A5568]">{student.email}</td>
                                                <td className="px-6 py-4 text-[#4A5568]">
                                                    <span className="bg-green-50 text-green-600 py-1 px-2 rounded text-xs border border-green-100 font-medium">
                                                        {student.college}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-4 text-[#4A5568]">
                                                    <span className="bg-blue-50 text-blue-600 py-1 px-2 rounded text-xs border border-blue-100 font-medium">
                                                        {student.course}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-4 text-[#4A5568]">
                                                    <span className="bg-purple-50 text-purple-600 py-1 px-2 rounded text-xs border border-purple-100 font-medium">
                                                        {student.year}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-4 text-[#718096] text-xs">{student.date}</td>
                                                <td className="px-6 py-4">
                                                    <div className="flex justify-center gap-2">
                                                        <button onClick={() => handleEditStudent(student)} className="text-[#319795] border border-[#319795] p-1.5 rounded-lg hover:bg-[#E6FFFA] transition-all active:scale-90"><Edit className="h-4 w-4" /></button>
                                                    </div>
                                                </td>
                                            </>
                                        )}
                                    </tr>
                                ))}
                                {currentStudents.length === 0 && (
                                    <tr>
                                        <td colSpan={userRole === 'admin' ? "9" : userRole === 'user' ? "10" : "8"} className="px-6 py-12 text-center text-gray-500 italic">No students found matching your search.</td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                )}

                {!loading && (
                    <div className="px-6 py-4 border-t border-[#E6FFFA] flex flex-col sm:flex-row justify-between items-center gap-4 text-sm text-gray-600">
                        <div className="font-medium">Showing {((currentPage - 1) * pagination.limit) + 1} to {Math.min(currentPage * pagination.limit, pagination.total)} of {pagination.total} entries</div>
                        <div className="flex items-center gap-2">
                            <button onClick={() => handlePageChange(currentPage - 1)} disabled={currentPage === 1} className="px-4 py-1.5 rounded-lg border bg-white shadow-sm font-bold hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed transition-all">Prev</button>
                            
                            <span className="px-3 py-1.5 bg-[#319795] text-white rounded font-medium">
                                {currentPage}
                            </span>
                            
                            <button onClick={() => handlePageChange(currentPage + 1)} disabled={currentPage === pagination.totalPages || pagination.totalPages === 0} className="px-4 py-1.5 rounded-lg border bg-white shadow-sm font-bold hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed transition-all">Next</button>
                        </div>
                    </div>
                )}
            </div>

            {
                isEditModalOpen && (
                    <div className="fixed inset-0 bg-gray-900/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
                        <div className="bg-white rounded-2xl w-full max-w-md overflow-hidden shadow-2xl transform transition-all animate-in zoom-in duration-200">
                            <div className="bg-gradient-to-r from-teal-600 to-teal-500 text-white px-6 py-4 flex justify-between items-center">
                                <h3 className="font-bold text-lg flex items-center gap-2"><Edit className="h-5 w-5" /> Edit Student Details</h3>
                                <button onClick={() => setIsEditModalOpen(false)} className="text-white/80 hover:text-white"><X className="h-6 w-6" /></button>
                            </div>
                            <div className="p-6 space-y-4">
                                <div><label className="block text-xs font-bold text-gray-500 uppercase mb-1">Full Name</label><input type="text" value={editingStudent?.name || ''} onChange={(e) => setEditingStudent({ ...editingStudent, name: e.target.value })} className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-teal-500 outline-none" /></div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div><label className="block text-xs font-bold text-gray-500 uppercase mb-1">Phone</label><input type="text" value={editingStudent?.phone || ''} onChange={(e) => setEditingStudent({ ...editingStudent, phone: e.target.value })} className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-teal-500 outline-none" /></div>
                                    <div><label className="block text-xs font-bold text-gray-500 uppercase mb-1">College</label><input type="text" value={editingStudent?.college || ''} onChange={(e) => setEditingStudent({ ...editingStudent, college: e.target.value })} className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-teal-500 outline-none" /></div>
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div><label className="block text-xs font-bold text-gray-500 uppercase mb-1">Course</label><input type="text" value={editingStudent?.course || ''} onChange={(e) => setEditingStudent({ ...editingStudent, course: e.target.value })} className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-teal-500 outline-none" /></div>
                                    <div><label className="block text-xs font-bold text-gray-500 uppercase mb-1">Year</label><input type="text" value={editingStudent?.year || ''} onChange={(e) => setEditingStudent({ ...editingStudent, year: e.target.value })} className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-teal-500 outline-none" /></div>
                                </div>
                                <div><label className="block text-xs font-bold text-gray-500 uppercase mb-1">Email</label><input type="email" value={editingStudent?.email || ''} onChange={(e) => setEditingStudent({ ...editingStudent, email: e.target.value })} className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-teal-500 outline-none" /></div>
                            </div>
                            <div className="bg-gray-50 px-6 py-4 flex justify-end gap-3 border-t border-gray-100">
                                <button onClick={() => setIsEditModalOpen(false)} className="px-4 py-2 rounded-lg text-sm font-bold text-gray-500 hover:bg-gray-200">Cancel</button>
                                <button
                                    onClick={handleSaveStudent}
                                    disabled={submitting}
                                    className={`px-6 py-2 rounded-lg text-sm font-bold bg-[#319795] text-white hover:bg-teal-700 shadow-lg shadow-teal-500/20 active:scale-95 transition-all flex items-center gap-2 ${submitting ? 'opacity-70 cursor-not-allowed' : ''}`}
                                >
                                    {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                                    {submitting ? "Saving..." : "Save Changes"}
                                </button>
                            </div>
                        </div>
                    </div>
                )
            }

            {isRemarkModalOpen && (
                <div className="fixed inset-0 bg-gray-900/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl flex flex-col max-h-[90vh] transform transition-all animate-in zoom-in duration-200">
                        {/* Modal Header */}
                        <div className="bg-gradient-to-r from-teal-600 to-teal-500 text-white px-6 py-4 flex justify-between items-center">
                            <h3 className="font-bold text-lg flex items-center gap-2">
                                <MessageCircle className="h-5 w-5" /> Student Remarks & Status
                            </h3>
                            <button onClick={() => setIsRemarkModalOpen(false)} className="text-white/80 hover:text-white transition-colors">
                                <X className="h-6 w-6" />
                            </button>
                        </div>

                        {/* Modal Content - Scrollable */}
                        <div className="p-6 overflow-y-auto space-y-6 flex-1 custom-scrollbar">
                            {/* Student details summary */}
                            <div className="bg-teal-50/50 border border-teal-100 p-4 rounded-xl flex items-center justify-between text-xs sm:text-sm font-semibold text-teal-800">
                                <div>
                                    <p className="text-gray-500 uppercase tracking-wide text-[10px] font-bold">Student Name</p>
                                    <p className="text-base text-gray-900 font-extrabold">{activeStudentForRemark?.name}</p>
                                </div>
                                <div className="text-right">
                                    <p className="text-gray-500 uppercase tracking-wide text-[10px] font-bold">Phone</p>
                                    <p className="text-base text-teal-700 font-extrabold">{activeStudentForRemark?.phone}</p>
                                </div>
                            </div>

                            {/* History Timeline */}
                            <div>
                                <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3">Remarks History</h4>
                                {(!activeStudentForRemark?.remarks || activeStudentForRemark.remarks.length === 0) ? (
                                    <div className="text-center py-6 bg-gray-50 rounded-xl border border-dashed border-gray-200">
                                        <p className="text-sm text-gray-500 font-medium">No remarks added yet.</p>
                                    </div>
                                ) : (
                                    <div className="relative border-l border-gray-200 pl-4 ml-2 space-y-4">
                                        {activeStudentForRemark.remarks.map((rem, i) => (
                                            <div key={rem._id || i} className="relative group">
                                                {/* Dot indicator */}
                                                <span className="absolute -left-[21px] top-1 flex h-3 w-3 items-center justify-center rounded-full bg-teal-500 ring-4 ring-white"></span>
                                                
                                                <div className="bg-gray-50 rounded-xl p-3.5 border border-gray-150 hover:bg-white hover:shadow-md transition-all duration-300">
                                                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 mb-2">
                                                        <div className="flex items-center gap-2">
                                                            <span className="font-bold text-sm text-[#2D3748] bg-teal-50 px-2 py-0.5 rounded border border-teal-100">{rem.adminName || rem.admin?.userName || "N/A"}</span>
                                                            <span className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                                                rem.status === 'Call Connected' ? 'bg-green-100 text-green-700' :
                                                                rem.status === 'Busy' ? 'bg-amber-100 text-amber-700' :
                                                                rem.status === 'Not Connected' ? 'bg-rose-100 text-rose-700' :
                                                                'bg-teal-100 text-teal-700'
                                                            }`}>
                                                                {rem.status}
                                                            </span>
                                                        </div>
                                                        <span className="text-[10px] text-gray-400 font-semibold">{new Date(rem.createdAt).toLocaleString()}</span>
                                                    </div>
                                                    <p className="text-xs text-gray-600 leading-relaxed font-medium break-words">{rem.text}</p>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>

                            {/* Add Remark Form */}
                            <form onSubmit={handleSubmitRemark} className="space-y-4 pt-4 border-t border-gray-150">
                                <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider">Add New Remark</h4>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">Set Status</label>
                                        <select
                                            value={selectedStatus}
                                            onChange={(e) => setSelectedStatus(e.target.value)}
                                            className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-xs sm:text-sm font-semibold focus:ring-2 focus:ring-teal-500 outline-none bg-white shadow-sm"
                                        >
                                            {statuses.length === 0 ? (
                                                <option value="">No statuses available</option>
                                            ) : (
                                                statuses.map(st => (
                                                    <option key={st._id} value={st.name}>{st.name}</option>
                                                ))
                                            )}
                                        </select>
                                    </div>
                                </div>
                                <div>
                                    <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">Remark Description</label>
                                    <textarea
                                        value={remarkText}
                                        onChange={(e) => setRemarkText(e.target.value)}
                                        placeholder="Write what was discussed or student updates..."
                                        rows={3}
                                        className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-xs sm:text-sm font-medium focus:ring-2 focus:ring-teal-500 outline-none shadow-sm placeholder:text-gray-400"
                                    ></textarea>
                                </div>
                                <button
                                    type="submit"
                                    disabled={remarkSubmitting || statuses.length === 0}
                                    className={`w-full py-3 rounded-xl text-sm font-bold bg-teal-600 hover:bg-teal-700 text-white shadow-lg shadow-teal-500/20 active:scale-95 transition-all flex items-center justify-center gap-2 ${
                                        (remarkSubmitting || statuses.length === 0) ? 'opacity-70 cursor-not-allowed' : ''
                                    }`}
                                >
                                    {remarkSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
                                    {remarkSubmitting ? "Submitting Remark..." : "Save Remark & Status"}
                                </button>
                            </form>
                        </div>
                    </div>
                </div>
            )}

            <OtpVerificationModal
                isOpen={isOtpModalOpen}
                onClose={() => {
                    setIsOtpModalOpen(false);
                    setPendingDownload(null);
                }}
                onVerified={handleOtpVerified}
            />

            <MultiAssessmentExportModal
                isOpen={isMultiExportModalOpen}
                onClose={() => setIsMultiExportModalOpen(false)}
                assessments={assessments}
            />
        </div >
    );
}
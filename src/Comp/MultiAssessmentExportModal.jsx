import React, { useState, useMemo } from 'react';
import { Search, X, Download, Loader2, CheckSquare, Square, Building2, Sparkles, Filter, CheckCircle2 } from 'lucide-react';
import { toast } from 'react-toastify';
import { downloadMultiAssessmentExcelApi } from '../API/student';
import { OtpVerificationModal } from './OtpVerificationModal';

// Workshop keywords detector
const WORKSHOP_KEYWORDS = [
  /college/i, /polytechnic/i, /institute/i, /university/i, /workshop/i,
  /campus/i, /fgiet/i, /mviet/i, /rec/i, /diet/i, /dit/i, /biet/i,
  /iet/i, /sit/i, /kiet/i, /aktu/i, /bteup/i, /engineering/i, /degree/i
];

export const isCollegeWorkshop = (asmt) => {
  const remark = String(asmt?.remark || '');
  const name = String(asmt?.assessmentName || asmt?.name || '');
  const code = String(asmt?.assessmentCode || asmt?.assesmentCode || asmt?.code || '');
  const text = `${remark} ${name} ${code}`;
  return WORKSHOP_KEYWORDS.some(rx => rx.test(text));
};

export function MultiAssessmentExportModal({ isOpen, onClose, assessments = [] }) {
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState('workshops'); // 'all' | 'workshops' | 'selected'
  const [selectedCodes, setSelectedCodes] = useState(new Set());
  const [isExporting, setIsExporting] = useState(false);
  const [isOtpModalOpen, setIsOtpModalOpen] = useState(false);

  // Normalize and enrich assessments with robust field access
  const enrichedAssessments = useMemo(() => {
    return (assessments || [])
      .map(a => {
        const code = String(a?.assessmentCode || a?.assesmentCode || a?.code || '').trim();
        const name = String(a?.assessmentName || a?.name || a?.remark || 'Untitled Assessment').trim();
        const remark = String(a?.remark || '').trim();
        const isWorkshop = isCollegeWorkshop(a);

        return {
          ...a,
          code,
          name,
          remark,
          isWorkshop
        };
      })
      .filter(a => a.code && a.code !== 'null' && a.code !== 'undefined');
  }, [assessments]);

  // Workshop-only count
  const workshopCount = useMemo(() => {
    return enrichedAssessments.filter(a => a.isWorkshop).length;
  }, [enrichedAssessments]);

  // Filtered assessments based on search and tab
  const filteredAssessments = useMemo(() => {
    const q = search.trim().toLowerCase();

    return enrichedAssessments.filter(asmt => {
      // Tab filter
      if (filterType === 'workshops' && !asmt.isWorkshop) return false;
      if (filterType === 'selected' && (!asmt.code || !selectedCodes.has(asmt.code))) return false;

      // Text search
      if (!q) return true;
      const code = asmt.code.toLowerCase();
      const name = asmt.name.toLowerCase();
      const remark = asmt.remark.toLowerCase();

      return code.includes(q) || name.includes(q) || remark.includes(q);
    });
  }, [enrichedAssessments, search, filterType, selectedCodes]);

  if (!isOpen) return null;

  // Toggle single item
  const toggleSelect = (code) => {
    if (!code || code === 'null' || code === 'undefined') {
      toast.warning('This assessment does not have a valid Assessment Code');
      return;
    }
    setSelectedCodes(prev => {
      const next = new Set(prev);
      if (next.has(code)) {
        next.delete(code);
      } else {
        next.add(code);
      }
      return next;
    });
  };

  // Select all College Workshops
  const selectAllWorkshops = () => {
    const workshopCodes = enrichedAssessments
      .filter(a => a.isWorkshop && a.code)
      .map(a => a.code);
    setSelectedCodes(new Set(workshopCodes));
    setFilterType('workshops');
    toast.success(`Selected all ${workshopCodes.length} College Workshops!`);
  };

  // Select all currently visible/filtered
  const selectAllFiltered = () => {
    setSelectedCodes(prev => {
      const next = new Set(prev);
      filteredAssessments.forEach(a => {
        if (a.code) next.add(a.code);
      });
      return next;
    });
    toast.info(`Selected all ${filteredAssessments.length} filtered assessments`);
  };

  // Deselect all
  const clearSelection = () => {
    setSelectedCodes(new Set());
  };

  // Step 1: Open OTP Modal before download
  const handleDownloadClick = () => {
    const cleanCodes = Array.from(selectedCodes).filter(c => c && c !== 'null' && c !== 'undefined');
    if (cleanCodes.length === 0) {
      toast.warning('Please select at least one assessment to export');
      return;
    }
    setIsOtpModalOpen(true);
  };

  // Step 2: Triggered after OTP is verified
  const handleOtpVerified = async () => {
    setIsOtpModalOpen(false);
    await performExport();
  };

  // Step 3: Perform actual download
  const performExport = async () => {
    const cleanCodes = Array.from(selectedCodes).filter(c => c && c !== 'null' && c !== 'undefined');
    if (cleanCodes.length === 0) {
      toast.warning('No valid assessment selected');
      return;
    }

    try {
      setIsExporting(true);
      const isAllWorkshops = cleanCodes.length === workshopCount &&
        enrichedAssessments.filter(a => a.isWorkshop).every(a => selectedCodes.has(a.code));

      toast.info(`Generating Excel for ${cleanCodes.length} assessments... Please wait.`);

      await downloadMultiAssessmentExcelApi({
        assessmentCodes: cleanCodes,
        allWorkshops: isAllWorkshops
      });

      toast.success('Excel workbook downloaded successfully!');
      onClose();
    } catch (err) {
      toast.error(err.message || 'Failed to download Excel workbook');
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <>
      <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
        <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden border border-gray-100">
          
          {/* Modal Header */}
          <div className="px-6 py-5 bg-gradient-to-r from-teal-700 via-teal-600 to-emerald-600 text-white flex items-center justify-between">
            <div>
              <div className="flex items-center gap-2">
                <Building2 className="h-6 w-6 text-teal-200" />
                <h2 className="text-xl font-bold tracking-tight">Multiple Assessment Excel Export</h2>
              </div>
              <p className="text-xs text-teal-100 mt-1 font-medium">
                Export assessment-wise sheets in a single Excel file with Master Summary & Consolidated Students. (Requires OTP)
              </p>
            </div>
            <button
              onClick={onClose}
              className="p-2 hover:bg-white/20 rounded-full transition-colors text-white"
              title="Close"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Action Bar & Quick Buttons */}
          <div className="p-4 bg-slate-50 border-b border-gray-200 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={selectAllWorkshops}
                  className="flex items-center gap-1.5 px-3.5 py-2 bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold rounded-lg shadow-sm transition-all active:scale-95"
                >
                  <Sparkles className="h-4 w-4" />
                  ⚡ Select All College Workshops ({workshopCount})
                </button>
                <button
                  type="button"
                  onClick={selectAllFiltered}
                  className="flex items-center gap-1.5 px-3 py-2 bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold rounded-lg shadow-sm transition-all active:scale-95"
                >
                  <CheckSquare className="h-3.5 w-3.5" />
                  Select Filtered ({filteredAssessments.length})
                </button>
                {selectedCodes.size > 0 && (
                  <button
                    type="button"
                    onClick={clearSelection}
                    className="px-3 py-2 bg-gray-200 hover:bg-gray-300 text-gray-700 text-xs font-semibold rounded-lg transition-all"
                  >
                    Clear Selection
                  </button>
                )}
              </div>

              <div className="text-xs font-bold text-gray-600 bg-white px-3 py-1.5 rounded-lg border border-gray-200 shadow-xs flex items-center gap-1.5">
                <span>Selected:</span>
                <span className="text-teal-700 font-extrabold text-sm">{selectedCodes.size}</span>
                <span className="text-gray-400">/ {enrichedAssessments.length}</span>
              </div>
            </div>

            {/* Search Box & Filter Tabs */}
            <div className="flex flex-col sm:flex-row gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search by College name, Assessment Code (DCT...), or Assessment Title..."
                  className="w-full pl-10 pr-4 py-2 text-xs sm:text-sm bg-white border border-gray-300 rounded-xl focus:ring-2 focus:ring-teal-500 focus:border-teal-500 outline-none shadow-sm placeholder:text-gray-400"
                />
                {search && (
                  <button
                    onClick={() => setSearch('')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 text-xs"
                  >
                    ✕
                  </button>
                )}
              </div>

              <div className="flex gap-1 bg-gray-200/80 p-1 rounded-xl">
                <button
                  type="button"
                  onClick={() => setFilterType('workshops')}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                    filterType === 'workshops'
                      ? 'bg-white text-teal-800 shadow-sm'
                      : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  Workshops ({workshopCount})
                </button>
                <button
                  type="button"
                  onClick={() => setFilterType('all')}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                    filterType === 'all'
                      ? 'bg-white text-teal-800 shadow-sm'
                      : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  All ({enrichedAssessments.length})
                </button>
                <button
                  type="button"
                  onClick={() => setFilterType('selected')}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                    filterType === 'selected'
                      ? 'bg-white text-teal-800 shadow-sm'
                      : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  Selected ({selectedCodes.size})
                </button>
              </div>
            </div>
          </div>

          {/* Scrollable Assessment List */}
          <div className="flex-1 overflow-y-auto p-4 space-y-2 bg-gray-50/50">
            {filteredAssessments.length === 0 ? (
              <div className="text-center py-16 text-gray-400">
                <Filter className="h-10 w-10 mx-auto mb-2 opacity-50" />
                <p className="font-semibold text-sm">No assessments found matching your search</p>
                <p className="text-xs text-gray-400 mt-1">Try clearing search terms or switching tabs</p>
              </div>
            ) : (
              filteredAssessments.map((asmt) => {
                const isSelected = !!asmt.code && selectedCodes.has(asmt.code);
                return (
                  <div
                    key={asmt._id || asmt.code}
                    onClick={() => toggleSelect(asmt.code)}
                    className={`flex items-center gap-3 p-3 rounded-xl border transition-all cursor-pointer select-none ${
                      isSelected
                        ? 'bg-teal-50/80 border-teal-300 shadow-xs'
                        : 'bg-white border-gray-200 hover:border-teal-200 hover:bg-slate-50'
                    }`}
                  >
                    <div className="text-teal-600">
                      {isSelected ? (
                        <CheckCircle2 className="h-5 w-5 text-teal-600 fill-teal-100" />
                      ) : (
                        <Square className="h-5 w-5 text-gray-300" />
                      )}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono font-bold text-xs bg-slate-800 text-white px-2 py-0.5 rounded-md">
                          {asmt.code}
                        </span>
                        <h4 className="font-bold text-gray-900 text-sm truncate">
                          {asmt.name}
                        </h4>
                        {asmt.isWorkshop && (
                          <span className="text-[10px] font-semibold bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full border border-amber-200">
                            College Workshop
                          </span>
                        )}
                        {asmt.status ? (
                          <span className="text-[10px] font-medium bg-emerald-50 text-emerald-700 px-1.5 py-0.5 rounded">
                            Active
                          </span>
                        ) : (
                          <span className="text-[10px] font-medium bg-gray-100 text-gray-500 px-1.5 py-0.5 rounded">
                            Inactive
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-3 mt-1 text-xs text-gray-500 font-medium">
                        {asmt.remark && (
                          <span className="flex items-center gap-1 text-teal-800 font-semibold truncate max-w-md">
                            <Building2 className="h-3.5 w-3.5 text-teal-600 shrink-0" />
                            {asmt.remark}
                          </span>
                        )}
                        {asmt.createdAt && (
                          <span className="text-gray-400 text-[11px]">
                            {new Date(asmt.createdAt).toLocaleDateString('en-IN', {
                              day: '2-digit',
                              month: 'short',
                              year: 'numeric'
                            })}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Modal Footer */}
          <div className="px-6 py-4 bg-white border-t border-gray-200 flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="text-xs text-gray-500">
              {selectedCodes.size > 0 ? (
                <span>
                  Ready to export <strong className="text-teal-700 font-bold">{selectedCodes.size}</strong> assessment(s) with dedicated sheets.
                </span>
              ) : (
                <span>Select assessments to generate multi-sheet Excel.</span>
              )}
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              <button
                type="button"
                onClick={onClose}
                disabled={isExporting}
                className="flex-1 sm:flex-none px-4 py-2.5 border border-gray-300 text-gray-700 text-xs sm:text-sm font-semibold rounded-xl hover:bg-gray-100 transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDownloadClick}
                disabled={isExporting || selectedCodes.size === 0}
                className={`flex-1 sm:flex-none flex items-center justify-center gap-2 px-6 py-2.5 bg-teal-600 hover:bg-teal-700 text-white text-xs sm:text-sm font-bold rounded-xl shadow-lg shadow-teal-600/20 transition-all active:scale-95 ${
                  (isExporting || selectedCodes.size === 0) ? 'opacity-60 cursor-not-allowed' : ''
                }`}
              >
                {isExporting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Generating Excel Workbook...
                  </>
                ) : (
                  <>
                    <Download className="h-4 w-4" />
                    Verify OTP & Download ({selectedCodes.size})
                  </>
                )}
              </button>
            </div>
          </div>

        </div>
      </div>

      {/* OTP Verification Modal */}
      <OtpVerificationModal
        isOpen={isOtpModalOpen}
        onClose={() => setIsOtpModalOpen(false)}
        onVerified={handleOtpVerified}
      />
    </>
  );
}

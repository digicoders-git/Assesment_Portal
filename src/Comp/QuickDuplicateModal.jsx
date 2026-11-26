import React, { useState, useEffect } from 'react';
import { X, Copy, RefreshCw, Calendar, Clock, Loader2, Sparkles, AlertCircle } from 'lucide-react';
import { toast } from 'react-toastify';
import { duplicateAssessmentApi } from '../API/assesment';

export default function QuickDuplicateModal({ isOpen, onClose, sourceAssessment, onSuccess }) {
  const [formData, setFormData] = useState({
    name: '',
    code: '',
    assessmentType: 'College Workshop',
    startTime: '',
    endTime: '',
    remark: ''
  });
  const [submitting, setSubmitting] = useState(false);

  // Helper to generate a new unique assessment code
  const generateNewCode = () => {
    const now = new Date();
    const day = now.getDate().toString().padStart(2, '0');
    const minutes = now.getMinutes().toString().padStart(2, '0');
    const seconds = now.getSeconds().toString().padStart(2, '0');
    return `DCT${day}${minutes.charAt(1)}${seconds.charAt(1)}`;
  };

  // Helper to get default start & end times
  const getDefaultTimes = () => {
    const now = new Date();
    const start = new Date(now.getTime() - 3 * 60 * 60 * 1000); // 3 hrs prior
    const end = new Date(now.getTime() + 6 * 60 * 60 * 1000); // 6 hrs later

    const format = (d) => {
      const year = d.getFullYear();
      const month = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      const hours = String(d.getHours()).padStart(2, '0');
      const minutes = String(d.getMinutes()).padStart(2, '0');
      return `${year}-${month}-${day}T${hours}:${minutes}`;
    };

    return {
      startTime: format(start),
      endTime: format(end)
    };
  };

  useEffect(() => {
    if (sourceAssessment && isOpen) {
      const times = getDefaultTimes();
      setFormData({
        name: sourceAssessment.assessmentName || '',
        code: generateNewCode(),
        assessmentType: sourceAssessment.assessmentType || 'College Workshop',
        startTime: times.startTime,
        endTime: times.endTime,
        remark: sourceAssessment.remark || ''
      });
    }
  }, [sourceAssessment, isOpen]);

  if (!isOpen || !sourceAssessment) return null;

  const handleRegenerateCode = () => {
    setFormData(prev => ({ ...prev, code: generateNewCode() }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.name.trim()) {
      toast.error("Assessment Name is required!");
      return;
    }
    if (!formData.code.trim()) {
      toast.error("Assessment Code is required!");
      return;
    }
    if (!formData.startTime) {
      toast.error("Start Date-Time is required!");
      return;
    }
    if (!formData.endTime) {
      toast.error("End Date-Time is required!");
      return;
    }
    if (new Date(formData.endTime) <= new Date(formData.startTime)) {
      toast.error("End Date-Time must be after Start Date-Time!");
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        assessmentName: formData.name.trim(),
        assessmentCode: formData.code.trim().toUpperCase(),
        assessmentType: formData.assessmentType,
        startDateTime: new Date(formData.startTime).toISOString(),
        endDateTime: new Date(formData.endTime).toISOString(),
        remark: formData.remark.trim()
      };

      const response = await duplicateAssessmentApi(sourceAssessment._id, payload);

      if (response.success) {
        toast.success(response.message || "Assessment duplicated successfully with all questions!");
        if (onSuccess) onSuccess();
        onClose();
      } else {
        toast.error(response.message || "Failed to duplicate assessment");
      }
    } catch (error) {
      toast.error(error.response?.data?.message || error.message || "Failed to duplicate assessment");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-xl shadow-2xl max-w-lg w-full overflow-hidden border border-[#E6FFFA] animate-in fade-in zoom-in-95 duration-200">
        
        {/* Header */}
        <div className="bg-gradient-to-r from-[#319795] to-[#2C7A7B] text-white px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="p-1.5 bg-white/10 rounded-lg">
              <Copy className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-bold text-base">Quick Duplicate Assessment</h3>
              <p className="text-xs text-white/80">Clone assessment with questions & adjust schedule</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-white/80 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Source Assessment Info Box */}
        <div className="px-6 pt-4 pb-2">
          <div className="bg-teal-50 border border-teal-200 rounded-lg p-3 text-xs text-teal-900">
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="font-semibold text-teal-950">Source:</span>{" "}
                <span className="font-medium">{sourceAssessment.assessmentName}</span>{" "}
                <span className="bg-teal-200/70 text-teal-800 px-1.5 py-0.5 rounded font-mono font-bold">
                  {sourceAssessment.assessmentCode}
                </span>
              </div>
              <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                sourceAssessment.assessmentType === 'Training Class'
                  ? 'bg-purple-100 text-purple-700 border border-purple-200'
                  : 'bg-amber-100 text-amber-800 border border-amber-200'
              }`}>
                {sourceAssessment.assessmentType || 'College Workshop'}
              </span>
            </div>
            <div className="flex items-center gap-1.5 mt-2 text-[11px] text-teal-700">
              <Sparkles className="h-3.5 w-3.5 text-teal-600 flex-shrink-0" />
              <span>All assigned questions & groups will be automatically cloned to the new test.</span>
            </div>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="px-6 py-3 space-y-4">
          
          {/* Assessment Name */}
          <div>
            <label className="block text-xs font-semibold text-[#2D3748] mb-1">
              Assessment Name*
            </label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="e.g. Generative AI Workshop"
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#319795] focus:ring-1 focus:ring-[#319795]"
              required
            />
          </div>

          {/* Assessment Code */}
          <div>
            <label className="block text-xs font-semibold text-[#2D3748] mb-1">
              New Assessment Code*
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={formData.code}
                onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                placeholder="e.g. DCT2890"
                className="flex-1 font-mono uppercase font-bold border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#319795] focus:ring-1 focus:ring-[#319795]"
                required
              />
              <button
                type="button"
                onClick={handleRegenerateCode}
                className="px-3 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors border border-gray-200"
                title="Generate new unique code"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Regenerate
              </button>
            </div>
          </div>

          {/* Assessment Type */}
          <div>
            <label className="block text-xs font-semibold text-[#2D3748] mb-1.5">
              Assessment Type*
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className={`flex items-center gap-2 p-2.5 rounded-lg border cursor-pointer transition-all ${
                formData.assessmentType === 'College Workshop'
                  ? 'border-[#319795] bg-[#E6FFFA] text-[#234E52] font-semibold ring-1 ring-[#319795]'
                  : 'border-gray-200 bg-white text-gray-700 hover:bg-gray-50'
              }`}>
                <input
                  type="radio"
                  name="duplicateAssessmentType"
                  value="College Workshop"
                  checked={formData.assessmentType === 'College Workshop'}
                  onChange={(e) => setFormData({ ...formData, assessmentType: e.target.value })}
                  className="text-[#319795] focus:ring-[#319795]"
                />
                <span className="text-xs">🏫 College Workshop</span>
              </label>

              <label className={`flex items-center gap-2 p-2.5 rounded-lg border cursor-pointer transition-all ${
                formData.assessmentType === 'Training Class'
                  ? 'border-[#319795] bg-[#E6FFFA] text-[#234E52] font-semibold ring-1 ring-[#319795]'
                  : 'border-gray-200 bg-white text-gray-700 hover:bg-gray-50'
              }`}>
                <input
                  type="radio"
                  name="duplicateAssessmentType"
                  value="Training Class"
                  checked={formData.assessmentType === 'Training Class'}
                  onChange={(e) => setFormData({ ...formData, assessmentType: e.target.value })}
                  className="text-[#319795] focus:ring-[#319795]"
                />
                <span className="text-xs">🎓 Training Class</span>
              </label>
            </div>
          </div>

          {/* Date & Time Range */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#2D3748] mb-1">
                Start Date-Time*
              </label>
              <input
                type="datetime-local"
                value={formData.startTime}
                onChange={(e) => setFormData({ ...formData, startTime: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-2.5 py-1.5 text-xs focus:outline-none focus:border-[#319795]"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#2D3748] mb-1">
                End Date-Time*
              </label>
              <input
                type="datetime-local"
                value={formData.endTime}
                onChange={(e) => setFormData({ ...formData, endTime: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-2.5 py-1.5 text-xs focus:outline-none focus:border-[#319795]"
                required
              />
            </div>
          </div>

          {/* Remark */}
          <div>
            <label className="block text-xs font-semibold text-[#2D3748] mb-1">
              Remark / College Info
            </label>
            <input
              type="text"
              value={formData.remark}
              onChange={(e) => setFormData({ ...formData, remark: e.target.value })}
              placeholder="e.g. FGIET Raebareli or Batch A Quiz"
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#319795]"
            />
          </div>

          {/* Action Buttons */}
          <div className="flex justify-end items-center gap-3 pt-3 border-t border-gray-100">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="px-4 py-2 border border-gray-300 rounded-lg text-xs font-medium text-gray-700 hover:bg-gray-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 bg-[#319795] hover:bg-[#2C7A7B] text-white rounded-lg text-xs font-semibold flex items-center gap-2 shadow-sm transition-all disabled:opacity-50"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Duplicating...</span>
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" />
                  <span>Duplicate & Activate</span>
                </>
              )}
            </button>
          </div>
        </form>

      </div>
    </div>
  );
}

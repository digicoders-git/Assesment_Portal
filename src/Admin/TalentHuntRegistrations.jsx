import React, { useState, useEffect } from "react";
import {
  Search,
  Download,
  Loader2,
  Trash2,
  MessageCircle,
  Copy,
  ExternalLink,
  Save,
  Users,
  Sparkles,
  RotateCcw,
} from "lucide-react";
import { toast } from "react-toastify";
import Swal from "sweetalert2";
import * as XLSX from "xlsx";
import Pagination from "../Comp/Admincomp/Pagination";
import {
  getTalentHuntRegistrationsApi,
  updateTalentHuntConfigApi,
  deleteTalentHuntRegistrationApi,
} from "../API/talentHunt";

export default function TalentHuntRegistrations() {
  const [registrations, setRegistrations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [pagination, setPagination] = useState({ total: 0, totalPages: 1 });

  const [whatsappLink, setWhatsappLink] = useState("");
  const [savingConfig, setSavingConfig] = useState(false);
  const [exporting, setExporting] = useState(false);

  const publicUrl = `${window.location.origin}/talent-hunt-2026`;

  useEffect(() => {
    fetchData();
  }, [currentPage, itemsPerPage, search]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const res = await getTalentHuntRegistrationsApi({
        page: currentPage,
        limit: itemsPerPage,
        search,
      });
      if (res.success) {
        setRegistrations(res.registrations || []);
        setPagination(res.pagination || { total: 0, totalPages: 1 });
        if (res.config?.whatsappGroupLink !== undefined) {
          setWhatsappLink(res.config.whatsappGroupLink);
        }
      }
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to load registrations");
    } finally {
      setLoading(false);
    }
  };

  const handleSaveWhatsappLink = async (e) => {
    e.preventDefault();
    if (!whatsappLink.trim()) {
      toast.error("Please enter a valid WhatsApp Group link");
      return;
    }
    setSavingConfig(true);
    try {
      const res = await updateTalentHuntConfigApi({
        whatsappGroupLink: whatsappLink.trim(),
      });
      if (res.success) {
        toast.success("WhatsApp Group Link updated!");
      }
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to update link");
    } finally {
      setSavingConfig(false);
    }
  };

  const handleCopyPublicUrl = () => {
    navigator.clipboard.writeText(publicUrl);
    toast.success("Landing Page URL copied!");
  };

  const handleExportExcel = async () => {
    setExporting(true);
    try {
      const res = await getTalentHuntRegistrationsApi({
        page: 1,
        limit: 50000,
        search,
      });
      const list = res.registrations || [];
      if (list.length === 0) {
        toast.info("No registrations to export");
        return;
      }
      const rows = list.map((item, idx) => ({
        "Sr No.": idx + 1,
        "Student Name": item.name,
        "Mobile Number": item.mobile,
        "College Name": item.college,
        "Branch": item.branch,
        "Year": item.year,
        "Event": item.event,
        "Registered At": item.createdAt
          ? new Date(item.createdAt).toLocaleString("en-IN")
          : "",
      }));

      const wb = XLSX.utils.book_new();
      const ws = XLSX.utils.json_to_sheet(rows);
      ws["!cols"] = [
        { wch: 8 },
        { wch: 24 },
        { wch: 15 },
        { wch: 38 },
        { wch: 20 },
        { wch: 12 },
        { wch: 26 },
        { wch: 22 },
      ];
      XLSX.utils.book_append_sheet(wb, ws, "Talent Hunt Dec 2026");
      XLSX.writeFile(wb, "Talent_Hunt_December_2026_Registrations.xlsx");
      toast.success(`Exported ${rows.length} registrations!`);
    } catch (error) {
      toast.error("Failed to export registrations");
    } finally {
      setExporting(false);
    }
  };

  const handleDelete = async (item) => {
    const result = await Swal.fire({
      title: "Delete Registration?",
      text: `Remove ${item.name} (${item.mobile}) from Talent Hunt list?`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#d33",
      cancelButtonColor: "#319795",
      confirmButtonText: "Yes, delete",
    });
    if (!result.isConfirmed) return;

    try {
      const res = await deleteTalentHuntRegistrationApi(item._id);
      if (res.success) {
        toast.success("Registration deleted");
        fetchData();
      }
    } catch (error) {
      toast.error("Failed to delete registration");
    }
  };

  return (
    <div className="p-6 space-y-6">
      {/* Breadcrumb & Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-sm">
            <span className="text-[#319795] font-semibold">Talent Hunt</span>
            <span className="text-gray-400">/</span>
            <span className="text-gray-700">December 2026 Registrations</span>
          </div>
          <h1 className="text-xl font-bold text-gray-800 mt-1 flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-[#319795]" />
            Talent Hunt December 2026
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={handleCopyPublicUrl}
            className="inline-flex items-center gap-1.5 bg-white border border-teal-200 hover:bg-teal-50 text-[#319795] px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer"
          >
            <Copy className="h-4 w-4" />
            <span>Copy Public Link</span>
          </button>
          <a
            href="/talent-hunt-2026"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 bg-white border border-gray-200 hover:bg-gray-50 text-gray-700 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors"
          >
            <ExternalLink className="h-4 w-4" />
            <span>Open Landing Page</span>
          </a>
          <button
            onClick={handleExportExcel}
            disabled={exporting}
            className="inline-flex items-center gap-1.5 bg-[#319795] hover:bg-[#287f7d] text-white px-4 py-2 rounded-lg text-xs font-semibold shadow-sm transition-colors cursor-pointer disabled:opacity-60"
          >
            {exporting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Download className="h-4 w-4" />
            )}
            <span>Export Excel</span>
          </button>
        </div>
      </div>

      {/* Top Settings + Total Card */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-3 bg-white p-4 rounded-xl border border-[#E6FFFA] shadow-xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">
              Total Registrations
            </p>
            <h3 className="text-2xl font-extrabold text-[#2D3748] mt-1">
              {pagination.total || 0}
            </h3>
            <p className="text-[11px] text-teal-700 font-medium mt-0.5">
              Talent Hunt Dec 2026
            </p>
          </div>
          <div className="p-3 bg-teal-50 text-[#319795] rounded-xl">
            <Users className="h-6 w-6" />
          </div>
        </div>

        <form
          onSubmit={handleSaveWhatsappLink}
          className="lg:col-span-9 bg-white p-4 rounded-xl border border-[#E6FFFA] shadow-xs flex flex-col sm:flex-row sm:items-end gap-3"
        >
          <div className="flex-1">
            <label className="block text-xs font-bold text-gray-600 mb-1.5 flex items-center gap-1.5">
              <MessageCircle className="h-3.5 w-3.5 text-[#25D366]" />
              <span>WhatsApp Group Invite Link (Auto-redirect after Submit)</span>
            </label>
            <input
              type="url"
              value={whatsappLink}
              onChange={(e) => setWhatsappLink(e.target.value)}
              placeholder="https://chat.whatsapp.com/..."
              className="w-full px-3.5 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#319795]/25 focus:border-[#319795]"
            />
          </div>
          <button
            type="submit"
            disabled={savingConfig}
            className="inline-flex items-center justify-center gap-1.5 bg-[#319795] hover:bg-[#287f7d] text-white px-4 py-2 rounded-lg text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
          >
            {savingConfig ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            <span>Save Link</span>
          </button>
        </form>
      </div>

      {/* Search Bar */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[220px] max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                setCurrentPage(1);
                setSearch(searchInput);
              }
            }}
            placeholder="Search by student name, mobile, or college..."
            className="w-full pl-9 pr-4 py-2 bg-white border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#319795]/20 focus:border-[#319795]"
          />
        </div>
        <button
          onClick={() => {
            setCurrentPage(1);
            setSearch(searchInput);
          }}
          className="bg-[#319795] hover:bg-[#287f7d] text-white px-4 py-2 rounded-lg text-sm font-medium cursor-pointer"
        >
          Search
        </button>
        {search && (
          <button
            onClick={() => {
              setSearchInput("");
              setSearch("");
              setCurrentPage(1);
            }}
            className="inline-flex items-center gap-1 bg-white border border-gray-200 hover:bg-gray-50 text-gray-600 px-3 py-2 rounded-lg text-sm cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Reset</span>
          </button>
        )}
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-[#E6FFFA] overflow-hidden">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20">
            <Loader2 className="h-10 w-10 animate-spin text-[#319795] mb-3" />
            <p className="text-gray-500 text-sm font-medium">Loading registrations...</p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left whitespace-nowrap">
                <thead className="bg-[#E6FFFA] text-[#2D3748] font-semibold border-b border-[#319795]">
                  <tr>
                    <th className="px-5 py-3.5">Sr No.</th>
                    <th className="px-5 py-3.5">Student Name</th>
                    <th className="px-5 py-3.5">Mobile Number</th>
                    <th className="px-5 py-3.5">College Name</th>
                    <th className="px-5 py-3.5">Branch</th>
                    <th className="px-5 py-3.5">Year</th>
                    <th className="px-5 py-3.5">Registered On</th>
                    <th className="px-5 py-3.5 text-center">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {registrations.length === 0 ? (
                    <tr>
                      <td colSpan="8" className="px-6 py-16 text-center text-gray-400">
                        No registrations found yet.
                      </td>
                    </tr>
                  ) : (
                    registrations.map((item, idx) => (
                      <tr key={item._id} className="hover:bg-gray-50 transition-colors">
                        <td className="px-5 py-3.5 text-gray-500">
                          {(currentPage - 1) * itemsPerPage + idx + 1}
                        </td>
                        <td className="px-5 py-3.5 font-semibold text-gray-800">
                          {item.name}
                        </td>
                        <td className="px-5 py-3.5 font-mono text-gray-700">
                          {item.mobile}
                        </td>
                        <td className="px-5 py-3.5 text-gray-700 max-w-xs truncate" title={item.college}>
                          {item.college}
                        </td>
                        <td className="px-5 py-3.5">
                          <span className="bg-blue-50 text-blue-700 border border-blue-100 px-2.5 py-0.5 rounded-full text-xs font-medium">
                            {item.branch}
                          </span>
                        </td>
                        <td className="px-5 py-3.5">
                          <span className="bg-purple-50 text-purple-700 border border-purple-100 px-2.5 py-0.5 rounded-full text-xs font-medium">
                            {item.year}
                          </span>
                        </td>
                        <td className="px-5 py-3.5 text-xs text-gray-500">
                          {item.createdAt
                            ? new Date(item.createdAt).toLocaleString("en-IN")
                            : "—"}
                        </td>
                        <td className="px-5 py-3.5 text-center">
                          <button
                            onClick={() => handleDelete(item)}
                            className="text-red-500 hover:bg-red-50 p-1.5 rounded-lg border border-red-200 transition-colors cursor-pointer"
                            title="Delete"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <Pagination
              currentPage={currentPage}
              totalPages={pagination.totalPages || 1}
              totalEntries={pagination.total || 0}
              itemsPerPage={itemsPerPage}
              onPageChange={(p) => setCurrentPage(p)}
              onItemsPerPageChange={(size) => setItemsPerPage(size)}
            />
          </>
        )}
      </div>
    </div>
  );
}

import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react';

export default function Pagination({
    currentPage = 1,
    totalPages = 1,
    totalEntries = 0,
    itemsPerPage = 10,
    onPageChange,
    onItemsPerPageChange,
    pageSizeOptions = [10, 25, 50, 100],
    showPageSize = true,
    showJumpTo = true,
}) {
    const [jumpInput, setJumpInput] = useState('');

    if (totalEntries === 0 || totalPages <= 0) {
        return null;
    }

    const startEntry = (currentPage - 1) * itemsPerPage + 1;
    const endEntry = Math.min(currentPage * itemsPerPage, totalEntries);

    // Compute smart visible page numbers with ellipsis
    const getPageNumbers = () => {
        if (totalPages <= 7) {
            return Array.from({ length: totalPages }, (_, i) => i + 1);
        }

        const pages = [];
        if (currentPage <= 4) {
            // Near start: 1, 2, 3, 4, 5, ..., totalPages
            for (let i = 1; i <= 5; i++) pages.push(i);
            pages.push('...');
            pages.push(totalPages);
        } else if (currentPage >= totalPages - 3) {
            // Near end: 1, ..., totalPages-4, totalPages-3, totalPages-2, totalPages-1, totalPages
            pages.push(1);
            pages.push('...');
            for (let i = totalPages - 4; i <= totalPages; i++) pages.push(i);
        } else {
            // Middle: 1, ..., currentPage-1, currentPage, currentPage+1, ..., totalPages
            pages.push(1);
            pages.push('...');
            pages.push(currentPage - 1);
            pages.push(currentPage);
            pages.push(currentPage + 1);
            pages.push('...');
            pages.push(totalPages);
        }
        return pages;
    };

    const handleJumpSubmit = (e) => {
        e.preventDefault();
        const pageNum = parseInt(jumpInput, 10);
        if (!isNaN(pageNum) && pageNum >= 1 && pageNum <= totalPages) {
            onPageChange(pageNum);
            setJumpInput('');
        }
    };

    return (
        <div className="px-6 py-4 border-t border-gray-100 flex flex-col lg:flex-row justify-between items-center gap-4 bg-white text-sm text-gray-600">
            {/* Left side: Entries Info & Rows per page */}
            <div className="flex flex-wrap items-center gap-4 text-xs sm:text-sm">
                <span>
                    Showing <strong className="text-gray-800 font-semibold">{startEntry}</strong> to{' '}
                    <strong className="text-gray-800 font-semibold">{endEntry}</strong> of{' '}
                    <strong className="text-gray-800 font-semibold">{totalEntries}</strong> entries
                </span>

                {showPageSize && onItemsPerPageChange && (
                    <div className="flex items-center gap-1.5 pl-2 sm:border-l border-gray-200">
                        <span className="text-gray-500 text-xs">Per page:</span>
                        <select
                            value={itemsPerPage}
                            onChange={(e) => {
                                onItemsPerPageChange(Number(e.target.value));
                                onPageChange(1);
                            }}
                            className="bg-gray-50 border border-gray-200 text-gray-700 text-xs font-medium rounded-md px-2 py-1 focus:outline-none focus:ring-1 focus:ring-[#319795]"
                        >
                            {pageSizeOptions.map((opt) => (
                                <option key={opt} value={opt}>
                                    {opt}
                                </option>
                            ))}
                        </select>
                    </div>
                )}
            </div>

            {/* Right side: Page Numbers & Navigation Controls */}
            <div className="flex flex-wrap items-center gap-1.5">
                {/* First Page */}
                <button
                    onClick={() => onPageChange(1)}
                    disabled={currentPage === 1}
                    className="p-1.5 rounded-lg border border-gray-200 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed text-gray-600 transition-colors cursor-pointer"
                    title="First Page"
                >
                    <ChevronsLeft className="h-4 w-4" />
                </button>

                {/* Previous Page */}
                <button
                    onClick={() => onPageChange(Math.max(currentPage - 1, 1))}
                    disabled={currentPage === 1}
                    className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-gray-200 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed text-gray-700 text-xs font-medium transition-colors cursor-pointer"
                >
                    <ChevronLeft className="h-4 w-4" />
                    <span className="hidden sm:inline">Prev</span>
                </button>

                {/* Page Numbers */}
                <div className="flex items-center gap-1">
                    {getPageNumbers().map((page, idx) => {
                        if (page === '...') {
                            return (
                                <span
                                    key={`ellipsis-${idx}`}
                                    className="px-2 py-1 text-gray-400 text-xs font-semibold select-none"
                                >
                                    …
                                </span>
                            );
                        }

                        const isActive = page === currentPage;
                        return (
                            <button
                                key={`page-${page}`}
                                onClick={() => onPageChange(page)}
                                className={`min-w-[32px] h-8 px-2 flex items-center justify-center rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                                    isActive
                                        ? 'bg-[#319795] text-white shadow-xs'
                                        : 'text-gray-700 border border-gray-200 hover:bg-teal-50 hover:text-[#319795] hover:border-teal-200'
                                }`}
                            >
                                {page}
                            </button>
                        );
                    })}
                </div>

                {/* Next Page */}
                <button
                    onClick={() => onPageChange(Math.min(currentPage + 1, totalPages))}
                    disabled={currentPage === totalPages}
                    className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-gray-200 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed text-gray-700 text-xs font-medium transition-colors cursor-pointer"
                >
                    <span className="hidden sm:inline">Next</span>
                    <ChevronRight className="h-4 w-4" />
                </button>

                {/* Last Page */}
                <button
                    onClick={() => onPageChange(totalPages)}
                    disabled={currentPage === totalPages}
                    className="p-1.5 rounded-lg border border-gray-200 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed text-gray-600 transition-colors cursor-pointer"
                    title="Last Page"
                >
                    <ChevronsRight className="h-4 w-4" />
                </button>

                {/* Jump To Page Input (for large lists > 7 pages) */}
                {showJumpTo && totalPages > 7 && (
                    <form onSubmit={handleJumpSubmit} className="hidden sm:flex items-center gap-1.5 ml-2 pl-2 border-l border-gray-200">
                        <span className="text-xs text-gray-500">Go to:</span>
                        <input
                            type="number"
                            min="1"
                            max={totalPages}
                            value={jumpInput}
                            onChange={(e) => setJumpInput(e.target.value)}
                            placeholder={currentPage}
                            className="w-12 h-7 px-1.5 text-center text-xs border border-gray-200 rounded-md focus:outline-none focus:ring-1 focus:ring-[#319795] bg-gray-50 text-gray-800"
                        />
                        <button
                            type="submit"
                            className="px-2 py-1 text-xs bg-gray-100 hover:bg-teal-50 hover:text-[#319795] text-gray-600 font-medium rounded-md border border-gray-200 transition-colors cursor-pointer"
                        >
                            Go
                        </button>
                    </form>
                )}
            </div>
        </div>
    );
}

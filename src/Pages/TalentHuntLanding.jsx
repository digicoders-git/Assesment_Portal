import React, { useState, useEffect, useRef } from "react";
import {
  Award,
  Sparkles,
  Users,
  Rocket,
  GraduationCap,
  Building2,
  BookOpen,
  Calendar,
  Phone,
  User,
  CheckCircle2,
  ArrowRight,
  MessageCircle,
  Loader2,
  Target,
  Trophy,
  Briefcase,
  ShieldCheck,
  ChevronDown,
  Clock,
  Gift,
  Percent,
  PlayCircle,
  Star,
  Volume2,
  VolumeX,
} from "lucide-react";
import { toast } from "react-toastify";
import { getPublicTalentHuntDataApi, registerTalentHuntApi } from "../API/talentHunt";

const FALLBACK_YEARS = ["1st Year", "2nd Year", "3rd Year", "4th Year", "Passout"];
const EVENT_TARGET_DATE = new Date("2026-12-27T11:00:00+05:30").getTime();

function getTimeRemaining() {
  const diff = Math.max(0, EVENT_TARGET_DATE - Date.now());
  return {
    days: Math.floor(diff / (1000 * 60 * 60 * 24)),
    hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
    minutes: Math.floor((diff / (1000 * 60)) % 60),
    seconds: Math.floor((diff / 1000) % 60),
  };
}

export default function TalentHuntLanding() {
  const [colleges, setColleges] = useState([]);
  const [courses, setCourses] = useState([]);
  const [years, setYears] = useState(FALLBACK_YEARS);
  const [whatsappLink, setWhatsappLink] = useState(
    "https://chat.whatsapp.com/LazL5xP0N1t4NtzhzkBgA6?s=cl&p=a&iam=2"
  );
  const [loadingData, setLoadingData] = useState(true);
  const [timeLeft, setTimeLeft] = useState(getTimeRemaining);

  const [form, setForm] = useState({
    name: "",
    college: "",
    branch: "",
    otherBranch: "",
    year: "",
    mobile: "",
  });

  const [collegeSearch, setCollegeSearch] = useState("");
  const [showCollegeDropdown, setShowCollegeDropdown] = useState(false);
  const collegeRef = useRef(null);

  const [submitting, setSubmitting] = useState(false);
  const [submittedState, setSubmittedState] = useState(null);
  const [isMuted, setIsMuted] = useState(true);
  const videoRef = useRef(null);

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft(getTimeRemaining());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const loadData = async () => {
      try {
        const res = await getPublicTalentHuntDataApi();
        if (res.success) {
          setColleges(res.colleges || []);
          setCourses(res.courses || []);
          if (res.years?.length > 0) {
            setYears(res.years.map((y) => y.academicYear || y.name).filter(Boolean));
          }
          if (res.whatsappGroupLink) {
            setWhatsappLink(res.whatsappGroupLink);
          }
        }
      } catch (err) {
        console.error("Failed to fetch Talent Hunt data:", err);
      } finally {
        setLoadingData(false);
      }
    };
    loadData();
  }, []);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (collegeRef.current && !collegeRef.current.contains(e.target)) {
        setShowCollegeDropdown(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const filteredColleges = colleges.filter((c) =>
    (c.collegeName || "").toLowerCase().includes(collegeSearch.toLowerCase())
  );

  const handleSubmit = async (e) => {
    e.preventDefault();

    const finalCollege = (form.college || collegeSearch).trim();
    const finalBranch = form.branch === "__OTHER__" ? form.otherBranch.trim() : form.branch.trim();
    const cleanedMobile = form.mobile.replace(/\D/g, "");

    if (!form.name.trim() || form.name.trim().length < 2) {
      toast.error("Please enter your full name");
      return;
    }
    if (!finalCollege) {
      toast.error("Please select or enter your college name");
      return;
    }
    if (!finalBranch) {
      toast.error("Please select or enter your branch / course");
      return;
    }
    if (!form.year) {
      toast.error("Please select your academic year");
      return;
    }
    if (!/^[6-9]\d{9}$/.test(cleanedMobile)) {
      toast.error("Please enter a valid 10-digit mobile number");
      return;
    }

    setSubmitting(true);
    try {
      const res = await registerTalentHuntApi({
        name: form.name.trim(),
        college: finalCollege,
        branch: finalBranch,
        year: form.year,
        mobile: cleanedMobile,
      });

      if (res.success) {
        const targetGroupLink = res.whatsappGroupLink || whatsappLink;
        setSubmittedState({
          name: form.name.trim(),
          alreadyRegistered: res.alreadyRegistered,
          whatsappGroupLink: targetGroupLink,
        });

        toast.success(
          res.alreadyRegistered
            ? "Already registered! Opening WhatsApp Group..."
            : "Registration successful! Joining WhatsApp Group..."
        );

        if (targetGroupLink) {
          setTimeout(() => {
            window.location.href = targetGroupLink;
          }, 700);
        }
      } else {
        toast.error(res.message || "Registration failed. Please try again.");
      }
    } catch (error) {
      toast.error(error.response?.data?.message || "Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const scrollToForm = () => {
    const el = document.getElementById("registration-form-card");
    if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 flex flex-col">
      {/* Top Announcement Strip */}
      <div className="bg-gradient-to-r from-amber-500 via-orange-500 to-amber-500 text-white text-center py-1.5 px-3 text-xs sm:text-sm font-bold tracking-wide">
        🎉 DigiCoders Talent Hunt December 2026 — Win Up to 100% Scholarship & Free Internship! 100% Free Registration
      </div>

      {/* Top Navbar */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-teal-100 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img
              src="/digicoders-logo-circle.png"
              alt="DigiCoders Technologies"
              className="h-10 w-10 rounded-full object-contain border border-teal-200 bg-white p-0.5"
            />
            <img
              src="/talenthunt.png"
              alt="Talent Hunt 2026"
              className="h-10 w-10 rounded-full object-contain border border-amber-200 bg-white p-0.5"
            />
            <div>
              <div className="text-sm sm:text-base font-extrabold text-slate-900 leading-tight">
                DigiCoders Technologies
              </div>
              <div className="text-[11px] font-bold text-[#319795] tracking-wide uppercase">
                DigiCoders Talent Hunt • Dec 2026
              </div>
            </div>
          </div>

          <button
            onClick={scrollToForm}
            className="inline-flex items-center gap-1.5 bg-gradient-to-r from-[#319795] to-teal-700 hover:from-[#287f7d] hover:to-teal-800 text-white text-xs sm:text-sm font-bold px-4 py-2 rounded-full shadow-sm transition-all cursor-pointer"
          >
            <span>Register Free</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* Hero + Countdown + Registration Split Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#0a2328] via-[#0f3d3e] to-[#0f766e] text-white">
        <div className="absolute inset-0 opacity-20 pointer-events-none">
          <div className="absolute -top-24 -left-24 w-96 h-96 rounded-full bg-teal-300 blur-3xl"></div>
          <div className="absolute bottom-0 right-0 w-96 h-96 rounded-full bg-amber-300 blur-3xl"></div>
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-14 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          {/* Left Column: Branding, Date/Time, Countdown, Offers */}
          <div className="lg:col-span-7 space-y-5">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 bg-white/10 border border-white/20 backdrop-blur-sm px-3.5 py-1.5 rounded-full text-xs font-bold text-amber-200">
                <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                DigiCoders Talent Hunt Test • December 2026
              </span>
              <span className="inline-flex items-center gap-1.5 bg-emerald-500/20 border border-emerald-400/30 px-3 py-1.5 rounded-full text-xs font-bold text-emerald-200">
                <Calendar className="h-3.5 w-3.5" />
                27 Dec 2026 • 11:00 AM IST
              </span>
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight leading-tight">
              DigiCoders{" "}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-300 via-yellow-200 to-teal-200">
                Talent Hunt 2026
              </span>
            </h1>

            <p className="text-teal-50/90 text-sm sm:text-base lg:text-lg leading-relaxed max-w-2xl">
              Show your talent in <strong className="text-white">DigiCoders Talent Hunt Test</strong>{" "}
              and win <strong className="text-amber-300">Up to 100% Scholarship</strong>,{" "}
              <strong className="text-emerald-300">Free Internship</strong>, Heavy Fee Discounts,
              Cash Prizes & Official Merit Certificates!
            </p>

            {/* Live Countdown Timer */}
            <div className="bg-black/25 backdrop-blur-md border border-white/15 rounded-2xl p-4 max-w-lg">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-300 mb-3">
                <Clock className="h-4 w-4" />
                <span>Registration & Test Countdown</span>
              </div>
              <div className="grid grid-cols-4 gap-2.5 text-center">
                {[
                  { label: "Days", value: timeLeft.days },
                  { label: "Hours", value: timeLeft.hours },
                  { label: "Minutes", value: timeLeft.minutes },
                  { label: "Seconds", value: timeLeft.seconds },
                ].map((unit) => (
                  <div
                    key={unit.label}
                    className="bg-white/10 border border-white/15 rounded-xl py-2.5 px-1"
                  >
                    <div className="text-2xl sm:text-3xl font-extrabold text-white tabular-nums">
                      {String(unit.value).padStart(2, "0")}
                    </div>
                    <div className="text-[10px] sm:text-xs font-semibold text-teal-200 uppercase mt-0.5">
                      {unit.label}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Highlight Offer Pills */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
              <div className="bg-white/10 backdrop-blur-sm border border-amber-300/30 rounded-xl p-3.5 flex items-start gap-3">
                <Percent className="h-5 w-5 text-amber-300 shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold text-sm text-amber-200">Up to 100% Scholarship</div>
                  <div className="text-xs text-teal-100/80">On Internship & Training</div>
                </div>
              </div>
              <div className="bg-white/10 backdrop-blur-sm border border-emerald-300/30 rounded-xl p-3.5 flex items-start gap-3">
                <Briefcase className="h-5 w-5 text-emerald-300 shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold text-sm text-emerald-200">Free Internship</div>
                  <div className="text-xs text-teal-100/80">Live Project Opportunities</div>
                </div>
              </div>
              <div className="bg-white/10 backdrop-blur-sm border border-sky-300/30 rounded-xl p-3.5 flex items-start gap-3">
                <Trophy className="h-5 w-5 text-sky-300 shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold text-sm text-sky-200">Prizes & Certificates</div>
                  <div className="text-xs text-teal-100/80">For Top Performers</div>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Registration Form Card */}
          <div className="lg:col-span-5" id="registration-form-card">
            <div className="bg-white text-slate-800 rounded-2xl shadow-2xl border-2 border-amber-300/60 p-6 sm:p-7 relative">
              <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 bg-gradient-to-r from-amber-500 to-orange-500 text-white text-[11px] font-extrabold uppercase tracking-wider px-4 py-1 rounded-full shadow-md whitespace-nowrap">
                🔥 Free Registration • Limited Seats
              </div>

              {submittedState ? (
                <div className="text-center py-6 space-y-4">
                  <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto">
                    <CheckCircle2 className="h-9 w-9" />
                  </div>
                  <h2 className="text-xl font-extrabold text-slate-900">
                    {submittedState.alreadyRegistered
                      ? "Already Registered!"
                      : "Registration Confirmed!"}
                  </h2>
                  <p className="text-sm text-slate-600">
                    Thank you, <strong className="text-slate-800">{submittedState.name}</strong>! Your
                    registration for <strong>DigiCoders Talent Hunt December 2026</strong> has been
                    saved.
                  </p>

                  <a
                    href={submittedState.whatsappGroupLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full inline-flex items-center justify-center gap-2 bg-[#25D366] hover:bg-[#1ebe5d] text-white font-bold py-3.5 px-5 rounded-xl shadow-md transition-all text-sm"
                  >
                    <MessageCircle className="h-5 w-5" />
                    <span>Join Official WhatsApp Group</span>
                  </a>

                  <button
                    type="button"
                    onClick={() => {
                      setSubmittedState(null);
                      setForm({
                        name: "",
                        college: "",
                        branch: "",
                        otherBranch: "",
                        year: "",
                        mobile: "",
                      });
                      setCollegeSearch("");
                    }}
                    className="text-xs text-slate-400 hover:text-slate-600 underline cursor-pointer pt-2"
                  >
                    Register another student
                  </button>
                </div>
              ) : (
                <>
                  <div className="mb-5 pt-2 text-center">
                    <h2 className="text-xl font-extrabold text-slate-900">
                      DigiCoders Talent Hunt Registration
                    </h2>
                    <p className="text-xs text-slate-500 mt-1">
                      Register now & join our official WhatsApp group for test link & updates.
                    </p>
                  </div>

                  <form onSubmit={handleSubmit} className="space-y-3.5">
                    {/* 1. Student Name */}
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Student Name <span className="text-rose-500">*</span>
                      </label>
                      <div className="relative">
                        <User className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                        <input
                          type="text"
                          required
                          value={form.name}
                          onChange={(e) => setForm({ ...form, name: e.target.value })}
                          placeholder="Enter your full name"
                          className="w-full pl-10 pr-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#319795]/25 focus:border-[#319795] transition-all"
                        />
                      </div>
                    </div>

                    {/* 2. College Name */}
                    <div ref={collegeRef} className="relative">
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        College Name <span className="text-rose-500">*</span>
                      </label>
                      <div className="relative">
                        <Building2 className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                        <input
                          type="text"
                          required
                          value={collegeSearch}
                          onFocus={() => setShowCollegeDropdown(true)}
                          onChange={(e) => {
                            setCollegeSearch(e.target.value);
                            setForm({ ...form, college: e.target.value });
                            setShowCollegeDropdown(true);
                          }}
                          placeholder={
                            loadingData ? "Loading colleges..." : "Search or type your college name"
                          }
                          className="w-full pl-10 pr-9 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#319795]/25 focus:border-[#319795] transition-all"
                        />
                        <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none" />
                      </div>

                      {showCollegeDropdown && filteredColleges.length > 0 && (
                        <div className="absolute left-0 right-0 top-full mt-1 max-h-48 overflow-y-auto bg-white border border-slate-200 rounded-xl shadow-xl z-30 text-xs">
                          {filteredColleges.map((col) => (
                            <button
                              type="button"
                              key={col._id}
                              onClick={() => {
                                setCollegeSearch(col.collegeName);
                                setForm({ ...form, college: col.collegeName });
                                setShowCollegeDropdown(false);
                              }}
                              className="w-full text-left px-3.5 py-2.5 hover:bg-teal-50 hover:text-[#319795] font-medium border-b border-slate-50 last:border-0 transition-colors cursor-pointer"
                            >
                              {col.collegeName}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* 3. Branch & 4. Year */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          Branch / Course <span className="text-rose-500">*</span>
                        </label>
                        <div className="relative">
                          <BookOpen className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none" />
                          <select
                            required
                            value={form.branch}
                            onChange={(e) => setForm({ ...form, branch: e.target.value })}
                            className="w-full pl-10 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#319795]/25 focus:border-[#319795] transition-all"
                          >
                            <option value="">Select Branch</option>
                            {courses.map((c) => (
                              <option key={c._id} value={c.course}>
                                {c.course}
                              </option>
                            ))}
                            <option value="__OTHER__">Other (Specify)</option>
                          </select>
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          Year <span className="text-rose-500">*</span>
                        </label>
                        <div className="relative">
                          <Calendar className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none" />
                          <select
                            required
                            value={form.year}
                            onChange={(e) => setForm({ ...form, year: e.target.value })}
                            className="w-full pl-10 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#319795]/25 focus:border-[#319795] transition-all"
                          >
                            <option value="">Select Year</option>
                            {years.map((y, i) => (
                              <option key={i} value={y}>
                                {y}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    </div>

                    {form.branch === "__OTHER__" && (
                      <div>
                        <input
                          type="text"
                          required
                          value={form.otherBranch}
                          onChange={(e) => setForm({ ...form, otherBranch: e.target.value })}
                          placeholder="Enter your branch / course name"
                          className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#319795]/25 focus:border-[#319795]"
                        />
                      </div>
                    )}

                    {/* 5. Mobile Number */}
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Mobile Number (WhatsApp) <span className="text-rose-500">*</span>
                      </label>
                      <div className="relative">
                        <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                        <input
                          type="tel"
                          required
                          maxLength={10}
                          value={form.mobile}
                          onChange={(e) =>
                            setForm({
                              ...form,
                              mobile: e.target.value.replace(/\D/g, "").slice(0, 10),
                            })
                          }
                          placeholder="10-digit mobile number"
                          className="w-full pl-10 pr-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#319795]/25 focus:border-[#319795] transition-all"
                        />
                      </div>
                    </div>

                    {/* Submit & Join Group Button */}
                    <button
                      type="submit"
                      disabled={submitting}
                      className="w-full bg-gradient-to-r from-[#25D366] to-[#128C7E] hover:from-[#20bd5a] hover:to-[#0f7a6e] text-white font-bold py-3.5 px-5 rounded-xl shadow-lg shadow-teal-900/20 transition-all flex items-center justify-center gap-2 text-sm cursor-pointer disabled:opacity-60"
                    >
                      {submitting ? (
                        <>
                          <Loader2 className="h-5 w-5 animate-spin" />
                          <span>Submitting...</span>
                        </>
                      ) : (
                        <>
                          <MessageCircle className="h-5 w-5" />
                          <span>Submit & Join Group</span>
                          <ArrowRight className="h-4 w-4" />
                        </>
                      )}
                    </button>

                    <p className="text-[11px] text-center text-slate-400 flex items-center justify-center gap-1 pt-0.5">
                      <ShieldCheck className="h-3.5 w-3.5 text-[#319795]" />
                      Safe & secure • Direct WhatsApp group access after submit
                    </p>
                  </form>
                </>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Video + Scholarship & Internship Offers Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          {/* Left: Official Video */}
          <div className="lg:col-span-5 flex flex-col items-center">
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#319795] bg-teal-50 border border-teal-200 px-3 py-1 rounded-full mb-3">
              <PlayCircle className="h-4 w-4" />
              <span>Watch Official Announcement</span>
            </div>
            <div className="relative w-full max-w-[320px] rounded-2xl overflow-hidden shadow-2xl border-4 border-white bg-black">
              <video
                ref={videoRef}
                src="/talent-hunt.mp4"
                autoPlay
                muted={isMuted}
                loop
                controls
                playsInline
                preload="auto"
                className="w-full h-auto max-h-[540px] object-cover"
              >
                Your browser does not support the video tag.
              </video>
              <button
                type="button"
                onClick={() => {
                  const next = !isMuted;
                  setIsMuted(next);
                  if (videoRef.current) {
                    videoRef.current.muted = next;
                    videoRef.current.play().catch(() => {});
                  }
                }}
                className="absolute top-3 right-3 bg-black/70 hover:bg-black/90 text-white text-xs font-bold px-3 py-1.5 rounded-full flex items-center gap-1.5 backdrop-blur-sm border border-white/20 cursor-pointer z-10"
              >
                {isMuted ? (
                  <>
                    <VolumeX className="h-3.5 w-3.5 text-amber-300" />
                    <span>Tap for Sound</span>
                  </>
                ) : (
                  <>
                    <Volume2 className="h-3.5 w-3.5 text-emerald-300" />
                    <span>Sound On</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Right: Scholarship, Discounts & Internship Offers */}
          <div className="lg:col-span-7 space-y-6">
            <div>
              <span className="inline-block text-xs font-bold uppercase tracking-wider text-amber-700 bg-amber-50 border border-amber-200 px-3 py-1 rounded-full mb-2">
                Exclusive Student Benefits
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
                What You Win in{" "}
                <span className="text-[#319795]">DigiCoders Talent Hunt 2026</span>
              </h2>
              <p className="text-slate-600 text-sm sm:text-base mt-2">
                Every participant gets a fair chance to prove their skills and unlock massive
                scholarships, internship discounts, and career rewards.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="bg-white p-5 rounded-2xl border border-amber-200 shadow-xs">
                <div className="flex items-center gap-3 mb-2">
                  <div className="p-2.5 rounded-xl bg-amber-50 text-amber-600">
                    <Star className="h-5 w-5" />
                  </div>
                  <h3 className="font-extrabold text-slate-900 text-base">
                    Up to 100% Scholarship
                  </h3>
                </div>
                <p className="text-xs sm:text-sm text-slate-600">
                  Top rankers receive 100% fee waiver on DigiCoders Summer Training & Internship
                  programs.
                </p>
              </div>

              <div className="bg-white p-5 rounded-2xl border border-teal-200 shadow-xs">
                <div className="flex items-center gap-3 mb-2">
                  <div className="p-2.5 rounded-xl bg-teal-50 text-[#319795]">
                    <Percent className="h-5 w-5" />
                  </div>
                  <h3 className="font-extrabold text-slate-900 text-base">
                    25% – 75% Fee Discounts
                  </h3>
                </div>
                <p className="text-xs sm:text-sm text-slate-600">
                  Special merit-based fee discounts on Full-Stack, AI/ML, Python, Java & App
                  Development tracks.
                </p>
              </div>

              <div className="bg-white p-5 rounded-2xl border border-emerald-200 shadow-xs">
                <div className="flex items-center gap-3 mb-2">
                  <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-600">
                    <Briefcase className="h-5 w-5" />
                  </div>
                  <h3 className="font-extrabold text-slate-900 text-base">
                    Live Project Internship
                  </h3>
                </div>
                <p className="text-xs sm:text-sm text-slate-600">
                  Work directly with DigiCoders engineering mentors on real-world production
                  projects.
                </p>
              </div>

              <div className="bg-white p-5 rounded-2xl border border-purple-200 shadow-xs">
                <div className="flex items-center gap-3 mb-2">
                  <div className="p-2.5 rounded-xl bg-purple-50 text-purple-600">
                    <Gift className="h-5 w-5" />
                  </div>
                  <h3 className="font-extrabold text-slate-900 text-base">
                    Prizes & Merit Certificates
                  </h3>
                </div>
                <p className="text-xs sm:text-sm text-slate-600">
                  Exciting cash rewards, goodies, and verified DigiCoders certificates for your
                  resume.
                </p>
              </div>
            </div>

            <div className="pt-2">
              <button
                onClick={scrollToForm}
                className="inline-flex items-center gap-2 bg-[#319795] hover:bg-[#287f7d] text-white font-bold px-6 py-3 rounded-xl shadow-md transition-all cursor-pointer text-sm"
              >
                <GraduationCap className="h-5 w-5" />
                <span>Register Now & Claim Your Spot</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto bg-white border-t border-slate-200 py-6 text-center text-xs text-slate-500">
        © 2026 <strong className="text-[#319795]">DigiCoders Technologies</strong> • DigiCoders
        Talent Hunt December 2026
      </footer>
    </div>
  );
}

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
} from "lucide-react";
import { toast } from "react-toastify";
import { getPublicTalentHuntDataApi, registerTalentHuntApi } from "../API/talentHunt";

const FALLBACK_YEARS = ["1st Year", "2nd Year", "3rd Year", "4th Year", "Passout"];

export default function TalentHuntLanding() {
  const [colleges, setColleges] = useState([]);
  const [courses, setCourses] = useState([]);
  const [years, setYears] = useState(FALLBACK_YEARS);
  const [whatsappLink, setWhatsappLink] = useState("https://chat.whatsapp.com/");
  const [loadingData, setLoadingData] = useState(true);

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

        // Redirect directly to WhatsApp Group
        if (targetGroupLink && targetGroupLink !== "https://chat.whatsapp.com/") {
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
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-teal-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img
              src="/digicoders-logo-circle.png"
              alt="DigiCoders"
              className="h-10 w-10 rounded-full object-contain border border-teal-200 bg-white p-0.5"
            />
            <div>
              <div className="text-sm sm:text-base font-extrabold text-slate-900 leading-tight">
                DigiCoders Technologies
              </div>
              <div className="text-[11px] font-semibold text-[#319795] tracking-wide uppercase">
                Talent Hunt December 2026
              </div>
            </div>
          </div>

          <button
            onClick={scrollToForm}
            className="inline-flex items-center gap-1.5 bg-[#319795] hover:bg-[#287f7d] text-white text-xs sm:text-sm font-semibold px-4 py-2 rounded-full shadow-sm transition-all cursor-pointer"
          >
            <span>Register Now</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* Hero + Registration Split Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#0f292e] via-[#134e4a] to-[#0f766e] text-white">
        <div className="absolute inset-0 opacity-15 pointer-events-none">
          <div className="absolute -top-24 -left-24 w-96 h-96 rounded-full bg-teal-300 blur-3xl"></div>
          <div className="absolute bottom-0 right-0 w-96 h-96 rounded-full bg-emerald-300 blur-3xl"></div>
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          {/* Left Column: Event Info & Purpose */}
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 bg-white/10 border border-white/20 backdrop-blur-sm px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-semibold text-teal-100">
              <Sparkles className="h-4 w-4 text-amber-300" />
              <span>Registrations Open • December 2026 Edition</span>
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight leading-tight">
              Talent Hunt{" "}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-teal-200 via-emerald-200 to-amber-200">
                December 2026
              </span>
            </h1>

            <p className="text-teal-50/90 text-base sm:text-lg leading-relaxed max-w-2xl">
              Prove your skills, unlock scholarships, win exciting rewards, and fast-track your
              career with <strong className="text-white">DigiCoders Technologies</strong>. Open for
              all B.Tech, BCA, MCA, Diploma, and Polytechnic students.
            </p>

            {/* Quick Value Pills */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
              <div className="bg-white/10 backdrop-blur-sm border border-white/15 rounded-xl p-3.5 flex items-start gap-3">
                <Trophy className="h-5 w-5 text-amber-300 shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold text-sm">Prizes & Scholarships</div>
                  <div className="text-xs text-teal-100/80">Merit awards for top performers</div>
                </div>
              </div>
              <div className="bg-white/10 backdrop-blur-sm border border-white/15 rounded-xl p-3.5 flex items-start gap-3">
                <Briefcase className="h-5 w-5 text-emerald-300 shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold text-sm">Internship Fast-Track</div>
                  <div className="text-xs text-teal-100/80">Direct industry exposure</div>
                </div>
              </div>
              <div className="bg-white/10 backdrop-blur-sm border border-white/15 rounded-xl p-3.5 flex items-start gap-3">
                <Award className="h-5 w-5 text-sky-300 shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold text-sm">Official Certificate</div>
                  <div className="text-xs text-teal-100/80">Verified participation credential</div>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4 pt-2 text-xs sm:text-sm text-teal-100/90">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-300" />
                100% Free Registration
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-300" />
                Instant WhatsApp Community Access
              </span>
            </div>
          </div>

          {/* Right Column: Registration Form Card */}
          <div className="lg:col-span-5" id="registration-form-card">
            <div className="bg-white text-slate-800 rounded-2xl shadow-2xl border border-teal-100 p-6 sm:p-7">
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
                    registration for <strong>Talent Hunt December 2026</strong> has been saved.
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
                  <div className="mb-5">
                    <h2 className="text-xl font-extrabold text-slate-900">
                      Student Registration
                    </h2>
                    <p className="text-xs text-slate-500 mt-1">
                      Fill in your details below and join the official WhatsApp group for updates.
                    </p>
                  </div>

                  <form onSubmit={handleSubmit} className="space-y-4">
                    {/* 1. Student Name */}
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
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

                    {/* 2. College Name (Searchable Dropdown + Free Text) */}
                    <div ref={collegeRef} className="relative">
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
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
                          placeholder={loadingData ? "Loading colleges..." : "Search or type your college name"}
                          className="w-full pl-10 pr-9 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#319795]/25 focus:border-[#319795] transition-all"
                        />
                        <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none" />
                      </div>

                      {showCollegeDropdown && filteredColleges.length > 0 && (
                        <div className="absolute left-0 right-0 top-full mt-1 max-h-48 overflow-y-auto bg-white border border-slate-200 rounded-xl shadow-xl z-30 text-xs">
                          {filteredColleges.slice(0, 50).map((col) => (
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
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1.5">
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
                        <label className="block text-xs font-bold text-slate-700 mb-1.5">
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
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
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
                            setForm({ ...form, mobile: e.target.value.replace(/\D/g, "").slice(0, 10) })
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
                      className="w-full bg-gradient-to-r from-[#25D366] to-[#128C7E] hover:from-[#20bd5a] hover:to-[#0f7a6e] text-white font-bold py-3.5 px-5 rounded-xl shadow-lg shadow-teal-900/15 transition-all flex items-center justify-center gap-2 text-sm cursor-pointer disabled:opacity-60"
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

                    <p className="text-[11px] text-center text-slate-400 flex items-center justify-center gap-1 pt-1">
                      <ShieldCheck className="h-3.5 w-3.5 text-[#319795]" />
                      Your details are safe and used only for Talent Hunt December 2026 updates.
                    </p>
                  </form>
                </>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* About & Purpose Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-12">
        <div className="text-center max-w-3xl mx-auto space-y-3">
          <span className="inline-block text-xs font-bold uppercase tracking-wider text-[#319795] bg-teal-50 border border-teal-200 px-3 py-1 rounded-full">
            About The Initiative
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            What is Talent Hunt December 2026?
          </h2>
          <p className="text-slate-600 text-sm sm:text-base leading-relaxed">
            <strong>Talent Hunt December 2026</strong> is a flagship campus talent-discovery
            initiative by <strong>DigiCoders Technologies</strong> designed to identify, mentor,
            and reward bright students across technical and non-technical colleges.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs hover:shadow-md transition-shadow">
            <div className="w-11 h-11 rounded-xl bg-teal-50 text-[#319795] flex items-center justify-center mb-4">
              <Target className="h-6 w-6" />
            </div>
            <h3 className="text-lg font-bold text-slate-900 mb-2">Our Purpose</h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              To give college students a fair platform to benchmark their coding, logical reasoning,
              and industry readiness against peers from multiple campuses.
            </p>
          </div>

          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs hover:shadow-md transition-shadow">
            <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center mb-4">
              <Rocket className="h-6 w-6" />
            </div>
            <h3 className="text-lg font-bold text-slate-900 mb-2">Career & Growth</h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Top rankers receive merit scholarships, project-based training opportunities,
              internship recommendations, and direct career guidance from industry mentors.
            </p>
          </div>

          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs hover:shadow-md transition-shadow">
            <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-4">
              <Users className="h-6 w-6" />
            </div>
            <h3 className="text-lg font-bold text-slate-900 mb-2">Community Updates</h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Once you submit the registration form, you immediately join our official WhatsApp
              community for schedules, preparation tips, and announcement updates.
            </p>
          </div>
        </div>

        {/* How It Works */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
            <div>
              <h3 className="text-xl font-extrabold text-slate-900">How to Participate</h3>
              <p className="text-sm text-slate-500">Complete your registration in under 30 seconds</p>
            </div>
            <button
              onClick={scrollToForm}
              className="inline-flex items-center gap-2 bg-[#319795] hover:bg-[#287f7d] text-white text-sm font-semibold px-5 py-2.5 rounded-xl transition-all cursor-pointer self-start sm:self-auto"
            >
              <GraduationCap className="h-4 w-4" />
              <span>Fill Registration Form</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="flex items-start gap-4">
              <div className="w-9 h-9 rounded-full bg-[#319795] text-white font-bold flex items-center justify-center shrink-0">
                1
              </div>
              <div>
                <h4 className="font-bold text-slate-900 text-sm">Enter Your Details</h4>
                <p className="text-xs text-slate-500 mt-1">
                  Fill in your Name, College, Branch, Year, and Mobile Number in the form above.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-4">
              <div className="w-9 h-9 rounded-full bg-[#319795] text-white font-bold flex items-center justify-center shrink-0">
                2
              </div>
              <div>
                <h4 className="font-bold text-slate-900 text-sm">Submit & Join Group</h4>
                <p className="text-xs text-slate-500 mt-1">
                  Click "Submit & Join Group" to save your registration and get redirected to WhatsApp.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-4">
              <div className="w-9 h-9 rounded-full bg-[#319795] text-white font-bold flex items-center justify-center shrink-0">
                3
              </div>
              <div>
                <h4 className="font-bold text-slate-900 text-sm">Stay Connected</h4>
                <p className="text-xs text-slate-500 mt-1">
                  Receive all Talent Hunt December 2026 updates, schedules, and instructions in the group.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto bg-white border-t border-slate-200 py-6 text-center text-xs text-slate-500">
        © 2026 <strong className="text-[#319795]">DigiCoders Technologies</strong> • Talent Hunt
        December 2026
      </footer>
    </div>
  );
}

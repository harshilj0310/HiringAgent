import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { 
  Building2, 
  Users, 
  FileText, 
  Zap, 
  Mail, 
  Calendar, 
  ArrowLeft, 
  CheckCircle, 
  Clock, 
  Star,
  Loader2,
  Eye,
  Download,
  Briefcase,
  MapPin,
  DollarSign,
  ChevronRight,
  ChevronDown,
  Filter,
  Search,
  UserCheck,
  FileCheck,
  BarChart3,
  Upload
} from "lucide-react";
import { apiRequest, API_ENDPOINTS } from "@/lib/api";

interface Resume {
  _id: string;
  filename: string;
  email: string;
  mobile: string;
  experience: string;
  graduation: string;
  college_name: string;
  preferred_location: string;
  uploaded_at: string;
  jd_id: string;
  file_id?: string;
  job_description_title?: string;
  size_bytes?: number;
  extension?: string;
}

interface JD {
  _id: string;
  title?: string;
  job_title?: string; // Some JDs might use job_title instead of title
  company?: string;
  location?: string;
  job_type?: string;
  experience_level?: string;
  salary_range?: string;
  content?: string;
  filename: string;
  uploaded_at: string;
  file_id?: string;
}

interface Match {
  _id: string;
  resume_id: string;
  jd_id: string;
  score: number;
  explanation: string;
  email_status: string;
  interview_status: string;
  candidate_name: string;
  candidate_email: string;
  resume_filename: string;
  job_title: string;
  timestamp: number;
}

interface JDWithResumes extends JD {
  resumes: Resume[];
  resumeCount: number;
}

export default function RecruiterDashboard() {
  const navigate = useNavigate();
  const [resumes, setResumes] = useState<Resume[]>([]);
  const [jds, setJds] = useState<JD[]>([]);
  const [matches, setMatches] = useState<Match[]>([]);
  const [loading, setLoading] = useState(false);
  const [matchingStatus, setMatchingStatus] = useState<'idle' | 'processing' | 'completed'>('idle');
  const [message, setMessage] = useState("");
  const [expandedJD, setExpandedJD] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterType, setFilterType] = useState<"all" | "with-resumes" | "no-resumes">("all");
  const [activeTab, setActiveTab] = useState<"overview" | "jds" | "matches">("overview");

  // Only show matches with score > 70 (or 0.7 if 0-1)
  const SCORE_THRESHOLD = 50;
  const filteredMatches = matches.filter((m) => {
    const scorePercent = m.score > 1 ? m.score : m.score * 100;
    return scorePercent > SCORE_THRESHOLD;
  });

  // Group resumes by JD
  const jdsWithResumes: JDWithResumes[] = jds.map(jd => {
    const jdResumes = resumes.filter(resume => resume.jd_id === jd._id);
    return {
      ...jd,
      resumes: jdResumes,
      resumeCount: jdResumes.length
    };
  });

  // Filter JDs based on search and filter criteria
  const filteredJDs = jdsWithResumes.filter(jd => {
    const jdTitle = jd.title || jd.job_title || jd.filename || "Unknown Job";
    const jdCompany = jd.company || "Unknown Company";
    const jdLocation = jd.location || "Unknown Location";
    
    const matchesSearch = jdTitle.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         jdCompany.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         jdLocation.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesFilter = filterType === "all" ||
                         (filterType === "with-resumes" && jd.resumeCount > 0) ||
                         (filterType === "no-resumes" && jd.resumeCount === 0);
    
    return matchesSearch && matchesFilter;
  });

  // Load data from APIs
  useEffect(() => {
    loadResumes();
    loadJDs();
    loadMatches();
  }, []);

  const loadResumes = async () => {
    try {
      const data = await apiRequest(API_ENDPOINTS.GET_RESUMES);
      setResumes(data.resumes || []);
    } catch (error) {
      console.error('Failed to load resumes:', error);
    }
  };

  const loadJDs = async () => {
    try {
      const data = await apiRequest(API_ENDPOINTS.GET_ALL_JDS);
      setJds(data.jds || []);
    } catch (error) {
      console.error('Failed to load JDs:', error);
    }
  };

  const loadMatches = async () => {
    try {
      const data = await apiRequest(API_ENDPOINTS.GET_MATCHES);
      setMatches(data.matches || []);
    } catch (error) {
      console.error('Failed to load matches:', error);
    }
  };

  const handleTriggerMatching = async () => {
    setLoading(true);
    setMatchingStatus('processing');
    setMessage("");

    try {
      await apiRequest(API_ENDPOINTS.TRIGGER_MATCHING, {
        method: "POST",
      });

      setMessage("Matching completed successfully!");
      setMatchingStatus('completed');
      
      // Reload matches after successful matching
      await loadMatches();
    } catch (error: unknown) {
      if (typeof error === 'object' && error && 'message' in error) {
        setMessage((error as { message?: string }).message || "Failed to trigger matching. Please try again.");
      } else {
        setMessage("Failed to trigger matching. Please try again.");
      }
      setMatchingStatus('idle');
    } finally {
      setLoading(false);
    }
  };

  const getScoreColor = (score: number) => {
    // Handle score as percentage (0-1) or raw percentage (0-100)
    const normalizedScore = score > 1 ? score / 100 : score;
    if (normalizedScore >= 0.9) return "text-white";
    if (normalizedScore >= 0.7) return "text-white";
    return "text-gray-400";
  };

  const getScoreBg = (score: number) => {
    // Handle score as percentage (0-1) or raw percentage (0-100)
    const normalizedScore = score > 1 ? score / 100 : score;
    if (normalizedScore >= 0.9) return "bg-white/10 border-white/20";
    if (normalizedScore >= 0.7) return "bg-white/10 border-white/20";
    return "bg-white/5 border-white/10";
  };

  const getDisplayScore = (score: number) => {
    // If score is already a percentage (0-1), multiply by 100
    // If score is already 0-100, use as is
    return score > 1 ? Math.round(score) : Math.round(score * 100);
  };

  const toggleJDExpansion = (jdId: string) => {
    setExpandedJD(expandedJD === jdId ? null : jdId);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  return (
    <div className="min-h-screen bg-black">
      {/* Enhanced Background Effects */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.02)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.02)_1px,transparent_1px)] bg-[size:50px_50px]"></div>
        <div className="absolute top-20 left-20 w-96 h-96 bg-white/5 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute bottom-20 right-20 w-80 h-80 bg-white/5 rounded-full blur-3xl animate-pulse delay-1000"></div>
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-white/3 rounded-full blur-3xl animate-pulse delay-500"></div>
      </div>

      <div className="relative z-10 min-h-screen">
        {/* Enhanced Header */}
        <div className="bg-white/5 backdrop-blur-xl border-b border-white/10 sticky top-0 z-50">
          <div className="max-w-7xl mx-auto px-6 py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-6">
                <Button
                  variant="ghost"
                  onClick={() => navigate("/")}
                  className="text-gray-300 hover:text-white hover:bg-white/10 transition-all duration-200 rounded-xl"
                >
                  <ArrowLeft className="mr-2 h-4 w-4" />
                  Back to Home
                </Button>
                <div className="flex items-center space-x-3">
                  <div className="p-2 bg-gradient-to-r from-purple-500/20 to-pink-500/20 rounded-xl">
                    <Briefcase className="h-6 w-6 text-purple-400" />
                  </div>
                  <h1 className="text-2xl font-bold text-white">Recruiter Dashboard</h1>
                </div>
              </div>
              <div className="flex items-center space-x-3">
                <Button
                  onClick={() => navigate("/jd-builder")}
                  className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white shadow-lg transition-all duration-200 rounded-xl px-6 hover:shadow-purple-500/25"
                >
                  <FileText className="mr-2 h-4 w-4" />
                  Create JD
                </Button>
                <Button
                  onClick={() => navigate("/recruiter")}
                  variant="outline"
                  className="border-white/20 text-black bg-white hover:bg-black hover:text-white hover:border-white transition-all duration-200 rounded-xl flex items-center group"
                >
                  <Upload className="h-4 w-4 mr-2 group-hover:text-white text-black transition-colors duration-200" />
                  Upload JD File
                </Button>
              </div>
            </div>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-6 py-8">
          {/* Enhanced Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            {/* Total JDs Card */}
            <div className="bg-gradient-to-br from-white/5 to-white/3 rounded-2xl p-6 border border-white/10 backdrop-blur-sm">
              <div className="flex items-center justify-between mb-4">
                <div className="p-3 bg-gradient-to-r from-purple-500/20 to-pink-500/20 rounded-xl">
                  <FileText className="h-6 w-6 text-purple-400" />
                </div>
                <span className="text-2xl font-bold text-white">{jds.length}</span>
              </div>
              <h3 className="text-white font-semibold mb-1">Job Descriptions</h3>
              <p className="text-gray-400 text-sm">Total positions posted</p>
            </div>

            {/* Total Applications Card */}
            <div className="bg-gradient-to-br from-white/5 to-white/3 rounded-2xl p-6 border border-white/10 backdrop-blur-sm">
              <div className="flex items-center justify-between mb-4">
                <div className="p-3 bg-gradient-to-r from-blue-500/20 to-cyan-500/20 rounded-xl">
                  <Users className="h-6 w-6 text-blue-400" />
                </div>
                <span className="text-2xl font-bold text-white">{resumes.length}</span>
              </div>
              <h3 className="text-white font-semibold mb-1">Applications</h3>
              <p className="text-gray-400 text-sm">Total candidates applied</p>
            </div>

            {/* AI Matches Card */}
            <div 
              onClick={() => filteredMatches.length > 0 && navigate("/recruiter-send-emails")}
              className={`bg-gradient-to-br from-white/5 to-white/3 rounded-2xl p-6 border border-white/10 backdrop-blur-sm transition-all duration-300 cursor-pointer ${
                filteredMatches.length > 0 ? 'hover:border-white/20 hover:scale-105' : 'opacity-75'
              }`}
            >
              <div className="flex items-center justify-between mb-4">
                <div className="p-3 bg-gradient-to-r from-yellow-500/20 to-orange-500/20 rounded-xl">
                  <Star className="h-6 w-6 text-yellow-400" />
                </div>
                <span className="text-2xl font-bold text-white">{filteredMatches.length}</span>
              </div>
              <h3 className="text-white font-semibold mb-1">AI Matches</h3>
              <p className="text-gray-400 text-sm">High-scoring candidates</p>
              {filteredMatches.length > 0 && (
                <div className="mt-3 pt-3 border-t border-white/20">
                  <p className="text-xs text-white font-medium flex items-center">
                    <Mail className="h-3 w-3 mr-1 text-yellow-400" />
                    Click to send emails
                  </p>
                </div>
              )}
            </div>

            {/* Emails Sent Card */}
            <div 
              onClick={() => matches.filter(m => m.email_status === "Sent").length > 0 && navigate("/recruiter-schedule-interviews")}
              className={`bg-gradient-to-br from-white/5 to-white/3 rounded-2xl p-6 border border-white/10 backdrop-blur-sm transition-all duration-300 cursor-pointer ${
                matches.filter(m => m.email_status === "Sent").length > 0 ? 'hover:border-white/20 hover:scale-105' : 'opacity-75'
              }`}
            >
              <div className="flex items-center justify-between mb-4">
                <div className="p-3 bg-gradient-to-r from-green-500/20 to-emerald-500/20 rounded-xl">
                  <Mail className="h-6 w-6 text-green-400" />
                </div>
                <span className="text-2xl font-bold text-white">
                  {matches.filter(m => m.email_status === "Sent").length}
                </span>
              </div>
              <h3 className="text-white font-semibold mb-1">Emails Sent</h3>
              <p className="text-gray-400 text-sm">Notifications sent</p>
              {matches.filter(m => m.email_status === "Sent").length > 0 && (
                <div className="mt-3 pt-3 border-t border-white/20">
                  <p className="text-xs text-white font-medium flex items-center">
                    <Calendar className="h-3 w-3 mr-1 text-green-400" />
                    Click to schedule interviews
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Enhanced Tab Navigation */}
          <div className="flex items-center space-x-1 bg-white/5 backdrop-blur-sm rounded-2xl p-2 mb-8 border border-white/10">
            <button
              onClick={() => setActiveTab("overview")}
              className={`flex items-center space-x-2 px-6 py-3 rounded-xl font-medium transition-all duration-200 ${
                activeTab === "overview"
                  ? "bg-white text-black shadow-lg"
                  : "text-gray-400 hover:text-white hover:bg-white/10"
              }`}
            >
              <BarChart3 className="h-4 w-4" />
              <span>Overview</span>
            </button>
            <button
              onClick={() => setActiveTab("jds")}
              className={`flex items-center space-x-2 px-6 py-3 rounded-xl font-medium transition-all duration-200 ${
                activeTab === "jds"
                  ? "bg-white text-black shadow-lg"
                  : "text-gray-400 hover:text-white hover:bg-white/10"
              }`}
            >
              <Briefcase className="h-4 w-4" />
              <span>Job Descriptions</span>
            </button>
            <button
              onClick={() => setActiveTab("matches")}
              className={`flex items-center space-x-2 px-6 py-3 rounded-xl font-medium transition-all duration-200 ${
                activeTab === "matches"
                  ? "bg-white text-black shadow-lg"
                  : "text-gray-400 hover:text-white hover:bg-white/10"
              }`}
            >
              <Star className="h-4 w-4" />
              <span>AI Matches</span>
            </button>
          </div>

          {/* Status Message */}
          {message && (
            <div className={`mb-6 p-4 rounded-2xl border backdrop-blur-sm ${
              message.includes("successfully") 
                ? "bg-green-500/10 border-green-500/30 text-green-400" 
                : "bg-red-500/10 border-red-500/30 text-red-400"
            }`}>
              <div className="flex items-center">
                {message.includes("successfully") ? (
                  <CheckCircle className="mr-3 h-5 w-5" />
                ) : (
                  <Clock className="mr-3 h-5 w-5" />
                )}
                <p className="font-medium">{message}</p>
              </div>
            </div>
          )}

          {/* Tab Content */}
          {activeTab === "overview" && (
            <div className="space-y-8">
              {/* Quick Actions */}
              <div className="bg-gradient-to-br from-white/5 to-white/3 rounded-2xl p-8 border border-white/10 backdrop-blur-sm">
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <h2 className="text-lg md:text-xl font-bold text-white mb-2 flex items-center">
                      <Zap className="mr-2 h-5 w-5 text-blue-400" />
                      Quick Actions
                    </h2>
                    <p className="text-gray-400">Manage your hiring workflow efficiently</p>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Zap className="h-5 w-5 text-white" />
                    <span className="text-white text-sm font-medium">AI Powered</span>
                  </div>
                </div>
                <div className="flex flex-wrap gap-4">
                  <Button
                    onClick={handleTriggerMatching}
                    disabled={loading || matchingStatus === 'processing'}
                    className="bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 text-white shadow-lg transition-all duration-200 px-8 py-4 rounded-xl text-lg hover:shadow-blue-500/25"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="mr-3 h-6 w-6 animate-spin" />
                        Processing Matches...
                      </>
                    ) : (
                      <>
                        <Zap className="mr-3 h-6 w-6" />
                        Trigger AI Matching
                      </>
                    )}
                  </Button>

                  {matchingStatus === 'completed' && (
                    <>
                      <Button
                        onClick={() => navigate("/recruiter-send-emails")}
                        className="bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white shadow-lg transition-all duration-200 px-8 py-4 rounded-xl text-lg hover:shadow-green-500/25"
                      >
                        <Mail className="mr-3 h-6 w-6" />
                        Send Emails to Matches
                      </Button>

                      <Button
                        onClick={() => navigate("/recruiter-schedule-interviews")}
                        className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white shadow-lg transition-all duration-200 px-8 py-4 rounded-xl text-lg hover:shadow-purple-500/25"
                      >
                        <Calendar className="mr-3 h-6 w-6" />
                        Schedule Interviews
                      </Button>
                    </>
                  )}
                </div>
              </div>

              {/* Recent Activity */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Recent Applications */}
                <div className="bg-gradient-to-br from-white/5 to-white/3 rounded-2xl p-6 border border-white/10 backdrop-blur-sm">
                  <div className="flex items-center justify-between mb-6">
                    <div>
                      <h2 className="text-lg md:text-xl font-bold text-white mb-2 flex items-center">
                        <FileCheck className="mr-2 h-5 w-5 text-green-400" />
                        Recent Applications
                      </h2>
                      <p className="text-gray-400 text-sm">Latest candidate submissions</p>
                    </div>
                    <div className="p-3 bg-white/10 rounded-xl">
                      <FileCheck className="h-6 w-6 text-white" />
                    </div>
                  </div>
                  
                  {resumes.length === 0 ? (
                    <div className="text-center py-12">
                      <div className="p-4 bg-gray-800/30 rounded-full w-fit mx-auto mb-4">
                        <FileText className="h-12 w-12 text-gray-600" />
                      </div>
                      <p className="text-gray-400 text-lg font-medium">No applications yet</p>
                      <p className="text-gray-500 text-sm mt-2">Applications will appear here once candidates apply</p>
                    </div>
                  ) : (
                    <div className="space-y-4 max-h-80 overflow-y-auto">
                      {resumes.slice(0, 5).map((resume) => (
                        <div key={resume._id} className="bg-white/5 rounded-xl p-4 border border-white/10 hover:border-white/20 transition-all duration-200">
                          <div className="flex items-center justify-between mb-3">
                            <h4 className="text-white font-semibold truncate">{resume.filename}</h4>
                            <span className="text-xs text-gray-400">{formatDate(resume.uploaded_at)}</span>
                          </div>
                          <div className="flex items-center space-x-4 text-sm">
                            <span className="text-gray-400">{resume.email}</span>
                            <span className="text-gray-400">•</span>
                            <span className="text-gray-400">{resume.experience} exp</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Top Matches */}
                <div className="bg-gradient-to-br from-white/5 to-white/3 rounded-2xl p-6 border border-white/10 backdrop-blur-sm">
                  <div className="flex items-center justify-between mb-6">
                    <div>
                      <h2 className="text-lg md:text-xl font-bold text-white mb-2 flex items-center">
                        <Star className="mr-2 h-5 w-5 text-yellow-400" />
                        Top AI Matches
                      </h2>
                      <p className="text-gray-400 text-sm">Highest scoring candidates</p>
                    </div>
                    <div className="p-3 bg-yellow-500/20 rounded-xl">
                      <Star className="h-6 w-6 text-yellow-400" />
                    </div>
                  </div>
                  
                  {filteredMatches.length === 0 ? (
                    <div className="text-center py-12">
                      <div className="p-4 bg-gray-800/30 rounded-full w-fit mx-auto mb-4">
                        <Star className="h-12 w-12 text-gray-600" />
                      </div>
                      <p className="text-gray-400 text-lg font-medium">No matches yet</p>
                      <p className="text-gray-500 text-sm mt-2">Run AI matching to find top candidates</p>
                      <Button
                        onClick={handleTriggerMatching}
                        disabled={loading}
                        className="mt-4 bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 text-white hover:shadow-blue-500/25"
                      >
                        <Zap className="mr-2 h-4 w-4" />
                        Start Matching
                      </Button>
                    </div>
                  ) : (
                    <div className="space-y-4 max-h-80 overflow-y-auto">
                      {filteredMatches.slice(0, 5).map((match) => (
                        <div key={match._id} className={`rounded-xl p-4 border transition-all duration-200 hover:shadow-lg ${getScoreBg(match.score)}`}>
                          <div className="flex items-center justify-between mb-2">
                            <div className="flex items-center space-x-2">
                              <div className={`p-2 rounded-lg ${getScoreBg(match.score)}`}>
                                <Star className={`h-4 w-4 ${getScoreColor(match.score)}`} />
                              </div>
                              <span className={`font-bold text-lg ${getScoreColor(match.score)}`}>
                                {getDisplayScore(match.score)}%
                              </span>
                            </div>
                            <span className="text-xs text-gray-400">{match.candidate_name}</span>
                          </div>
                          <p className="text-gray-300 text-sm line-clamp-2">{match.explanation}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {activeTab === "jds" && (
            <div className="space-y-6">
              {/* Search and Filter */}
              <div className="bg-gradient-to-br from-white/5 to-white/3 rounded-2xl p-6 border border-white/10 backdrop-blur-sm">
                <div className="flex flex-col sm:flex-row gap-4">
                  <div className="relative flex-1">
                    <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                    <input
                      type="text"
                      placeholder="Search JDs by title, company, or location..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="w-full pl-12 pr-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder-gray-400 focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-500/20 transition-all duration-200"
                    />
                  </div>
                  <div className="flex items-center space-x-3">
                    <Filter className="h-5 w-5 text-gray-400" />
                    <select
                      value={filterType}
                      onChange={(e) => setFilterType(e.target.value as "all" | "with-resumes" | "no-resumes")}
                      className="px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-500/20 transition-all duration-200"
                    >
                      <option value="all">All JDs</option>
                      <option value="with-resumes">With Applications</option>
                      <option value="no-resumes">No Applications</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Job Descriptions List */}
              {filteredJDs.length === 0 ? (
                <div className="bg-gradient-to-br from-white/5 to-white/3 rounded-2xl p-12 border border-white/10 backdrop-blur-sm text-center">
                  <div className="p-6 bg-gray-800/30 rounded-full w-fit mx-auto mb-6">
                    <Briefcase className="h-16 w-16 text-gray-600" />
                  </div>
                  <h3 className="text-2xl font-bold text-white mb-3">No job descriptions found</h3>
                  <p className="text-gray-400 text-lg mb-6">
                    {searchTerm ? "Try adjusting your search terms" : "Create your first job description to get started"}
                  </p>
                  {!searchTerm && (
                    <Button
                      onClick={() => navigate("/jd-builder")}
                      className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white px-8 py-3 rounded-xl text-lg hover:shadow-purple-500/25"
                    >
                      <FileText className="mr-2 h-5 w-5" />
                      Create JD
                    </Button>
                  )}
                </div>
              ) : (
                <div className="space-y-4">
                  {filteredJDs.map((jd) => (
                    <div key={jd._id} className="bg-gradient-to-br from-white/5 to-white/3 rounded-2xl border border-white/10 hover:border-white/20 transition-all duration-300 backdrop-blur-sm overflow-hidden">
                      {/* JD Header */}
                      <div 
                        className="p-6 cursor-pointer hover:bg-white/5 transition-all duration-200"
                        onClick={() => toggleJDExpansion(jd._id)}
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex-1">
                            <div className="flex items-center space-x-4 mb-4">
                              <h3 className="text-xl font-bold text-white">{jd.title || jd.job_title || jd.filename || "Unknown Job"}</h3>
                              <span className="px-3 py-1 bg-gradient-to-r from-blue-500/20 to-blue-600/20 text-blue-400 text-sm font-medium rounded-full border border-blue-500/30">
                                {jd.resumeCount} {jd.resumeCount === 1 ? 'application' : 'applications'}
                              </span>
                            </div>
                            
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                              <div className="flex items-center space-x-3">
                                <Building2 className="h-4 w-4 text-blue-400" />
                                <span className="text-gray-400">Company:</span>
                                <span className="text-white font-medium">{jd.company || "Not specified"}</span>
                              </div>
                              <div className="flex items-center space-x-3">
                                <MapPin className="h-4 w-4 text-green-400" />
                                <span className="text-gray-400">Location:</span>
                                <span className="text-white font-medium">{jd.location || "Not specified"}</span>
                              </div>
                              <div className="flex items-center space-x-3">
                                <Clock className="h-4 w-4 text-yellow-400" />
                                <span className="text-gray-400">Type:</span>
                                <span className="text-white font-medium">{jd.job_type || "Not specified"} • {jd.experience_level || "Not specified"}</span>
                              </div>
                            </div>
                            
                            {jd.salary_range && (
                              <div className="flex items-center space-x-3 mt-3 text-sm">
                                <DollarSign className="h-4 w-4 text-green-400" />
                                <span className="text-gray-400">Salary:</span>
                                <span className="text-white font-medium">{jd.salary_range}</span>
                              </div>
                            )}
                          </div>

                          <div className="flex items-center space-x-3 ml-6">
                            <div className="p-2 bg-white/10 rounded-lg">
                              {expandedJD === jd._id ? (
                                <ChevronDown className="h-5 w-5 text-gray-400" />
                              ) : (
                                <ChevronRight className="h-5 w-5 text-gray-400" />
                              )}
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Expanded Resumes Section */}
                      {expandedJD === jd._id && (
                        <div className="border-t border-white/10 bg-white/5 p-6">
                          {jd.resumes.length === 0 ? (
                            <div className="text-center py-8">
                              <div className="p-4 bg-gray-800/30 rounded-full w-fit mx-auto mb-4">
                                <Users className="h-12 w-12 text-gray-600" />
                              </div>
                              <p className="text-gray-400 font-medium text-lg">No applications yet</p>
                              <p className="text-gray-500 text-sm mt-2">Applications will appear here once candidates apply</p>
                            </div>
                          ) : (
                            <div className="space-y-4">
                              <h4 className="text-lg font-semibold text-white mb-4">Applications ({jd.resumes.length})</h4>
                              {jd.resumes.map((resume) => (
                                <div key={resume._id} className="bg-white/5 rounded-xl p-5 border border-white/10 hover:border-white/20 transition-all duration-200">
                                  <div className="flex items-center justify-between mb-4">
                                    <div className="flex-1">
                                      <h5 className="text-white font-semibold text-lg mb-2">{resume.filename}</h5>
                                      
                                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                                        <div className="flex items-center space-x-3">
                                          <Mail className="h-4 w-4 text-blue-400" />
                                          <span className="text-gray-400">Email:</span>
                                          <span className="text-white font-medium">{resume.email}</span>
                                        </div>
                                        <div className="flex items-center space-x-3">
                                          <Clock className="h-4 w-4 text-yellow-400" />
                                          <span className="text-gray-400">Experience:</span>
                                          <span className="text-white font-medium">{resume.experience}</span>
                                        </div>
                                        <div className="flex items-center space-x-3">
                                          <UserCheck className="h-4 w-4 text-green-400" />
                                          <span className="text-gray-400">Education:</span>
                                          <span className="text-white font-medium">{resume.graduation}</span>
                                        </div>
                                        <div className="flex items-center space-x-3">
                                          <MapPin className="h-4 w-4 text-purple-400" />
                                          <span className="text-gray-400">Location:</span>
                                          <span className="text-white font-medium">{resume.preferred_location}</span>
                                        </div>
                                      </div>
                                    </div>

                                    <div className="flex items-center space-x-2 ml-6">
                                      <Button
                                        variant="outline"
                                        size="sm"
                                        className="border-white/20 text-black bg-white hover:bg-black hover:text-white hover:border-white transition-all duration-200 rounded-lg flex items-center group"
                                      >
                                        <Eye className="h-4 w-4 group-hover:text-white text-black transition-colors duration-200" />
                                      </Button>
                                      <Button
                                        variant="outline"
                                        size="sm"
                                        className="border-white/20 text-black bg-white hover:bg-black hover:text-white hover:border-white transition-all duration-200 rounded-lg flex items-center group"
                                      >
                                        <Download className="h-4 w-4 group-hover:text-white text-black transition-colors duration-200" />
                                      </Button>
                                    </div>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === "matches" && (
            <div className="space-y-6">
              <div className="bg-gradient-to-br from-white/5 to-white/3 rounded-2xl p-6 border border-white/10 backdrop-blur-sm">
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <h2 className="text-lg md:text-xl font-bold text-white mb-2 flex items-center">
                      <Star className="mr-2 h-5 w-5 text-pink-400" />
                      AI Matches
                    </h2>
                    <p className="text-gray-400">Smart candidate matching results</p>
                  </div>
                  <div className="p-3 bg-yellow-500/20 rounded-xl">
                    <Star className="h-6 w-6 text-yellow-400" />
                  </div>
                </div>
                
                {matches.length === 0 ? (
                  <div className="text-center py-16">
                    <div className="p-6 bg-gray-800/30 rounded-full w-fit mx-auto mb-6">
                      <Star className="h-16 w-16 text-gray-600" />
                    </div>
                    <h3 className="text-2xl font-bold text-white mb-3">No matches yet</h3>
                    <p className="text-gray-400 text-lg mb-6">Click "Trigger AI Matching" to find suitable candidates</p>
                    <Button
                      onClick={handleTriggerMatching}
                      disabled={loading}
                      className="bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 text-white px-8 py-3 rounded-xl text-lg hover:shadow-blue-500/25"
                    >
                      <Zap className="mr-2 h-5 w-5" />
                      Start Matching
                    </Button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                    {matches.map((match) => (
                      <div key={match._id} className={`rounded-xl p-4 border transition-all duration-200 hover:shadow-lg ${getScoreBg(match.score)}`}>
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center space-x-2">
                            <div className={`p-2 rounded-lg ${getScoreBg(match.score)}`}>
                              <Star className={`h-4 w-4 ${getScoreColor(match.score)}`} />
                            </div>
                            <span className={`font-bold text-lg ${getScoreColor(match.score)}`}>
                              {getDisplayScore(match.score)}%
                            </span>
                          </div>
                          <span className="text-xs text-gray-400">{match.candidate_name}</span>
                        </div>
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-white font-semibold">{match.resume_filename}</span>
                          <span className="text-gray-400 text-sm">{match.job_title}</span>
                        </div>
                        <p className="text-gray-300 text-sm line-clamp-2 mb-2">{match.explanation}</p>
                        <div className="flex items-center space-x-3">
                          <span className="text-xs text-gray-400">{formatDate(String(match.timestamp))}</span>
                          <span className="text-xs text-gray-400">Score: {getDisplayScore(match.score)}%</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
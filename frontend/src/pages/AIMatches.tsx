import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { 
  Star, 
  ArrowLeft, 
  FileText, 
  MapPin, 
  Clock, 
  Mail,
  Download,
  Eye,
  Zap,
  Filter,
  Search,
  CheckCircle,
  X,
  UserCheck,
  Calendar,
  BarChart3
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
  job_title?: string;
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

interface MatchWithDetails extends Match {
  resume?: Resume;
  jd?: JD;
}

export default function AIMatches() {
  const navigate = useNavigate();
  const [matches, setMatches] = useState<MatchWithDetails[]>([]);
  const [resumes, setResumes] = useState<Resume[]>([]);
  const [jds, setJds] = useState<JD[]>([]);
//   const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterScore, setFilterScore] = useState<"all" | "high" | "medium" | "low">("all");
  const [filterStatus, setFilterStatus] = useState<"all" | "pending" | "sent">("all");
  const [selectedMatch, setSelectedMatch] = useState<MatchWithDetails | null>(null);
  const [showMatchDetails, setShowMatchDetails] = useState(false);
  const [showResumePreview, setShowResumePreview] = useState(false);
  const [previewResume, setPreviewResume] = useState<Resume | null>(null);

  // Load data from APIs
  useEffect(() => {
    loadMatches();
    loadResumes();
    loadJDs();
  }, []);

  const loadMatches = async () => {
    try {
      const data = await apiRequest(API_ENDPOINTS.GET_MATCHES);
      setMatches(data.matches || []);
    } catch (error) {
      console.error('Failed to load matches:', error);
    }
  };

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

  // Enrich matches with resume and JD details
  const enrichedMatches: MatchWithDetails[] = matches.map(match => {
    const resume = resumes.find(r => r._id === match.resume_id);
    const jd = jds.find(j => j._id === match.jd_id);
    return {
      ...match,
      resume,
      jd
    };
  });

  // Filter matches based on search and filters
  const filteredMatches = enrichedMatches.filter(match => {
    const matchesSearch = 
      match.candidate_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      match.candidate_email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      match.resume_filename.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (match.jd?.title || match.jd?.job_title || match.jd?.filename || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
      (match.jd?.company || "").toLowerCase().includes(searchTerm.toLowerCase());

    const matchesScore = 
      filterScore === "all" ||
      (filterScore === "high" && match.score >= 80) ||
      (filterScore === "medium" && match.score >= 60 && match.score < 80) ||
      (filterScore === "low" && match.score < 60);

    const matchesStatus = 
      filterStatus === "all" ||
      (filterStatus === "pending" && match.email_status === "Pending") ||
      (filterStatus === "sent" && match.email_status === "Sent");

    return matchesSearch && matchesScore && matchesStatus;
  });

  const getScoreColor = (score: number) => {
    const normalizedScore = score > 1 ? score / 100 : score;
    if (normalizedScore >= 0.9) return "text-green-400";
    if (normalizedScore >= 0.7) return "text-yellow-400";
    return "text-red-400";
  };

  const getScoreBg = (score: number) => {
    const normalizedScore = score > 1 ? score / 100 : score;
    if (normalizedScore >= 0.9) return "bg-green-500/20 border-green-500/30";
    if (normalizedScore >= 0.7) return "bg-yellow-500/20 border-yellow-500/30";
    return "bg-red-500/20 border-red-500/30";
  };

  const getDisplayScore = (score: number) => {
    return score > 1 ? Math.round(score) : Math.round(score * 100);
  };

//   const formatDate = (dateString: string) => {
//     return new Date(dateString).toLocaleDateString('en-US', {
//       year: 'numeric',
//       month: 'short',
//       day: 'numeric'
//     });
//   };

  const handlePreviewResume = (resume: Resume) => {
    setPreviewResume(resume);
    setShowResumePreview(true);
  };

  const handleDownloadResume = (resume: Resume) => {
    window.open(`${API_ENDPOINTS.DOWNLOAD_RESUME}/${resume._id}`, '_blank');
  };

  const handleViewMatchDetails = (match: MatchWithDetails) => {
    setSelectedMatch(match);
    setShowMatchDetails(true);
  };

  return (
    <div className="min-h-screen bg-black">
      {/* Background Effects */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.02)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.02)_1px,transparent_1px)] bg-[size:50px_50px]"></div>
        <div className="absolute top-20 left-20 w-96 h-96 bg-white/5 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute bottom-20 right-20 w-80 h-80 bg-white/5 rounded-full blur-3xl animate-pulse delay-1000"></div>
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-white/3 rounded-full blur-3xl animate-pulse delay-500"></div>
      </div>

      <div className="relative z-10 min-h-screen">
        {/* Header */}
        <div className="bg-white/5 backdrop-blur-xl border-b border-white/10 sticky top-0 z-50">
          <div className="max-w-7xl mx-auto px-6 py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-6">
                <Button
                  variant="ghost"
                  onClick={() => navigate("/recruiter-dashboard")}
                  className="text-gray-300 hover:text-white hover:bg-white/10 transition-all duration-200 rounded-xl"
                >
                  <ArrowLeft className="mr-2 h-4 w-4" />
                  Back to Dashboard
                </Button>
                <div className="flex items-center space-x-3">
                  <div className="p-2 bg-gradient-to-r from-yellow-500/20 to-orange-500/20 rounded-xl">
                    <Star className="h-6 w-6 text-yellow-400" />
                  </div>
                  <h1 className="text-2xl font-bold text-white">AI Matches</h1>
                </div>
              </div>
              <div className="flex items-center space-x-3">
                <Button
                  onClick={() => navigate("/recruiter-send-emails")}
                  className="bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white shadow-lg transition-all duration-200 rounded-xl px-6 hover:shadow-green-500/25"
                >
                  <Mail className="mr-2 h-4 w-4" />
                  Send Emails
                </Button>
                <Button
                  onClick={() => navigate("/recruiter-schedule-interviews")}
                  className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white shadow-lg transition-all duration-200 rounded-xl px-6 hover:shadow-purple-500/25"
                >
                  <Calendar className="mr-2 h-4 w-4" />
                  Schedule Interviews
                </Button>
              </div>
            </div>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-6 py-8">
          {/* Stats Overview */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
            <div className="bg-gradient-to-br from-white/5 to-white/3 rounded-2xl p-6 border border-white/10 backdrop-blur-sm">
              <div className="flex items-center justify-between mb-4">
                <div className="p-3 bg-gradient-to-r from-yellow-500/20 to-orange-500/20 rounded-xl">
                  <Star className="h-6 w-6 text-yellow-400" />
                </div>
                <span className="text-2xl font-bold text-white">{matches.length}</span>
              </div>
              <h3 className="text-white font-semibold mb-1">Total Matches</h3>
              <p className="text-gray-400 text-sm">AI-generated matches</p>
            </div>

            <div className="bg-gradient-to-br from-white/5 to-white/3 rounded-2xl p-6 border border-white/10 backdrop-blur-sm">
              <div className="flex items-center justify-between mb-4">
                <div className="p-3 bg-gradient-to-r from-green-500/20 to-emerald-500/20 rounded-xl">
                  <CheckCircle className="h-6 w-6 text-green-400" />
                </div>
                <span className="text-2xl font-bold text-white">
                  {matches.filter(m => m.score >= 80).length}
                </span>
              </div>
              <h3 className="text-white font-semibold mb-1">High Scores</h3>
              <p className="text-gray-400 text-sm">80%+ matches</p>
            </div>

            <div className="bg-gradient-to-br from-white/5 to-white/3 rounded-2xl p-6 border border-white/10 backdrop-blur-sm">
              <div className="flex items-center justify-between mb-4">
                <div className="p-3 bg-gradient-to-r from-blue-500/20 to-cyan-500/20 rounded-xl">
                  <Mail className="h-6 w-6 text-blue-400" />
                </div>
                <span className="text-2xl font-bold text-white">
                  {matches.filter(m => m.email_status === "Sent").length}
                </span>
              </div>
              <h3 className="text-white font-semibold mb-1">Emails Sent</h3>
              <p className="text-gray-400 text-sm">Notifications sent</p>
            </div>

            <div className="bg-gradient-to-br from-white/5 to-white/3 rounded-2xl p-6 border border-white/10 backdrop-blur-sm">
              <div className="flex items-center justify-between mb-4">
                <div className="p-3 bg-gradient-to-r from-purple-500/20 to-pink-500/20 rounded-xl">
                  <Calendar className="h-6 w-6 text-purple-400" />
                </div>
                <span className="text-2xl font-bold text-white">
                  {matches.filter(m => m.interview_status !== "NOT_SORT_LISTED_YET").length}
                </span>
              </div>
              <h3 className="text-white font-semibold mb-1">Interviews</h3>
              <p className="text-gray-400 text-sm">Scheduled interviews</p>
            </div>
          </div>

          {/* Search and Filters */}
          <div className="bg-gradient-to-br from-white/5 to-white/3 rounded-2xl p-6 border border-white/10 backdrop-blur-sm mb-8">
            <div className="flex flex-col lg:flex-row gap-4">
              <div className="relative flex-1">
                <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search by candidate name, email, job title, or company..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-12 pr-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder-gray-400 focus:border-yellow-500 focus:outline-none focus:ring-2 focus:ring-yellow-500/20 transition-all duration-200"
                />
              </div>
              <div className="flex items-center space-x-3">
                <Filter className="h-5 w-5 text-gray-400" />
                <select
                  value={filterScore}
                  onChange={(e) => setFilterScore(e.target.value as "all" | "high" | "medium" | "low")}
                  className="px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white focus:border-yellow-500 focus:outline-none focus:ring-2 focus:ring-yellow-500/20 transition-all duration-200"
                >
                  <option value="all">All Scores</option>
                  <option value="high">High (80%+)</option>
                  <option value="medium">Medium (60-79%)</option>
                  <option value="low">Low (&lt;60%)</option>
                </select>
                <select
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value as "all" | "pending" | "sent")}
                  className="px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white focus:border-yellow-500 focus:outline-none focus:ring-2 focus:ring-yellow-500/20 transition-all duration-200"
                >
                  <option value="all">All Status</option>
                  <option value="pending">Pending</option>
                  <option value="sent">Sent</option>
                </select>
              </div>
            </div>
          </div>

          {/* Matches Grid */}
          {filteredMatches.length === 0 ? (
            <div className="bg-gradient-to-br from-white/5 to-white/3 rounded-2xl p-12 border border-white/10 backdrop-blur-sm text-center">
              <div className="p-6 bg-gray-800/30 rounded-full w-fit mx-auto mb-6">
                <Star className="h-16 w-16 text-gray-600" />
              </div>
              <h3 className="text-2xl font-bold text-white mb-3">No matches found</h3>
              <p className="text-gray-400 text-lg mb-6">
                {searchTerm || filterScore !== "all" || filterStatus !== "all" 
                  ? "Try adjusting your search or filters" 
                  : "Run AI matching to find suitable candidates"}
              </p>
              {!searchTerm && filterScore === "all" && filterStatus === "all" && (
                <Button
                  onClick={() => navigate("/recruiter-dashboard")}
                  className="bg-gradient-to-r from-yellow-600 to-orange-600 hover:from-yellow-700 hover:to-orange-700 text-white px-8 py-3 rounded-xl text-lg hover:shadow-yellow-500/25"
                >
                  <Zap className="mr-2 h-5 w-5" />
                  Go to Dashboard
                </Button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {filteredMatches.map((match) => (
                <div key={match._id} className={`rounded-xl p-6 border transition-all duration-200 hover:shadow-lg hover:scale-105 ${getScoreBg(match.score)}`}>
                  {/* Header with Score and Candidate */}
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center space-x-3">
                      <div className={`p-3 rounded-xl ${getScoreBg(match.score)}`}>
                        <Star className={`h-6 w-6 ${getScoreColor(match.score)}`} />
                      </div>
                      <div>
                        <span className={`font-bold text-2xl ${getScoreColor(match.score)}`}>
                          {getDisplayScore(match.score)}%
                        </span>
                        <p className="text-gray-400 text-sm">Match Score</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-white font-semibold text-lg">{match.candidate_name}</p>
                      <p className="text-gray-400 text-sm">{match.candidate_email}</p>
                    </div>
                  </div>

                  {/* Job Description Info */}
                  <div className="bg-white/5 rounded-xl p-4 mb-4 border border-white/10">
                    <div className="flex items-center space-x-2 mb-3">
                      <FileText className="h-5 w-5 text-blue-400" />
                      <h4 className="text-white font-semibold">Position Applied</h4>
                    </div>
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-gray-400 text-sm">Job Title:</span>
                        <span className="text-white font-medium">{match.jd?.title || match.jd?.job_title || match.jd?.filename || match.job_title}</span>
                      </div>
                      {match.jd?.company && (
                        <div className="flex items-center justify-between">
                          <span className="text-gray-400 text-sm">Company:</span>
                          <span className="text-white font-medium">{match.jd.company}</span>
                        </div>
                      )}
                      {match.jd?.location && (
                        <div className="flex items-center justify-between">
                          <span className="text-gray-400 text-sm">Location:</span>
                          <span className="text-white font-medium">{match.jd.location}</span>
                        </div>
                      )}
                      <div className="flex items-center justify-between">
                        <span className="text-gray-400 text-sm">Experience Level:</span>
                        <span className="text-white font-medium">{match.jd?.experience_level || "Not specified"}</span>
                      </div>
                    </div>
                  </div>

                  {/* AI Analysis Preview */}
                  <div className="bg-gradient-to-br from-white/5 to-white/3 rounded-xl p-4 mb-4 border border-white/10">
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center space-x-2">
                        <Zap className="h-5 w-5 text-yellow-400" />
                        <h4 className="text-white font-semibold">AI Analysis</h4>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleViewMatchDetails(match)}
                        className="text-yellow-400 hover:text-yellow-300 hover:bg-yellow-500/10"
                      >
                        View Full
                      </Button>
                    </div>
                    <div className="bg-white/5 rounded-lg p-3 border border-white/10">
                      <p className="text-gray-200 text-sm leading-relaxed line-clamp-3">
                        {match.explanation}
                      </p>
                    </div>
                  </div>

                  {/* Status Summary */}
                  <div className="bg-gradient-to-br from-white/5 to-white/3 rounded-xl p-4 mb-4 border border-white/10">
                    <div className="flex items-center space-x-2 mb-3">
                      <BarChart3 className="h-5 w-5 text-purple-400" />
                      <h4 className="text-white font-semibold">Status</h4>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="flex items-center justify-between p-3 bg-white/5 rounded-lg border border-white/10">
                        <div className="flex items-center space-x-2">
                          <Mail className="h-4 w-4 text-blue-400" />
                          <span className="text-gray-400 text-sm">Email</span>
                        </div>
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                          match.email_status === "Sent" 
                            ? "bg-green-500/20 text-green-400 border border-green-500/30"
                            : "bg-yellow-500/20 text-yellow-400 border border-yellow-500/30"
                        }`}>
                          {match.email_status}
                        </span>
                      </div>
                      <div className="flex items-center justify-between p-3 bg-white/5 rounded-lg border border-white/10">
                        <div className="flex items-center space-x-2">
                          <Calendar className="h-4 w-4 text-purple-400" />
                          <span className="text-gray-400 text-sm">Interview</span>
                        </div>
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                          match.interview_status === "SCHEDULED" 
                            ? "bg-blue-500/20 text-blue-400 border border-blue-500/30"
                            : match.interview_status === "COMPLETED"
                            ? "bg-green-500/20 text-green-400 border border-green-500/30"
                            : "bg-gray-500/20 text-gray-400 border border-gray-500/30"
                        }`}>
                          {match.interview_status === "NOT_SORT_LISTED_YET" ? "Not Scheduled" : match.interview_status}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center justify-between pt-4 border-t border-white/10">
                    <div className="flex items-center space-x-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handlePreviewResume(match.resume!)}
                        className="border-white/20 text-black bg-white hover:bg-black hover:text-white hover:border-white transition-all duration-200"
                        title="Preview Resume"
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleDownloadResume(match.resume!)}
                        className="border-white/20 text-black bg-white hover:bg-black hover:text-white hover:border-white transition-all duration-200"
                        title="Download Resume"
                      >
                        <Download className="h-4 w-4" />
                      </Button>
                    </div>
                    <div className="flex items-center space-x-2">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                        match.email_status === "Sent" 
                          ? "bg-green-500/20 text-green-400 border border-green-500/30"
                          : "bg-yellow-500/20 text-yellow-400 border border-yellow-500/30"
                      }`}>
                        <Mail className="h-3 w-3 inline mr-1" />
                        {match.email_status}
                      </span>
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                        match.interview_status === "SCHEDULED" 
                          ? "bg-blue-500/20 text-blue-400 border border-blue-500/30"
                          : match.interview_status === "COMPLETED"
                          ? "bg-green-500/20 text-green-400 border border-green-500/30"
                          : "bg-gray-500/20 text-gray-400 border border-gray-500/30"
                      }`}>
                        <Calendar className="h-3 w-3 inline mr-1" />
                        {match.interview_status === "NOT_SORT_LISTED_YET" ? "Not Scheduled" : match.interview_status}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Match Details Modal */}
      {showMatchDetails && selectedMatch && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-6">
          <div className="bg-gradient-to-br from-white/5 to-white/3 rounded-2xl border border-white/10 backdrop-blur-sm w-full max-w-4xl max-h-[90vh] overflow-hidden">
            {/* Modal Header */}
            <div className="flex items-center justify-between p-6 border-b border-white/10">
              <div className="flex items-center space-x-3">
                <div className="p-2 bg-yellow-500/20 rounded-xl">
                  <Star className="h-6 w-6 text-yellow-400" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-white">Match Details</h2>
                  <p className="text-gray-400 text-sm">{selectedMatch.candidate_name} - {selectedMatch.jd?.title || selectedMatch.jd?.job_title}</p>
                </div>
              </div>
              <Button
                variant="ghost"
                onClick={() => setShowMatchDetails(false)}
                className="text-gray-400 hover:text-white hover:bg-white/10"
              >
                <X className="h-5 w-5" />
              </Button>
            </div>

            {/* Modal Content */}
            <div className="p-6 overflow-y-auto max-h-[calc(90vh-120px)]">
              {/* Score and Status */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                <div className="bg-white/5 rounded-xl p-4 border border-white/10">
                  <div className="flex items-center space-x-2 mb-2">
                    <Star className="h-5 w-5 text-yellow-400" />
                    <span className="text-gray-400 text-sm">Match Score</span>
                  </div>
                  <span className={`font-bold text-2xl ${getScoreColor(selectedMatch.score)}`}>
                    {getDisplayScore(selectedMatch.score)}%
                  </span>
                </div>
                <div className="bg-white/5 rounded-xl p-4 border border-white/10">
                  <div className="flex items-center space-x-2 mb-2">
                    <Mail className="h-5 w-5 text-blue-400" />
                    <span className="text-gray-400 text-sm">Email Status</span>
                  </div>
                  <span className={`font-bold text-lg ${
                    selectedMatch.email_status === "Sent" ? "text-green-400" : "text-yellow-400"
                  }`}>
                    {selectedMatch.email_status}
                  </span>
                </div>
                <div className="bg-white/5 rounded-xl p-4 border border-white/10">
                  <div className="flex items-center space-x-2 mb-2">
                    <Calendar className="h-5 w-5 text-purple-400" />
                    <span className="text-gray-400 text-sm">Interview Status</span>
                  </div>
                  <span className={`font-bold text-lg ${
                    selectedMatch.interview_status === "SCHEDULED" 
                      ? "text-blue-400"
                      : selectedMatch.interview_status === "COMPLETED"
                      ? "text-green-400"
                      : "text-gray-400"
                  }`}>
                    {selectedMatch.interview_status === "NOT_SORT_LISTED_YET" ? "Not Scheduled" : selectedMatch.interview_status}
                  </span>
                </div>
              </div>

              {/* Full AI Analysis */}
              <div className="bg-gradient-to-br from-white/5 to-white/3 rounded-xl p-6 border border-white/10 mb-6">
                <div className="flex items-center space-x-2 mb-4">
                  <Zap className="h-6 w-6 text-yellow-400" />
                  <h3 className="text-lg font-semibold text-white">Complete AI Analysis</h3>
                </div>
                <div className="bg-white/5 rounded-lg p-4 border border-white/10">
                  <p className="text-gray-200 text-sm leading-relaxed whitespace-pre-wrap">
                    {selectedMatch.explanation}
                  </p>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-end space-x-3 pt-6 border-t border-white/10">
                <Button
                  variant="ghost"
                  onClick={() => setShowMatchDetails(false)}
                  className="text-gray-400 hover:text-white hover:bg-white/10"
                >
                  Close
                </Button>
                <Button
                  onClick={() => navigate("/recruiter-send-emails")}
                  className="bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white"
                >
                  <Mail className="mr-2 h-4 w-4" />
                  Send Email
                </Button>
                <Button
                  onClick={() => navigate("/recruiter-schedule-interviews")}
                  className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white"
                >
                  <Calendar className="mr-2 h-4 w-4" />
                  Schedule Interview
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Resume Preview Modal */}
      {showResumePreview && previewResume && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-6">
          <div className="bg-gradient-to-br from-white/5 to-white/3 rounded-2xl border border-white/10 backdrop-blur-sm w-full max-w-5xl max-h-[90vh] overflow-hidden">
            {/* Modal Header */}
            <div className="flex items-center justify-between p-6 border-b border-white/10">
              <div className="flex items-center space-x-3">
                <div className="p-2 bg-purple-500/20 rounded-xl">
                  <FileText className="h-6 w-6 text-purple-400" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-white">{previewResume.filename}</h2>
                  <p className="text-gray-400 text-sm">Resume Preview</p>
                </div>
              </div>
              <div className="flex items-center space-x-3">
                <Button
                  variant="outline"
                  onClick={() => handleDownloadResume(previewResume)}
                  className="border-white/20 text-black bg-white hover:bg-black hover:text-white hover:border-white transition-all duration-200"
                >
                  <Download className="mr-2 h-4 w-4" />
                  Download
                </Button>
                <Button
                  variant="ghost"
                  onClick={() => setShowResumePreview(false)}
                  className="text-gray-400 hover:text-white hover:bg-white/10"
                >
                  <X className="h-5 w-5" />
                </Button>
              </div>
            </div>

            {/* Modal Content */}
            <div className="p-6 overflow-y-auto max-h-[calc(90vh-120px)]">
              {/* Resume Details */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                <div className="flex items-center text-gray-300">
                  <Mail className="h-5 w-5 mr-3 text-blue-400" />
                  <div>
                    <p className="text-gray-400 text-sm">Email</p>
                    <p className="text-white font-medium">{previewResume.email}</p>
                  </div>
                </div>
                <div className="flex items-center text-gray-300">
                  <Clock className="h-5 w-5 mr-3 text-yellow-400" />
                  <div>
                    <p className="text-gray-400 text-sm">Experience</p>
                    <p className="text-white font-medium">{previewResume.experience}</p>
                  </div>
                </div>
                <div className="flex items-center text-gray-300">
                  <UserCheck className="h-5 w-5 mr-3 text-green-400" />
                  <div>
                    <p className="text-gray-400 text-sm">Education</p>
                    <p className="text-white font-medium">{previewResume.graduation} - {previewResume.college_name}</p>
                  </div>
                </div>
                <div className="flex items-center text-gray-300">
                  <MapPin className="h-5 w-5 mr-3 text-purple-400" />
                  <div>
                    <p className="text-gray-400 text-sm">Preferred Location</p>
                    <p className="text-white font-medium">{previewResume.preferred_location}</p>
                  </div>
                </div>
              </div>

              {/* PDF Preview */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <FileText className="h-5 w-5 text-purple-400" />
                    <h3 className="text-lg font-semibold text-white">Resume Preview</h3>
                  </div>
                </div>
                <div className="bg-gradient-to-br from-white/5 to-white/3 rounded-xl border border-white/10 backdrop-blur-sm overflow-hidden">
                  <iframe
                    src={`${API_ENDPOINTS.PREVIEW_RESUME}/${previewResume._id}`}
                    className="w-full h-96 border-0"
                    title="Resume Preview"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
} 
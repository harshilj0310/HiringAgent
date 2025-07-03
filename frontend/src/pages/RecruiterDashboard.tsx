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
  Download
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

export default function RecruiterDashboard() {
  const navigate = useNavigate();
  const [resumes, setResumes] = useState<Resume[]>([]);
  const [matches, setMatches] = useState<Match[]>([]);
  const [loading, setLoading] = useState(false);
  const [matchingStatus, setMatchingStatus] = useState<'idle' | 'processing' | 'completed'>('idle');
  const [message, setMessage] = useState("");

  // Only show matches with score > 70 (or 0.7 if 0-1)
  const SCORE_THRESHOLD = 50;
  const filteredMatches = matches.filter((m) => {
    const scorePercent = m.score > 1 ? m.score : m.score * 100;
    return scorePercent > SCORE_THRESHOLD;
  });

  // Load data from APIs
  useEffect(() => {
    loadResumes();
    loadMatches();
  }, []);

  const loadResumes = async () => {
    try {
      const data = await apiRequest(API_ENDPOINTS.GET_RESUMES);
      setResumes(data.resumes || []);
    } catch (error) {
      console.error('Failed to load resumes:', error);
      // Keep mock data for demo if API fails
    }
  };

  const loadMatches = async () => {
    try {
      const data = await apiRequest(API_ENDPOINTS.GET_MATCHES);
      setMatches(data.matches || []);
    } catch (error) {
      console.error('Failed to load matches:', error);
      // Keep empty for demo if API fails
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
    if (normalizedScore >= 0.9) return "text-green-400";
    if (normalizedScore >= 0.7) return "text-yellow-400";
    return "text-red-400";
  };

  const getScoreBg = (score: number) => {
    // Handle score as percentage (0-1) or raw percentage (0-100)
    const normalizedScore = score > 1 ? score / 100 : score;
    if (normalizedScore >= 0.9) return "bg-green-500/10 border-green-500/20";
    if (normalizedScore >= 0.7) return "bg-yellow-500/10 border-yellow-500/20";
    return "bg-red-500/10 border-red-500/20";
  };

  const getDisplayScore = (score: number) => {
    // If score is already a percentage (0-1), multiply by 100
    // If score is already 0-100, use as is
    return score > 1 ? Math.round(score) : Math.round(score * 100);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-black">
      {/* Background Effects */}
      <div className="absolute inset-0">
        <div className="absolute top-20 left-20 w-96 h-96 bg-purple-500/10 rounded-full blur-3xl"></div>
        <div className="absolute bottom-20 right-20 w-80 h-80 bg-blue-500/10 rounded-full blur-3xl"></div>
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-indigo-500/5 rounded-full blur-3xl"></div>
      </div>

      <div className="relative z-10 min-h-screen p-6">
        <div className="max-w-7xl mx-auto">
          {/* Header */}
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center space-x-4">
              <Button
                variant="ghost"
                onClick={() => navigate("/")}
                className="text-gray-400 hover:text-white hover:bg-white/10 transition-all duration-200"
              >
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back to Home
              </Button>
              <div className="flex items-center space-x-3">
                <div className="p-2 bg-purple-500/20 rounded-lg">
                  <Building2 className="h-6 w-6 text-purple-400" />
                </div>
                <div>
                  <h1 className="text-2xl font-bold text-white">Recruiter Dashboard</h1>
                  <p className="text-gray-400 text-sm">Manage your hiring process</p>
                </div>
              </div>
            </div>
            <div className="flex items-center space-x-3">
              <Button
                onClick={() => navigate("/jd-builder")}
                className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 shadow-lg hover:shadow-purple-500/25 transition-all duration-200"
              >
                <FileText className="mr-2 h-4 w-4" />
                Create JD
              </Button>
              <Button
                onClick={() => navigate("/recruiter")}
                variant="outline"
                className="border-gray-600 text-gray-300 hover:bg-gray-700 hover:text-white transition-all duration-200"
              >
                Upload JD File
              </Button>
            </div>
          </div>

          {/* Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
            <div className="glass-effect rounded-xl p-6 hover:bg-white/5 transition-all duration-300 border border-white/10">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-400 text-sm font-medium">Total Resumes</p>
                  <p className="text-3xl font-bold text-white mt-1">{resumes.length}</p>
                  <p className="text-gray-500 text-xs mt-1">Applications received</p>
                </div>
                <div className="p-3 bg-blue-500/20 rounded-lg">
                  <Users className="h-8 w-8 text-blue-400" />
                </div>
              </div>
            </div>
            
            <div 
              onClick={() => filteredMatches.length > 0 && navigate("/recruiter-send-emails")}
              className={`glass-effect rounded-xl p-6 transition-all duration-300 border border-white/10 ${
                filteredMatches.length > 0 ? 'cursor-pointer hover:bg-white/5 hover:scale-105 hover:shadow-lg hover:shadow-yellow-500/20' : 'opacity-75'
              }`}
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-400 text-sm font-medium">Matches Found</p>
                  <p className="text-3xl font-bold text-white mt-1">{filteredMatches.length}</p>
                  <p className="text-gray-500 text-xs mt-1">AI-powered matches</p>
                </div>
                <div className="p-3 bg-yellow-500/20 rounded-lg">
                  <Star className="h-8 w-8 text-yellow-400" />
                </div>
              </div>
              {filteredMatches.length > 0 && (
                <div className="mt-3 pt-3 border-t border-white/10">
                  <p className="text-xs text-blue-400 font-medium flex items-center">
                    <Mail className="h-3 w-3 mr-1" />
                    Click to send emails
                  </p>
                </div>
              )}
            </div>
            
            <div 
              onClick={() => matches.filter(m => m.email_status === "Sent").length > 0 && navigate("/recruiter-schedule-interviews")}
              className={`glass-effect rounded-xl p-6 transition-all duration-300 border border-white/10 ${
                matches.filter(m => m.email_status === "Sent").length > 0 ? 'cursor-pointer hover:bg-white/5 hover:scale-105 hover:shadow-lg hover:shadow-green-500/20' : 'opacity-75'
              }`}
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-400 text-sm font-medium">Emails Sent</p>
                  <p className="text-3xl font-bold text-white mt-1">
                    {matches.filter(m => m.email_status === "Sent").length}
                  </p>
                  <p className="text-gray-500 text-xs mt-1">Notifications sent</p>
                </div>
                <div className="p-3 bg-green-500/20 rounded-lg">
                  <Mail className="h-8 w-8 text-green-400" />
                </div>
              </div>
              {matches.filter(m => m.email_status === "Sent").length > 0 && (
                <div className="mt-3 pt-3 border-t border-white/10">
                  <p className="text-xs text-purple-400 font-medium flex items-center">
                    <Calendar className="h-3 w-3 mr-1" />
                    Click to schedule interviews
                  </p>
                </div>
              )}
            </div>
            
            <div className="glass-effect rounded-xl p-6 border border-white/10">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-400 text-sm font-medium">Interviews</p>
                  <p className="text-3xl font-bold text-white mt-1">
                    {matches.filter(m => m.interview_status !== "NOT_SORT_LISTED_YET").length}
                  </p>
                  <p className="text-gray-500 text-xs mt-1">Scheduled meetings</p>
                </div>
                <div className="p-3 bg-purple-500/20 rounded-lg">
                  <Calendar className="h-8 w-8 text-purple-400" />
                </div>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="glass-effect rounded-xl p-6 mb-8 border border-white/10">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-xl font-semibold text-white">Quick Actions</h2>
                <p className="text-gray-400 text-sm">Manage your hiring workflow</p>
              </div>
              <div className="flex items-center space-x-2">
                <Zap className="h-5 w-5 text-yellow-400" />
                <span className="text-yellow-400 text-sm font-medium">AI Powered</span>
              </div>
            </div>
            <div className="flex flex-wrap gap-4">
              <Button
                onClick={handleTriggerMatching}
                disabled={loading || matchingStatus === 'processing'}
                className="bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 shadow-lg hover:shadow-blue-500/25 transition-all duration-200 px-6 py-3"
              >
                {loading ? (
                  <>
                    <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                    Processing Matches...
                  </>
                ) : (
                  <>
                    <Zap className="mr-2 h-5 w-5" />
                    Trigger AI Matching
                  </>
                )}
              </Button>

              {matchingStatus === 'completed' && (
                <>
                  <Button
                    onClick={() => navigate("/recruiter-send-emails")}
                    className="bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 shadow-lg hover:shadow-green-500/25 transition-all duration-200 px-6 py-3"
                  >
                    <Mail className="mr-2 h-5 w-5" />
                    Send Emails to Matches
                  </Button>

                  <Button
                    onClick={() => navigate("/recruiter-schedule-interviews")}
                    className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 shadow-lg hover:shadow-purple-500/25 transition-all duration-200 px-6 py-3"
                  >
                    <Calendar className="mr-2 h-5 w-5" />
                    Schedule Interviews
                  </Button>
                </>
              )}
            </div>
          </div>

          {/* Status Message */}
          {message && (
            <div className={`mb-6 p-4 rounded-xl border backdrop-blur-sm ${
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

          {/* Resumes and Matches Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Applied Resumes - Left Side */}
            <div className="glass-effect rounded-xl p-6 border border-white/10">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h2 className="text-xl font-semibold text-white">Applied Resumes</h2>
                  <p className="text-gray-400 text-sm">Candidate applications</p>
                </div>
                <div className="p-2 bg-blue-500/20 rounded-lg">
                  <FileText className="h-5 w-5 text-blue-400" />
                </div>
              </div>
              
              {resumes.length === 0 ? (
                <div className="text-center py-16">
                  <div className="p-4 bg-gray-800/30 rounded-full w-fit mx-auto mb-4">
                    <FileText className="h-12 w-12 text-gray-600" />
                  </div>
                  <p className="text-gray-400 text-lg font-medium">No resumes uploaded yet</p>
                  <p className="text-gray-500 text-sm mt-2">Resumes will appear here once job aspirants apply</p>
                </div>
              ) : (
                <div className="space-y-4 max-h-96 overflow-y-auto">
                  {resumes.map((resume) => (
                    <div key={resume._id} className="bg-gray-800/30 rounded-lg p-4 border border-gray-700/50 hover:border-gray-600/50 transition-all duration-200">
                      <div className="flex items-center justify-between">
                        <div className="flex-1">
                          <h3 className="text-lg font-semibold text-white mb-3">{resume.filename}</h3>
                          
                          <div className="grid grid-cols-1 gap-2 text-sm">
                            <div className="flex items-center space-x-2">
                              <Mail className="h-4 w-4 text-gray-400" />
                              <span className="text-gray-400">Email:</span>
                              <span className="text-white">{resume.email}</span>
                            </div>
                            <div className="flex items-center space-x-2">
                              <Clock className="h-4 w-4 text-gray-400" />
                              <span className="text-gray-400">Experience:</span>
                              <span className="text-white">{resume.experience}</span>
                            </div>
                            <div className="flex items-center space-x-2">
                              <Building2 className="h-4 w-4 text-gray-400" />
                              <span className="text-gray-400">Education:</span>
                              <span className="text-white">{resume.graduation}</span>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center space-x-2 ml-4">
                          <Button variant="outline" size="sm" className="border-gray-600 text-gray-300 hover:bg-gray-700 hover:text-white transition-all duration-200">
                            <Eye className="h-4 w-4" />
                          </Button>
                          <Button variant="outline" size="sm" className="border-gray-600 text-gray-300 hover:bg-gray-700 hover:text-white transition-all duration-200">
                            <Download className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Matches Found - Right Side */}
            <div className="glass-effect rounded-xl p-6 border border-white/10">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h2 className="text-xl font-semibold text-white">AI Matches</h2>
                  <p className="text-gray-400 text-sm">Smart candidate matching</p>
                </div>
                <div className="p-2 bg-yellow-500/20 rounded-lg">
                  <Star className="h-5 w-5 text-yellow-400" />
                </div>
              </div>
              
              {matches.length === 0 ? (
                <div className="text-center py-16">
                  <div className="p-4 bg-gray-800/30 rounded-full w-fit mx-auto mb-4">
                    <Star className="h-12 w-12 text-gray-600" />
                  </div>
                  <p className="text-gray-400 text-lg font-medium">No matches yet</p>
                  <p className="text-gray-500 text-sm mt-2">Click "Trigger AI Matching" to find suitable candidates</p>
                  <Button
                    onClick={handleTriggerMatching}
                    disabled={loading}
                    className="mt-4 bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700"
                  >
                    <Zap className="mr-2 h-5 w-5" />
                    Start Matching
                  </Button>
                </div>
              ) : (
                <div className="space-y-4 max-h-96 overflow-y-auto">
                  {matches.map((match) => (
                    <div key={match._id} className={`rounded-lg p-4 border transition-all duration-200 hover:shadow-lg ${getScoreBg(match.score)}`}>
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center space-x-3">
                          <div className="flex items-center space-x-2">
                            <div className={`p-2 rounded-lg ${getScoreBg(match.score)}`}>
                              <Star className={`h-5 w-5 ${getScoreColor(match.score)}`} />
                            </div>
                            <div>
                              <span className={`font-bold text-xl ${getScoreColor(match.score)}`}>
                                {getDisplayScore(match.score)}%
                              </span>
                              <p className="text-xs text-gray-400">Match Score</p>
                            </div>
                          </div>
                        </div>
                      </div>
                      
                      <div className="mb-3">
                        <p className="text-white font-medium text-lg">{match.candidate_name}</p>
                        <p className="text-gray-400 text-sm flex items-center mt-1">
                          <Mail className="h-3 w-3 mr-1" />
                          {match.candidate_email}
                        </p>
                      </div>
                      
                      <div className="mb-4">
                        <p className="text-gray-300 text-sm leading-relaxed">{match.explanation}</p>
                      </div>
                      
                      <div className="flex items-center justify-between pt-3 border-t border-gray-600/50">
                        <div className="flex items-center space-x-3 text-xs">
                          <span className={`px-3 py-1 rounded-full font-medium ${
                            match.email_status === "Sent" 
                              ? "bg-green-500/20 text-green-400 border border-green-500/30" 
                              : "bg-gray-500/20 text-gray-400 border border-gray-500/30"
                          }`}>
                            Email: {match.email_status}
                          </span>
                          <span className={`px-3 py-1 rounded-full font-medium ${
                            match.interview_status !== "NOT_SORT_LISTED_YET" 
                              ? "bg-purple-500/20 text-purple-400 border border-purple-500/30" 
                              : "bg-gray-500/20 text-gray-400 border border-gray-500/30"
                          }`}>
                            Interview: {match.interview_status === "NOT_SORT_LISTED_YET" ? "Pending" : match.interview_status}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { useNavigate } from "react-router-dom";
import { 
  ArrowLeft, 
  Mail, 
  CheckCircle, 
  AlertCircle, 
  Loader2, 
  Star,
  Send,
  Users,
  Filter,
  Clock,
  Calendar,
  Settings,
  RefreshCw
} from "lucide-react";
import { apiRequest, API_ENDPOINTS } from "@/lib/api";

interface Match {
  _id: string;
  resume_filename: string;
  candidate_name: string;
  email: string;
  score: number;
  explanation: string;
  email_status: string;
  interview_status: string;
  job_title: string;
  threshold_met: boolean;
  has_interview_slots?: boolean;
  proposed_slots?: string[];
  confirmed_slot?: string;
}

interface MatchStats {
  total_matches: number;
  above_threshold: number;
  pending_emails: number;
  emails_sent: number;
  interviews_scheduled: number;
  interviews_confirmed: number;
}

export default function RecruiterSendEmails() {
  const navigate = useNavigate();
  const [fromEmail, setFromEmail] = useState("");
  const [selectedMatches, setSelectedMatches] = useState<Set<string>>(new Set());
  const [proceed, setProceed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadingData, setLoadingData] = useState(true);
  const [message, setMessage] = useState("");
  const [pendingMatches, setPendingMatches] = useState<Match[]>([]);
  const [sentMatches, setSentMatches] = useState<Match[]>([]);
  const [scheduledMatches, setScheduledMatches] = useState<Match[]>([]);
  const [scoreThreshold, setScoreThreshold] = useState(50);
  const [stats, setStats] = useState<MatchStats>({
    total_matches: 0,
    above_threshold: 0,
    pending_emails: 0,
    emails_sent: 0,
    interviews_scheduled: 0,
    interviews_confirmed: 0
  });
  const [activeTab, setActiveTab] = useState<'pending' | 'sent' | 'scheduled'>('pending');
  const [autoEmailEnabled, setAutoEmailEnabled] = useState(false);

  // Load all data on component mount
  useEffect(() => {
    loadAllData();
    loadRecruiterSettings();
  }, []);

  const loadRecruiterSettings = async () => {
    try {
      const data = await apiRequest(API_ENDPOINTS.GET_RECRUITER_SETTINGS);
      setAutoEmailEnabled(data.auto_email_enabled || false);
      setFromEmail(data.recruiter_email || "");
    } catch (error) {
      console.error('Failed to load recruiter settings:', error);
    }
  };

  const loadAllData = async () => {
    setLoadingData(true);
    try {
      // Load threshold
      const thresholdData = await apiRequest(API_ENDPOINTS.GET_MATCHING_THRESHOLD);
      setScoreThreshold(thresholdData.threshold || 50);

      // Load all matches with status
      const allData = await apiRequest(API_ENDPOINTS.GET_ALL_MATCHES_WITH_STATUS);
      setStats(allData.stats || stats);

      // Load pending matches
      const pendingData = await apiRequest(API_ENDPOINTS.GET_PENDING_EMAIL_MATCHES);
      setPendingMatches(pendingData.matches || []);

      // Load sent matches
      const sentData = await apiRequest(API_ENDPOINTS.GET_SENT_EMAIL_MATCHES);
      setSentMatches(sentData.matches || []);

      // Load scheduled matches
      const scheduledData = await apiRequest(API_ENDPOINTS.GET_SCHEDULED_INTERVIEWS);
      setScheduledMatches(scheduledData.matches || []);

    } catch (error) {
      console.error('Failed to load data:', error);
      setMessage("Failed to load candidate data. Please try again.");
    } finally {
      setLoadingData(false);
    }
  };

  const handleMatchSelection = (matchId: string, checked: boolean) => {
    const newSelected = new Set(selectedMatches);
    if (checked) {
      newSelected.add(matchId);
    } else {
      newSelected.delete(matchId);
    }
    setSelectedMatches(newSelected);
  };

  const handleSelectAll = (matches: Match[], checked: boolean) => {
    const newSelected = new Set(selectedMatches);
    if (checked) {
      matches.forEach(match => newSelected.add(match._id));
    } else {
      matches.forEach(match => newSelected.delete(match._id));
    }
    setSelectedMatches(newSelected);
  };

  const getScoreColor = (score: number) => {
    const normalizedScore = score > 1 ? score : score * 100;
    if (normalizedScore >= 90) return "text-green-400";
    if (normalizedScore >= 70) return "text-yellow-400";
    return "text-red-400";
  };

  const getScoreBg = (score: number) => {
    const normalizedScore = score > 1 ? score : score * 100;
    if (normalizedScore >= 90) return "bg-green-500/10 border-green-500/20";
    if (normalizedScore >= 70) return "bg-yellow-500/10 border-yellow-500/20";
    return "bg-red-500/10 border-red-500/20";
  };

  const getDisplayScore = (score: number) => {
    return score > 1 ? Math.round(score) : Math.round(score * 100);
  };

  const getStatusBadge = (emailStatus: string, interviewStatus: string) => {
    if (emailStatus === "Pending") {
      return <span className="px-2 py-1 bg-yellow-500/20 text-yellow-400 rounded-full text-xs">Pending Email</span>;
    }
    if (emailStatus === "Sent") {
      if (interviewStatus === "CONGRATULATIONS_SENT") {
        return <span className="px-2 py-1 bg-blue-500/20 text-blue-400 rounded-full text-xs">Email Sent</span>;
      }
      if (interviewStatus === "SLOT_SELECTION_SENT") {
        return <span className="px-2 py-1 bg-purple-500/20 text-purple-400 rounded-full text-xs">Awaiting Slot Selection</span>;
      }
      if (interviewStatus === "SCHEDULED") {
        return <span className="px-2 py-1 bg-green-500/20 text-green-400 rounded-full text-xs">Interview Scheduled</span>;
      }
    }
    return <span className="px-2 py-1 bg-gray-500/20 text-gray-400 rounded-full text-xs">Unknown</span>;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!fromEmail || selectedMatches.size === 0 || !proceed) {
      setMessage("Please fill all fields, select matches, and confirm to proceed.");
      return;
    }

    setLoading(true);
    setMessage("");

    try {
      const formData = new FormData();
      formData.append('from_email', fromEmail);
      formData.append('proceed', proceed ? 'on' : 'off');
      
      Array.from(selectedMatches).forEach(matchId => {
        formData.append('matches', matchId);
      });

      await apiRequest(API_ENDPOINTS.SEND_EMAILS, {
        method: "POST",
        body: formData,
      });

      setMessage(`Emails sent successfully to ${selectedMatches.size} candidates!`);
      
      // Reset form and reload data
      setSelectedMatches(new Set());
      setProceed(false);
      setTimeout(() => {
        loadAllData();
      }, 1000);
      
    } catch (error: unknown) {
      if (typeof error === 'object' && error && 'message' in error) {
        setMessage((error as { message?: string }).message || "Error sending emails. Please try again.");
      } else {
        setMessage("Error sending emails. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  const getCurrentMatches = () => {
    switch (activeTab) {
      case 'pending': return pendingMatches;
      case 'sent': return sentMatches;
      case 'scheduled': return scheduledMatches;
      default: return pendingMatches;
    }
  };

  const getSelectedCount = () => {
    const currentMatches = getCurrentMatches();
    return currentMatches.filter(match => selectedMatches.has(match._id)).length;
  };

  return (
    <div className="min-h-screen bg-black relative">
      <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.02)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.02)_1px,transparent_1px)] bg-[size:50px_50px] pointer-events-none z-0" />
      <div className="relative z-10 min-h-screen p-6">
        <div className="max-w-7xl mx-auto">
          {/* Header */}
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center space-x-4">
              <Button
                variant="ghost"
                onClick={() => navigate("/recruiter-dashboard")}
                className="text-gray-400 hover:text-white hover:bg-white/10"
              >
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back to Dashboard
              </Button>
              <div className="flex items-center space-x-2">
                <Mail className="h-6 w-6 text-green-400" />
                <h1 className="text-2xl font-bold text-white">Email Management</h1>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              {autoEmailEnabled && (
                <div className="flex items-center space-x-2 bg-green-500/10 border border-green-500/20 rounded-lg px-3 py-2">
                  <CheckCircle className="h-4 w-4 text-green-400" />
                  <span className="text-green-400 text-sm">Auto-Email Enabled</span>
                </div>
              )}
              <Button
                variant="outline"
                onClick={loadAllData}
                disabled={loadingData}
                className="border-blue-500/30 text-blue-400 bg-blue-500/10 hover:bg-blue-500/20 hover:border-blue-500/40 hover:text-blue-300"
              >
                {loadingData ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
              </Button>
            </div>
          </div>

          {/* Stats Dashboard */}
          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-8">
            <div className="glass-effect rounded-xl p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-400 text-xs">Total Matches</p>
                  <p className="text-xl font-bold text-white">{stats.total_matches}</p>
                </div>
                <Users className="h-6 w-6 text-blue-400" />
              </div>
            </div>
            
            <div className="glass-effect rounded-xl p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-400 text-xs">Above Threshold</p>
                  <p className="text-xl font-bold text-white">{stats.above_threshold}</p>
                </div>
                <Star className="h-6 w-6 text-yellow-400" />
              </div>
            </div>
            
            <div className="glass-effect rounded-xl p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-400 text-xs">Pending Emails</p>
                  <p className="text-xl font-bold text-white">{stats.pending_emails}</p>
                </div>
                <Clock className="h-6 w-6 text-orange-400" />
              </div>
            </div>
            
            <div className="glass-effect rounded-xl p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-400 text-xs">Emails Sent</p>
                  <p className="text-xl font-bold text-white">{stats.emails_sent}</p>
                </div>
                <Send className="h-6 w-6 text-green-400" />
              </div>
            </div>
            
            <div className="glass-effect rounded-xl p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-400 text-xs">Interviews Scheduled</p>
                  <p className="text-xl font-bold text-white">{stats.interviews_scheduled}</p>
                </div>
                <Calendar className="h-6 w-6 text-purple-400" />
              </div>
            </div>
            
            <div className="glass-effect rounded-xl p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-400 text-xs">Interviews Confirmed</p>
                  <p className="text-xl font-bold text-white">{stats.interviews_confirmed}</p>
                </div>
                <CheckCircle className="h-6 w-6 text-emerald-400" />
              </div>
            </div>
          </div>

          {/* Threshold Info */}
          <div className="glass-effect rounded-xl p-4 mb-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <Settings className="h-5 w-5 text-blue-400" />
                <span className="text-white">Current Matching Threshold: <strong>{scoreThreshold}%</strong></span>
                <span className="text-gray-400">- Only candidates above this threshold are shown</span>
              </div>
              <Button
                onClick={() => navigate("/recruiter-settings")}
                className="bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 text-white shadow-lg transition-all duration-200 rounded-xl flex items-center group"
              >
                <Settings className="h-4 w-4 mr-2 text-white" />
                Settings
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
            {/* Email Form */}
            <div className="lg:col-span-1">
              <div className="glass-effect rounded-xl p-6">
                <h2 className="text-xl font-semibold text-white mb-6">Email Configuration</h2>
                
                <form onSubmit={handleSubmit} className="space-y-6">
                  <div className="space-y-2">
                    <Label className="text-gray-300">From Email Address</Label>
                    <Input
                      type="email"
                      value={fromEmail}
                      onChange={(e) => setFromEmail(e.target.value)}
                      placeholder="hr@company.com"
                      required
                      className="bg-gray-800/50 border-gray-600 text-white placeholder-gray-400"
                    />
                    <p className="text-gray-500 text-xs">This will be the sender email address</p>
                  </div>

                  <div className="space-y-4">
                    <Label className="text-gray-300">Selection Summary</Label>
                    <div className="bg-gray-800/30 rounded-lg p-4 border border-gray-700">
                      <div className="space-y-2">
                        <div className="flex justify-between text-sm">
                          <span className="text-gray-400">Selected from {activeTab}:</span>
                          <span className="text-white">{getSelectedCount()}</span>
                        </div>
                        <div className="flex justify-between text-sm">
                          <span className="text-gray-400">Total available:</span>
                          <span className="text-white">{getCurrentMatches().length}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="proceed"
                      checked={proceed}
                      onCheckedChange={(checked) => setProceed(checked as boolean)}
                    />
                    <Label htmlFor="proceed" className="text-gray-300 text-sm">
                      I confirm to send emails to selected candidates
                    </Label>
                  </div>

                  <Button
                    type="submit"
                    disabled={loading || !fromEmail || selectedMatches.size === 0 || !proceed || activeTab !== 'pending'}
                    className="w-full bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Sending Emails...
                      </>
                    ) : (
                      <>
                        <Send className="mr-2 h-4 w-4" />
                        Send Emails ({getSelectedCount()})
                      </>
                    )}
                  </Button>

                  {activeTab !== 'pending' && (
                    <p className="text-yellow-400 text-sm">
                      ⚠️ You can only send emails to candidates with pending status
                    </p>
                  )}
                </form>

                {/* Status Message */}
                {message && (
                  <div className={`mt-6 p-4 rounded-xl border ${
                    message.includes("successfully") 
                      ? "bg-green-500/10 border-green-500/20 text-green-400" 
                      : "bg-red-500/10 border-red-500/20 text-red-400"
                  }`}>
                    <div className="flex items-center">
                      {message.includes("successfully") ? (
                        <CheckCircle className="mr-2 h-5 w-5" />
                      ) : (
                        <AlertCircle className="mr-2 h-5 w-5" />
                      )}
                      <p className="text-sm">{message}</p>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Candidates List */}
            <div className="lg:col-span-3">
              <div className="glass-effect rounded-xl p-6">
                {/* Tab Navigation */}
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-xl font-semibold text-white">Candidates</h2>
                  <div className="flex space-x-2">
                    <Button
                      variant={activeTab === 'pending' ? 'default' : 'outline'}
                      onClick={() => setActiveTab('pending')}
                      className={`${activeTab === 'pending' ? 'bg-yellow-600' : 'border-gray-500/30 text-gray-300 bg-gray-500/10 hover:bg-gray-500/20 hover:border-gray-500/40 hover:text-gray-200'}`}
                    >
                      <Clock className="h-4 w-4 mr-2" />
                      Pending ({stats.pending_emails})
                    </Button>
                    <Button
                      variant={activeTab === 'sent' ? 'default' : 'outline'}
                      onClick={() => setActiveTab('sent')}
                      className={`${activeTab === 'sent' ? 'bg-blue-600' : 'border-gray-500/30 text-gray-300 bg-gray-500/10 hover:bg-gray-500/20 hover:border-gray-500/40 hover:text-gray-200'}`}
                    >
                      <Send className="h-4 w-4 mr-2" />
                      Sent ({stats.emails_sent})
                    </Button>
                    <Button
                      variant={activeTab === 'scheduled' ? 'default' : 'outline'}
                      onClick={() => setActiveTab('scheduled')}
                      className={`${activeTab === 'scheduled' ? 'bg-purple-600' : 'border-gray-500/30 text-gray-300 bg-gray-500/10 hover:bg-gray-500/20 hover:border-gray-500/40 hover:text-gray-200'}`}
                    >
                      <Calendar className="h-4 w-4 mr-2" />
                      Scheduled ({stats.interviews_scheduled + stats.interviews_confirmed})
                    </Button>
                  </div>
                </div>

                {loadingData ? (
                  <div className="flex items-center justify-center py-12">
                    <Loader2 className="h-8 w-8 animate-spin text-blue-400" />
                    <span className="ml-3 text-white">Loading candidates...</span>
                  </div>
                ) : (
                  <>
                    {/* Select All */}
                    {activeTab === 'pending' && getCurrentMatches().length > 0 && (
                      <div className="flex items-center space-x-2 mb-4">
                        <Checkbox
                          id="select-all"
                          checked={getCurrentMatches().every(match => selectedMatches.has(match._id))}
                          onCheckedChange={(checked) => handleSelectAll(getCurrentMatches(), checked as boolean)}
                        />
                        <Label htmlFor="select-all" className="text-gray-400 text-sm">
                          Select All ({getCurrentMatches().length} candidates)
                        </Label>
                      </div>
                    )}

                    {/* Candidates List */}
                    <div className="space-y-4">
                      {getCurrentMatches().length === 0 ? (
                        <div className="text-center py-12">
                          <div className="text-gray-400 mb-4">
                            {activeTab === 'pending' && "No candidates pending email"}
                            {activeTab === 'sent' && "No emails sent yet"}
                            {activeTab === 'scheduled' && "No interviews scheduled yet"}
                          </div>
                          <p className="text-gray-500 text-sm">
                            {activeTab === 'pending' 
                              ? "Candidates will appear here when they score above the threshold"
                              : "Check back after sending emails or scheduling interviews"
                            }
                          </p>
                        </div>
                      ) : (
                        getCurrentMatches().map((match) => (
                          <div key={match._id} className="bg-gray-800/30 rounded-lg p-4 border border-gray-700">
                            <div className="flex items-start space-x-4">
                              {activeTab === 'pending' && (
                                <Checkbox
                                  checked={selectedMatches.has(match._id)}
                                  onCheckedChange={(checked) => handleMatchSelection(match._id, checked as boolean)}
                                  className="mt-1"
                                />
                              )}
                              <div className="flex-1">
                                <div className="flex items-center justify-between mb-2">
                                  <div className="flex items-center space-x-3">
                                    <h3 className="text-lg font-semibold text-white">{match.candidate_name}</h3>
                                    {getStatusBadge(match.email_status, match.interview_status)}
                                  </div>
                                  <span className={`px-3 py-1 rounded-full text-sm font-medium border ${getScoreBg(match.score)} ${getScoreColor(match.score)}`}>
                                    {getDisplayScore(match.score)}% Match
                                  </span>
                                </div>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm mb-3">
                                  <div>
                                    <span className="text-gray-400">Email:</span>
                                    <p className="text-white">{match.email}</p>
                                  </div>
                                  <div>
                                    <span className="text-gray-400">Job:</span>
                                    <p className="text-white">{match.job_title}</p>
                                  </div>
                                  <div>
                                    <span className="text-gray-400">Resume:</span>
                                    <p className="text-white">{match.resume_filename}</p>
                                  </div>
                                  {match.confirmed_slot && (
                                    <div>
                                      <span className="text-gray-400">Interview:</span>
                                      <p className="text-white">{new Date(match.confirmed_slot).toLocaleString()}</p>
                                    </div>
                                  )}
                                </div>
                                <div className="bg-gray-700/30 rounded-lg p-3">
                                  <p className="text-gray-300 text-sm">{match.explanation}</p>
                                </div>
                              </div>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

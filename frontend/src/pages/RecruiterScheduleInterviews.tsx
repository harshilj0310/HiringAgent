import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useNavigate } from "react-router-dom";
import { 
  ArrowLeft, 
  Calendar, 
  CheckCircle, 
  AlertCircle, 
  Loader2, 
  Clock,
  Send,
  Plus,
  X,
  Settings,
  RefreshCw,
  Users,
  Star,
  Mail
} from "lucide-react";
import { apiRequest, API_ENDPOINTS } from "@/lib/api";
import { Checkbox } from "@/components/ui/checkbox";

interface Match {
  _id: string;
  candidate_name: string;
  email: string;
  resume_filename: string;
  score: number;
  email_status: string;
  interview_status: string;
  job_title: string;
  threshold_met: boolean;
  proposed_slots?: string[];
  confirmed_slot?: string;
  sender_email?: string;
}

interface TimeSlot {
  date: string;
  time: string;
}

interface MatchStats {
  total_matches: number;
  above_threshold: number;
  pending_emails: number;
  emails_sent: number;
  interviews_scheduled: number;
  interviews_confirmed: number;
}

export default function RecruiterScheduleInterviews() {
  const navigate = useNavigate();
  const [fromEmail, setFromEmail] = useState("");
  const [timeSlots, setTimeSlots] = useState<TimeSlot[]>([
    { date: "", time: "" }
  ]);
  const [loading, setLoading] = useState(false);
  const [loadingData, setLoadingData] = useState(true);
  const [message, setMessage] = useState("");
  const [sentMatches, setSentMatches] = useState<Match[]>([]);
  const [scheduledMatches, setScheduledMatches] = useState<Match[]>([]);
  const [selectedMatches, setSelectedMatches] = useState<string[]>([]);
  const [scoreThreshold, setScoreThreshold] = useState(50);
  const [activeTab, setActiveTab] = useState<'sent' | 'scheduled'>('sent');
  const [stats, setStats] = useState<MatchStats>({
    total_matches: 0,
    above_threshold: 0,
    pending_emails: 0,
    emails_sent: 0,
    interviews_scheduled: 0,
    interviews_confirmed: 0
  });
  const [autoEmailEnabled, setAutoEmailEnabled] = useState(false);
  
  // Load candidates who received emails
  useEffect(() => {
    loadAllData();
    loadRecruiterSettings();
  }, []);

  const loadRecruiterSettings = async () => {
    try {
      const data = await apiRequest(API_ENDPOINTS.GET_RECRUITER_SETTINGS);
      setAutoEmailEnabled(data.auto_email_enabled || false);
      setFromEmail(data.recruiter_email || "");
      
      // Load configured interview slots if available
      if (data.interview_slots && data.interview_slots.length > 0) {
        const slots = data.interview_slots
          .filter((slot: string) => slot.trim())
          .map((slot: string) => {
            const [date, time] = slot.split('T');
            return { date: date || "", time: time || "" };
          });
        if (slots.length > 0) {
          setTimeSlots(slots);
        }
      }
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

      // Load all matches with status for stats
      const allData = await apiRequest(API_ENDPOINTS.GET_ALL_MATCHES_WITH_STATUS);
      setStats(allData.stats || stats);

      // Load sent email matches (candidates ready for interview scheduling)
      const sentData = await apiRequest(API_ENDPOINTS.GET_SENT_EMAIL_MATCHES);
      setSentMatches(sentData.matches || []);
      setSelectedMatches((sentData.matches || []).map((m: Match) => m._id)); // Select all by default

      // Load scheduled interview matches
      const scheduledData = await apiRequest(API_ENDPOINTS.GET_SCHEDULED_INTERVIEWS);
      setScheduledMatches(scheduledData.matches || []);

    } catch (error) {
      console.error('Failed to load data:', error);
      setMessage("Failed to load candidate data. Please try again.");
    } finally {
      setLoadingData(false);
    }
  };

  const addTimeSlot = () => {
    setTimeSlots([...timeSlots, { date: "", time: "" }]);
  };

  const removeTimeSlot = (index: number) => {
    if (timeSlots.length > 1) {
      setTimeSlots(timeSlots.filter((_, i) => i !== index));
    }
  };

  const updateTimeSlot = (index: number, field: 'date' | 'time', value: string) => {
    const updated = timeSlots.map((slot, i) => 
      i === index ? { ...slot, [field]: value } : slot
    );
    setTimeSlots(updated);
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
    return Math.round((score > 1 ? score : score * 100));
  };

  const getStatusBadge = (emailStatus: string, interviewStatus: string) => {
    if (emailStatus === "Sent") {
      if (interviewStatus === "CONGRATULATIONS_SENT") {
        return <span className="px-2 py-1 bg-blue-500/20 text-blue-400 rounded-full text-xs">Ready for Interview</span>;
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

  const handleSelectMatch = (id: string) => {
    setSelectedMatches((prev) =>
      prev.includes(id) ? prev.filter((mid) => mid !== id) : [...prev, id]
    );
  };

  const handleSelectAll = (matches: Match[], checked: boolean) => {
    if (checked) {
      setSelectedMatches(matches.map(m => m._id));
    } else {
      setSelectedMatches([]);
    }
  };

  const getCurrentMatches = () => {
    return activeTab === 'sent' ? sentMatches : scheduledMatches;
  };

  const getSelectedCount = () => {
    const currentMatches = getCurrentMatches();
    return currentMatches.filter(match => selectedMatches.includes(match._id)).length;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validSlots = timeSlots.filter(slot => slot.date && slot.time);
    if (!fromEmail || validSlots.length === 0) {
      setMessage("Please provide your email and at least one time slot.");
      return;
    }
    if (selectedMatches.length === 0) {
      setMessage("Please select at least one candidate to send interview slots.");
      return;
    }
    setLoading(true);
    setMessage("");
    try {
      const formData = new FormData();
      formData.append('from_email', fromEmail);
      // Only send for selected matches
      sentMatches.filter(m => selectedMatches.includes(m._id)).forEach((match) => {
        validSlots.forEach((slot) => {
          const datetime = `${slot.date}T${slot.time}`;
          formData.append(`slots_${match._id}`, datetime);
        });
        formData.append(`match_${match._id}`, match._id);
      });
      await apiRequest(API_ENDPOINTS.SCHEDULE_INTERVIEWS, {
        method: "POST",
        body: formData,
      });
      setMessage(`Interview slots sent successfully to ${selectedMatches.length} candidates!`);
      
      // Reset selection and reload data
      setSelectedMatches([]);
      setTimeout(() => {
        loadAllData();
      }, 1000);
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : "Error scheduling interviews. Please try again.";
      setMessage(errorMessage);
    } finally {
      setLoading(false);
    }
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
                <Calendar className="h-6 w-6 text-purple-400" />
                <h1 className="text-2xl font-bold text-white">Interview Management</h1>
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
                  <p className="text-gray-400 text-xs">Emails Sent</p>
                  <p className="text-xl font-bold text-white">{stats.emails_sent}</p>
                </div>
                <Mail className="h-6 w-6 text-green-400" />
              </div>
            </div>
            
            <div className="glass-effect rounded-xl p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-400 text-xs">Ready for Interview</p>
                  <p className="text-xl font-bold text-white">{sentMatches.length}</p>
                </div>
                <Clock className="h-6 w-6 text-orange-400" />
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
            {/* Interview Scheduling Form */}
            <div className="lg:col-span-1">
              <div className="glass-effect rounded-xl p-6">
                <h2 className="text-xl font-semibold text-white mb-6">Interview Configuration</h2>
                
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
                  </div>

                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <Label className="text-gray-300">Available Time Slots</Label>
                      <Button
                        type="button"
                        onClick={addTimeSlot}
                        size="sm"
                        className="bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white border-0 shadow-lg hover:shadow-green-500/25 transition-all duration-200"
                      >
                        <Plus className="h-4 w-4 mr-1" />
                        Add Slot
                      </Button>
                    </div>
                    
                    <div className="space-y-3">
                      {timeSlots.map((slot, index) => (
                        <div key={index} className="flex items-center space-x-3">
                          <Input
                            type="date"
                            value={slot.date}
                            onChange={(e) => updateTimeSlot(index, 'date', e.target.value)}
                            className="bg-gray-800/50 border-gray-600 text-white flex-1"
                            min={new Date().toISOString().split('T')[0]}
                          />
                          <Input
                            type="time"
                            value={slot.time}
                            onChange={(e) => updateTimeSlot(index, 'time', e.target.value)}
                            className="bg-gray-800/50 border-gray-600 text-white flex-1"
                          />
                          {timeSlots.length > 1 && (
                            <Button
                              type="button"
                              onClick={() => removeTimeSlot(index)}
                              size="sm"
                              variant="ghost"
                              className="text-red-400 hover:text-red-300 hover:bg-red-500/10"
                            >
                              <X className="h-4 w-4" />
                            </Button>
                          )}
                        </div>
                      ))}
                    </div>
                    <p className="text-gray-500 text-xs">
                      Add multiple time slots for candidates to choose from
                    </p>
                  </div>

                  <div className="space-y-4">
                    <Label className="text-gray-300">Selection Summary</Label>
                    <div className="bg-gray-800/30 rounded-lg p-4 border border-gray-700">
                      <div className="space-y-2">
                        <div className="flex justify-between text-sm">
                          <span className="text-gray-400">Selected candidates:</span>
                          <span className="text-white">{getSelectedCount()}</span>
                        </div>
                        <div className="flex justify-between text-sm">
                          <span className="text-gray-400">Ready for interview:</span>
                          <span className="text-white">{sentMatches.length}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <Button
                    type="submit"
                    disabled={loading || !fromEmail || timeSlots.every(slot => !slot.date || !slot.time) || selectedMatches.length === 0 || activeTab !== 'sent'}
                    className="w-full bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Sending Interview Invites...
                      </>
                    ) : (
                      <>
                        <Send className="mr-2 h-4 w-4" />
                        Send Interview Invites ({getSelectedCount()})
                      </>
                    )}
                  </Button>

                  {activeTab !== 'sent' && (
                    <p className="text-yellow-400 text-sm">
                      ⚠️ You can only send interview invites to candidates who have received emails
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
                      variant={activeTab === 'sent' ? 'default' : 'outline'}
                      onClick={() => setActiveTab('sent')}
                      className={`${activeTab === 'sent' ? 'bg-blue-600' : 'border-gray-500/30 text-gray-300 bg-gray-500/10 hover:bg-gray-500/20 hover:border-gray-500/40 hover:text-gray-200'}`}
                    >
                      <Clock className="h-4 w-4 mr-2" />
                      Ready for Interview ({sentMatches.length})
                    </Button>
                    <Button
                      variant={activeTab === 'scheduled' ? 'default' : 'outline'}
                      onClick={() => setActiveTab('scheduled')}
                      className={`${activeTab === 'scheduled' ? 'bg-purple-600' : 'border-gray-500/30 text-gray-300 bg-gray-500/10 hover:bg-gray-500/20 hover:border-gray-500/40 hover:text-gray-200'}`}
                    >
                      <Calendar className="h-4 w-4 mr-2" />
                      Scheduled ({scheduledMatches.length})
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
                    {/* Select All for sent emails tab */}
                    {activeTab === 'sent' && getCurrentMatches().length > 0 && (
                      <div className="flex items-center space-x-2 mb-4">
                        <Checkbox
                          id="select-all"
                          checked={getCurrentMatches().every(match => selectedMatches.includes(match._id))}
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
                            {activeTab === 'sent' && "No candidates ready for interview scheduling"}
                            {activeTab === 'scheduled' && "No interviews scheduled yet"}
                          </div>
                          <p className="text-gray-500 text-sm">
                            {activeTab === 'sent' 
                              ? "Candidates will appear here after emails are sent"
                              : "Check back after sending interview invites"
                            }
                          </p>
                        </div>
                      ) : (
                        getCurrentMatches().map((match) => (
                          <div key={match._id} className="bg-gray-800/30 rounded-lg p-4 border border-gray-700">
                            <div className="flex items-start space-x-4">
                              {activeTab === 'sent' && (
                                <Checkbox
                                  checked={selectedMatches.includes(match._id)}
                                  onCheckedChange={() => handleSelectMatch(match._id)}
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
                                
                                {/* Show proposed slots for scheduled interviews */}
                                {match.proposed_slots && match.proposed_slots.length > 0 && (
                                  <div className="bg-gray-700/30 rounded-lg p-3 mb-3">
                                    <h4 className="text-white font-medium mb-2">Proposed Interview Slots:</h4>
                                    <div className="space-y-1">
                                      {match.proposed_slots.map((slot, index) => (
                                        <div key={index} className="text-gray-300 text-sm">
                                          {new Date(slot).toLocaleString()}
                                        </div>
                                      ))}
                                    </div>
                                  </div>
                                )}
                                
                                <div className="bg-gray-700/30 rounded-lg p-3">
                                  <p className="text-gray-300 text-sm">
                                    {activeTab === 'sent' 
                                      ? 'Ready to schedule interview slots with this candidate.'
                                      : 'Interview scheduling has been sent to this candidate.'
                                    }
                                  </p>
                                </div>
                              </div>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </>
                )}

                {/* Time Slots Preview */}
                {activeTab === 'sent' && (
                  <div className="mt-6 p-4 bg-gray-800/20 rounded-lg border border-gray-700">
                    <h3 className="text-white font-semibold mb-3 flex items-center">
                      <Clock className="mr-2 h-5 w-5 text-blue-400" />
                      Time Slots Preview
                    </h3>
                    <div className="space-y-2">
                      {timeSlots
                        .filter(slot => slot.date && slot.time)
                        .map((slot, index) => (
                          <div key={index} className="text-gray-300 text-sm">
                            {new Date(`${slot.date}T${slot.time}`).toLocaleString()}
                          </div>
                        ))}
                      {timeSlots.every(slot => !slot.date || !slot.time) && (
                        <p className="text-gray-500 text-sm">No valid time slots configured</p>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

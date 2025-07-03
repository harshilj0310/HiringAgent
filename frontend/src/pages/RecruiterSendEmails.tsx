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
  Users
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
}

export default function RecruiterSendEmails() {
  const navigate = useNavigate();
  const [fromEmail, setFromEmail] = useState("");
  const [selectedMatches, setSelectedMatches] = useState<Set<string>>(new Set());
  const [proceed, setProceed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [matches, setMatches] = useState<Match[]>([]);
  const SCORE_THRESHOLD = 70;

  // Load pending email matches on component mount
  useEffect(() => {
    loadPendingMatches();
  }, []);

  const loadPendingMatches = async () => {
    try {
      const data = await apiRequest(API_ENDPOINTS.GET_PENDING_EMAIL_MATCHES);
      // Filter out candidates with score < 70 (or 0.7 if score is 0-1)
      const filtered = (data.matches || []).filter((m: Match) => {
        const scorePercent = m.score > 1 ? m.score : m.score * 100;
        return scorePercent >= SCORE_THRESHOLD;
      });
      setMatches(filtered);
    } catch (error) {
      console.error('Failed to load pending matches:', error);
      // Keep mock data if API fails
      setMatches([
        {
          _id: "match1",
          resume_filename: "john_doe_resume.pdf",
          candidate_name: "John Doe",
          email: "john@example.com",
          score: 0.92,
          explanation: "Excellent match based on technical skills and experience in React, Node.js, and cloud technologies",
          email_status: "Pending"
        }
      ]);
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

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedMatches(new Set(matches.map(match => match._id)));
    } else {
      setSelectedMatches(new Set());
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 0.9) return "text-green-400";
    if (score >= 0.7) return "text-yellow-400";
    return "text-red-400";
  };

  const getScoreBg = (score: number) => {
    if (score >= 0.9) return "bg-green-500/10 border-green-500/20";
    if (score >= 0.7) return "bg-yellow-500/10 border-yellow-500/20";
    return "bg-red-500/10 border-red-500/20";
  };

  // Helper to display score as percentage
  const getDisplayScore = (score: number) => {
    // If score is 0-1, multiply by 100; if already 0-100, use as is
    return score > 1 ? Math.round(score) : Math.round(score * 100);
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
      
      // Reset form after success
      setTimeout(() => {
        navigate("/recruiter-dashboard");
      }, 3000);
      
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

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-black">
      {/* Background Effects */}
      <div className="absolute inset-0">
        <div className="absolute top-20 left-20 w-96 h-96 bg-green-500/5 rounded-full blur-3xl"></div>
        <div className="absolute bottom-20 right-20 w-80 h-80 bg-blue-500/5 rounded-full blur-3xl"></div>
      </div>

      <div className="relative z-10 min-h-screen p-6">
        <div className="max-w-6xl mx-auto">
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
                <h1 className="text-2xl font-bold text-white">Send Emails to Candidates</h1>
              </div>
            </div>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            <div className="glass-effect rounded-xl p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-400 text-sm">Total Matches</p>
                  <p className="text-2xl font-bold text-white">{matches.length}</p>
                </div>
                <Star className="h-8 w-8 text-yellow-400" />
              </div>
            </div>
            
            <div className="glass-effect rounded-xl p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-400 text-sm">Selected</p>
                  <p className="text-2xl font-bold text-white">{selectedMatches.size}</p>
                </div>
                <Users className="h-8 w-8 text-blue-400" />
              </div>
            </div>
            
            <div className="glass-effect rounded-xl p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-400 text-sm">Ready to Send</p>
                  <p className="text-2xl font-bold text-white">
                    {fromEmail && selectedMatches.size > 0 && proceed ? "Yes" : "No"}
                  </p>
                </div>
                <Send className="h-8 w-8 text-green-400" />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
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
                    <Label className="text-gray-300">Match Selection</Label>
                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id="select-all"
                        checked={selectedMatches.size === matches.length && matches.length > 0}
                        onCheckedChange={handleSelectAll}
                      />
                      <Label htmlFor="select-all" className="text-gray-400 text-sm">
                        Select All ({matches.length} candidates)
                      </Label>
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
                    disabled={loading || !fromEmail || selectedMatches.size === 0 || !proceed}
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
                        Send Emails ({selectedMatches.size})
                      </>
                    )}
                  </Button>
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
            <div className="lg:col-span-2">
              <div className="glass-effect rounded-xl p-6">
                <h2 className="text-xl font-semibold text-white mb-6">Matched Candidates</h2>
                <div className="flex items-center space-x-2 mb-2">
                  <Checkbox
                    id="select-all"
                    checked={selectedMatches.size === matches.length && matches.length > 0}
                    onCheckedChange={handleSelectAll}
                  />
                  <Label htmlFor="select-all" className="text-gray-400 text-sm">
                    Select All ({matches.length} candidates)
                  </Label>
                </div>
                <div className="space-y-4">
                  {matches.map((match) => (
                    <div key={match._id} className="bg-gray-800/30 rounded-lg p-4 border border-gray-700">
                      <div className="flex items-start space-x-4">
                        <Checkbox
                          checked={selectedMatches.has(match._id)}
                          onCheckedChange={(checked) => handleMatchSelection(match._id, checked as boolean)}
                          className="mt-1"
                        />
                        <div className="flex-1">
                          <div className="flex items-center justify-between mb-2">
                            <h3 className="text-lg font-semibold text-white">{match.candidate_name}</h3>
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
                              <span className="text-gray-400">Resume:</span>
                              <p className="text-white">{match.resume_filename}</p>
                            </div>
                          </div>
                          <div className="bg-gray-700/30 rounded-lg p-3">
                            <p className="text-gray-300 text-sm">{match.explanation}</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

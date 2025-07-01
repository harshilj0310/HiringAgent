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
  X
} from "lucide-react";
import { apiRequest, API_ENDPOINTS } from "@/lib/api";

interface Match {
  _id: string;
  candidate_name: string;
  email: string;
  resume_filename: string;
  score: number;
  email_status: string;
}

interface TimeSlot {
  date: string;
  time: string;
}

export default function RecruiterScheduleInterviews() {
  const navigate = useNavigate();
  const [fromEmail, setFromEmail] = useState("");
  const [timeSlots, setTimeSlots] = useState<TimeSlot[]>([
    { date: "", time: "" }
  ]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [matches, setMatches] = useState<Match[]>([]);
  
  // Load candidates who received emails
  useEffect(() => {
    loadSentEmailMatches();
  }, []);

  const loadSentEmailMatches = async () => {
    try {
      const data = await apiRequest(API_ENDPOINTS.GET_SENT_EMAIL_MATCHES);
      setMatches(data.matches || []);
    } catch (error) {
      console.error('Failed to load sent email matches:', error);
      // Keep mock data if API fails
      setMatches([
        {
          _id: "match1",
          candidate_name: "John Doe",
          email: "john@example.com",
          resume_filename: "john_doe_resume.pdf",
          score: 0.92,
          email_status: "Sent"
        }
      ]);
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
    // If score is already a percentage (0-1), multiply by 100
    // If score is already 0-100, use as is
    return score > 1 ? Math.round(score) : Math.round(score * 100);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const validSlots = timeSlots.filter(slot => slot.date && slot.time);
    
    if (!fromEmail || validSlots.length === 0) {
      setMessage("Please provide your email and at least one time slot.");
      return;
    }

    setLoading(true);
    setMessage("");

    try {
      const formData = new FormData();
      formData.append('from_email', fromEmail);
      
      // Format slots for backend - send for each match
      matches.forEach((match) => {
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

      setMessage(`Interview slots sent successfully to ${matches.length} candidates!`);
      
      setTimeout(() => {
        navigate("/recruiter-dashboard");
      }, 3000);
      
    } catch (error: any) {
      setMessage(error.message || "Error scheduling interviews. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-black">
      {/* Background Effects */}
      <div className="absolute inset-0">
        <div className="absolute top-20 left-20 w-96 h-96 bg-purple-500/5 rounded-full blur-3xl"></div>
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
                <Calendar className="h-6 w-6 text-purple-400" />
                <h1 className="text-2xl font-bold text-white">Schedule Interviews</h1>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Interview Scheduling Form */}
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
                      variant="outline"
                      className="border-gray-600 text-gray-300 hover:bg-gray-700"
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

                <Button
                  type="submit"
                  disabled={loading || !fromEmail || timeSlots.every(slot => !slot.date || !slot.time)}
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
                      Send Interview Invites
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

            {/* Candidates List */}
            <div className="glass-effect rounded-xl p-6">
              <h2 className="text-xl font-semibold text-white mb-6">
                Candidates ({matches.length})
              </h2>
              
              <div className="space-y-4">
                {matches.map((match) => (
                  <div key={match._id} className="bg-gray-800/30 rounded-lg p-4 border border-gray-700">
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="text-lg font-semibold text-white">{match.candidate_name}</h3>
                      <span className={`px-3 py-1 rounded-full text-sm font-medium border ${getScoreBg(match.score)} ${getScoreColor(match.score)}`}>
                        {Math.round(match.score * 100)}% Match
                      </span>
                    </div>
                    
                    <div className="grid grid-cols-1 gap-2 text-sm">
                      <div>
                        <span className="text-gray-400">Email:</span>
                        <span className="text-white ml-2">{match.email}</span>
                      </div>
                      <div>
                        <span className="text-gray-400">Resume:</span>
                        <span className="text-white ml-2">{match.resume_filename}</span>
                      </div>
                      <div className="flex items-center">
                        <span className="text-gray-400">Email Status:</span>
                        <span className="text-green-400 ml-2 flex items-center">
                          <CheckCircle className="h-4 w-4 mr-1" />
                          {match.email_status}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Preview Section */}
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
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

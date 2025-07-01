import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { useSearchParams, useParams } from "react-router-dom";
import { 
  Calendar, 
  CheckCircle, 
  AlertCircle, 
  Loader2, 
  Clock,
  Building2,
  Mail,
  User
} from "lucide-react";
import { apiRequest } from "@/lib/api";

interface TimeSlot {
  id: string;
  datetime: string;
  available: boolean;
}

interface InterviewDetails {
  candidate_name: string;
  candidate_email: string;
  company_name: string;
  job_title: string;
  interviewer_email: string;
}

export default function JobAspirantSlotSelection() {
  const { matchId } = useParams<{ matchId: string }>();
  const [searchParams] = useSearchParams();
  const [selectedSlot, setSelectedSlot] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [timeSlots, setTimeSlots] = useState<TimeSlot[]>([]);
  const [interviewDetails, setInterviewDetails] = useState<InterviewDetails | null>(null);

  // Get token from URL params (if needed for additional verification)
  const token = searchParams.get('token');

  useEffect(() => {
    if (!matchId) {
      setMessage("Invalid link. Please check the URL from your email.");
      return;
    }
    
    loadInterviewDetails();
  }, [matchId]);

  const loadInterviewDetails = async () => {
    try {
      // Load interview details from backend using match ID
      const response = await apiRequest(`/api/match/${matchId}/details`);
      
      if (response.interview_details) {
        setInterviewDetails({
          candidate_name: response.candidate_name || "Candidate",
          candidate_email: response.candidate_email || "",
          company_name: response.company_name || "Company",
          job_title: response.job_title || "Position",
          interviewer_email: response.interviewer_email || ""
        });

        // Convert proposed slots to time slots
        const proposedSlots = response.interview_details.proposed_slots || [];
        const slots = proposedSlots.map((slotDatetime: string) => ({
          id: slotDatetime, // Use actual datetime as ID
          datetime: slotDatetime,
          available: true
        }));
        setTimeSlots(slots);
      }
    } catch (error) {
      console.error('Failed to load interview details:', error);
      // Keep mock data for demo if API fails
      setInterviewDetails({
        candidate_name: "John Doe",
        candidate_email: "john@example.com",
        company_name: "TechCorp Inc.",
        job_title: "Senior Software Engineer",
        interviewer_email: "hr@techcorp.com"
      });

      setTimeSlots([
        {
          id: "2024-02-01T10:00",
          datetime: "2024-02-01T10:00",
          available: true
        },
        {
          id: "2024-02-01T14:00", 
          datetime: "2024-02-01T14:00",
          available: true
        },
        {
          id: "2024-02-02T11:00",
          datetime: "2024-02-02T11:00",
          available: true
        }
      ]);
    }
  };

  const formatDateTime = (datetime: string) => {
    const date = new Date(datetime);
    return {
      date: date.toLocaleDateString('en-US', { 
        weekday: 'long', 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric' 
      }),
      time: date.toLocaleTimeString('en-US', { 
        hour: '2-digit', 
        minute: '2-digit',
        hour12: true 
      })
    };
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!selectedSlot) {
      setMessage("Please select a time slot.");
      return;
    }

    setLoading(true);
    setMessage("");

    try {
      const formData = new FormData();
      formData.append('selected_slot', selectedSlot);
      if (token) {
        formData.append('token', token);
      }

      await apiRequest(`/confirm-slot/${matchId}`, {
        method: "POST",
        body: formData,
      });

      setMessage("Interview slot confirmed successfully! You will receive a confirmation email shortly.");
      
    } catch (error: any) {
      setMessage(error.message || "Error confirming slot. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  if (!token || !matchId) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-black flex items-center justify-center p-6">
        <div className="glass-effect rounded-xl p-8 max-w-md text-center">
          <AlertCircle className="mx-auto h-16 w-16 text-red-400 mb-4" />
          <h1 className="text-2xl font-bold text-white mb-2">Invalid Link</h1>
          <p className="text-gray-400">Please check the URL from your email and try again.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-black">
      {/* Background Effects */}
      <div className="absolute inset-0">
        <div className="absolute top-20 left-20 w-96 h-96 bg-blue-500/5 rounded-full blur-3xl"></div>
        <div className="absolute bottom-20 right-20 w-80 h-80 bg-purple-500/5 rounded-full blur-3xl"></div>
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-gray-400/2 rounded-full blur-3xl"></div>
      </div>

      <div className="relative z-10 min-h-screen p-6 flex items-center justify-center">
        <div className="w-full max-w-4xl">
          {/* Header */}
          <div className="text-center mb-8">
            <div className="flex items-center justify-center space-x-2 mb-4">
              <Calendar className="h-8 w-8 text-blue-400" />
              <h1 className="text-3xl font-bold text-white">Select Interview Slot</h1>
            </div>
            <p className="text-gray-400">Choose your preferred interview time from the available slots</p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Interview Details */}
            <div className="glass-effect rounded-xl p-6">
              <h2 className="text-xl font-semibold text-white mb-6">Interview Details</h2>
              
              {interviewDetails && (
                <div className="space-y-4">
                  <div className="flex items-start space-x-3">
                    <User className="h-5 w-5 text-blue-400 mt-1" />
                    <div>
                      <p className="text-gray-400 text-sm">Candidate</p>
                      <p className="text-white font-medium">{interviewDetails.candidate_name}</p>
                    </div>
                  </div>
                  
                  <div className="flex items-start space-x-3">
                    <Mail className="h-5 w-5 text-green-400 mt-1" />
                    <div>
                      <p className="text-gray-400 text-sm">Email</p>
                      <p className="text-white">{interviewDetails.candidate_email}</p>
                    </div>
                  </div>
                  
                  <div className="flex items-start space-x-3">
                    <Building2 className="h-5 w-5 text-purple-400 mt-1" />
                    <div>
                      <p className="text-gray-400 text-sm">Company</p>
                      <p className="text-white font-medium">{interviewDetails.company_name}</p>
                    </div>
                  </div>
                  
                  <div className="flex items-start space-x-3">
                    <User className="h-5 w-5 text-orange-400 mt-1" />
                    <div>
                      <p className="text-gray-400 text-sm">Position</p>
                      <p className="text-white font-medium">{interviewDetails.job_title}</p>
                    </div>
                  </div>
                  
                  <div className="flex items-start space-x-3">
                    <Mail className="h-5 w-5 text-gray-400 mt-1" />
                    <div>
                      <p className="text-gray-400 text-sm">Interviewer</p>
                      <p className="text-white">{interviewDetails.interviewer_email}</p>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Slot Selection */}
            <div className="glass-effect rounded-xl p-6">
              <h2 className="text-xl font-semibold text-white mb-6">Available Time Slots</h2>
              
              <form onSubmit={handleSubmit} className="space-y-6">
                <RadioGroup value={selectedSlot} onValueChange={setSelectedSlot}>
                  <div className="space-y-3">
                    {timeSlots.map((slot) => {
                      const { date, time } = formatDateTime(slot.datetime);
                      return (
                        <div 
                          key={slot.id} 
                          className={`flex items-center space-x-3 p-4 rounded-lg border transition-all ${
                            slot.available 
                              ? 'border-gray-600 bg-gray-800/30 hover:border-gray-500 hover:bg-gray-700/30' 
                              : 'border-gray-700 bg-gray-900/50 opacity-50'
                          }`}
                        >
                          <RadioGroupItem 
                            value={slot.id} 
                            id={slot.id}
                            disabled={!slot.available}
                            className="border-gray-500 text-blue-400"
                          />
                          <div className="flex-1">
                            <Label 
                              htmlFor={slot.id} 
                              className={`cursor-pointer ${
                                slot.available ? 'text-white' : 'text-gray-500'
                              }`}
                            >
                              <div className="font-medium">{date}</div>
                              <div className="text-sm flex items-center mt-1">
                                <Clock className="h-4 w-4 mr-1" />
                                {time}
                              </div>
                            </Label>
                          </div>
                          {!slot.available && (
                            <span className="text-red-400 text-sm">Unavailable</span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </RadioGroup>

                <Button
                  type="submit"
                  disabled={loading || !selectedSlot}
                  className="w-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 disabled:opacity-50 disabled:cursor-not-allowed py-4 text-lg font-semibold"
                >
                  {loading ? (
                    <>
                      <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                      Confirming Slot...
                    </>
                  ) : (
                    <>
                      <CheckCircle className="mr-2 h-5 w-5" />
                      Confirm Interview Slot
                    </>
                  )}
                </Button>
              </form>

              {/* Status Message */}
              {message && (
                <div className={`mt-6 p-4 rounded-xl border ${
                  message.includes("successfully") || message.includes("confirmed")
                    ? "bg-green-500/10 border-green-500/20 text-green-400" 
                    : "bg-red-500/10 border-red-500/20 text-red-400"
                }`}>
                  <div className="flex items-center">
                    {message.includes("successfully") || message.includes("confirmed") ? (
                      <CheckCircle className="mr-2 h-5 w-5" />
                    ) : (
                      <AlertCircle className="mr-2 h-5 w-5" />
                    )}
                    <p className="text-sm font-medium">{message}</p>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Footer */}
          <div className="text-center mt-8">
            <p className="text-gray-500 text-sm">
              Having trouble? Contact us at <span className="text-blue-400 hover:text-blue-300 cursor-pointer">support@hiringant.com</span>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Calendar, Clock, User, Briefcase, ArrowLeft, CheckCircle, AlertCircle, Loader2 } from "lucide-react";

interface SlotData {
  job_title: string;
  candidate_email: string;
  slots: string[];
}

export default function ConfirmSlot() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [selectedSlot, setSelectedSlot] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  // Mock data - in real app, this would be fetched based on URL params or candidate ID
  const [slotData] = useState<SlotData>({
    job_title: "Software Engineer",
    candidate_email: "john.doe@email.com",
    slots: [
      "2024-01-15T10:00",
      "2024-01-15T14:00", 
      "2024-01-16T09:00",
      "2024-01-16T15:00"
    ]
  });

  // TODO: Replace with actual API call to fetch slot data
  useEffect(() => {
    const candidateId = searchParams.get('candidate_id');
    const token = searchParams.get('token');
    
    if (!candidateId || !token) {
      setMessage("Invalid link. Please contact the employer.");
      return;
    }

    // fetchSlotData(candidateId, token);
  }, [searchParams]);

  const formatDateTime = (dateTimeString: string) => {
    const date = new Date(dateTimeString);
    return date.toLocaleString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long', 
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!selectedSlot) {
      setMessage("Please select a preferred interview slot.");
      return;
    }

    setLoading(true);
    setMessage("");

    try {
      const candidateId = searchParams.get('candidate_id');
      const token = searchParams.get('token');

      const requestData = {
        candidate_id: candidateId,
        token: token,
        selected_slot: selectedSlot
      };

      // TODO: Replace with actual API endpoint
      const response = await fetch("/api/confirm-slot", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(requestData),
      });

      const result = await response.json();

      if (response.ok) {
        setMessage("✅ Interview slot confirmed successfully! You will receive a confirmation email shortly.");
      } else {
        setMessage(result.error || "Failed to confirm slot. Please try again.");
      }
    } catch (error) {
      setMessage("Error confirming slot. Please try again or contact the employer.");
    } finally {
      setLoading(false);
    }
  };

  if (message && message.includes("Invalid link")) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-black">
        {/* Background Effects */}
        <div className="absolute inset-0">
          <div className="absolute top-20 left-20 w-96 h-96 bg-red-500/5 rounded-full blur-3xl"></div>
          <div className="absolute bottom-20 right-20 w-80 h-80 bg-orange-500/5 rounded-full blur-3xl"></div>
        </div>
        
        <div className="relative z-10 min-h-screen flex items-center justify-center p-6">
          <div className="w-full max-w-md">
            <div className="glass-effect rounded-2xl p-8 text-center">
              <div className="w-16 h-16 bg-red-500/20 rounded-full flex items-center justify-center mx-auto mb-6">
                <AlertCircle className="h-8 w-8 text-red-400" />
              </div>
              <h2 className="text-2xl font-bold text-white mb-4">Invalid Link</h2>
              <p className="text-gray-400 mb-6">{message}</p>
              <Button 
                onClick={() => navigate("/")} 
                className="bg-red-600 hover:bg-red-700 text-white"
              >
                Go to Home
              </Button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-black">
      {/* Background Effects */}
      <div className="absolute inset-0">
        <div className="absolute top-20 left-20 w-96 h-96 bg-blue-500/5 rounded-full blur-3xl"></div>
        <div className="absolute bottom-20 right-20 w-80 h-80 bg-cyan-500/5 rounded-full blur-3xl"></div>
      </div>

      <div className="relative z-10 min-h-screen flex items-center justify-center p-6">
        <div className="w-full max-w-2xl">
          {/* Header */}
          <div className="glass-effect rounded-t-2xl p-6 border-b border-white/10">
            <div className="flex items-center justify-between">
              <Button
                variant="ghost"
                onClick={() => navigate("/")}
                className="text-gray-400 hover:text-white hover:bg-white/10"
              >
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back to Home
              </Button>
              <div className="flex items-center space-x-2">
                <Calendar className="h-5 w-5 text-blue-400" />
                <span className="text-gray-400 text-sm">Interview Scheduling</span>
              </div>
            </div>
            
            <div className="mt-6 text-center">
              <h2 className="text-3xl font-bold text-white mb-2">Select Interview Slot</h2>
              <p className="text-gray-400">Choose your preferred time for the interview</p>
            </div>
          </div>

          {/* Main Content */}
          <div className="glass-effect rounded-b-2xl p-8">
            {/* Job Details */}
            <div className="mb-8 p-6 bg-gray-800/30 rounded-xl border border-gray-700">
              <h3 className="text-white font-semibold mb-4 flex items-center">
                <Briefcase className="mr-2 h-5 w-5 text-blue-400" />
                Interview Details
              </h3>
              <div className="grid md:grid-cols-2 gap-4">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-blue-500/20 rounded-lg flex items-center justify-center">
                    <Briefcase className="h-5 w-5 text-blue-400" />
                  </div>
                  <div>
                    <p className="text-gray-400 text-sm">Job Title</p>
                    <p className="text-white font-medium">{slotData.job_title}</p>
                  </div>
                </div>
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-green-500/20 rounded-lg flex items-center justify-center">
                    <User className="h-5 w-5 text-green-400" />
                  </div>
                  <div>
                    <p className="text-gray-400 text-sm">Your Email</p>
                    <p className="text-white font-medium">{slotData.candidate_email}</p>
                  </div>
                </div>
              </div>
            </div>

            <form onSubmit={handleSubmit}>
              {/* Available Slots */}
              <div className="space-y-4 mb-8">
                <Label className="text-gray-300 flex items-center text-lg font-semibold">
                  <Clock className="mr-2 h-5 w-5" />
                  Available Time Slots
                </Label>
                <RadioGroup 
                  value={selectedSlot} 
                  onValueChange={setSelectedSlot}
                  className="space-y-3"
                >
                  {slotData.slots.map((slot, index) => (
                    <div key={index} className="flex items-center space-x-3 p-4 bg-gray-800/50 border border-gray-700 rounded-xl hover:border-gray-600 transition-colors">
                      <RadioGroupItem value={slot} id={`slot-${index}`} className="text-blue-400" />
                      <Label htmlFor={`slot-${index}`} className="text-gray-300 cursor-pointer flex-1 flex items-center">
                        <Clock className="mr-3 h-4 w-4 text-gray-500" />
                        <span className="text-base">{formatDateTime(slot)}</span>
                      </Label>
                    </div>
                  ))}
                </RadioGroup>
              </div>

              {/* Submit Button */}
              <Button
                type="submit"
                disabled={loading || !selectedSlot}
                className="w-full bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 text-white py-4 text-lg font-semibold rounded-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <>
                    <Loader2 className="mr-2 h-6 w-6 animate-spin" />
                    Confirming...
                  </>
                ) : (
                  <>
                    <CheckCircle className="mr-2 h-6 w-6" />
                    Confirm Selected Slot
                  </>
                )}
              </Button>
            </form>

            {/* Status Message */}
            {message && !message.includes("Invalid link") && (
              <div className={`mt-6 p-4 rounded-xl border ${
                message.includes("✅") 
                  ? "bg-green-500/10 border-green-500/20 text-green-400" 
                  : "bg-red-500/10 border-red-500/20 text-red-400"
              }`}>
                <div className="flex items-center">
                  {message.includes("✅") ? (
                    <CheckCircle className="mr-2 h-5 w-5" />
                  ) : (
                    <AlertCircle className="mr-2 h-5 w-5" />
                  )}
                  <p className="font-medium">{message}</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { useNavigate, useParams } from "react-router-dom";
import { Calendar, Clock, Briefcase, ArrowLeft, CheckCircle, AlertCircle, Loader2, Mail, Star, Users } from "lucide-react";

interface SlotData {
  job_title: string;
  candidate_email: string;
  slots: string[];
}

export default function ConfirmSlot() {
  const navigate = useNavigate();
  const { matchId } = useParams();
  const [selectedSlot, setSelectedSlot] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [slotData, setSlotData] = useState<SlotData | null>(null);
  const [fetching, setFetching] = useState(true);

  useEffect(() => {
    if (!matchId) {
      setMessage("Invalid link. Please contact the employer.");
      setFetching(false);
      return;
    }
    setFetching(true);
    fetch(`/api/confirm-slot/${matchId}`)
      .then(res => res.json())
      .then(data => {
        if (data.error) {
          setMessage(data.error);
          setSlotData(null);
        } else {
          setSlotData(data);
        }
      })
      .catch(() => {
        setMessage("Failed to load interview slots. Please try again later.");
        setSlotData(null);
      })
      .finally(() => setFetching(false));
  }, [matchId]);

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
      const formData = new FormData();
      formData.append("selected_slot", selectedSlot);

      const response = await fetch(`/api/confirm-slot/${matchId}`, {
        method: 'POST',
        body: formData
      });

      if (response.ok) {
        await response.text();
        setMessage("✅ Interview slot confirmed successfully! You will receive a confirmation email shortly.");
      } else {
        const errorText = await response.text();
        setMessage(`Error confirming slot: ${errorText}`);
      }
    } catch {
      setMessage("Error confirming slot. Please try again or contact the employer.");
    } finally {
      setLoading(false);
    }
  };

  if (fetching) {
    return (
      <div className="min-h-screen bg-black">
        {/* Enhanced Background Effects */}
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.02)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.02)_1px,transparent_1px)] bg-[size:50px_50px]"></div>
          <div className="absolute top-20 left-20 w-96 h-96 bg-white/5 rounded-full blur-3xl animate-pulse"></div>
          <div className="absolute bottom-20 right-20 w-80 h-80 bg-white/5 rounded-full blur-3xl animate-pulse delay-1000"></div>
          <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-white/3 rounded-full blur-3xl animate-pulse delay-500"></div>
        </div>
        
        <div className="relative z-10 min-h-screen flex items-center justify-center">
          <div className="bg-gradient-to-br from-white/5 to-white/3 rounded-2xl p-8 border border-white/10 backdrop-blur-sm flex items-center space-x-4">
            <Loader2 className="h-8 w-8 text-blue-400 animate-spin" />
            <span className="text-white text-lg">Loading interview slots...</span>
          </div>
        </div>
      </div>
    );
  }

  if (message && message.includes("Invalid link")) {
    return (
      <div className="min-h-screen bg-black">
        {/* Enhanced Background Effects */}
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.02)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.02)_1px,transparent_1px)] bg-[size:50px_50px]"></div>
          <div className="absolute top-20 left-20 w-96 h-96 bg-red-500/5 rounded-full blur-3xl"></div>
          <div className="absolute bottom-20 right-20 w-80 h-80 bg-orange-500/5 rounded-full blur-3xl"></div>
        </div>
        
        <div className="relative z-10 min-h-screen flex items-center justify-center p-6">
          <div className="w-full max-w-md">
            <div className="bg-gradient-to-br from-white/5 to-white/3 rounded-2xl p-8 border border-white/10 backdrop-blur-sm text-center">
              <div className="w-16 h-16 bg-red-500/20 rounded-full flex items-center justify-center mx-auto mb-6">
                <AlertCircle className="h-8 w-8 text-red-400" />
              </div>
              <h2 className="text-2xl font-bold text-white mb-4">Invalid Link</h2>
              <p className="text-gray-400 mb-6">{message}</p>
              <Button 
                onClick={() => navigate("/")} 
                className="bg-gradient-to-r from-red-600 to-orange-600 hover:from-red-700 hover:to-orange-700 text-white px-6 py-3 rounded-xl"
              >
                <ArrowLeft className="mr-2 h-4 w-4" />
                Go to Home
              </Button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!slotData) {
    return (
      <div className="min-h-screen bg-black">
        {/* Enhanced Background Effects */}
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.02)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.02)_1px,transparent_1px)] bg-[size:50px_50px]"></div>
          <div className="absolute top-20 left-20 w-96 h-96 bg-red-500/5 rounded-full blur-3xl"></div>
          <div className="absolute bottom-20 right-20 w-80 h-80 bg-orange-500/5 rounded-full blur-3xl"></div>
        </div>
        
        <div className="relative z-10 min-h-screen flex items-center justify-center p-6">
          <div className="bg-gradient-to-br from-white/5 to-white/3 rounded-2xl p-8 border border-white/10 backdrop-blur-sm text-center">
            <AlertCircle className="h-12 w-12 text-red-400 mx-auto mb-4" />
            <span className="text-red-200 text-lg">{message || "No interview slots found."}</span>
          </div>
        </div>
      </div>
    );
  }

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
                  <div className="p-2 bg-gradient-to-r from-blue-500/20 to-cyan-500/20 rounded-xl">
                    <Calendar className="h-6 w-6 text-blue-400" />
                  </div>
                  <h1 className="text-2xl font-bold text-white">Interview Slot Selection</h1>
                </div>
              </div>
              <div className="flex items-center space-x-2">
                <Star className="h-5 w-5 text-yellow-400" />
                <span className="text-white text-sm font-medium">AI Powered</span>
              </div>
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className="max-w-6xl mx-auto px-6 py-8">
          <div className="grid lg:grid-cols-3 gap-8">
            {/* Job Details Card */}
            <div className="lg:col-span-1">
              <div className="bg-gradient-to-br from-white/5 to-white/3 rounded-2xl p-6 border border-white/10 backdrop-blur-sm">
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <h2 className="text-lg md:text-xl font-bold text-white mb-2 flex items-center">
                      <Briefcase className="mr-2 h-5 w-5 text-blue-400" />
                      Interview Details
                    </h2>
                    <p className="text-gray-400">Your interview information</p>
                  </div>
                  <div className="p-3 bg-blue-500/20 rounded-xl">
                    <Briefcase className="h-6 w-6 text-blue-400" />
                  </div>
                </div>
                
                <div className="space-y-6">
                  <div className="bg-white/5 rounded-xl p-4 border border-white/10">
                    <div className="flex items-center space-x-3">
                      <div className="w-10 h-10 bg-blue-500/20 rounded-lg flex items-center justify-center">
                        <Briefcase className="h-5 w-5 text-blue-400" />
                      </div>
                      <div>
                        <p className="text-gray-400 text-sm">Job Title</p>
                        <p className="text-white font-medium">{slotData.job_title}</p>
                      </div>
                    </div>
                  </div>
                  
                  <div className="bg-white/5 rounded-xl p-4 border border-white/10">
                    <div className="flex items-center space-x-3">
                      <div className="w-10 h-10 bg-green-500/20 rounded-lg flex items-center justify-center">
                        <Mail className="h-5 w-5 text-green-400" />
                      </div>
                      <div>
                        <p className="text-gray-400 text-sm">Your Email</p>
                        <p className="text-white font-medium">{slotData.candidate_email}</p>
                      </div>
                    </div>
                  </div>
                  
                  <div className="bg-white/5 rounded-xl p-4 border border-white/10">
                    <div className="flex items-center space-x-3">
                      <div className="w-10 h-10 bg-purple-500/20 rounded-lg flex items-center justify-center">
                        <Users className="h-5 w-5 text-purple-400" />
                      </div>
                      <div>
                        <p className="text-gray-400 text-sm">Available Slots</p>
                        <p className="text-white font-medium">{slotData.slots.length} options</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Slot Selection */}
            <div className="lg:col-span-2">
              <div className="bg-gradient-to-br from-white/5 to-white/3 rounded-2xl p-6 border border-white/10 backdrop-blur-sm">
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <h2 className="text-lg md:text-xl font-bold text-white mb-2 flex items-center">
                      <Clock className="mr-2 h-5 w-5 text-yellow-400" />
                      Select Your Preferred Time
                    </h2>
                    <p className="text-gray-400">Choose the best slot for your interview</p>
                  </div>
                  <div className="p-3 bg-yellow-500/20 rounded-xl">
                    <Clock className="h-6 w-6 text-yellow-400" />
                  </div>
                </div>

                <form onSubmit={handleSubmit} className="space-y-6">
                  {/* Available Slots */}
                  <div className="space-y-4">
                    <Label className="text-gray-300 flex items-center text-lg font-semibold">
                      <Star className="mr-2 h-5 w-5 text-yellow-400" />
                      Available Time Slots
                    </Label>
                    <RadioGroup 
                      value={selectedSlot} 
                      onValueChange={setSelectedSlot}
                      className="space-y-3"
                    >
                      {slotData.slots.map((slot, index) => (
                        <div key={index} className="bg-white/5 rounded-xl p-4 border border-white/10 hover:border-yellow-500/30 transition-all duration-200 cursor-pointer hover:bg-white/10">
                          <div className="flex items-center space-x-3">
                            <RadioGroupItem value={slot} id={`slot-${index}`} className="text-yellow-400" />
                            <Label htmlFor={`slot-${index}`} className="text-gray-300 cursor-pointer flex-1 flex items-center">
                              <Clock className="mr-3 h-4 w-4 text-yellow-400" />
                              <span className="text-base">{formatDateTime(slot)}</span>
                            </Label>
                          </div>
                        </div>
                      ))}
                    </RadioGroup>
                  </div>

                  {/* Submit Button */}
                  <Button
                    type="submit"
                    disabled={loading || !selectedSlot}
                    className="w-full bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 text-white py-4 text-lg font-semibold rounded-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed hover:shadow-blue-500/25"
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
                  <div className={`mt-6 p-4 rounded-xl border backdrop-blur-sm ${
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
      </div>
    </div>
  );
}

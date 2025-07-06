import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Zap, CheckCircle, AlertCircle, Loader2 } from "lucide-react";
import { apiRequest, API_ENDPOINTS } from "@/lib/api";
import AnimatedGradientHeading from "@/components/AnimatedGradientHeading";

export default function TriggerMatch() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  const handleTriggerMatch = async () => {
    setMessage("");
    setLoading(true);

    try {
      const data = await apiRequest(API_ENDPOINTS.TRIGGER_MATCHING, {
        method: "POST",
      });

      setMessage(data.message || "Matching completed successfully!");
    } catch (error: any) {
      console.error("Error triggering match:", error);
      setMessage(error.message || "Failed to trigger matching. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-black relative">
      <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.02)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.02)_1px,transparent_1px)] bg-[size:50px_50px] pointer-events-none z-0" />
      <div className="relative z-10">
        {/* Navigation */}
        <nav className="relative z-10 px-6 py-4">
          <div className="max-w-7xl mx-auto">
            <Button
              variant="ghost"
              onClick={() => navigate("/admin")}
              className="text-white hover:bg-white/10"
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Admin
            </Button>
          </div>
        </nav>

        {/* Main Content */}
        <div className="flex items-center justify-center px-6 py-20">
          <div className="max-w-2xl w-full">
            {/* Header Card */}
            <div className="bg-white/10 backdrop-blur-sm border border-white/20 rounded-2xl p-8 mb-8 text-center">
              <div className="w-20 h-20 bg-gradient-to-br from-yellow-400 to-orange-500 rounded-2xl flex items-center justify-center mx-auto mb-6">
                <Zap className="h-10 w-10 text-white" />
              </div>
              
              <AnimatedGradientHeading as="h1" className="text-3xl md:text-4xl font-bold text-white mb-4">
                AI Resume Matching
              </AnimatedGradientHeading>
              <p className="text-gray-300 text-lg mb-8">
                Trigger the intelligent matching algorithm to find the best candidates for your job openings
              </p>

              <Button
                onClick={handleTriggerMatch}
                disabled={loading}
                size="lg"
                className="bg-gradient-to-r from-green-500 to-blue-500 hover:from-green-600 hover:to-blue-600 text-white px-8 py-4 text-lg font-semibold rounded-xl shadow-lg hover:shadow-xl transition-all duration-300 disabled:opacity-50"
              >
                {loading ? (
                  <>
                    <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                    Processing...
                  </>
                ) : (
                  <>
                    <Zap className="mr-2 h-5 w-5" />
                    Run Matching Algorithm
                  </>
                )}
              </Button>
            </div>

            {/* Loading State */}
            {loading && (
              <div className="bg-blue-500/10 border border-blue-500/20 rounded-xl p-6 mb-6">
                <div className="flex items-center justify-center mb-4">
                  <div className="relative">
                    <div className="w-16 h-16 border-4 border-blue-200 rounded-full"></div>
                    <div className="absolute top-0 left-0 w-16 h-16 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
                  </div>
                </div>
                <div className="text-center">
                  <h3 className="text-white font-semibold mb-2">Processing Your Request</h3>
                  <p className="text-gray-300 text-sm">
                    Our AI is analyzing resumes and job descriptions...
                  </p>
                </div>
              </div>
            )}

            {/* Success/Error Message */}
            {message && !loading && (
              <div className={`rounded-xl p-6 ${
                message.includes("Failed") || message.includes("⚠️")
                  ? "bg-red-500/10 border border-red-500/20"
                  : "bg-green-500/10 border border-green-500/20"
              }`}>
                <div className="flex items-center">
                  {message.includes("Failed") || message.includes("⚠️") ? (
                    <AlertCircle className="h-6 w-6 text-red-400 mr-3 flex-shrink-0" />
                  ) : (
                    <CheckCircle className="h-6 w-6 text-green-400 mr-3 flex-shrink-0" />
                  )}
                  <div>
                    <h3 className={`font-semibold mb-1 ${
                      message.includes("Failed") || message.includes("⚠️")
                        ? "text-red-300"
                        : "text-green-300"
                    }`}>
                      {message.includes("Failed") || message.includes("⚠️")
                        ? "Matching Failed"
                        : "Matching Completed"
                      }
                    </h3>
                    <p className="text-gray-300 text-sm">{message}</p>
                  </div>
                </div>
                
                {!message.includes("Failed") && !message.includes("⚠️") && (
                  <div className="mt-4 pt-4 border-t border-green-500/20">
                    <div className="flex gap-3">
                      <Button
                        onClick={() => navigate("/send-emails")}
                        className="bg-green-600 hover:bg-green-700"
                      >
                        Send Emails to Candidates
                      </Button>
                      <Button
                        onClick={() => navigate("/schedule-interviews")}
                        variant="outline"
                        className="border-green-500/30 text-green-300 hover:bg-green-500/10"
                      >
                        Schedule Interviews
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Info Cards */}
            <div className="grid md:grid-cols-2 gap-6 mt-8">
              <div className="bg-white/5 border border-white/10 rounded-xl p-6">
                <AnimatedGradientHeading as="h3" className="text-white font-semibold mb-2">How it works</AnimatedGradientHeading>
                <p className="text-gray-300 text-sm">
                  Our AI analyzes resume content, skills, experience, and job requirements to create intelligent matches with accuracy scores.
                </p>
              </div>
              <div className="bg-white/5 border border-white/10 rounded-xl p-6">
                <AnimatedGradientHeading as="h3" className="text-white font-semibold mb-2">What's next?</AnimatedGradientHeading>
                <p className="text-gray-300 text-sm">
                  After matching, you can review results, send emails to candidates, and schedule interviews directly from the platform.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { useNavigate } from "react-router-dom";
import { apiRequest, API_ENDPOINTS } from "@/lib/api";

interface Match {
  id: string;
  resume_filename: string;
  job_title: string;
  score: number;
  explanation: string;
}

export default function SendEmails() {
  const navigate = useNavigate();
  const [fromEmail, setFromEmail] = useState("");
  const [selectedMatches, setSelectedMatches] = useState<Set<string>>(new Set());
  const [proceed, setProceed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  
  // Mock data - replace with actual API call
  const [matches] = useState<Match[]>([
    {
      id: "1",
      resume_filename: "john_doe_resume.pdf",
      job_title: "Software Engineer",
      score: 85,
      explanation: "Strong match with required technical skills in React, TypeScript, and Node.js. Experience aligns well with job requirements."
    },
    {
      id: "2", 
      resume_filename: "jane_smith_resume.pdf",
      job_title: "Software Engineer",
      score: 78,
      explanation: "Good match with solid programming background. Some gaps in specific technologies but strong fundamentals."
    },
    {
      id: "3",
      resume_filename: "mike_johnson_resume.pdf", 
      job_title: "Frontend Developer",
      score: 92,
      explanation: "Excellent match with extensive frontend experience in React, Vue.js, and modern CSS frameworks."
    }
  ]);

  // TODO: Replace with actual API call to fetch matches
  useEffect(() => {
    // fetchMatches();
  }, []);

  const handleMatchSelect = (matchId: string, checked: boolean) => {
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
      setSelectedMatches(new Set(matches.map(m => m.id)));
    } else {
      setSelectedMatches(new Set());
    }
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
      
      // Add each match as a separate form field
      Array.from(selectedMatches).forEach(matchId => {
        formData.append('matches', matchId);
      });

      await apiRequest(API_ENDPOINTS.SEND_EMAILS, {
        method: "POST",
        body: formData,
      });

      setMessage(`Emails sent successfully to ${selectedMatches.size} candidates!`);
      setSelectedMatches(new Set());
      setProceed(false);
      setFromEmail("");
    } catch (error: any) {
      setMessage(error.message || "Error sending emails. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <TooltipProvider>
      <div className="min-h-screen bg-gray-50 p-4">
        <div className="max-w-6xl mx-auto bg-white rounded-xl shadow-lg p-6">
          <div className="flex items-center mb-6">
            <Button
              variant="ghost"
              onClick={() => navigate("/")}
              className="mr-4 p-2"
            >
              ← Back
            </Button>
            <h1 className="text-2xl font-bold text-gray-800">Select Matches to Send Emails</h1>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <Label htmlFor="from_email">From Email:</Label>
              <Input
                type="email"
                id="from_email"
                name="from_email"
                value={fromEmail}
                onChange={(e) => setFromEmail(e.target.value)}
                placeholder="your.email@example.com"
                required
                className="mt-1"
              />
            </div>

            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-20">
                      <Checkbox
                        checked={selectedMatches.size === matches.length && matches.length > 0}
                        onCheckedChange={handleSelectAll}
                      />
                    </TableHead>
                    <TableHead>Resume Filename</TableHead>
                    <TableHead>Job Title</TableHead>
                    <TableHead>Match Score</TableHead>
                    <TableHead>Explanation</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {matches.map((match) => (
                    <TableRow key={match.id} className="hover:bg-blue-50">
                      <TableCell>
                        <Checkbox
                          checked={selectedMatches.has(match.id)}
                          onCheckedChange={(checked) => 
                            handleMatchSelect(match.id, checked as boolean)
                          }
                        />
                      </TableCell>
                      <TableCell className="font-medium">{match.resume_filename}</TableCell>
                      <TableCell>{match.job_title}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <span className="font-semibold">{match.score}</span>
                          <Tooltip>
                            <TooltipTrigger>
                              <span className="text-blue-600 cursor-help">ℹ️</span>
                            </TooltipTrigger>
                            <TooltipContent className="max-w-xs">
                              <p>{match.explanation}</p>
                            </TooltipContent>
                          </Tooltip>
                        </div>
                      </TableCell>
                      <TableCell className="max-w-md">
                        <p className="text-sm text-gray-600 line-clamp-2">
                          {match.explanation}
                        </p>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            <div className="flex items-center space-x-2">
              <Checkbox
                id="proceed"
                checked={proceed}
                onCheckedChange={(checked) => setProceed(checked as boolean)}
              />
              <Label htmlFor="proceed" className="font-medium">
                I confirm to send emails for the selected matches.
              </Label>
            </div>

            <div className="text-center">
              <Button
                type="submit"
                disabled={loading || selectedMatches.size === 0 || !proceed}
                className="bg-blue-600 hover:bg-blue-700 px-8 py-3"
              >
                {loading ? "Sending..." : `Send Emails (${selectedMatches.size} selected)`}
              </Button>
            </div>
          </form>

          {message && (
            <div className={`mt-4 p-3 rounded text-center font-medium ${
              message.includes("successfully") 
                ? "bg-green-100 text-green-700" 
                : "bg-red-100 text-red-700"
            }`}>
              {message}
            </div>
          )}
        </div>
      </div>
    </TooltipProvider>
  );
}

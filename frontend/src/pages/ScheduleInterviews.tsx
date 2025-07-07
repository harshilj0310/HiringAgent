import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useNavigate } from "react-router-dom";

interface Candidate {
  id: string;
  resume_filename: string;
  email: string;
  job_title: string;
  score: number;
}

interface ScheduleData {
  [candidateId: string]: string[];
}

export default function ScheduleInterviews() {
  const navigate = useNavigate();
  const [fromEmail, setFromEmail] = useState("");
  const [scheduleData, setScheduleData] = useState<ScheduleData>({});
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  // Mock data - replace with actual API call
  const [candidates] = useState<Candidate[]>([
    {
      id: "1",
      resume_filename: "john_doe_resume.pdf",
      email: "john.doe@email.com",
      job_title: "Software Engineer",
      score: 85
    },
    {
      id: "2",
      resume_filename: "jane_smith_resume.pdf", 
      email: "jane.smith@email.com",
      job_title: "Software Engineer",
      score: 78
    },
    {
      id: "3",
      resume_filename: "mike_johnson_resume.pdf",
      email: "mike.johnson@email.com",
      job_title: "Frontend Developer", 
      score: 92
    }
  ]);

  // TODO: Replace with actual API call to fetch shortlisted candidates
  useEffect(() => {
    // Initialize schedule data with one slot per candidate
    const initialScheduleData: ScheduleData = {};
    candidates.forEach(candidate => {
      initialScheduleData[candidate.id] = [""];
    });
    setScheduleData(initialScheduleData);
  }, [candidates]);

  const addSlotField = (candidateId: string) => {
    setScheduleData(prev => ({
      ...prev,
      [candidateId]: [...prev[candidateId], ""]
    }));
  };

  const updateSlot = (candidateId: string, slotIndex: number, value: string) => {
    setScheduleData(prev => ({
      ...prev,
      [candidateId]: prev[candidateId].map((slot, index) => 
        index === slotIndex ? value : slot
      )
    }));
  };

  const removeSlot = (candidateId: string, slotIndex: number) => {
    setScheduleData(prev => ({
      ...prev,
      [candidateId]: prev[candidateId].filter((_, index) => index !== slotIndex)
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!fromEmail) {
      setMessage("Please provide your email address.");
      return;
    }

    // Validate that each candidate has at least one non-empty slot
    const isValid = Object.entries(scheduleData).every(([, slots]) => 
      slots.some(slot => slot.trim() !== "")
    );

    if (!isValid) {
      setMessage("Please provide at least one interview slot for each candidate.");
      return;
    }

    setLoading(true);
    setMessage("");

    try {
      const requestData = {
        from_email: fromEmail,
        schedule_data: scheduleData
      };

      // TODO: Replace with actual API endpoint
      const response = await fetch("/api/schedule-interviews", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(requestData),
      });

      const result = await response.json();

      if (response.ok) {
        setMessage("Interview slots sent successfully to all candidates!");
        // Reset form
        setFromEmail("");
        const initialScheduleData: ScheduleData = {};
        candidates.forEach(candidate => {
          initialScheduleData[candidate.id] = [""];
        });
        setScheduleData(initialScheduleData);
      } else {
        setMessage(result.error || "Failed to send interview slots.");
      }
    } catch (error) {
      setMessage("Error sending interview slots. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-blue-50 p-4">
      <div className="max-w-7xl mx-auto bg-white rounded-xl shadow-lg p-6">
        <div className="flex items-center mb-6">
          <Button
            variant="ghost"
            onClick={() => navigate("/")}
            className="mr-4 p-2"
          >
            ← Back
          </Button>
          <h2 className="text-2xl font-bold text-blue-600">
            📅 Schedule Interviews for Shortlisted Candidates
          </h2>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <Label htmlFor="from_email">📧 Your Email (From):</Label>
            <Input
              type="email"
              id="from_email"
              name="from_email"
              value={fromEmail}
              onChange={(e) => setFromEmail(e.target.value)}
              placeholder="your@email.com"
              required
              className="mt-1"
            />
          </div>

            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Resume</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Job Title</TableHead>
                    <TableHead>Score</TableHead>
                    <TableHead>Proposed Slots (1-hour each)</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {candidates.map((candidate) => (
                    <TableRow key={candidate.id} className="hover:bg-blue-50">
                      <TableCell className="font-medium">{candidate.resume_filename}</TableCell>
                      <TableCell>{candidate.email}</TableCell>
                      <TableCell>{candidate.job_title}</TableCell>
                      <TableCell className="font-semibold">{candidate.score}</TableCell>
                      <TableCell>
                        <div className="space-y-2">
                          {scheduleData[candidate.id]?.map((slot, index) => (
                            <div key={index} className="flex items-center gap-2">
                              <Input
                                type="datetime-local"
                                value={slot}
                                onChange={(e) => updateSlot(candidate.id, index, e.target.value)}
                                required={index === 0}
                                className="flex-1"
                              />
                              {scheduleData[candidate.id].length > 1 && (
                                <Button
                                  type="button"
                                  variant="destructive"
                                  size="sm"
                                  onClick={() => removeSlot(candidate.id, index)}
                                >
                                  ❌
                                </Button>
                              )}
                            </div>
                          ))}
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => addSlotField(candidate.id)}
                            className="mt-2"
                          >
                            ➕ Add Another Slot
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

          <div className="text-center">
            <Button
              type="submit"
              disabled={loading}
              className="bg-blue-600 hover:bg-blue-700 px-8 py-3"
            >
              {loading ? "Sending..." : "✅ Send Slot Options to Candidates"}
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
  );
}

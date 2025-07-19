import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Home from './pages/Home';
import JobAspirantForm from './pages/JobAspirantForm';
import RecruiterForm from './pages/RecruiterForm';
import RecruiterDashboard from './pages/RecruiterDashboard';
import RecruiterSettings from './pages/RecruiterSettings';
import JDBuilder from './pages/JDBuilder';
import RecruiterSendEmails from './pages/RecruiterSendEmails';
import RecruiterScheduleInterviews from './pages/RecruiterScheduleInterviews';
import ConfirmSlot from './pages/ConfirmSlot';
import AIMatches from './pages/AIMatches';

function App() {
  return (
    <Router>
      <div className="App">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/job-aspirant/:jd_id" element={<JobAspirantForm />} />
          <Route path="/job-aspirant" element={<JobAspirantForm />} />
          <Route path="/recruiter" element={<RecruiterForm />} />
          <Route path="/recruiter-dashboard" element={<RecruiterDashboard />} />
          <Route path="/recruiter-settings" element={<RecruiterSettings />} />
          <Route path="/jd-builder" element={<JDBuilder />} />
          <Route path="/recruiter-send-emails" element={<RecruiterSendEmails />} />
          <Route path="/recruiter-schedule-interviews" element={<RecruiterScheduleInterviews />} />
          <Route path="/confirm-slot/:matchId" element={<ConfirmSlot />} />
          <Route path="/ai-matches" element={<AIMatches />} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;

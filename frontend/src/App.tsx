import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Home from './pages/Home';
import StudentForm from './pages/StudentForm';
import ProviderForm from './pages/ProviderForm';
import ProviderDashboard from './pages/ProviderDashboard';
import ProviderSendEmails from './pages/ProviderSendEmails';
import ProviderScheduleInterviews from './pages/ProviderScheduleInterviews';
import StudentSlotSelection from './pages/StudentSlotSelection';

function App() {
  return (
    <Router>
      <div className="App">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/student" element={<StudentForm />} />
          <Route path="/provider" element={<ProviderForm />} />
          <Route path="/provider-dashboard" element={<ProviderDashboard />} />
          <Route path="/provider-send-emails" element={<ProviderSendEmails />} />
          <Route path="/provider-schedule-interviews" element={<ProviderScheduleInterviews />} />
          <Route path="/confirm-slot/:matchId" element={<StudentSlotSelection />} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;

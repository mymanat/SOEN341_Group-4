import { BrowserRouter, Routes, Route } from "react-router-dom";

import Navbar from "./components/Navbar";
import RecruiterRoute from "./components/RecruiterRoute";
import SeekerRoute from "./components/SeekerRoute";
import RecruiterDashboard from "./pages/RecruiterDashboard";
<<<<<<< HEAD
=======
import CandidateBoard from "./pages/CandidateBoard";
>>>>>>> 84a771d01b2fa083b60c610502f37bc0f43ee6d7
import CreateJob from "./pages/CreateJob";
import EditJob from "./pages/EditJob";

import Home from "./pages/Home";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Profile from "./pages/Profile";
import ResumeUpload from "./pages/ResumeUpload";
import JobSearch from "./pages/JobSearch";
import JobDetails from "./pages/JobDetails";
import ApplicationDashboard from "./pages/ApplicationDashboard";
<<<<<<< HEAD
=======
import JobRecommendations from "./pages/JobRecommendations";
>>>>>>> 84a771d01b2fa083b60c610502f37bc0f43ee6d7

import "./App.css";

function App() {
  return (
    <BrowserRouter>
      <div className="app">

        <Navbar />

        <main className="main-content">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/profile" element={<Profile />} />
<<<<<<< HEAD
            <Route path="/resume" element={<ResumeUpload />} />
            <Route path="/jobs" element={<JobSearch />} />
            <Route path="/jobs/:id" element={<JobDetails />} />
            <Route element={<SeekerRoute />}>
              <Route path="/dashboard" element={<ApplicationDashboard />} />
            </Route>
            <Route element={<RecruiterRoute />}>
              <Route path="/recruiter/dashboard" element={<RecruiterDashboard />} />
=======
            <Route path="/jobs" element={<JobSearch />} />
            <Route path="/jobs/:id" element={<JobDetails />} />
            <Route element={<SeekerRoute />}>
              <Route path="/resume" element={<ResumeUpload />} />
              <Route path="/dashboard" element={<ApplicationDashboard />} />
              <Route path="/recommendations" element={<JobRecommendations />} />
            </Route>
            <Route element={<RecruiterRoute />}>
              <Route path="/recruiter/dashboard" element={<RecruiterDashboard />} />
              <Route path="/recruiter/candidates" element={<CandidateBoard />} />
>>>>>>> 84a771d01b2fa083b60c610502f37bc0f43ee6d7
              <Route path="/recruiter/jobs/new" element={<CreateJob />} />
              <Route path="/recruiter/jobs/:id/edit" element={<EditJob />} />
            </Route>
          </Routes>
        </main>

      </div>
    </BrowserRouter>
  );
}

export default App;

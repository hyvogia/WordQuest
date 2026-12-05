import { BrowserRouter, Route, Routes } from "react-router";
import { UsersProvider } from "./UsersContext";
import Login from "./Login";
import SignUp from "./SignUp";
// import Game from "./Game";
import Home from "./Home";
import HostDashboard from "./HostDashboard";
import HostRoom from "./HostRoom";
import CreateQuiz from "./CreateQuiz";
import PlayerRoom from "./PlayerRoom";

function Main() {

  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <UsersProvider>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<SignUp />} />
            <Route path="/host-dashboard" element={<HostDashboard />} />
            <Route path="/host-room" element={<HostRoom />} />
            <Route path="/create-quiz" element={<CreateQuiz />} />
            <Route path="/player-room" element={<PlayerRoom />} />
          </Routes>
      </UsersProvider>
    </BrowserRouter>
  )
}

export default function App() {
  return <Main />
}

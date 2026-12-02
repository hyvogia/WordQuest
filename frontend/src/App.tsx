import { BrowserRouter, Route, Routes } from "react-router";
// import { UsersProvider } from "./UsersContext";
import { ScoreProvider } from "./ScoresContext";
// import Login from "./Login";
import SignUp from "./SignUp";
// import Game from "./Game";
import Home from "./Home";
import HostDashboard from "./HostDashboard";
import HostRoom from "./HostRoom";
import CreateQuiz from "./CreateQuiz";
import PlayerRoom from "./PlayerRoom";
import Summary from "./Summary";

function Main() {

  return (
    <BrowserRouter>
      {/* <UsersProvider> */}
        <ScoreProvider>
          <Routes>
            {/* <Route path="/" element={<Login />} /> */}
            <Route path="/" element={<Home />} />
            <Route path="/host-dashboard" element={<HostDashboard />} />
            <Route path="/host-room" element={<HostRoom />} />
            <Route path="/create-quiz" element={<CreateQuiz />} />
            <Route path="/player-room" element={<PlayerRoom />} />
            <Route path="/signup" element={<SignUp />} />
            {/* <Route path="/game" element={<Game />} /> */}
            <Route path="/summary" element={<Summary />} />
          </Routes>
        </ScoreProvider>
      {/* </UsersProvider> */}
    </BrowserRouter>
  )
}

export default function App() {
  return <Main />
}

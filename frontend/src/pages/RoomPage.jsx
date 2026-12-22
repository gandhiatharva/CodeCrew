// The page for /room/:roomId.
// Everyone gives their name on the join page first (whether they created the room,
// typed a code or opened an invite link), then enters the room.

import { useLocation, useNavigate, useParams } from "react-router";
import Room from "../components/Room.jsx";
import JoinPage from "./JoinPage.jsx";
import { saveName } from "../savedName.js";

export default function RoomPage() {
  const { roomId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();

  // The name is kept in the page's history state, so a refresh goes straight back into the room.
  const userName = location.state?.userName;
  const isNewRoom = location.state?.isNewRoom === true;

  function handleJoin(name) {
    saveName(name);
    navigate(location.pathname, { replace: true, state: { userName: name } });
  }

  if (!userName) return <JoinPage roomId={roomId} isNewRoom={isNewRoom} onJoin={handleJoin} />;
  // key: a different room gets a fresh Room, so nothing from the old room is carried over.
  return <Room key={roomId} roomId={roomId} userName={userName} />;
}

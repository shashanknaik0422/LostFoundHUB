import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { io } from 'socket.io-client';
import axios from 'axios';

const SendIcon = (props) => (
  <svg stroke="currentColor" fill="none" strokeWidth="2" viewBox="0 0 24 24" strokeLinecap="round" strokeLinejoin="round" height="1em" width="1em" xmlns="http://www.w3.org/2000/svg" {...props}>
    <line x1="22" y1="2" x2="11" y2="13"></line><polygon points="22 2 15 22 11 13 2 9 22 2"></polygon>
  </svg>
);
const CheckCircleIcon = (props) => (
    <svg stroke="currentColor" fill="none" strokeWidth="2" viewBox="0 0 24 24" strokeLinecap="round" strokeLinejoin="round" height="1em" width="1em" xmlns="http://www.w3.org/2000/svg" {...props}><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg>
);
const XCircleIcon = (props) => ( 
    <svg stroke="currentColor" fill="none" strokeWidth="2" viewBox="0 0 24 24" strokeLinecap="round" strokeLinejoin="round" height="1em" width="1em" xmlns="http://www.w3.org/2000/svg" {...props}><circle cx="12" cy="12" r="10"></circle><line x1="15" y1="9" x2="9" y2="15"></line><line x1="9" y1="9" x2="15" y2="15"></line></svg>
);
const Spinner = () => (
  <div className="flex justify-center items-center h-full"><div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div></div>
);


export default function ChatRoom() {
  const { chatId } = useParams();
  const navigate = useNavigate();
  
  const [chat, setChat] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [socket, setSocket] = useState(null);
  const [isResolved, setIsResolved] = useState(false);

  const messagesEndRef = useRef(null);
  const currentUserId = localStorage.getItem('userId');

  const scrollToBottom = () => messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  useEffect(scrollToBottom, [messages]);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) { setError("Authentication failed. Please log in."); return; }
    const newSocket = io(process.env.REACT_APP_API_URL || 'http://localhost:5000', { auth: { token } });
    setSocket(newSocket);
    return () => newSocket.disconnect();
  }, []);

  useEffect(() => {
    if (!chatId) return;
    const fetchChatData = async () => {
      setLoading(true);
      setError(null);
      try {
        const token = localStorage.getItem('token');
        const response = await axios.get(`/api/chat/messages/${chatId}`, { headers: { Authorization: `Bearer ${token}` } });
        setChat(response.data.chat);
        setMessages(response.data.chat.messages || []);
        if(response.data.chat.lostItem.status === 'resolved' || response.data.chat.foundItem.status === 'resolved') setIsResolved(true);
      } catch (err) { setError(err.response?.data?.message || 'Failed to load chat.');
      } finally { setLoading(false); }
    };
    fetchChatData();
  }, [chatId]);

  useEffect(() => {
    if (!socket) return;
    socket.emit('joinChat', chatId);
    const handleNewMessage = (message) => setMessages((prev) => [...prev, message]);
    socket.on('newMessage', handleNewMessage);
    return () => socket.off('newMessage', handleNewMessage);
  }, [socket, chatId]);

  const handleSendMessage = () => {
    if (!newMessage.trim() || !socket || !chatId) return;
    socket.emit('sendMessage', { chatId, content: newMessage.trim() });
    const optimisticMessage = { _id: Date.now(), sender: { _id: currentUserId, username: 'You' }, content: newMessage.trim(), timestamp: new Date().toISOString() };
    setMessages((prev) => [...prev, optimisticMessage]);
    setNewMessage('');
  };

  const handleFinishExchange = async () => {
    if (!window.confirm("Are you sure you want to mark this as complete? This action cannot be undone.")) return;
    try {
        const token = localStorage.getItem('token');
        await axios.post(`/api/chat/${chatId}/resolve`, {}, { headers: { Authorization: `Bearer ${token}` } });
        setIsResolved(true);
        alert("Exchange marked as complete!");
        navigate('/dashboard');
    } catch (err) { alert(err.response?.data?.message || "Failed to resolve the exchange."); }
  };
  const handleRejectMatch = async () => {
    if (!window.confirm("Are you sure this is not a match? This will remove the match and delete this chat permanently.")) return;
    try {
        const token = localStorage.getItem('token');
        await axios.post(`/api/chat/${chatId}/reject`, {}, { headers: { Authorization: `Bearer ${token}` } });
        alert("Match has been rejected. The items are now open for new matches.");
        navigate('/dashboard');
    } catch (err) {
        alert(err.response?.data?.message || "Failed to reject the match.");
    }
  };

  if (loading) return <Spinner />;
  if (error) return <p className="text-red-600 text-center p-4">{error}</p>;

  return (
    <div className="container mx-auto p-4 max-w-3xl flex flex-col h-[calc(100vh-100px)]">
      <div className="border-b pb-2 mb-4 flex justify-between items-center gap-4">
        <div>
            <h2 className="text-2xl font-bold">Chat Room</h2>
            <p className="text-sm text-gray-500">Regarding: <span className="font-semibold">{chat?.lostItem?.title || chat?.foundItem?.title}</span></p>
        </div>
        <div className="flex gap-2">
            {/* --- NEW: Reject Match Button --- */}
            <button 
                onClick={handleRejectMatch}
                disabled={isResolved}
                className={`px-3 py-2 rounded-lg text-white font-semibold flex items-center transition ${isResolved ? 'bg-gray-400 cursor-not-allowed' : 'bg-red-600 hover:bg-red-700'}`}
            >
                <XCircleIcon className="mr-2"/>
                Reject Match
            </button>
            <button 
                onClick={handleFinishExchange}
                disabled={isResolved}
                className={`px-3 py-2 rounded-lg text-white font-semibold flex items-center transition ${isResolved ? 'bg-gray-400 cursor-not-allowed' : 'bg-green-600 hover:bg-green-700'}`}
            >
                <CheckCircleIcon className="mr-2"/>
                {isResolved ? 'Resolved' : 'Mark as Resolved'}
            </button>
        </div>
      </div>

      <div className="flex-grow overflow-y-auto bg-white p-4 rounded-lg shadow-inner">
        {messages.map((msg, index) => {
            const isCurrentUser = msg.sender?._id === currentUserId;
            return (
                <div key={msg._id || index} className={`flex my-2 ${isCurrentUser ? 'justify-end' : 'justify-start'}`}>
                    <div className={`p-3 rounded-lg max-w-xs lg:max-w-md ${isCurrentUser ? 'bg-blue-500 text-white' : 'bg-gray-200 text-gray-800'}`}>
                        {!isCurrentUser && (<p className="font-semibold text-sm mb-1">{msg.sender?.username || 'Unknown'}</p>)}
                        <p className="break-words">{msg.content}</p>
                        <p className={`text-xs mt-1 ${isCurrentUser ? 'text-blue-200' : 'text-gray-500'} text-right`}>
                            {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </p>
                    </div>
                </div>
            );
        })}
        {isResolved && <p className="text-center font-semibold text-green-600 p-4">This exchange has been completed.</p>}
        <div ref={messagesEndRef} />
      </div>

      <div className="mt-4 flex">
        <input
            type="text" value={newMessage} onChange={(e) => setNewMessage(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
            className="flex-1 border p-3 rounded-l-lg focus:ring-2 focus:ring-blue-500 focus:outline-none disabled:bg-gray-100"
            placeholder={isResolved ? "This chat is resolved." : "Type a message..."}
            disabled={isResolved}
        />
        <button onClick={handleSendMessage} className="bg-blue-600 text-white px-5 py-3 rounded-r-lg hover:bg-blue-700 disabled:opacity-50 flex items-center" disabled={!newMessage.trim() || isResolved}>
            <SendIcon />
        </button>
      </div>
    </div>
  );
}



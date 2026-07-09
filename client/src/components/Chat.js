import React, { useEffect, useState } from 'react';
import socket from './socket'; 
function Chat({ chatId }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  useEffect(() => {
    socket.emit('joinChat', chatId);
    socket.on('newMessage', (message) => {
      setMessages((prev) => [...prev, message]);
    });
    return () => {
      socket.off('newMessage');
    };
  }, [chatId]);
  const handleSend = () => {
    if (input.trim() === '') return;
    socket.emit('sendMessage', { chatId, content: input });
    setInput('');
  };
  return (
    <div>
      <div>
        {messages.map((msg, i) => (
          <div key={i}>
            <b>{msg.sender}</b>: {msg.content}
          </div>
        ))}
      </div>
      <input 
        value={input} 
        onChange={e => setInput(e.target.value)} 
        placeholder="Type a message..." 
      />
      <button onClick={handleSend}>Send</button>
    </div>
  );
}
export default Chat;

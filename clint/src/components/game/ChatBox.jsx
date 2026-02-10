import React, { useState, useEffect, useRef } from 'react';
import { useSocket } from '../../context/SocketContext'; // Ensure path is correct
import { useAuth } from '../../context/AuthContext'; // Ensure path is correct

const EMOJIS = ['😀', '😂', '😎', '😭', '😡', '👍', '👎'];

const ChatBox = ({ roomCode, onNewMessage }) => {
  const socket = useSocket();
  const { user } = useAuth();
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const messagesEndRef = useRef(null);

  // Auto-scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Listen for incoming chats
  useEffect(() => {
    if (!socket) return;

    const handleReceiveChat = ({ username, message }) => {
      // Ignore my own messages (since we add them locally for speed)
      if (username === user.username) return;

      setMessages((prev) => [...prev, { username, message, type: 'text' }]);
      if (onNewMessage) onNewMessage();
    };

    const handleReceiveEmoji = ({ emojiId, username }) => {
      // Ignore my own emojis
      if (username === user.username) return;

      setMessages((prev) => [
        ...prev,
        {
          username: username || 'Opponent',
          message: emojiId,
          type: 'emoji'
        }
      ]);
      if (onNewMessage) onNewMessage();
    };

    socket.on('receive_chat', handleReceiveChat);
    socket.on('receive_emoji', handleReceiveEmoji);

    // CRITICAL FIX: Pass the specific functions to off()
    // Doing socket.off('event') without function wipes ALL listeners in Strict Mode
    return () => {
      socket.off('receive_chat', handleReceiveChat);
      socket.off('receive_emoji', handleReceiveEmoji);
    };
  }, [socket, onNewMessage, user.username]);

  const sendMessage = (e) => {
    e.preventDefault();
    if (!input.trim()) return;

    // 1. Show Immediately (Optimistic UI)
    setMessages((prev) => [...prev, { username: 'You', message: input, type: 'text' }]);
    
    // 2. Send to Server
    socket.emit('send_chat', { roomCode, message: input, username: user.username });
    
    setInput('');
  };

  const sendEmoji = (emoji) => {
    // 1. Show Immediately
    setMessages((prev) => [...prev, { username: 'You', message: emoji, type: 'emoji' }]);
    
    // 2. Send to Server
    socket.emit('send_emoji', { roomCode, emojiId: emoji });
  };

  return (
    <div className="flex flex-col h-full bg-gray-800 text-white">
      {/* Header */}
      <div className="bg-gray-900 p-3 font-bold border-b border-gray-700 flex justify-between items-center">
        <span>Game Chat</span>
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
          <span className="text-xs text-gray-500">Live</span>
        </div>
      </div>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3 custom-scrollbar">
        {messages.length === 0 && (
          <div className="text-gray-500 text-center text-sm mt-10 italic opacity-50">
            No messages yet.<br />Say hello! 👋
          </div>
        )}
        {messages.map((msg, i) => (
          <div
            key={i}
            className={`flex flex-col ${msg.username === 'You' ? 'items-end' : 'items-start'}`}
          >
            {/* Sender Name */}
            {msg.username !== 'You' && (
              <span className="text-[10px] text-gray-400 mb-1 ml-1">{msg.username}</span>
            )}
            
            {/* Message Bubble */}
            <div className={`px-3 py-2 rounded-2xl max-w-[85%] ${
              msg.type === 'emoji' 
                ? 'bg-transparent text-4xl p-0' // Big Emoji Style
                : msg.username === 'You'
                  ? 'bg-blue-600 text-white rounded-br-none'
                  : 'bg-gray-700 text-gray-200 rounded-bl-none'
            }`}>
              {msg.message}
            </div>
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <div className="bg-gray-900 p-2 border-t border-gray-700">
        {/* Emojis Bar */}
        <div className="flex gap-2 overflow-x-auto pb-2 mb-2 no-scrollbar">
          {EMOJIS.map((emoji) => (
            <button
              key={emoji}
              type="button" 
              onClick={() => sendEmoji(emoji)}
              className="hover:bg-gray-700 rounded p-1 transition text-xl flex-shrink-0 cursor-pointer"
            >
              {emoji}
            </button>
          ))}
        </div>

        {/* Text Input */}
        <form onSubmit={sendMessage} className="flex gap-2">
          <input
            className="flex-1 bg-gray-800 text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500 border border-gray-700 transition-colors"
            placeholder="Type a message..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
          />
          <button
            type="submit"
            disabled={!input.trim()}
            className="bg-blue-600 disabled:bg-gray-700 disabled:text-gray-500 text-white px-4 py-2 rounded-lg font-bold text-sm hover:bg-blue-500 transition-colors"
          >
            Send
          </button>
        </form>
      </div>
    </div>
  );
};

export default ChatBox;
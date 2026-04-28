import React, { useState, useRef, useEffect } from "react";
import { InvokeLLM } from "@/api/api-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { 
  X, 
  Send,
  Loader2
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

export default function AIAssistant({ userData }) {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      content: "Hi! I'm Clara, your AI assistant. I can help you with questions about your campaigns, invoices, deliverables, and more. What would you like to know?"
    }
  ]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const buildContext = () => {
    if (!userData) return "";
    
    const { campaigns, invoices, deliverables, rights } = userData;
    
    let context = "Here is the user's current data:\n\n";
    
    if (campaigns?.length > 0) {
      context += `CAMPAIGNS (${campaigns.length} total):\n`;
      campaigns.slice(0, 10).forEach(c => {
        context += `- "${c.title}" - Status: ${c.status}, Fee: $${c.total_fee_agreed || 0}, Due: ${c.due_date || 'Not set'}\n`;
      });
      context += "\n";
    }
    
    if (invoices?.length > 0) {
      const paid = invoices.filter(i => i.status === 'Paid');
      const pending = invoices.filter(i => ['Sent', 'Viewed', 'Overdue'].includes(i.status));
      context += `INVOICES (${invoices.length} total, ${paid.length} paid, ${pending.length} pending):\n`;
      invoices.slice(0, 10).forEach(i => {
        context += `- Invoice #${i.invoice_number || 'N/A'} - Status: ${i.status}, Amount: $${i.amount_inc_gst || 0}\n`;
      });
      context += "\n";
    }
    
    if (deliverables?.length > 0) {
      const completed = deliverables.filter(d => d.status === 'Live');
      context += `DELIVERABLES (${deliverables.length} total, ${completed.length} completed):\n`;
      deliverables.slice(0, 10).forEach(d => {
        context += `- ${d.type} - Status: ${d.status}, Due: ${d.due_date || 'Not set'}\n`;
      });
      context += "\n";
    }
    
    if (rights?.length > 0) {
      const expiringSoon = rights.filter(r => {
        if (!r.end_date) return false;
        const daysUntil = Math.ceil((new Date(r.end_date) - new Date()) / (1000 * 60 * 60 * 24));
        return daysUntil > 0 && daysUntil <= 30;
      });
      context += `USAGE RIGHTS (${rights.length} total, ${expiringSoon.length} expiring within 30 days)\n`;
    }
    
    return context;
  };

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage = input.trim();
    setInput("");
    setMessages(prev => [...prev, { role: "user", content: userMessage }]);
    setIsLoading(true);

    try {
      const context = buildContext();
      
      const prompt = `You are Clara, a helpful AI assistant for ClaraOP - a creator operations platform that helps influencers and creators manage their brand partnerships, campaigns, invoices, and usage rights.

Be friendly, concise, and helpful. Answer questions based on the user's data when relevant. If you don't have specific data to answer a question, provide general guidance.

${context}

User question: ${userMessage}

Provide a helpful, concise response. Use bullet points for lists. Keep responses under 200 words unless more detail is needed.`;

      const response = await InvokeLLM({
        prompt: prompt
      });

      setMessages(prev => [...prev, { role: "assistant", content: response }]);
    } catch (error) {
      console.error("AI Assistant error:", error);
      setMessages(prev => [...prev, { 
        role: "assistant", 
        content: "Sorry, I encountered an error. Please try again." 
      }]);
    }
    
    setIsLoading(false);
  };

  const handleKeyPress = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <>
      {/* Floating Button */}
      <AnimatePresence>
        {!isOpen && (
          <motion.button
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0, opacity: 0 }}
            onClick={() => setIsOpen(true)}
            className="fixed bottom-4 right-4 z-50 w-12 h-12 rounded-full bg-gradient-to-br from-purple-600 to-indigo-600 shadow-lg hover:shadow-xl transition-shadow flex items-center justify-center overflow-hidden p-0.5"
          >
            <img 
              src="https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/68b2feb827137ce8af7e1c97/7091a001f_Untitleddesign2.png"
              alt="Clara AI"
              className="w-full h-full object-cover rounded-full"
            />
          </motion.button>
        )}
      </AnimatePresence>

      {/* Chat Window */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            className="fixed bottom-4 right-4 z-50 w-[320px] h-[420px] bg-white rounded-2xl shadow-2xl flex flex-col overflow-hidden border border-gray-200"
          >
            {/* Header */}
            <div className="bg-gradient-to-r from-purple-600 to-indigo-600 p-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-full overflow-hidden">
                  <img 
                    src="https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/68b2feb827137ce8af7e1c97/7091a001f_Untitleddesign2.png"
                    alt="Clara AI"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div>
                  <h3 className="font-semibold text-white text-sm">Clara AI</h3>
                  <p className="text-[10px] text-white/70">Your assistant</p>
                </div>
              </div>
              <button 
                onClick={() => setIsOpen(false)}
                className="w-7 h-7 rounded-full bg-white/20 flex items-center justify-center text-white hover:bg-white/30 transition-colors"
              >
                <X className="w-3 h-3" />
              </button>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-3 space-y-3">
              {messages.map((message, index) => (
                <div
                  key={index}
                  className={`flex ${message.role === "user" ? "justify-end" : "justify-start"}`}
                >
                  <div
                    className={`max-w-[85%] p-2.5 rounded-xl ${
                      message.role === "user"
                        ? "bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-br-sm"
                        : "bg-gray-100 text-gray-800 rounded-bl-sm"
                    }`}
                  >
                    <p className="text-xs whitespace-pre-wrap">{message.content}</p>
                  </div>
                </div>
              ))}
              
              {isLoading && (
                <div className="flex justify-start">
                  <div className="bg-gray-100 p-2.5 rounded-xl rounded-bl-sm">
                    <Loader2 className="w-4 h-4 animate-spin text-purple-600" />
                  </div>
                </div>
              )}
              
              <div ref={messagesEndRef} />
            </div>

            {/* Input */}
            <div className="p-3 border-t border-gray-100">
              <div className="flex gap-2">
                <Input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyPress={handleKeyPress}
                  placeholder="Ask me anything..."
                  className="flex-1 rounded-full border-gray-200 h-8 text-xs"
                  disabled={isLoading}
                />
                <Button
                  onClick={handleSend}
                  disabled={!input.trim() || isLoading}
                  className="w-8 h-8 rounded-full bg-gradient-to-r from-purple-600 to-indigo-600 p-0"
                >
                  <Send className="w-3 h-3" />
                </Button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
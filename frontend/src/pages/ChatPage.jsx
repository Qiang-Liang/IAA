import React, { useEffect, useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import Sidebar from "../components/Sidebar";
import Topbar from "../components/Topbar";
import MarkdownRenderer from "../components/MarkdownRenderer";
import { streamChatMessage, clearAllChatHistory } from "../api";
import {
  getUserInfo,
  checkChatStatus,
  recallChatHistory,
  sendChatMessage,
} from "../api";

const ChatPage = () => {
  const navigate = useNavigate();
  const [message, setMessage] = useState("");
  const [chatHistory, setChatHistory] = useState([]);
  const [loading, setLoading] = useState(false);
  const [userType, setUserType] = useState(null);
  const [conversationId, setConversationId] = useState("");
  const conversationIdRef = useRef("");
  const [recallPending, setRecallPending] = useState(false);
  const [isChatReady, setIsChatReady] = useState(false);
  const chatContainerRef = useRef(null);

  // Parse Follow-up questions
  const extractFollowUpQuestions = (text) => {
    const followUpPattern = /(?:Potential Follow-up Questions?|Follow-up Questions?|Additional Questions?):\s*([\s\S]*?)(?=\n\n|$)/i;
    const match = text.match(followUpPattern);
    
    if (match) {
      const questionsText = match[1];
      const questions = questionsText
        .split('\n')
        .map(q => q.replace(/^\d+\.\s*/, '').trim())
        .filter(q => q.length > 0 && !q.startsWith('Note:'));
      
      // Remove follow-up questions section from text
      const cleanedText = text.replace(followUpPattern, '').trim();
      
      return { text: cleanedText, followUpQuestions: questions };
    }
    
    return { text, followUpQuestions: [] };
  };


  useEffect(() => {
    const init = async () => {
      try {
        const user = await getUserInfo();
        const type = user.userType?.toLowerCase() || "enrolled";
        setUserType(type);

        const status = await checkChatStatus();
        if (status.start_information === "recall") {
          setRecallPending(true);
          setChatHistory([
            {
              role: "assistant",
              isRecallPrompt: true,
              text: "You have an unfinished conversation. Would you like to continue it?",
            },
          ]);
        } else {
          startNewConversation(type);
        }
      } catch (err) {
        console.error("Auth failed:", err);
        navigate("/login");
      }
    };

    init();
  }, [navigate]);

  useEffect(() => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTo({
        top: chatContainerRef.current.scrollHeight,
        behavior: "smooth",
      });
    }
  }, [chatHistory]);

  const startNewConversation = async (type = userType) => {
    console.log("🔄 Starting new conversation...");
    console.log("  Type:", type);

    try {
      console.log("📞 Calling clearAllChatHistory API...");
      // Call API to clear all chat history (SQL + Redis)
      const response = await clearAllChatHistory();
      console.log("✅ All chat history cleared successfully");
      console.log("  Response:", response);
    } catch (err) {
      console.error("❌ Failed to clear chat history:", err);
      console.error("  Error details:", err.message);
      // Continue anyway - show welcome message even if clearing fails
    }

    let welcomeText = "";

    if (type === "enrolled") {
      welcomeText =
        "Welcome back! As an enrolled student, I can help you with:\n\n- Course recommendations\n- Overload and time conflict checks\n- Major transfer suggestions\n- Handling common issues like failing a course, missing deadlines, or study interruptions\n\nJust ask me anything to get started!";
    } else if (type === "prospective") {
      welcomeText =
        "Welcome! As a prospective student, I can assist you with:\n\n- Program comparison\n- Personalized program recommendations\n\nFeel free to ask me anything to explore your academic options!";
    } else {
      welcomeText =
        "Welcome! I'm your AI academic assistant. Ask me anything about courses, programs, or study planning.";
    }

    setChatHistory([{ role: "assistant", text: welcomeText }]);
    setConversationId("");
    conversationIdRef.current = "";
    setRecallPending(false);
    setIsChatReady(true);
  };

  const handleRecall = async () => {
    try {
      const res = await recallChatHistory();
      const history = res.user_history?.details || [];
      const convId = res.user_history?.conversation_id || "";

      const formatted = history.flatMap((entry) => [
        { role: "user", text: entry.user },
        { role: "assistant", text: entry.model },
      ]);

      setChatHistory(formatted);
      setConversationId(convId);
      conversationIdRef.current = convId;
      setRecallPending(false);
      setIsChatReady(true);
    } catch (err) {
      console.error("Failed to recall history:", err);
    }
  };

  const handleResetToChoice = async () => {
    console.log("🔄 Reset to choice clicked");
    
    // Always show conversation choice screen
    try {
      console.log("📞 Checking chat status...");
      const status = await checkChatStatus();
      console.log("📊 Chat status:", status);
      
      // Always show the choice screen regardless of status
      console.log("✅ Showing conversation choice screen");
      setRecallPending(true);
      setIsChatReady(false);
      setChatHistory([
        {
          role: "assistant",
          isRecallPrompt: true,
          text: status.start_information === "recall" 
            ? "You have an unfinished conversation. Would you like to continue it?"
            : "Would you like to start a new conversation or check if there's a previous one?",
        },
      ]);
    } catch (err) {
      console.error("❌ Failed to check chat status:", err);
      // Fallback: show choice screen anyway
      setRecallPending(true);
      setIsChatReady(false);
      setChatHistory([
        {
          role: "assistant",
          isRecallPrompt: true,
          text: "You have an unfinished conversation. Would you like to continue it?",
        },
      ]);
    }
  };

  // for block

  // const handleSend = async () => {
  //   if (!message.trim()) return;

  //   const userMessage = { role: "user", text: message };
  //   const loadingReply = {
  //     role: "assistant",
  //     isLoading: true,
  //   };

  //   setChatHistory((prev) => [...prev, userMessage, loadingReply]);
  //   setMessage("");
  //   setLoading(true);

  //   try {
  //     const reply = await sendChatMessage(message, conversationIdRef.current);
  //     const answer = reply.model_answer || reply;
  //     const newConvId = reply.conversation_id;

  //     if (newConvId && !conversationIdRef.current) {
  //       conversationIdRef.current = newConvId;
  //       setConversationId(newConvId);
  //     }

  //     setChatHistory((prev) => {
  //       const updated = [...prev];
  //       updated.pop(); // remove loading
  //       updated.push({ role: "assistant", text: String(answer).trim() });
  //       return updated;
  //     });
  //   } catch (err) {
  //     console.error("Chat failed", err);
  //     alert("Failed to send message.");
  //   } finally {
  //     setLoading(false);
  //   }
  // };



  const handleSend = async () => {
    if (!message.trim()) return;

    const userMessage = { role: "user", text: message };
    const streamingMessage = {
      role: "assistant",
      text: "", // Start as empty, then dynamically concatenate
      isStreaming: true,
    };

    setChatHistory((prev) => [...prev, userMessage, streamingMessage]);
    setMessage("");
    setLoading(true);

    try {
      const reader = await streamChatMessage(message, conversationIdRef.current);
      const decoder = new TextDecoder("utf-8");

      let accumulatedText = "";

      // for block

      // while (true) {
      //   const { done, value } = await reader.read();
      //   if (done) break;
      //   const chunk = decoder.decode(value, { stream: true });
      //   accumulatedText += chunk;

      //   setChatHistory((prev) => {
      //     const updated = [...prev];
      //     const last = updated[updated.length - 1];
      //     if (last?.isStreaming) {
      //       last.text = accumulatedText;
      //     }
      //     return [...updated];
      //   });
      // }

      let convIdCaptured = false;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value, { stream: true });

        // Try to parse as JSON (if it's in JSON format)
        if (chunk.startsWith('{') && chunk.includes("conversation_id")) {
          try {
            const jsonObj = JSON.parse(chunk);
            if (jsonObj.conversation_id && !convIdCaptured) {
              conversationIdRef.current = jsonObj.conversation_id;
              setConversationId(jsonObj.conversation_id);
              convIdCaptured = true;
              continue;
            }
          } catch (e) {
            // Ignore non-JSON data
          }
        }

        // Otherwise, render it as a normal answer content character by character
        for (let i = 0; i < chunk.length; i++) {
          accumulatedText += chunk[i];

          setChatHistory((prev) => {
            const updated = [...prev];
            const last = updated[updated.length - 1];
            if (last?.isStreaming) {
              last.text = accumulatedText;
            }
            return [...updated];
          });

          await new Promise((resolve) => setTimeout(resolve, 5));
        }
      }



      // Stream ends, mark end status
      setChatHistory((prev) => {
        const updated = [...prev];
        const last = updated[updated.length - 1];
        if (last?.isStreaming) {
          delete last.isStreaming;
        }
        return [...updated];
      });

      // Get conversationId (the ID returned at the end of the stream)
      const newConvIdMatch = accumulatedText.match(/"conversation_id":"(.*?)"/);
      if (newConvIdMatch) {
        const newConvId = newConvIdMatch[1];
        if (newConvId !== conversationIdRef.current) {
          console.log("Updating conversationId to", newConvId);
        }
        conversationIdRef.current = newConvId;
        setConversationId(newConvId);
      }

    } catch (err) {
      console.error("Stream chat failed", err);
      alert("Failed to send message.");
    } finally {
      setLoading(false);
    }
  };


  if (userType === null) {
    return (
      <div className="flex h-screen bg-white">
        <Sidebar role="loading" />
        <div className="flex flex-col flex-1">
          <Topbar />
          <main className="p-6">Loading user...</main>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen">
      <Sidebar role={userType} />
      <div className="flex flex-col flex-1">
        <Topbar />
        <main className="flex-1 bg-gray-100 p-6 overflow-hidden flex flex-col">
          <div className="bg-white flex flex-col rounded shadow flex-1 overflow-hidden">
            <div className="flex-1 overflow-y-auto p-4" ref={chatContainerRef}>
              {chatHistory.map((item, idx) => {
                const isAssistant = item.role === "assistant";
                const { text, followUpQuestions } = isAssistant && !item.isRecallPrompt && !item.isStreaming
                  ? extractFollowUpQuestions(String(item.text))
                  : { text: item.text, followUpQuestions: [] };

                return (
                  <div
                    key={idx}
                    className={`mb-2 ${
                      item.role === "user" ? "text-right" : "text-left"
                    }`}
                  >
                    <div
                      className={`inline-block px-3 py-2 rounded-lg whitespace-pre-wrap text-left max-w-[85%] ${
                        item.role === "user"
                          ? "bg-blue-100 text-blue-800"
                          : "bg-gray-100 text-gray-700"
                      } animate-fade`}
                    >
                      {item.isRecallPrompt ? (
                        <div>
                          <p>{item.text}</p>
                          <div className="mt-2 flex gap-2">
                            <button
                              onClick={handleRecall}
                              className="bg-[#161B26] text-white px-3 py-1 rounded text-sm cursor-pointer"
                            >
                              Yes, continue
                            </button>
                            <button
                              onClick={() => startNewConversation()}
                              className="text-[#161B26] border border-[#161B26] px-3 py-1 rounded text-sm cursor-pointer"
                            >
                              No, start new
                            </button>
                          </div>
                        </div>
                      ) : item.role === "assistant" ? (
                        <>
                          <MarkdownRenderer content={String(text)} />
                          {item.isStreaming && <span className="animate-dots ml-1" />}
                          
                          {/* Disclaimer */}
                          {!item.isStreaming && idx > 0 && (
                            <div className="mt-1 pt-1 border-t border-gray-300 text-xs text-gray-500 italic">
                              ⚠️ This advice is generated based on uploaded data. Please verify the information.
                            </div>
                          )}
                        </>
                      ) : (
                        item.text
                      )}
                  </div>

                  {/* Follow-up question buttons */}
                  {isAssistant && followUpQuestions.length > 0 && !item.isStreaming && (
                      <div className="mt-1 ml-3 flex flex-wrap gap-2">
                        {followUpQuestions.map((question, qIdx) => (
                          <button
                            key={qIdx}
                            onClick={() => {
                              setMessage(question);
                              setTimeout(() => handleSend(), 100);
                            }}
                            className="text-sm px-3 py-1.5 bg-white border border-gray-300 rounded-full text-gray-700 hover:bg-gray-50 hover:border-blue-400 hover:text-blue-600 transition-colors duration-200 shadow-sm"
                            disabled={loading}
                          >
                            💭 {question}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="p-4 border-t border-gray-200 bg-white flex items-center gap-2">
              <input
                type="text"
                placeholder="Ask a question..."
                className={`flex-1 px-4 py-2 border rounded shadow-sm ${
                  !isChatReady || loading
                    ? "bg-gray-100 border-gray-300 cursor-not-allowed text-gray-500"
                    : "border-gray-400"
                }`}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") handleSend();
                }}
                disabled={loading || !isChatReady}
              />

              <button
                onClick={handleResetToChoice}
                className="px-4 py-2 rounded border border-gray-400 text-gray-700 hover:bg-gray-100 transition-colors duration-200"
                disabled={loading}
                title="Return to conversation choice"
              >
                🔄 New Chat
              </button>

              <button
                onClick={handleSend}
                className={`px-4 py-2 rounded text-white ${
                  loading || !isChatReady
                    ? "bg-gray-400 cursor-not-allowed"
                    : "bg-black hover:bg-gray-800 cursor-pointer"
                }`}
                disabled={loading || !isChatReady}
              >
                {loading ? "Sending..." : "Send"}
              </button>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
};

export default ChatPage;

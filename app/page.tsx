"use client";

import { useState, useEffect } from "react";

type SheetRow = {
  Date: string;
  "Session ID": string;
  "User Message": string;
  "AI Response": string;
};

type Message = {
  id: string;
  role: "human" | "ai";
  content: string;
  createdAt: string;
};

type Session = {
  sessionId: string;
  date: string;
  messages: Message[];
};

export default function AdminChatDashboard() {
  const [sessions, setSessions] = useState<Session[]>([]);
  const [filteredSessions, setFilteredSessions] = useState<Session[]>([]);
  const [activeSession, setActiveSession] = useState<Session | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  
  // 📱 حالة للتحكم في العرض على الموبايل (عرض القائمة أو عرض الشات)
  const [mobileView, setMobileView] = useState<"list" | "chat">("list");

  const fetchChatLogs = async () => {
    setIsLoading(true);
    try {
      const response = await fetch("https://n8n.reverso-ds.com/webhook/get-clinic-chats");
      if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
      
      const rawData: SheetRow[] = await response.json();
      const sessionMap = new Map<string, Session>();

      rawData.forEach((row, index) => {
        const sessionId = row["Session ID"];
        if(!sessionId) return;

        const dateObj = new Date(row["Date"]);
        const timeString = isNaN(dateObj.getTime()) ? "" : dateObj.toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit" });
        const dateString = isNaN(dateObj.getTime()) ? "" : dateObj.toLocaleDateString("ar-EG", { month: "short", day: "numeric" });

        if (!sessionMap.has(sessionId)) {
          sessionMap.set(sessionId, {
            sessionId: sessionId,
            date: dateString,
            messages: [],
          });
        }

        const currentSession = sessionMap.get(sessionId)!;

        if (row["User Message"]) {
          currentSession.messages.push({
            id: `human-${index}`,
            role: "human",
            content: row["User Message"],
            createdAt: timeString,
          });
        }

        if (row["AI Response"]) {
          currentSession.messages.push({
            id: `ai-${index}`,
            role: "ai",
            content: row["AI Response"],
            createdAt: timeString,
          });
        }
      });

      const parsedSessions = Array.from(sessionMap.values()).reverse();
      setSessions(parsedSessions);
      setFilteredSessions(parsedSessions);
      if (parsedSessions.length > 0 && !activeSession) {
        setActiveSession(parsedSessions[0]);
      }
    } catch (error) {
      console.error("Error fetching chats:", error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchChatLogs();
  }, []);

  useEffect(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) {
      setFilteredSessions(sessions);
      return;
    }

    const filtered = sessions.filter((session) => {
      const matchId = session.sessionId.toLowerCase().includes(query);
      const matchContent = session.messages.some((msg) => 
        msg.content.toLowerCase().includes(query)
      );
      return matchId || matchContent;
    });

    setFilteredSessions(filtered);
  }, [searchQuery, sessions]);

  return (
    <div className="flex h-screen bg-[#F4F5F6] text-[#2D3142] font-sans antialiased select-none" dir="rtl">
      
      {/* ─── القائمة الجانبية (Sidebar VIP) ─── */}
      <div className={`w-full md:w-1/3 max-w-md bg-white border-l border-slate-100 flex flex-col z-20 shadow-[2px_0_15px_rgba(0,0,0,0.015)] ${
        mobileView === "chat" ? "hidden md:flex" : "flex"
      }`}>
        
        {/* هيدر القائمة والبحث */}
        <div className="p-6 pb-5 border-b border-slate-50 bg-white">
          <div className="flex items-center justify-between mb-1">
            <h1 className="text-base font-bold tracking-tight text-slate-900">سجل استشارات العيادات</h1>
            <span className="text-[9px] tracking-widest font-black bg-[#1E2022] text-white px-2 py-0.5 rounded-xs">VIP</span>
          </div>
          <p className="text-[11px] text-slate-400 font-medium">المنصة الذكية للبروفيسور عبد الرحمن عبد العال</p>
          
          <div className="mt-4 relative">
            <input 
              type="text"
              placeholder="ابحث برقم الجلسة أو محتوى الرسالة..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full text-xs px-3 py-2.5 bg-[#F8FAFC] border border-slate-200/70 rounded-xl text-slate-700 placeholder-slate-400 focus:outline-none focus:border-slate-400 focus:bg-white transition-all duration-200 shadow-inner"
            />
          </div>
        </div>

        {/* جلسات الحوار */}
        <div className="flex-1 overflow-y-auto divide-y divide-slate-50 custom-scrollbar">
          {isLoading ? (
            <div className="p-10 text-center text-xs text-slate-400 tracking-wide animate-pulse font-medium">جاري مزامنة السجلات الفاخرة...</div>
          ) : filteredSessions.length === 0 ? (
            <div className="p-10 text-center text-xs text-slate-400 font-medium">لا توجد نتائج مطابقة لبحثك.</div>
          ) : (
            filteredSessions.map((session) => {
              const isActive = activeSession?.sessionId === session.sessionId;
              return (
                <button
                  key={session.sessionId}
                  onClick={() => {
                    setActiveSession(session);
                    setMobileView("chat"); // 📱 افتح الشات فوراً عند الضغط على الموبايل
                  }}
                  className={`w-full text-right p-5 transition-all duration-200 flex flex-col gap-2 relative ${
                    isActive ? "bg-[#F8FAFC]" : "hover:bg-slate-50/50"
                  }`}
                >
                  {isActive && <div className="absolute right-0 top-0 bottom-0 w-[3px] bg-[#1E2022]" />}
                  <div className="flex justify-between items-center w-full">
                    <span className={`font-bold text-xs tracking-tight ${isActive ? "text-slate-900" : "text-slate-600"}`}>
                      جلسة رقم: ..{session.sessionId.slice(-6)}
                    </span>
                    <span className="text-[10px] text-slate-400 bg-slate-100/70 px-2 py-0.5 rounded-md font-semibold">{session.date}</span>
                  </div>
                  <p className="text-xs text-slate-400 truncate w-full leading-relaxed font-normal pl-2">
                    {session.messages[0]?.content || "محادثة فارغة"}
                  </p>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* ─── مساحة عرض المحادثة (Premium Chat View) ─── */}
      <div className={`flex-1 flex flex-col bg-[#F8F9FA] relative overflow-hidden ${
        mobileView === "list" ? "hidden md:flex" : "flex"
      }`}>
        {activeSession ? (
          <>
            {/* شريط العنوان العُلوي الفاخر */}
            <div className="bg-white/80 backdrop-blur-md border-b border-slate-100 p-4 md:p-5 px-6 flex justify-between items-center z-10 shadow-[0_1px_10px_rgba(0,0,0,0.01)]">
              <div className="flex items-center gap-3">
                {/* 📱 زر العودة للمحادثات - يظهر على الموبايل فقط */}
                <button
                  onClick={() => setMobileView("list")}
                  className="md:hidden flex items-center justify-center bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold px-3 py-2 rounded-xl transition-all"
                >
                  ◀ عودة
                </button>
                <div>
                  <h2 className="text-xs md:text-sm font-bold text-slate-900 tracking-tight">تفاصيل الاستشارة</h2>
                  <p className="text-[9px] md:text-[10px] text-slate-400 mt-0.5 font-mono select-all">ID: ..{activeSession.sessionId.slice(-8)}</p>
                </div>
              </div>
              <div className="flex items-center gap-2 md:gap-3">
                <button 
                  onClick={fetchChatLogs}
                  className="text-[10px] md:text-[11px] font-semibold text-slate-600 bg-white hover:bg-slate-50/80 px-2.5 py-2 md:px-3.5 rounded-xl border border-slate-200/80 shadow-xs transition-all"
                >
                  تحديث 🔄
                </button>
                <div className="text-[10px] md:text-[11px] font-black bg-[#1E2022] text-white px-2.5 py-2 md:px-3.5 rounded-xl shadow-xs">
                  {activeSession.messages.length} رسائل
                </div>
              </div>
            </div>

            {/* نافذة الرسائل */}
            <div className="flex-1 overflow-y-auto p-4 md:p-8 space-y-6 bg-[#F5F6F8] custom-scrollbar select-text">
              {activeSession.messages.map((msg) => {
                const isHuman = msg.role === "human";
                return (
                  <div
                    key={msg.id}
                    className={`flex w-full gap-2.5 md:gap-3.5 ${isHuman ? "justify-end" : "justify-start"}`}
                  >
                    
                    {!isHuman && (
                      <div className="w-6 h-6 md:w-7 md:h-7 rounded-full bg-[#1E2022] flex items-center justify-center text-[9px] font-black text-white shrink-0 shadow-sm mt-5">
                        AI
                      </div>
                    )}

                    <div className={`flex flex-col max-w-[80%] md:max-w-[60%] ${isHuman ? "items-end" : "items-start"}`}>
                      <span className="text-[9px] text-slate-400 mb-1.5 px-1 font-semibold tracking-tight">
                        {isHuman ? "العميل" : "المساعد الذكي"} • {msg.createdAt}
                      </span>
                      
                      <div
                        className={`px-4 py-3 md:px-5 md:py-3.5 rounded-2xl leading-6 text-xs md:text-[13.5px] shadow-[0_4px_12px_rgba(0,0,0,0.015)] whitespace-pre-wrap ${
                          isHuman
                            ? "bg-white border border-slate-200/60 text-slate-800 rounded-tl-none font-normal"
                            : "bg-[#1E2022] text-[#F8FAFC] rounded-tr-none font-light tracking-wide"
                        }`}
                      >
                        {msg.content}
                      </div>
                    </div>

                    {isHuman && (
                      <div className="w-6 h-6 md:w-7 md:h-7 rounded-full bg-white border border-slate-200 flex items-center justify-center text-[9px] md:text-[10px] font-bold text-slate-500 shrink-0 shadow-xs mt-5">
                        C
                      </div>
                    )}

                  </div>
                );
              })}
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center text-slate-400 flex-col gap-3 bg-[#F5F6F8]">
            <p className="text-xs tracking-wide font-semibold text-slate-400">يرجى تحديد إحدى جلسات المراجعة لعرض السجل بالكامل</p>
          </div>
        )}
      </div>
      
      <style jsx global>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 4px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: #D1D5DB;
          border-radius: 99px;
        }
      `}</style>

    </div>
  );
}
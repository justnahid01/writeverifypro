// src/pages/StudentExam.jsx
import { useState, useRef, useEffect } from 'react';
import ReactQuill, { Quill } from 'react-quill-new';
import 'react-quill-new/dist/quill.snow.css';

// 1. Register Custom Size Formatting (16px is removed from the whitelist because it is the baseline default)
const Size = Quill.import('attributors/style/size');
Size.whitelist = ['12px', '14px', '18px', '20px'];
Quill.register(Size, true);

// 2. Generate the toolbar and wake up the History Engine
const modules = {
  toolbar: [
    [{ 'size': ['12px', '14px', false, '18px', '20px'] }], 
    ['bold', 'italic', 'underline'],
    [{ 'align': [] }],
    [{ 'list': 'ordered'}, { 'list': 'bullet' }]
  ],
  history: {
    delay: 1000,      // Wait 1 second before saving a history step
    maxStack: 100,    // Remember the last 100 changes
    userOnly: true    // Only undo things the user typed (not code-injected text)
  }
};

export default function StudentExam() {
  const [content, setContent] = useState('');
  const [stats, setStats] = useState({ words: 0, chars: 0, line: 1, column: 1 });
  const quillRef = useRef(null);

   const handleUndo = () => {
    if (quillRef.current) {
      quillRef.current.getEditor().history.undo();
    }
  };

  const handleRedo = () => {
    if (quillRef.current) {
      quillRef.current.getEditor().history.redo();
    }
  };

  // --- The MongoDB Sync Engine ---
  const [isSaving, setIsSaving] = useState(false);

  const handleSaveToDatabase = async () => {
    setIsSaving(true);
    try {
      // 1. Grab the raw forensic cache from Zustand
      const forensicData = getForensicPayload();
      
      // 2. Grab the final essay HTML directly from Quill
      const finalEssayHTML = quillRef.current.getEditor().root.innerHTML;

      // 3. Package it together
      const examPayload = {
        studentId: "STUDENT_123", // Later, we will get this from your login system
        examId: "EXAM_TECH_001",
        content: finalEssayHTML,
        analytics: {
           words: stats.words,
           chars: stats.chars,
           pasteEvents: forensicData.pasteEvents,
           deleteCount: forensicData.deleteCount,
           keystrokeLog: forensicData.keystrokes
        },
        submittedAt: new Date().toISOString()
      };

      // 4. Send it to your Next.js / MongoDB Backend
      const response = await fetch('http://localhost:5000/api/exams/submit', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
  },
  body: JSON.stringify(examPayload) // examPayload is the object you created
});

      if (response.ok) {
        alert("Exam successfully verified and saved to MongoDB!");
      } else {
        alert("Failed to sync with database. Data is still cached locally.");
      }

    } catch (error) {
      console.error("Network error:", error);
      alert("Network error. Your exam is cached safely on this device.");
    } finally {
      setIsSaving(false);
    }
  };

  // --- The Stats Engine ---
  useEffect(() => {
    if (quillRef.current) {
      const editor = quillRef.current.getEditor();
      
      const updateStats = () => {
        const text = editor.getText();
        const cleanText = text.trim();
        const words = cleanText === '' ? 0 : cleanText.split(/\s+/).length;
        const chars = text.length > 0 ? text.length - 1 : 0; 
        
        const selection = editor.getSelection();
        const currentLine = selection ? editor.getLine(selection.index)[1] + 1 : 1;

        setStats({ words, chars, line: currentLine, column: 1 });
      };

      editor.on('text-change', updateStats);
      updateStats(); 
      
      return () => editor.off('text-change', updateStats);
    }
  }, []);

  // --- The Teleport Hack ---
  useEffect(() => {
    const timer = setTimeout(() => {
      const toolbar = document.querySelector('.ql-toolbar.ql-snow');
      const host = document.getElementById('quill-toolbar-host');

      if (toolbar && host && toolbar.parentElement !== host) {
        toolbar.style.border = 'none'; 
        toolbar.style.padding = '0';
        host.appendChild(toolbar);
      }
    }, 100);

    return () => clearTimeout(timer);
  }, []);

  return (
    <div data-theme="light" className="h-screen flex flex-col bg-[#F8FAFC] font-sans text-gray-800">
      
      {/* Top Header */}
      <div className="h-14 border-b border-[#E2E8F0] flex justify-between items-center px-6 shrink-0 bg-white">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-blue-600 rounded flex items-center justify-center text-white font-bold shadow-sm">W</div>
          <div>
            <h1 className="font-bold text-[15px] leading-tight text-gray-900">WriteVerify Pro</h1>
            <p className="text-[11px] text-gray-500">Academic Writing Verification System</p>
          </div>
        </div>
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-2 bg-green-50 text-green-700 px-3 py-1.5 rounded-full text-xs font-semibold border border-green-100">
            <span className="w-2 h-2 rounded-full bg-green-500"></span> Tracking Active
          </div>
          <div className="flex items-center gap-2 text-sm">
             <div className="w-7 h-7 bg-gray-100 border border-gray-200 rounded-full flex items-center justify-center text-gray-600">👤</div>
             <span className="font-medium text-gray-700">Student Mode</span>
             <span className="text-gray-400 text-xs ml-1">▼</span>
          </div>
        </div>
      </div>

      {/* The Sticky Header */}
      <div className="border-b border-[#E2E8F0] bg-white px-4 py-2 flex items-center gap-4 text-[13px] shrink-0 z-50 w-full shadow-sm overflow-visible h-12">
        
        <div className="flex items-center gap-1 text-gray-700 pr-4 border-r border-gray-200 shrink-0">
          <button className="hover:bg-gray-100 px-2 py-1 rounded flex items-center gap-1.5 whitespace-nowrap">📄 New Document</button>
          
          {/* UPDATED SAVE BUTTON */}
          <button 
            onClick={handleSaveToDatabase} 
            disabled={isSaving}
            className="hover:bg-gray-100 px-2 py-1 rounded flex items-center gap-1.5 whitespace-nowrap active:bg-gray-200 disabled:opacity-50"
          >
            💾 {isSaving ? 'Saving...' : 'Save'}
          </button>
          
          <button className="hover:bg-gray-100 px-2 py-1 rounded flex items-center gap-1.5 whitespace-nowrap">📑 Save As</button>
          <button className="hover:bg-gray-100 px-2 py-1 rounded flex items-center gap-1.5 whitespace-nowrap">📂 Load</button>
        </div>

        <div className="flex items-center gap-1 text-gray-600 pr-4 border-r border-gray-200 shrink-0">
          <button onClick={handleUndo} className="hover:bg-gray-100 px-2 py-1 rounded flex items-center gap-1 whitespace-nowrap active:bg-gray-200">
            ↩ Undo
          </button>
          <button onClick={handleRedo} className="hover:bg-gray-100 px-2 py-1 rounded flex items-center gap-1 whitespace-nowrap active:bg-gray-200">
            ↪ Redo
          </button>
        </div>

        <div id="quill-toolbar-host" className="flex items-center shrink-0"></div>

      </div>

      {/* Main Workspace */}
      <div className="flex-1 flex overflow-hidden">
        
        <div id="PageScrollViewer" className="flex-1 overflow-y-auto flex justify-center py-8">
          <div className="flex flex-col max-w-[850px] w-full shrink-0">
            
            <div className="w-full h-8 mb-2 flex items-end px-[60px] text-[10px] text-gray-400 select-none opacity-70">
              <div className="flex justify-between w-full border-b-2 border-gray-300 pb-1 relative">
                <span>1</span><span>·</span><span>·</span><span>·</span><span>2</span><span>·</span><span>·</span><span>·</span><span>3</span><span>·</span><span>·</span><span>·</span><span>4</span><span>·</span><span>·</span><span>·</span><span>5</span><span>·</span><span>·</span><span>·</span><span>6</span><span>·</span><span>·</span><span>·</span><span>7</span>
              </div>
            </div>

            <div className="bg-white rounded shadow-sm border border-gray-200 w-full flex flex-col relative shrink-0">
              
              <ReactQuill
                  ref={quillRef}
                  theme="snow"
                  value={content}
                  onChange={setContent}
                  modules={modules}
                />

              <div className="h-10 border-t border-gray-100 bg-[#FAFAFA] rounded-b flex justify-between items-center px-6 text-[11px] text-gray-500">
                <div className="flex gap-4 font-medium">
                  <span>Words: {stats.words}</span>
                  <span>Characters: {stats.chars}</span>
                  <span>Line: {stats.line}</span>
                  <span>Column: {stats.column}</span>
                </div>
                <div>100% ▼</div>
              </div>
            </div>

          </div>
        </div>

        {/* Analytics Sidebar */}
        <div className="w-[340px] bg-white border-l border-[#E2E8F0] overflow-y-auto p-5 shrink-0 shadow-[-4px_0_15px_rgba(0,0,0,0.02)]">
          <div className="flex flex-col gap-5">
               
            <div className="border border-gray-200 rounded-lg p-5">
              <div className="flex justify-between items-center mb-5">
                <h3 className="font-bold text-sm text-gray-800">Your Writing Progress</h3>
                <span className="text-gray-400">ⓘ</span>
              </div>
              <div className="grid grid-cols-3 gap-2 text-center divide-x divide-gray-100">
                <div><div className="text-blue-500 mb-1 text-lg">🕒</div><div className="text-xl font-medium text-gray-800">00:00</div><div className="text-[10px] text-gray-500 mt-1">Time Elapsed</div></div>
                <div><div className="text-green-500 mb-1 text-lg">📈</div><div className="text-xl font-medium text-gray-800">{stats.words}</div><div className="text-[10px] text-gray-500 mt-1">Words</div></div>
                <div><div className="text-purple-500 mb-1 text-lg">📝</div><div className="text-xl font-medium text-gray-800">{stats.chars}</div><div className="text-[10px] text-gray-500 mt-1">Characters</div></div>
              </div>
            </div>

            <div className="border border-gray-200 rounded-lg p-5 text-[13px]">
              <div className="flex justify-between items-center mb-4">
                <h3 className="font-bold text-sm text-gray-800">Typing Statistics</h3>
                <span className="text-gray-400">ⓘ</span>
              </div>
              <div className="flex justify-between items-center py-1.5"><span className="text-gray-600">Average Typing Speed</span><span className="font-medium text-green-600">0 WPM</span></div>
              <div className="flex justify-between items-center py-1.5 border-t border-gray-50"><span className="text-gray-600">Keystrokes</span><span className="font-medium">0</span></div>
              <div className="flex justify-between items-center py-1.5 border-t border-gray-50"><span className="text-gray-600">Backspaces</span><span className="font-medium text-gray-800">0 (0%)</span></div>
              <div className="flex justify-between items-center py-1.5 border-t border-gray-50"><span className="text-gray-600">Pause Time (Total)</span><span className="font-medium">0m 0s</span></div>
            </div>

            <div className="border border-gray-200 rounded-lg p-5 text-[13px]">
              <div className="flex justify-between items-center mb-4">
                <h3 className="font-bold text-sm text-gray-800">Tracking Status</h3>
                <span className="text-gray-400">ⓘ</span>
              </div>
              <div className="flex justify-between items-center py-1.5"><span className="flex items-center gap-2"><span className="text-green-500 font-bold">✓</span> Keystroke Tracking</span><span className="font-medium text-green-600">Active</span></div>
              <div className="flex justify-between items-center py-1.5"><span className="flex items-center gap-2"><span className="text-green-500 font-bold">✓</span> Timing Tracking</span><span className="font-medium text-green-600">Active</span></div>
              <div className="flex justify-between items-center py-1.5"><span className="flex items-center gap-2"><span className="text-green-500 font-bold">✓</span> Paste Detection</span><span className="font-medium text-green-600">Active</span></div>
              <div className="flex justify-between items-center py-1.5"><span className="flex items-center gap-2"><span className="text-green-500 font-bold">✓</span> Session Recording</span><span className="font-medium text-green-600">Active</span></div>
            </div>

            <div className="bg-[#F4F8FB] border border-[#E1EEF8] rounded-lg p-4">
              <h3 className="font-bold text-[13px] text-blue-800 flex items-center gap-2 mb-2">🛡️ Privacy & Security</h3>
              <p className="text-xs text-blue-900/80 leading-relaxed">
                Your writing is recorded securely and used only for academic verification.
              </p>
            </div>

          </div>
        </div>
      </div>

      <div className="h-12 bg-white border-t border-[#E2E8F0] flex justify-between items-center px-6 text-xs text-gray-500 shrink-0">
        <div className="flex items-center gap-2">
          <span className="text-gray-400 text-lg">🛡️</span> Session ID: 7F3A-91B2-4D6E
        </div>
        <div className="flex items-center gap-2 text-green-600 font-medium">
          <span className="text-lg">🔒</span> All your keystrokes are securely recorded
        </div>
        <div className="flex items-center gap-4 text-gray-600">
          <span className="flex items-center gap-1.5"><span className="text-gray-400 text-lg">📅</span> Started at: 10:15 AM</span>
          <span className="border-l border-gray-300 pl-4">12 May 2024</span>
        </div>
      </div>

    </div>
  );
}
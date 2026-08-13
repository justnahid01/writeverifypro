import { useState, useRef, useEffect } from 'react';
import ReactQuill, { Quill } from 'react-quill-new';
import 'react-quill-new/dist/quill.snow.css';
import useForensicStore from '../store/forensicStore';

// 1. Register Custom Size Formatting
const Size = Quill.import('attributors/style/size');
Size.whitelist = ['12px', '14px', '18px', '20px'];
Quill.register(Size, true);

// 2. Toolbar and History configuration
const modules = {
  toolbar: [
    [{ 'size': ['12px', '14px', false, '18px', '20px'] }], 
    ['bold', 'italic', 'underline'],
    [{ 'align': [] }],
    [{ 'list': 'ordered'}, { 'list': 'bullet' }]
  ],
  history: {
    delay: 1000,
    maxStack: 100,
    userOnly: true
  }
};

export default function StudentExam() {
  const [content, setContent] = useState('');
  const [stats, setStats] = useState({ words: 0, chars: 0, line: 1, column: 1 });
  const [isSaving, setIsSaving] = useState(false);
  const quillRef = useRef(null);

  // --- Zustand Forensic Store Hooks ---
  const recordKeystroke = useForensicStore((state) => state.recordKeystroke);
  const getForensicPayload = useForensicStore((state) => state.getForensicPayload);
  const initSession = useForensicStore((state) => state.initSession);
  const sessionData = useForensicStore((state) => state.sessionData);

  // Initialize tracking session on mount
  useEffect(() => {
    initSession();
  }, [initSession]);

  // --- Attach Real Keystroke & Paste Event Listeners to Quill ---
  useEffect(() => {
    if (quillRef.current) {
      const editor = quillRef.current.getEditor();
      const root = editor.root; // The DOM element where typing happens

      const handleKeyDown = (e) => {
        recordKeystroke(e.key, 'type');
      };

      const handlePaste = () => {
        recordKeystroke('PASTE_EVENT', 'paste');
      };

      root.addEventListener('keydown', handleKeyDown);
      root.addEventListener('paste', handlePaste);

      return () => {
        root.removeEventListener('keydown', handleKeyDown);
        root.removeEventListener('paste', handlePaste);
      };
    }
  }, [recordKeystroke]);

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

  // --- Save directly to MongoDB (writeverify DB) ---
  const handleSaveToDatabase = async () => {
    setIsSaving(true);
    try {
      const forensicData = getForensicPayload();
      const finalEssayHTML = quillRef.current ? quillRef.current.getEditor().root.innerHTML : content;

      const examPayload = {
        studentId: "STU-220112", 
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

      const response = await fetch('http://localhost:5000/api/exams/submit', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(examPayload)
      });

      if (response.ok) {
        alert("Exam & keystrokes successfully saved to MongoDB!");
      } else {
        alert("Failed to sync with database. Data is still cached locally.");
      }

    } catch (error) {
      console.error("Network error:", error);
      alert("Network error. Your exam is cached safely in local storage.");
    } finally {
      setIsSaving(false);
    }
  };

  // --- Live Stats Engine ---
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

  // --- Toolbar DOM Teleport ---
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

  const keystrokesCount = sessionData?.keystrokes?.length || 0;
  const backspaceCount = sessionData?.deleteCount || 0;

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
            <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></span> Tracking Active
          </div>
          <div className="flex items-center gap-2 text-sm">
             <div className="w-7 h-7 bg-gray-100 border border-gray-200 rounded-full flex items-center justify-center text-gray-600">👤</div>
             <span className="font-medium text-gray-700">Student Mode</span>
          </div>
        </div>
      </div>

      {/* Action Header */}
      <div className="border-b border-[#E2E8F0] bg-white px-4 py-2 flex items-center gap-4 text-[13px] shrink-0 z-50 w-full shadow-sm overflow-visible h-12">
        
        <div className="flex items-center gap-1 text-gray-700 pr-4 border-r border-gray-200 shrink-0">
          <button className="hover:bg-gray-100 px-2 py-1 rounded flex items-center gap-1.5 whitespace-nowrap">📄 New Document</button>
          
          <button 
            onClick={handleSaveToDatabase} 
            disabled={isSaving}
            className="bg-blue-600 hover:bg-blue-700 text-white font-medium px-3 py-1 rounded flex items-center gap-1.5 whitespace-nowrap disabled:opacity-50 transition-all"
          >
            💾 {isSaving ? 'Saving...' : 'Save Exam'}
          </button>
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
            
            <div className="bg-white rounded shadow-sm border border-gray-200 w-full flex flex-col relative shrink-0">
              <ReactQuill
                ref={quillRef}
                theme="snow"
                value={content}
                onChange={setContent}
                modules={modules}
                placeholder="Type your exam content here... Keystrokes are being logged live."
              />

              <div className="h-10 border-t border-gray-100 bg-[#FAFAFA] rounded-b flex justify-between items-center px-6 text-[11px] text-gray-500">
                <div className="flex gap-4 font-medium">
                  <span>Words: {stats.words}</span>
                  <span>Characters: {stats.chars}</span>
                  <span>Line: {stats.line}</span>
                  <span>Column: {stats.column}</span>
                </div>
              </div>
            </div>

          </div>
        </div>

        {/* Live Analytics Sidebar */}
        <div className="w-[340px] bg-white border-l border-[#E2E8F0] overflow-y-auto p-5 shrink-0 shadow-[-4px_0_15px_rgba(0,0,0,0.02)]">
          <div className="flex flex-col gap-5">
               
            <div className="border border-gray-200 rounded-lg p-5">
              <h3 className="font-bold text-sm text-gray-800 mb-4">Your Writing Progress</h3>
              <div className="grid grid-cols-2 gap-2 text-center">
                <div className="bg-gray-50 p-2 rounded">
                  <div className="text-xl font-bold text-blue-600">{stats.words}</div>
                  <div className="text-[10px] text-gray-500">Words</div>
                </div>
                <div className="bg-gray-50 p-2 rounded">
                  <div className="text-xl font-bold text-purple-600">{stats.chars}</div>
                  <div className="text-[10px] text-gray-500">Characters</div>
                </div>
              </div>
            </div>

            <div className="border border-gray-200 rounded-lg p-5 text-[13px]">
              <h3 className="font-bold text-sm text-gray-800 mb-4">Live Forensic Telemetry</h3>
              
              <div className="flex justify-between items-center py-1.5">
                <span className="text-gray-600">Captured Keystrokes</span>
                <span className="font-bold text-blue-600">{keystrokesCount}</span>
              </div>
              
              <div className="flex justify-between items-center py-1.5 border-t border-gray-50">
                <span className="text-gray-600">Backspaces</span>
                <span className="font-bold text-amber-600">{backspaceCount}</span>
              </div>

              <div className="flex justify-between items-center py-1.5 border-t border-gray-50">
                <span className="text-gray-600">Paste Events</span>
                <span className="font-bold text-red-600">{sessionData?.pasteEvents || 0}</span>
              </div>
            </div>

            <div className="bg-[#F4F8FB] border border-[#E1EEF8] rounded-lg p-4">
              <h3 className="font-bold text-[13px] text-blue-800 flex items-center gap-2 mb-1">🛡️ Privacy & Verification</h3>
              <p className="text-xs text-blue-900/80 leading-relaxed">
                Keystrokes are recorded directly into the local MongoDB database for authenticity analysis.
              </p>
            </div>

          </div>
        </div>
      </div>

    </div>
  );
}
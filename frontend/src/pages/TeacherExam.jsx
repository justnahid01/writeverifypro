import { useState, useEffect } from 'react';

export default function TeacherExam() {
  const [exams, setExams] = useState([]);
  const [selectedExam, setSelectedExam] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchExams();
  }, []);

  const fetchExams = async () => {
    try {
      const res = await fetch('http://localhost:5000/api/exams');
      const data = await res.json();
      setExams(data);
      if (data.length > 0) setSelectedExam(data[0]);
    } catch (err) {
      console.error("Failed to fetch submissions:", err);
    } finally {
      setLoading(false);
    }
  };

  // --- Forensic Risk Engine ---
  const analyzeIntegrity = (exam) => {
    if (!exam || !exam.analytics) return { score: 100, status: 'UNKNOWN', color: 'gray', flags: [] };

    const { chars, pasteEvents, deleteCount, keystrokeLog } = exam.analytics;
    const keystrokesCount = keystrokeLog?.length || 0;
    const flags = [];

    let score = 100;

    // 1. Direct Paste Detection
    if (pasteEvents > 0) {
      score -= pasteEvents * 35;
      flags.push(`Detected ${pasteEvents} clipboard paste event(s)`);
    }

    // 2. Character to Keystroke Discrepancy
    if (chars > 100 && keystrokesCount < chars * 0.5) {
      score -= 40;
      flags.push(`Suspicious character jump (${chars} chars written with only ${keystrokesCount} keys)`);
    }

    // 3. Unnatural Backspace Ratio (Organic typing usually has >5% corrections)
    const backspaceRatio = keystrokesCount > 0 ? (deleteCount / keystrokesCount) : 0;
    if (keystrokesCount > 100 && backspaceRatio < 0.02) {
      score -= 20;
      flags.push(`Unusually low backspace rate (${(backspaceRatio * 100).toFixed(1)}%) - possible secondary screen copying`);
    }

    // Clamp score between 0 and 100
    const finalScore = Math.max(0, Math.min(100, score));

    let status = 'Low Risk (Authentic)';
    let color = 'green';

    if (finalScore < 50) {
      status = 'High Risk (Likely Copied/AI)';
      color = 'red';
    } else if (finalScore < 80) {
      status = 'Medium Risk (Review Required)';
      color = 'yellow';
    }

    return { score: finalScore, status, color, flags };
  };

  if (loading) {
    return <div className="p-8 text-center text-gray-600 font-medium">Loading Student Submissions...</div>;
  }

  const activeAnalysis = selectedExam ? analyzeIntegrity(selectedExam) : null;

  return (
    <div className="h-screen flex flex-col bg-[#F8FAFC] font-sans text-gray-800">
      
      {/* Top Header */}
      <div className="h-14 border-b border-[#E2E8F0] flex justify-between items-center px-6 shrink-0 bg-white">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-indigo-600 rounded flex items-center justify-center text-white font-bold shadow-sm">T</div>
          <div>
            <h1 className="font-bold text-[15px] leading-tight text-gray-900">WriteVerify Pro — Instructor Portal</h1>
            <p className="text-[11px] text-gray-500">Forensic Academic Integrity Audit</p>
          </div>
        </div>
        <button onClick={fetchExams} className="text-xs bg-gray-100 hover:bg-gray-200 px-3 py-1.5 rounded font-medium text-gray-700">
          🔄 Refresh Submissions
        </button>
      </div>

      <div className="flex-1 flex overflow-hidden">
        
        {/* Submissions List Sidebar */}
        <div className="w-[320px] bg-white border-r border-[#E2E8F0] overflow-y-auto shrink-0">
          <div className="p-4 border-b border-gray-100 font-bold text-xs text-gray-500 uppercase tracking-wider">
            Submitted Exams ({exams.length})
          </div>
          <div className="divide-y divide-gray-100">
            {exams.map((exam) => {
              const analysis = analyzeIntegrity(exam);
              const isSelected = selectedExam?._id === exam._id;

              return (
                <div
                  key={exam._id}
                  onClick={() => setSelectedExam(exam)}
                  className={`p-4 cursor-pointer transition-all hover:bg-gray-50 ${isSelected ? 'bg-blue-50/60 border-l-4 border-blue-600' : ''}`}
                >
                  <div className="flex justify-between items-start mb-1">
                    <span className="font-bold text-sm text-gray-900">{exam.studentId}</span>
                    <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                      analysis.color === 'red' ? 'bg-red-100 text-red-700' :
                      analysis.color === 'yellow' ? 'bg-yellow-100 text-yellow-800' : 'bg-green-100 text-green-700'
                    }`}>
                      {analysis.score}% Authentic
                    </span>
                  </div>
                  <div className="text-xs text-gray-500 flex justify-between">
                    <span>Words: {exam.analytics?.words || 0}</span>
                    <span>{new Date(exam.submittedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Detailed Verification Workspace */}
        {selectedExam ? (
          <div className="flex-1 flex overflow-hidden">
            
            {/* Essay Content Viewer */}
            <div className="flex-1 overflow-y-auto p-8 flex justify-center">
              <div className="max-w-[750px] w-full">
                <div className="bg-white p-8 rounded border border-gray-200 shadow-sm min-h-[500px]">
                  <div className="border-b pb-4 mb-6 flex justify-between items-center">
                    <div>
                      <h2 className="text-lg font-bold text-gray-800">Student Submission: {selectedExam.studentId}</h2>
                      <p className="text-xs text-gray-500">Exam ID: {selectedExam.examId}</p>
                    </div>
                    <span className="text-xs text-gray-400">
                      {new Date(selectedExam.submittedAt).toLocaleString()}
                    </span>
                  </div>

                  {/* Render Raw Submission */}
                  <div 
                    className="prose max-w-none text-gray-800 leading-relaxed"
                    dangerouslySetInnerHTML={{ __html: selectedExam.content }}
                  />
                </div>
              </div>
            </div>

            {/* Forensic Audit Panel */}
            <div className="w-[360px] bg-white border-l border-[#E2E8F0] p-6 overflow-y-auto shrink-0">
              <h3 className="font-bold text-sm text-gray-900 mb-4">Forensic Authenticity Report</h3>

              {/* Score Badge */}
              <div className={`p-4 rounded-lg border mb-6 text-center ${
                activeAnalysis.color === 'red' ? 'bg-red-50 border-red-200 text-red-800' :
                activeAnalysis.color === 'yellow' ? 'bg-yellow-50 border-yellow-200 text-yellow-800' : 'bg-green-50 border-green-200 text-green-800'
              }`}>
                <div className="text-3xl font-black mb-1">{activeAnalysis.score}%</div>
                <div className="text-xs font-bold uppercase tracking-wide">{activeAnalysis.status}</div>
              </div>

              {/* Risk Flags List */}
              {activeAnalysis.flags.length > 0 && (
                <div className="mb-6">
                  <h4 className="text-xs font-bold text-red-600 uppercase tracking-wider mb-2">🚩 Flagged Anomalies</h4>
                  <div className="space-y-2">
                    {activeAnalysis.flags.map((flag, idx) => (
                      <div key={idx} className="bg-red-50 border-l-2 border-red-500 p-2.5 rounded text-xs text-red-700 font-medium">
                        {flag}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Raw Metrics Breakdown */}
              <div className="border border-gray-200 rounded-lg p-4 text-xs space-y-3">
                <h4 className="font-bold text-gray-700 border-b pb-2">Telemetry Breakdown</h4>
                
                <div className="flex justify-between">
                  <span className="text-gray-500">Total Keystrokes:</span>
                  <span className="font-bold">{selectedExam.analytics?.keystrokeLog?.length || 0}</span>
                </div>

                <div className="flex justify-between">
                  <span className="text-gray-500">Total Characters:</span>
                  <span className="font-bold">{selectedExam.analytics?.chars || 0}</span>
                </div>

                <div className="flex justify-between">
                  <span className="text-gray-500">Paste Events Detected:</span>
                  <span className={`font-bold ${selectedExam.analytics?.pasteEvents > 0 ? 'text-red-600' : 'text-green-600'}`}>
                    {selectedExam.analytics?.pasteEvents || 0}
                  </span>
                </div>

                <div className="flex justify-between">
                  <span className="text-gray-500">Backspaces/Deletions:</span>
                  <span className="font-bold">{selectedExam.analytics?.deleteCount || 0}</span>
                </div>
              </div>

            </div>

          </div>
        ) : (
          <div className="flex-1 flex items-center justify-center text-gray-400 text-sm">
            Select a student submission from the left menu to view forensic report.
          </div>
        )}

      </div>

    </div>
  );
}
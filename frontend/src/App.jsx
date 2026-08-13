import { useState } from 'react';
import StudentExam from './pages/StudentExam';
import TeacherExam from './pages/TeacherExam';

export default function App() {
  const [view, setView] = useState('student'); // 'student' or 'teacher'

  return (
    <div>
      {/* Switcher Bar for Presentation Demo */}
      <div className="bg-slate-900 text-white text-xs px-4 py-1.5 flex justify-between items-center">
        <span className="font-mono text-slate-400">WriteVerify Pro Demo Control</span>
        <div className="flex gap-2">
          <button 
            onClick={() => setView('student')} 
            className={`px-2.5 py-0.5 rounded ${view === 'student' ? 'bg-blue-600 font-bold' : 'bg-slate-800 text-slate-300'}`}
          >
            Student View
          </button>
          <button 
            onClick={() => setView('teacher')} 
            className={`px-2.5 py-0.5 rounded ${view === 'teacher' ? 'bg-indigo-600 font-bold' : 'bg-slate-800 text-slate-300'}`}
          >
            Teacher View
          </button>
        </div>
      </div>

      {view === 'student' ? <StudentExam /> : <TeacherExam />}
    </div>
  );
}
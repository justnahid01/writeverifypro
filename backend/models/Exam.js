// backend/models/Exam.js
const mongoose = require('mongoose');

const examSchema = new mongoose.Schema({
  studentId: { 
    type: String, 
    required: true 
  },
  examId: { 
    type: String, 
    required: true 
  },
  content: { 
    type: String, 
    required: true // The raw HTML essay from the Quill editor
  }, 
  analytics: {
    words: { type: Number, default: 0 },
    chars: { type: Number, default: 0 },
    pasteEvents: { type: Number, default: 0 },
    deleteCount: { type: Number, default: 0 },
    
    // The Forensic Payload: An array holding every keystroke and its exact millisecond timestamp
    keystrokeLog: [{ 
      key: String, 
      timestamp: Number, 
      type: { type: String } 
    }]
  },
  submittedAt: { 
    type: Date, 
    default: Date.now 
  }
});

module.exports = mongoose.model('Exam', examSchema);
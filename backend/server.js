require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');

const Exam = require('./models/Exam'); 

const app = express();

// Allow all origins in local dev to prevent origin mismatch issues
app.use(cors()); 
app.use(express.json());

mongoose.connect(process.env.MONGODB_URI)
  .then(() => console.log("📦 Connected securely to MongoDB"))
  .catch(err => console.error("❌ MongoDB connection error:", err));

// POST: Submit Exam
app.post('/api/exams/submit', async (req, res) => {
  try {
    console.log("📥 Incoming submission from Student ID:", req.body.studentId);

    const newExam = new Exam({
      studentId: req.body.studentId,
      examId: req.body.examId,
      content: req.body.content,
      analytics: req.body.analytics
    });

    await newExam.save();
    console.log("✅ Exam successfully locked in database!");
    res.status(201).json({ message: "Exam verified and saved!" });

  } catch (error) {
    console.error("❌ Error saving exam:", error);
    res.status(500).json({ error: "Failed to save exam to database." });
  }
});

// GET: Fetch all student submissions for Teacher Dashboard
app.get('/api/exams', async (req, res) => {
  try {
    const exams = await Exam.find().sort({ submittedAt: -1 });
    console.log(`📤 [GET /api/exams] Found ${exams.length} document(s) in DB, sending to React...`);
    res.json(exams);
  } catch (error) {
    console.error("❌ Error fetching exams:", error);
    res.status(500).json({ error: "Failed to fetch exam submissions." });
  }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`🚀 WriteVerify API running on http://localhost:${PORT}`);
});
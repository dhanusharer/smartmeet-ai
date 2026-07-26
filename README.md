# SmartMeet AI v2 — Multi-Agent Meeting Intelligence & Execution Platform

> A multi-agent meeting intelligence and execution platform that captures authorised meetings, understands discussions and decisions, converts commitments into verified and trackable tasks, and automatically follows up until the work is completed.

---

## 🌟 Key Features

1. **3 Ingest Modes**:
   - **Chrome Extension Mode**: Captures Google Meet & Zoom tab audio streams directly from digital audio stream (works with headsets/earphones).
   - **Upload Mode**: Upload recorded meeting audio/video or paste transcript.
   - **Official Integration Mode**: Enterprise meeting-platform API integration.
2. **Multi-Agent AI Pipeline**:
   - `Speech Recognition Agent`: Speech-to-text & speaker diarization.
   - `Summary Agent`: Executive summary & decision extraction.
   - `Action-Item Agent`: Identifies explicit tasks & commitments.
   - `Owner Agent`: Matches tasks to responsible people.
   - `Deadline Agent`: Converts dates ("by Friday") to ISO target dates (`2026-07-29`).
   - `Priority Agent`: Assigns urgency scores (`High`, `Medium`, `Low`).
   - `Validation Agent`: Validates schemas & computes AI confidence ratings.
   - `Cross-Meeting Agent`: Reconciles tasks against meeting history, prevents duplicates, and updates statuses.
3. **Human-in-the-Loop Approval**:
   - Interface to review, edit owner/deadline, or reject AI-extracted tasks before committing to database.
4. **Execution Task Board & Cross-Meeting Intelligence**:
   - Real-time task board (`Pending`, `In Progress`, `Blocked`, `Completed`).
   - Automated pre-meeting status recaps and decision tracking.

---

## 🚀 Quickstart & How to Run

### 1. Backend Service (FastAPI)
```bash
cd backend
pip install -r requirements.txt
python main.py
```
- API Server: `http://127.0.0.1:8000`
- Interactive API Specs (Swagger): `http://127.0.0.1:8000/docs`

### 2. Frontend Application (React + Vite)
```bash
cd frontend
npm install
npm run dev
```
- Web Application: `http://localhost:3000`

### 3. Chrome Extension (Manifest V3)
1. Open Chrome and navigate to `chrome://extensions`.
2. Enable **Developer mode** (top right toggle).
3. Click **Load unpacked** and select the `extension/` directory.
4. Click the SmartMeet AI extension icon while on a Google Meet or Zoom tab to capture tab audio!

---

## 📚 Project Documentation
For the complete technical source of truth, see [`brain.md`](file:///c:/Users/DHANUSH%20A%20G/Documents/innovative/brain.md).

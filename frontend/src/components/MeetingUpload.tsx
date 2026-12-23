import React, { useState, useRef, useEffect, useMemo } from 'react';
import { runOrchestration, uploadMeeting, fetchLiveCaptions, getLiveMeetingWsUrl } from '../services/api';
import { MeetingResponse, LiveCoachMetrics } from '../types';

interface MeetingUploadProps {
  onPipelineComplete: (res: MeetingResponse) => void;
  onJumpToApproval: () => void;
  onOpenPreBrief?: () => void;
  onNotify: (type: 'success' | 'info' | 'warning' | 'error', title: string, detail?: string) => void;
}

export function parseLineSpeakerAndText(rawLine: string, fallbackSpeaker = 'Rahul') {
  let text = rawLine.trim();
  let speaker: string | null = null;

  let safetyCount = 0;
  while (safetyCount < 4) {
    safetyCount++;
    const colonIdx = text.indexOf(':');
    if (colonIdx > 0 && colonIdx <= 30) {
      const cand = text.substring(0, colonIdx).trim();
      const rest = text.substring(colonIdx + 1).trim();
      const innerColonIdx = rest.indexOf(':');
      const innerTalks = rest.match(/^([A-Za-z0-9_\s]{1,30})\s+(?:talks|says|speaking):\s*(.*)$/i);

      if (innerColonIdx > 0 && innerColonIdx <= 30) {
        text = rest;
        continue;
      } else if (innerTalks) {
        speaker = innerTalks[1].trim();
        text = innerTalks[2].trim();
        break;
      } else {
        speaker = cand;
        text = rest;
        break;
      }
    }

    const talksMatch = text.match(/^([A-Za-z0-9_\s]{1,30})\s+(?:talks|says|speaking):\s*(.*)$/i);
    if (talksMatch) {
      speaker = talksMatch[1].trim();
      text = talksMatch[2].trim();
      break;
    }

    const bracketMatch = text.match(/^\[([A-Za-z0-9_\s]{1,30})\]:\s*(.*)$/i);
    if (bracketMatch) {
      speaker = bracketMatch[1].trim();
      text = bracketMatch[2].trim();
      break;
    }
    break;
  }

  const introMatch = text.match(/\bmy name is ([A-Z][a-z]+)\b/i);
  if (introMatch && (!speaker || speaker.toLowerCase() === 'rahul' || speaker.toLowerCase() === 'participant')) {
    speaker = introMatch[1].charAt(0).toUpperCase() + introMatch[1].slice(1).toLowerCase();
  }

  if (!speaker) speaker = fallbackSpeaker || 'Rahul';
  return { speaker, text };
}

const DEMO_SCENARIOS = [
  {
    id: 'sprint12',
    badge: 'Engineering Sync',
    title: 'Sprint 12 Intelligence & Release Sync',
    desc: 'OCR scaling, diarization accuracy, prompt improvements & failover check',
    lines: [
      "Alex: Good morning everyone. Let's review our Sprint 12 progress before the enterprise demo.",
      "Rahul: The OCR pipeline for receipt processing improved from 88% to 96.5% accuracy.",
      "Priya: Dashboard redesign is complete and page load latency dropped by 34%.",
      "Kevin: The OCR worker queue has a CPU bottleneck under concurrent upload spikes.",
      "Alex: We decided to freeze new features until security audit and disaster recovery failover pass.",
      "Alex: Kevin, please improve the prompt templates and Redis retry logic by Friday.",
      "Alex: Priya, please verify page load times and disaster recovery failover by tomorrow.",
      "Rahul: I will prepare the executive demo comparison report by Thursday if embedding evaluation is positive.",
      "Priya: Can we confirm Redis cluster staging credentials with DevOps before Tuesday?",
    ],
  },
  {
    id: 'launch',
    badge: 'Product War Room',
    title: 'Q3 Self-Serve Launch & Pricing Readiness',
    desc: 'Onboarding funnel, billing webhook risks, docs & launch marketing',
    lines: [
      "Maya: Welcome team. Let's align on our Q3 self-serve launch checklist.",
      "Devon: Stripe billing integration and usage metering are complete in staging.",
      "Elena: One concern is webhook timeout latency during simultaneous enterprise signups.",
      "Maya: We decided to ship with a 14-day guided trial and prioritize onboarding conversion.",
      "Maya: Devon, please implement webhook idempotency keys and retry alerts by Wednesday.",
      "Elena: I will design the interactive onboarding checklist and empty-state flows by Thursday.",
      "Sam: I'll publish the API quickstart docs and migration guide by Friday.",
      "Devon: Should we enable real-time Slack signup alerts for the customer success channel?",
    ],
  },
  {
    id: 'postmortem',
    badge: 'Incident Review',
    title: 'SEV-2 Checkout Latency Postmortem',
    desc: 'Root cause analysis, connection pool exhaustion & automated failover',
    lines: [
      "Liam: Thanks everyone for joining the SEV-2 checkout latency postmortem.",
      "Nadia: Primary traffic failover completed cleanly within 4 minutes and error rates dropped to zero.",
      "Omar: The root cause was a database connection pool exhaustion bug causing checkout timeouts.",
      "Liam: We unanimously agreed to add automated circuit breakers and database failover drills every sprint.",
      "Liam: Omar, please configure PgBouncer connection pooling and alert thresholds by tomorrow.",
      "Nadia: I will build synthetic checkout latency probes across US and EU regions by Wednesday.",
      "Liam: Can we run a full game-day failover simulation next Tuesday?",
    ],
  },
];

export const MeetingUpload: React.FC<MeetingUploadProps> = ({
  onPipelineComplete,
  onJumpToApproval,
  onOpenPreBrief,
  onNotify,
}) => {
  const [mode, setMode] = useState<'tab' | 'mic' | 'upload' | 'demo'>('demo');
  const [isRecording, setIsRecording] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [humanNotes, setHumanNotes] = useState('');
  const [showNotesBox, setShowNotesBox] = useState(false);
  const [redactPii, setRedactPii] = useState(false);
  const [title, setTitle] = useState('');
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const [loading, setLoading] = useState(false);
  const [currentAgent, setCurrentAgent] = useState<string | null>(null);
  const [activeStepIndex, setActiveStepIndex] = useState<number>(0);
  const [lastResult, setLastResult] = useState<MeetingResponse | null>(null);

  // v4.0 Real-Time WebSocket Live Meeting Coach HUD state
  const [wsConnected, setWsConnected] = useState(false);
  const [coachAttendees, setCoachAttendees] = useState(4);
  const [coachRate, setCoachRate] = useState(85);
  const [coachCurrency, setCoachCurrency] = useState<'$' | '₹' | '€'>('$');
  const [coachMetrics, setCoachMetrics] = useState<LiveCoachMetrics | null>(null);
  const wsRef = useRef<WebSocket | null>(null);

  // Speaker Studio State
  const [currentSpeaker, setCurrentSpeaker] = useState('Alex');
  const [customSpeakers, setCustomSpeakers] = useState<string[]>([
    'Alex', 'Rahul', 'Priya', 'Kevin', 'BHUVAN', 'Tanushree',
  ]);
  const [newSpeakerInput, setNewSpeakerInput] = useState('');
  const [renameFrom, setRenameFrom] = useState('');
  const [renameTo, setRenameTo] = useState('');

  // Live Transcript Stream State
  const [spokenLines, setSpokenLines] = useState<string[]>([]);
  const [micLiveText, setMicLiveText] = useState('');

  const recognitionRef = useRef<any>(null);
  const liveBoxRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const currentSpeakerRef = useRef(currentSpeaker);
  const customSpeakersRef = useRef(customSpeakers);
  const isRecordingRef = useRef(isRecording);

  useEffect(() => { currentSpeakerRef.current = currentSpeaker; }, [currentSpeaker]);
  useEffect(() => { customSpeakersRef.current = customSpeakers; }, [customSpeakers]);
  useEffect(() => { isRecordingRef.current = isRecording; }, [isRecording]);

  useEffect(() => {
    if (liveBoxRef.current) {
      liveBoxRef.current.scrollTop = liveBoxRef.current.scrollHeight;
    }
  }, [spokenLines, micLiveText]);

  // Web Speech API Initialization
  useEffect(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) return;

    const recog = new SpeechRecognition();
    recog.continuous = true;
    recog.interimResults = true;
    recog.lang = 'en-US';

    recog.onresult = (event: any) => {
      let interim = '';
      for (let i = event.resultIndex; i < event.results.length; ++i) {
        const rawText = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          if (rawText.trim().length > 0) {
            const { speaker, text } = parseLineSpeakerAndText(rawText, currentSpeakerRef.current);
            if (speaker && !customSpeakersRef.current.includes(speaker)) {
              setCustomSpeakers((prev) => (prev.includes(speaker) ? prev : [...prev, speaker]));
            }
            setSpokenLines((prev) => [...prev, `${speaker}: ${text}`]);
            if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
              wsRef.current.send(JSON.stringify({ type: 'utterance', speaker, text }));
            }
          }
          setMicLiveText('');
        } else {
          interim += rawText;
        }
      }
      if (interim.trim()) setMicLiveText(interim.trim());
    };

    recog.onerror = (e: any) => {
      if (e.error !== 'no-speech' && e.error !== 'aborted') {
        console.warn('Speech Recognition notice:', e.error);
      }
    };

    recog.onend = () => {
      if (isRecordingRef.current) {
        try { recog.start(); } catch {}
      }
    };

    recognitionRef.current = recog;
    return () => {
      try { recog.stop(); } catch {}
    };
  }, []);

  // v4.0 Bidirectional WebSocket Live Meeting Coach & Instant Caption Stream
  const toggleLiveCoachWs = () => {
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
      setWsConnected(false);
      onNotify('info', 'Live Coach Disconnected', 'Final burn-rate & coaching metrics locked.');
      return;
    }
    try {
      const ws = new WebSocket(getLiveMeetingWsUrl());
      ws.onopen = () => {
        setWsConnected(true);
        ws.send(JSON.stringify({ type: 'config', attendees: coachAttendees, hourly_rate: coachRate, currency: coachCurrency }));
        onNotify('success', 'WebSocket Coach Active', 'Streaming live burn-rate cost, talk ratios & coaching nudges.');
      };
      ws.onmessage = (evt) => {
        try {
          const data: LiveCoachMetrics = JSON.parse(evt.data);
          setCoachMetrics(data);
          if (data.new_captions && data.new_captions.length > 0) {
            const parsedLines: string[] = [];
            data.new_captions.forEach((rawLine) => {
              const { speaker, text } = parseLineSpeakerAndText(rawLine, currentSpeakerRef.current);
              if (text.trim()) parsedLines.push(`${speaker}: ${text}`);
            });
            if (parsedLines.length > 0) {
              setSpokenLines((prev) => [...prev, ...parsedLines]);
            }
          }
        } catch {}
      };
      ws.onclose = () => {
        setWsConnected(false);
        wsRef.current = null;
      };
      wsRef.current = ws;
    } catch {
      onNotify('error', 'WebSocket Unavailable', 'Ensure FastAPI server is running on port 8000.');
    }
  };

  useEffect(() => {
    return () => {
      if (wsRef.current) wsRef.current.close();
    };
  }, []);

  // Fallback HTTP poll for captions only when WebSocket coach is not connected
  useEffect(() => {
    if (wsConnected || (!isRecording && mode !== 'tab')) return;
    const intervalId = setInterval(async () => {
      try {
        const data = await fetchLiveCaptions();
        if (data.new_lines && data.new_lines.length > 0) {
          const newLinesToAdd: string[] = [];
          const foundSpeakers = new Set<string>();
          data.new_lines.forEach((rawLine: string) => {
            const { speaker, text } = parseLineSpeakerAndText(rawLine, currentSpeakerRef.current);
            if (text.trim()) {
              newLinesToAdd.push(`${speaker}: ${text}`);
              if (speaker) foundSpeakers.add(speaker);
            }
          });
          if (newLinesToAdd.length > 0) {
            setSpokenLines((prev) => [...prev, ...newLinesToAdd]);
          }
          if (foundSpeakers.size > 0) {
            setCustomSpeakers((prev) => Array.from(new Set([...prev, ...Array.from(foundSpeakers)])));
          }
        }
      } catch {
        // Silent background polling
      }
    }, 1500);
    return () => clearInterval(intervalId);
  }, [isRecording, mode, wsConnected]);

  // Real-time live transcript signal estimation (no fake static counts!)
  const liveSignals = useMemo(() => {
    const activeText = mode === 'upload' ? transcript : spokenLines.join('\n');
    const lines = activeText.split('\n').map((l) => l.trim()).filter(Boolean);
    const speakers = new Set<string>();
    let decisions = 0;
    let actions = 0;
    let risks = 0;
    let questions = 0;

    lines.forEach((line) => {
      const { speaker, text } = parseLineSpeakerAndText(line, 'Participant');
      if (speaker) speakers.add(speaker);
      const low = text.toLowerCase();
      if (text.includes('?')) questions++;
      if (/\b(decided|agreed|freeze|prioritiz|prioritis|adopt)\b/.test(low)) decisions++;
      if (/\b(bottleneck|blocker|blocking|risk|concern|delay|timeout|bug|failover|outage)\b/.test(low)) risks++;
      if (/\b(will |i'll |please |finish|improve|prepare|verify|configure|deploy|build|implement|publish)\b/.test(low)) actions++;
    });

    return { lineCount: lines.length, speakerCount: speakers.size, decisions, actions, risks, questions };
  }, [mode, transcript, spokenLines]);

  const handleStartCapture = async () => {
    if (isRecording) {
      try { recognitionRef.current?.stop(); } catch {}
      if (mediaStreamRef.current) {
        mediaStreamRef.current.getTracks().forEach((track) => track.stop());
        mediaStreamRef.current = null;
      }
      setIsRecording(false);
      onNotify('info', 'Capture Stopped', `Recorded ${spokenLines.length} transcript line(s). Ready to analyze.`);
      return;
    }

    if (mode === 'tab') {
      try {
        const stream = await navigator.mediaDevices.getDisplayMedia({
          video: true,
          audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } as any,
        });
        mediaStreamRef.current = stream;
        const audioTrack = stream.getAudioTracks()[0];
        if (!audioTrack) {
          onNotify('warning', 'No Tab Audio Track', 'Check "Also share tab audio" when choosing your Google Meet tab.');
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        stream.getVideoTracks().forEach((track) => track.stop());
        audioTrack.onended = () => {
          try { recognitionRef.current?.stop(); } catch {}
          setIsRecording(false);
        };
        try { recognitionRef.current?.start(); } catch {}
        setIsRecording(true);
        onNotify('success', 'Live Tab Capture Active', 'Listening to Google Meet audio + Extension caption stream.');
      } catch (err: any) {
        if (err.name !== 'NotAllowedError') {
          onNotify('error', 'Tab Capture Error', err.message);
        }
      }
    } else if (mode === 'mic') {
      if (recognitionRef.current) {
        try { recognitionRef.current.start(); } catch {}
        setIsRecording(true);
        onNotify('success', 'Microphone Capture Active', `Speaking as ${currentSpeaker}. Switch speaker pills anytime.`);
      } else {
        onNotify('warning', 'Speech API Unavailable', 'Use Chrome/Edge for live microphone capture or paste a transcript.');
      }
    }
  };

  const handleAddSpeaker = () => {
    const trimmed = newSpeakerInput.trim();
    if (!trimmed) return;
    if (!customSpeakers.includes(trimmed)) {
      setCustomSpeakers((prev) => [...prev, trimmed]);
    }
    setCurrentSpeaker(trimmed);
    setNewSpeakerInput('');
    onNotify('info', `Active Speaker: ${trimmed}`);
  };

  const handleRenameSpeaker = () => {
    if (!renameFrom || !renameTo.trim()) return;
    const target = renameTo.trim();
    setSpokenLines((prev) =>
      prev.map((line) => {
        const { speaker, text } = parseLineSpeakerAndText(line, currentSpeaker);
        return speaker === renameFrom ? `${target}: ${text}` : line;
      })
    );
    setCustomSpeakers((prev) => Array.from(new Set(prev.map((s) => (s === renameFrom ? target : s)))));
    if (currentSpeaker === renameFrom) setCurrentSpeaker(target);
    onNotify('success', 'Speaker Renamed', `Replaced '${renameFrom}' with '${target}' across transcript.`);
    setRenameFrom('');
    setRenameTo('');
  };

  const handleFileSelected = async (file: File) => {
    setUploadedFile(file);
    if (!title) {
      setTitle(file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' '));
    }
    try {
      const text = await file.text();
      if (text.trim().length > 0) {
        setTranscript(text);
        onNotify('success', `Loaded ${file.name}`, `${text.split('\n').filter(Boolean).length} lines ready for 10-stage AI analysis.`);
      }
    } catch {
      onNotify('info', `Attached ${file.name}`, 'Will send directly to backend file processor.');
    }
  };

  const runDemoScenario = async (scenario: typeof DEMO_SCENARIOS[0]) => {
    setMode('demo');
    setTitle(scenario.title);
    setSpokenLines(scenario.lines);
    const spks = Array.from(new Set(scenario.lines.map((l) => parseLineSpeakerAndText(l).speaker)));
    setCustomSpeakers((prev) => Array.from(new Set([...spks, ...prev])));
    setLastResult(null);
    await executePipeline(scenario.lines.join('\n'), scenario.title, 'demo');
  };

  const handleProcessMeeting = async (e: React.FormEvent) => {
    e.preventDefault();
    if (mode === 'upload' && uploadedFile && !transcript.trim()) {
      await executePipeline('', title || uploadedFile.name, 'upload', uploadedFile);
      return;
    }

    const finalTranscript =
      mode === 'upload'
        ? transcript
        : spokenLines
            .map((l) => {
              const { speaker, text } = parseLineSpeakerAndText(l, currentSpeaker);
              return `${speaker}: ${text}`;
            })
            .join('\n');

    if (!finalTranscript || finalTranscript.trim().length < 5) {
      onNotify('warning', 'Empty Transcript', 'Record speech, upload a .txt/.vtt/.srt file, or run a 1-click demo scenario first.');
      return;
    }

    await executePipeline(finalTranscript, title || 'Live Meeting Sync', mode, uploadedFile || undefined);
  };

  const executePipeline = async (
    finalTranscript: string,
    meetingTitle: string,
    runMode: string,
    file?: File
  ) => {
    setLoading(true);
    setLastResult(null);

    const stages = [
      'Stage 1/7: Speech diarization, VTT/SRT parsing & speaker talk-time analytics...',
      'Stage 2/7: 8-class Intent Classifier separating actions, decisions, risks & noise...',
      'Stage 3/7: Extracting Verb+Object action items, conditional triggers & subtasks...',
      'Stage 4/7: Resolving owners, ISO deadlines, effort hours & priority levels...',
      'Stage 5/7: Calibrating confidence scores & merging near-duplicates...',
      'Stage 6/7: Cross-meeting semantic memory matching & historical reconciliation...',
      'Stage 7/7: Computing explainable Meeting Health Score, Sentiment & Follow-up Agenda...',
    ];

    // Animate pipeline smoothly while invoking backend in parallel
    const apiPromise =
      runMode === 'upload' && file
        ? uploadMeeting(meetingTitle, finalTranscript || undefined, file, humanNotes || undefined, redactPii)
        : runOrchestration(meetingTitle, finalTranscript, runMode, {
            human_notes: humanNotes || undefined,
            redact_pii: redactPii,
            hourly_rate: coachRate,
            attendee_count: coachAttendees,
            currency: coachCurrency,
          });

    for (let i = 0; i < stages.length; i++) {
      setActiveStepIndex(i + 1);
      setCurrentAgent(stages[i]);
      await new Promise((r) => setTimeout(r, 220));
    }

    try {
      const res = await apiPromise;
      setLastResult(res);
      onNotify(
        'success',
        'Meeting Intelligence Ready',
        `Extracted ${res.pipeline_result.tasks.length} tasks, ${res.pipeline_result.decisions.length} decisions & Health Score ${res.pipeline_result.health_score ?? 85}%.`
      );
      onPipelineComplete(res);
    } catch (err: any) {
      onNotify('error', 'Pipeline Error', err?.message || 'Could not reach SmartMeet backend on port 8000.');
    } finally {
      setLoading(false);
      setCurrentAgent(null);
    }
  };

  const stepsList = [
    { icon: mode === 'upload' ? '📄' : mode === 'demo' ? '⚡' : '🎤', label: 'Capture', desc: mode === 'upload' ? 'File / Paste' : 'Audio / Stream' },
    { icon: '🗣️', label: 'Diarize', desc: 'Speaker Stats' },
    { icon: '🧠', label: 'Classify', desc: '8 Intents' },
    { icon: '📋', label: 'Enrich', desc: 'Owner & Date' },
    { icon: '🛡️', label: 'Verify', desc: 'Confidence' },
    { icon: '🌐', label: 'Remember', desc: 'Org Memory' },
    { icon: '📊', label: 'Score', desc: 'Health & Tone' },
  ];

  const pr = lastResult?.pipeline_result;

  return (
    <div className="fade-up" style={{ width: '100%', maxWidth: '1320px', margin: '0 auto' }}>
      {/* Hero Header */}
      <div style={{ textAlign: 'center', marginTop: '14px', marginBottom: '24px' }}>
        <div style={{ display: 'flex', justifyContent: 'center', gap: '10px', flexWrap: 'wrap', marginBottom: '12px' }}>
          <div className="announcement-pill">
            <span className="tag">v4.0 Engine</span> 14-Agent OS • WebSocket Coach • Graph-RAG • PII Shield
          </div>
          {onOpenPreBrief && (
            <button onClick={onOpenPreBrief} className="btn-outline-linen" style={{ borderRadius: '100px', borderColor: '#2563eb', color: '#2563eb' }}>
              📋 Prepare Pre-Meeting Brief →
            </button>
          )}
        </div>
        <h1 className="display-headline" style={{ fontSize: '46px', marginBottom: '10px' }}>
          Your AI Chief of Staff for Every Meeting
        </h1>
        <p className="body-subtext" style={{ maxWidth: '780px', margin: '0 auto', fontSize: '16px' }}>
          Prep with grounded dossiers, track real-time burn-rate & coaching via WebSockets, blend your private Granola-style shorthand notes, and visualize your Knowledge Graph.
        </p>
      </div>

      {/* 7-Stage Visual Pipeline Bar */}
      <div className="paper-card" style={{ padding: '20px 24px', marginBottom: '20px' }}>
        <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--color-stone)', textTransform: 'uppercase', letterSpacing: '0.8px', marginBottom: '14px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span>⚙️ 10-STAGE MULTI-AGENT INTELLIGENCE ENGINE</span>
          {loading && (
            <span style={{ background: '#2563eb', color: '#fff', fontSize: '11px', padding: '3px 10px', borderRadius: '100px', fontWeight: 700, animation: 'pulse 1.2s infinite' }}>
              {currentAgent}
            </span>
          )}
          {!loading && pr && (
            <span style={{ background: 'rgba(16,185,129,0.15)', color: '#059669', fontSize: '11px', padding: '3px 10px', borderRadius: '100px', fontWeight: 700 }}>
              ✓ Pipeline Complete • Health {pr.health_score ?? 85}% • Tone: {pr.sentiment_label ?? 'Constructive'}
            </span>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px', flexWrap: 'wrap' }}>
          {stepsList.map((step, idx, arr) => {
            const stepNum = idx + 1;
            const isNodeDone = activeStepIndex > stepNum || Boolean(lastResult);
            const isNodeActive = (loading && activeStepIndex === stepNum) || (isRecording && idx === 0);

            return (
              <React.Fragment key={step.label}>
                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    flex: 1,
                    minWidth: '88px',
                    padding: '6px 4px',
                    borderRadius: '10px',
                    background: isNodeActive
                      ? 'rgba(37, 99, 235, 0.1)'
                      : isNodeDone
                      ? 'rgba(16, 185, 129, 0.09)'
                      : 'transparent',
                    transition: 'all 0.25s ease',
                  }}
                >
                  <div
                    style={{
                      width: '42px',
                      height: '42px',
                      borderRadius: '11px',
                      background: isNodeDone ? '#10b981' : isNodeActive ? '#2563eb' : 'var(--color-surface-subtle)',
                      color: isNodeDone || isNodeActive ? '#ffffff' : 'var(--color-stone)',
                      border: `2px solid ${isNodeDone ? '#059669' : isNodeActive ? '#1d4ed8' : 'var(--color-soft-linen)'}`,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '18px',
                      position: 'relative',
                      boxShadow: isNodeActive ? '0 0 18px rgba(37, 99, 235, 0.5)' : 'none',
                    }}
                  >
                    <span>{step.icon}</span>
                    <span
                      style={{
                        position: 'absolute',
                        bottom: '-4px',
                        right: '-4px',
                        width: '16px',
                        height: '16px',
                        borderRadius: '50%',
                        background: isNodeDone ? '#059669' : isNodeActive ? '#2563eb' : 'var(--color-soft-linen)',
                        color: isNodeDone || isNodeActive ? '#fff' : 'var(--color-stone)',
                        fontSize: '9px',
                        fontWeight: 800,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      {isNodeDone ? '✓' : isNodeActive ? '●' : stepNum}
                    </span>
                  </div>
                  <span style={{ fontSize: '12px', fontWeight: 700, color: isNodeDone ? '#059669' : isNodeActive ? '#2563eb' : 'var(--color-ink-black)', marginTop: '5px' }}>
                    {step.label}
                  </span>
                  <span style={{ fontSize: '10px', color: 'var(--color-stone)' }}>{step.desc}</span>
                </div>
                {idx < arr.length - 1 && (
                  <span style={{ color: isNodeDone ? '#10b981' : 'var(--color-border-strong)', fontWeight: 700, fontSize: '12px' }}>➔</span>
                )}
              </React.Fragment>
            );
          })}
        </div>
      </div>

      {/* Main Capture Card */}
      <div className="paper-card" style={{ padding: '24px 28px', marginBottom: '20px' }}>
        {/* Workflow Mode Bar */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px', marginBottom: '18px', paddingBottom: '16px', borderBottom: '1px solid var(--color-soft-linen)' }}>
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
            {[
              { id: 'demo', icon: '⚡', title: '1-Click Scenarios' },
              { id: 'upload', icon: '📄', title: 'Upload / Paste Transcript' },
              { id: 'mic', icon: '🎤', title: 'Live Microphone' },
              { id: 'tab', icon: '🖥️', title: 'Google Meet Live' },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setMode(item.id as any)}
                style={{
                  padding: '8px 16px',
                  borderRadius: '100px',
                  fontSize: '13px',
                  fontWeight: 700,
                  border: mode === item.id ? '2px solid #2563eb' : '1px solid var(--color-soft-linen)',
                  background: mode === item.id ? '#2563eb' : 'var(--color-surface-subtle)',
                  color: mode === item.id ? '#ffffff' : 'var(--color-ink-black)',
                }}
              >
                {item.icon} {item.title}
              </button>
            ))}
          </div>

          {/* Real-Time Signal Counters */}
          <div style={{ display: 'flex', gap: '12px', alignItems: 'center', fontSize: '12px', fontWeight: 700, background: 'var(--color-surface-subtle)', padding: '6px 14px', borderRadius: '100px', border: '1px solid var(--color-soft-linen)' }}>
            <span style={{ color: 'var(--color-stone)' }}>{liveSignals.lineCount} lines</span>
            <span style={{ color: '#2563eb' }}>{liveSignals.decisions} decisions</span>
            <span style={{ color: '#059669' }}>{liveSignals.actions} actions</span>
            <span style={{ color: '#dc2626' }}>{liveSignals.risks} risks</span>
            <span style={{ color: '#7c3aed' }}>{liveSignals.questions} questions</span>
          </div>
        </div>

        {/* 1-CLICK DEMO SCENARIOS */}
        {mode === 'demo' && (
          <div style={{ marginBottom: '18px' }}>
            <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--color-stone)', marginBottom: '10px' }}>
              Choose a realistic meeting scenario to run through all 10 agents and commit into live Organizational Memory:
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '14px' }}>
              {DEMO_SCENARIOS.map((sc) => (
                <div
                  key={sc.id}
                  onClick={() => !loading && runDemoScenario(sc)}
                  className="task-card-hover"
                  style={{
                    background: 'var(--color-surface-subtle)',
                    border: title === sc.title ? '2px solid #2563eb' : '1px solid var(--color-soft-linen)',
                    borderRadius: '12px',
                    padding: '16px',
                    cursor: loading ? 'wait' : 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    gap: '10px',
                  }}
                >
                  <div>
                    <span style={{ fontSize: '11px', fontWeight: 800, color: '#2563eb', background: 'rgba(37,99,235,0.12)', padding: '2px 8px', borderRadius: '100px' }}>
                      {sc.badge}
                    </span>
                    <div style={{ fontSize: '15px', fontWeight: 800, color: 'var(--color-ink-black)', marginTop: '8px' }}>
                      {sc.title}
                    </div>
                    <div style={{ fontSize: '12px', color: 'var(--color-stone)', marginTop: '4px', lineHeight: 1.45 }}>
                      {sc.desc}
                    </div>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '12px', fontWeight: 700, color: '#2563eb' }}>
                    <span>{sc.lines.length} utterances</span>
                    <span>▶ Run Now →</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Meeting Title Input + v4.0 Granola Notes & Privacy Controls */}
        <div style={{ display: 'flex', gap: '10px', marginBottom: '14px', flexWrap: 'wrap', alignItems: 'center' }}>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Meeting Title (e.g. Sprint 13 Architecture & Release Sync)"
            style={{
              flex: 1,
              minWidth: '260px',
              padding: '12px 16px',
              borderRadius: '10px',
              border: '1px solid var(--color-border-strong)',
              background: 'var(--color-paper-white)',
              fontSize: '15px',
              color: 'var(--color-ink-black)',
              fontWeight: 600,
            }}
          />
          <button
            type="button"
            onClick={() => setShowNotesBox((s) => !s)}
            className="btn-outline-linen"
            style={{ padding: '11px 14px', borderColor: showNotesBox || humanNotes ? '#7c3aed' : undefined, color: showNotesBox || humanNotes ? '#7c3aed' : undefined }}
          >
            📝 Shorthand Notes {humanNotes ? '●' : ''}
          </button>
          <label
            style={{
              display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '10px 13px', borderRadius: '8px',
              border: `1px solid ${redactPii ? '#f59e0b' : 'var(--color-soft-linen)'}`,
              background: redactPii ? 'rgba(245,158,11,0.12)' : 'var(--color-surface-subtle)',
              fontSize: '12.5px', fontWeight: 700, cursor: 'pointer', color: redactPii ? '#d97706' : 'var(--color-ink-black)',
            }}
          >
            <input type="checkbox" checked={redactPii} onChange={(e) => setRedactPii(e.target.checked)} />
            🛡️ PII Shield
          </label>
          <button
            type="button"
            onClick={toggleLiveCoachWs}
            style={{
              padding: '11px 14px', borderRadius: '8px', fontSize: '12.5px', fontWeight: 800,
              background: wsConnected ? '#dc2626' : '#0f172a', color: '#ffffff',
              border: wsConnected ? '1px solid #f87171' : '1px solid #38bdf8',
            }}
          >
            {wsConnected ? '⏹ Stop WS Coach' : '📡 Live Coach HUD'}
          </button>
        </div>

        {/* v4.0 REAL-TIME WEBSOCKET MEETING COACH & BURN-RATE HUD */}
        {(wsConnected || coachMetrics) && (
          <div style={{ background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)', color: '#ffffff', borderRadius: '12px', padding: '14px 18px', marginBottom: '16px', border: '1px solid #38bdf8' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '10px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                <span style={{ fontSize: '11px', fontWeight: 800, color: wsConnected ? '#34d399' : '#94a3b8', textTransform: 'uppercase' }}>
                  {wsConnected ? '● WS LIVE COACH CONNECTED' : '○ COACH LOCKED'}
                </span>
                <span style={{ fontSize: '16px', fontWeight: 900, color: '#38bdf8' }}>
                  ⏱ {Math.floor((coachMetrics?.elapsed_seconds || 0) / 60)}:{String((coachMetrics?.elapsed_seconds || 0) % 60).padStart(2, '0')}
                </span>
                <span style={{ fontSize: '16px', fontWeight: 900, color: '#fbbf24' }}>
                  💰 {coachMetrics?.currency || coachCurrency}{(coachMetrics?.estimated_cost ?? 0).toFixed(2)} burn
                </span>
              </div>

              <div style={{ display: 'flex', gap: '8px', alignItems: 'center', fontSize: '12px' }}>
                <label>Attendees:</label>
                <input
                  type="number" min={1} max={50} value={coachAttendees}
                  onChange={(e) => {
                    const v = Math.max(1, Number(e.target.value) || 1);
                    setCoachAttendees(v);
                    wsRef.current?.send(JSON.stringify({ type: 'config', attendees: v, hourly_rate: coachRate, currency: coachCurrency }));
                  }}
                  style={{ width: '50px', padding: '3px 6px', borderRadius: '5px', border: '1px solid #334155', background: '#0b1120', color: '#fff', fontSize: '12px' }}
                />
                <label>Rate:</label>
                <select
                  value={coachCurrency}
                  onChange={(e) => {
                    const c = e.target.value as '$' | '₹' | '€';
                    setCoachCurrency(c);
                    wsRef.current?.send(JSON.stringify({ type: 'config', attendees: coachAttendees, hourly_rate: coachRate, currency: c }));
                  }}
                  style={{ padding: '3px 6px', borderRadius: '5px', border: '1px solid #334155', background: '#0b1120', color: '#fff', fontSize: '12px' }}
                >
                  <option value="$">$</option>
                  <option value="₹">₹</option>
                  <option value="€">€</option>
                </select>
                <input
                  type="number" min={10} max={20000} value={coachRate}
                  onChange={(e) => {
                    const r = Math.max(10, Number(e.target.value) || 85);
                    setCoachRate(r);
                    wsRef.current?.send(JSON.stringify({ type: 'config', attendees: coachAttendees, hourly_rate: r, currency: coachCurrency }));
                  }}
                  style={{ width: '64px', padding: '3px 6px', borderRadius: '5px', border: '1px solid #334155', background: '#0b1120', color: '#fff', fontSize: '12px' }}
                />
              </div>
            </div>

            <div style={{ fontSize: '12.5px', color: '#e2e8f0', background: 'rgba(255,255,255,0.08)', padding: '8px 12px', borderRadius: '8px' }}>
              <strong>🤖 Live AI Coach:</strong> {coachMetrics?.coaching?.tip || 'Monitoring live speech balance and decision density...'}
            </div>
          </div>
        )}

        {/* v4.0 GRANOLA-STYLE PRIVATE HUMAN SHORTHAND NOTES */}
        {showNotesBox && (
          <div style={{ background: 'rgba(124, 58, 237, 0.06)', border: '1px solid rgba(124, 58, 237, 0.35)', borderRadius: '10px', padding: '12px 14px', marginBottom: '14px' }}>
            <div style={{ fontSize: '12px', fontWeight: 800, color: '#7c3aed', marginBottom: '6px' }}>
              📝 Private Steering Notes (Granola-Style Hybrid Synthesis)
            </div>
            <textarea
              rows={2}
              value={humanNotes}
              onChange={(e) => setHumanNotes(e.target.value)}
              placeholder="- Push back on new UI scope until failover passes&#10;- Make sure Kevin owns Redis retry alerts by Friday"
              style={{ width: '100%', padding: '9px 11px', borderRadius: '8px', border: '1px solid var(--color-border-strong)', background: 'var(--color-paper-white)', color: 'var(--color-ink-black)', fontSize: '13px' }}
            />
          </div>
        )}

        {/* UPLOAD / PASTE MODE WITH DRAG & DROP */}
        {mode === 'upload' && (
          <div style={{ marginBottom: '18px' }}>
            <div
              onDragOver={(e) => { e.preventDefault(); setIsDragOver(true); }}
              onDragLeave={() => setIsDragOver(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragOver(false);
                const f = e.dataTransfer.files?.[0];
                if (f) handleFileSelected(f);
              }}
              onClick={() => fileInputRef.current?.click()}
              style={{
                border: `2px dashed ${isDragOver ? '#2563eb' : 'var(--color-border-strong)'}`,
                background: isDragOver ? 'rgba(37,99,235,0.06)' : 'var(--color-surface-subtle)',
                borderRadius: '12px',
                padding: '18px',
                textAlign: 'center',
                cursor: 'pointer',
                marginBottom: '12px',
                transition: 'all 0.15s ease',
              }}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".txt,.md,.vtt,.srt,.csv"
                style={{ display: 'none' }}
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) handleFileSelected(f);
                }}
              />
              <div style={{ fontSize: '14px', fontWeight: 700, color: 'var(--color-ink-black)' }}>
                {uploadedFile ? `📎 Loaded: ${uploadedFile.name}` : '📂 Drop a Zoom / Teams / Meet transcript file (.vtt, .srt, .txt, .md) or click to browse'}
              </div>
              <div style={{ fontSize: '12px', color: 'var(--color-stone)', marginTop: '4px' }}>
                SmartMeet automatically strips VTT/SRT timestamps, parses speakers, and extracts commitments.
              </div>
            </div>

            <textarea
              rows={7}
              value={transcript}
              onChange={(e) => setTranscript(e.target.value)}
              placeholder={
                "Alex: Good morning team. Let's review Sprint 13.\nPriya: Payment webhook refactor is complete.\nKevin: Redis memory spikes are blocking the staging load test.\nAlex: We decided to freeze new UI changes until failover passes.\nAlex: Rahul, please prepare the benchmark report by Friday."
              }
              style={{
                width: '100%',
                padding: '14px',
                borderRadius: '10px',
                border: '1px solid var(--color-border-strong)',
                background: 'var(--color-paper-white)',
                fontSize: '13.5px',
                fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
                color: 'var(--color-ink-black)',
                lineHeight: 1.55,
              }}
            />
          </div>
        )}

        {/* LIVE MIC / GOOGLE MEET TAB CAPTURE + INTERACTIVE SPEAKER STUDIO */}
        {(mode === 'tab' || mode === 'mic' || (mode === 'demo' && spokenLines.length > 0)) && (
          <div style={{ marginBottom: '18px' }}>
            {/* Speaker Studio Controls */}
            {(mode === 'tab' || mode === 'mic') && (
              <div style={{ background: 'var(--color-surface-subtle)', border: '1px solid var(--color-soft-linen)', borderRadius: '10px', padding: '12px 14px', marginBottom: '12px', display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                  <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--color-stone)' }}>Active Speaker:</span>
                  {customSpeakers.map((spk) => (
                    <button
                      key={spk}
                      type="button"
                      onClick={() => setCurrentSpeaker(spk)}
                      style={{
                        padding: '4px 11px',
                        borderRadius: '100px',
                        fontSize: '12px',
                        fontWeight: 700,
                        background: currentSpeaker === spk ? '#2563eb' : 'var(--color-paper-white)',
                        color: currentSpeaker === spk ? '#fff' : 'var(--color-ink-black)',
                        border: '1px solid var(--color-soft-linen)',
                      }}
                    >
                      {spk}
                    </button>
                  ))}
                  <div style={{ display: 'flex', gap: '4px', alignItems: 'center' }}>
                    <input
                      type="text"
                      value={newSpeakerInput}
                      onChange={(e) => setNewSpeakerInput(e.target.value)}
                      onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleAddSpeaker(); } }}
                      placeholder="+ Add name"
                      style={{ width: '98px', padding: '4px 8px', borderRadius: '6px', border: '1px solid var(--color-border-strong)', fontSize: '12px', background: 'var(--color-paper-white)', color: 'var(--color-ink-black)' }}
                    />
                    <button type="button" onClick={handleAddSpeaker} className="btn-outline-linen" style={{ padding: '4px 9px', fontSize: '12px' }}>
                      Add
                    </button>
                  </div>
                </div>

                {/* Bulk Rename Speaker */}
                {spokenLines.length > 0 && (
                  <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                    <select
                      value={renameFrom}
                      onChange={(e) => setRenameFrom(e.target.value)}
                      style={{ padding: '4px 8px', borderRadius: '6px', fontSize: '12px', border: '1px solid var(--color-border-strong)', background: 'var(--color-paper-white)', color: 'var(--color-ink-black)' }}
                    >
                      <option value="">Rename speaker...</option>
                      {customSpeakers.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                    <input
                      type="text"
                      value={renameTo}
                      onChange={(e) => setRenameTo(e.target.value)}
                      placeholder="New name"
                      style={{ width: '96px', padding: '4px 8px', borderRadius: '6px', fontSize: '12px', border: '1px solid var(--color-border-strong)', background: 'var(--color-paper-white)', color: 'var(--color-ink-black)' }}
                    />
                    <button type="button" onClick={handleRenameSpeaker} className="btn-outline-linen" style={{ padding: '4px 9px', fontSize: '12px' }}>
                      Apply
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Live Transcript Feed */}
            <div
              ref={liveBoxRef}
              style={{
                background: 'var(--color-surface-subtle)',
                border: `1px solid ${isRecording ? '#2563eb' : 'var(--color-soft-linen)'}`,
                borderRadius: '12px',
                padding: '16px',
                minHeight: '130px',
                maxHeight: '290px',
                overflowY: 'auto',
                fontSize: '13.5px',
              }}
            >
              {spokenLines.length === 0 && !micLiveText && (
                <div style={{ padding: '20px 10px', textAlign: 'center', color: 'var(--color-stone)' }}>
                  <div style={{ fontSize: '28px', marginBottom: '6px' }}>{mode === 'tab' ? '🖥️' : '🎙️'}</div>
                  <div style={{ fontSize: '15px', fontWeight: 700, color: 'var(--color-ink-black)' }}>
                    {isRecording ? 'Listening live for speech & Google Meet captions...' : 'Ready to Capture Live Meeting'}
                  </div>
                  <div style={{ fontSize: '12px', marginTop: '4px' }}>
                    {mode === 'tab'
                      ? 'Start live tab capture or turn on captions in Google Meet with the SmartMeet Chrome Extension.'
                      : 'Click Start Microphone Recording below — switch speaker pills in real time as people speak.'}
                  </div>
                </div>
              )}

              {spokenLines.map((line, idx) => {
                const { speaker, text } = parseLineSpeakerAndText(line, currentSpeaker);
                return (
                  <div
                    key={idx}
                    style={{
                      marginBottom: '8px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '10px',
                      background: 'var(--color-paper-white)',
                      padding: '8px 12px',
                      borderRadius: '8px',
                      border: '1px solid var(--color-soft-linen)',
                    }}
                  >
                    <select
                      value={speaker}
                      onChange={(e) => {
                        const newSpk = e.target.value;
                        setSpokenLines((prev) => prev.map((l, i) => (i === idx ? `${newSpk}: ${text}` : l)));
                      }}
                      style={{
                        padding: '3px 8px',
                        borderRadius: '6px',
                        fontSize: '12px',
                        fontWeight: 700,
                        background: '#0f172a',
                        color: '#ffffff',
                        border: 'none',
                      }}
                    >
                      {Array.from(new Set([...customSpeakers, speaker])).map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                    <span style={{ color: 'var(--color-ink-black)', flex: 1 }}>{text}</span>
                    <button
                      type="button"
                      onClick={() => setSpokenLines((prev) => prev.filter((_, i) => i !== idx))}
                      style={{ background: 'transparent', color: 'var(--color-ash)', fontSize: '12px' }}
                      title="Remove line"
                    >
                      ✕
                    </button>
                  </div>
                );
              })}

              {micLiveText && (
                <div style={{ padding: '8px 12px', borderRadius: '8px', background: 'rgba(37, 99, 235, 0.1)', color: '#2563eb', fontStyle: 'italic', fontSize: '13px' }}>
                  ● {currentSpeaker}: {micLiveText}...
                </div>
              )}
            </div>
          </div>
        )}

        {/* Primary Action Buttons */}
        <form onSubmit={handleProcessMeeting} style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
          {(mode === 'tab' || mode === 'mic') && (
            <button
              type="button"
              onClick={handleStartCapture}
              style={{
                flex: 1,
                minWidth: '240px',
                padding: '15px 24px',
                borderRadius: '12px',
                background: isRecording ? '#dc2626' : 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)',
                color: '#ffffff',
                fontSize: '16px',
                fontWeight: 800,
                boxShadow: isRecording ? '0 6px 20px rgba(220,38,38,0.4)' : '0 6px 20px rgba(15,23,42,0.2)',
              }}
            >
              {isRecording
                ? `⏹ Stop Capture (${spokenLines.length} lines)`
                : mode === 'tab'
                ? '🖥️ Start Live Google Meet Capture'
                : '🎙️ Start Microphone Recording'}
            </button>
          )}

          {(mode === 'upload' || spokenLines.length > 0) && (
            <button
              type="submit"
              disabled={loading}
              style={{
                flex: 1,
                minWidth: '240px',
                padding: '15px 24px',
                borderRadius: '12px',
                background: 'linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)',
                color: '#ffffff',
                fontSize: '16px',
                fontWeight: 800,
                boxShadow: '0 6px 20px rgba(37,99,235,0.35)',
              }}
            >
              {loading ? '🤖 Running 10-Stage AI Pipeline...' : '⚡ Analyze & Extract Verified Action Plan →'}
            </button>
          )}

          {spokenLines.length > 0 && (
            <button
              type="button"
              onClick={() => { setSpokenLines([]); setLastResult(null); }}
              className="btn-outline-linen"
              style={{ padding: '14px 18px', borderRadius: '12px' }}
            >
              Clear
            </button>
          )}
        </form>
      </div>

      {/* Live Output Intelligence Summary (Only real extracted results!) */}
      {pr && (
        <div
          className="fade-up"
          style={{
            background: 'linear-gradient(135deg, #0f172a 0%, #1e1b4b 100%)',
            color: '#ffffff',
            borderRadius: '16px',
            padding: '22px 26px',
            border: '1px solid #38bdf8',
            boxShadow: '0 10px 28px rgba(15,23,42,0.25)',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '14px' }}>
            <div>
              <div style={{ fontSize: '12px', color: '#38bdf8', fontWeight: 700, textTransform: 'uppercase' }}>
                ✨ Intelligence Generated — {lastResult?.title}
              </div>
              <div style={{ fontSize: '19px', fontWeight: 800, marginTop: '2px' }}>
                {pr.tasks.length} Action Items • {pr.decisions.length} Decisions • {pr.risks?.length || 0} Risks • Health Score {pr.health_score ?? 85}%
              </div>
            </div>
            <button
              onClick={onJumpToApproval}
              style={{
                padding: '10px 20px',
                borderRadius: '10px',
                background: '#10b981',
                color: '#ffffff',
                fontWeight: 800,
                fontSize: '14px',
              }}
            >
              Open Human Approval Portal →
            </button>
          </div>

          {pr.memory_matches && pr.memory_matches.length > 0 && (
            <div style={{ background: 'rgba(255,255,255,0.07)', borderRadius: '10px', padding: '12px 16px', fontSize: '13px', color: '#e2e8f0' }}>
              <strong style={{ color: '#38bdf8' }}>🧠 Organizational Memory Match ({pr.memory_matches[0].similarity_percent}%):</strong>{' '}
              Matches <strong>{pr.memory_matches[0].meeting_title}</strong> ({pr.memory_matches[0].date}) on topics:{' '}
              <em>{pr.memory_matches[0].shared_topics.join(', ')}</em>.
              {pr.memory_matches[0].reusable_decision && (
                <span> Previous Decision: &ldquo;{pr.memory_matches[0].reusable_decision}&rdquo;</span>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

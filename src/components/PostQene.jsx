
import { useEffect, useRef, useState } from 'react';
import { useAuth } from '../lib/auth.jsx';
import { createQene } from '../lib/api.js';

function encodeWav(audioBuffer, startSeconds, endSeconds) {
  const sampleRate = audioBuffer.sampleRate;
  const channels = audioBuffer.numberOfChannels;
  const startFrame = Math.floor(startSeconds * sampleRate);
  const endFrame = Math.floor(endSeconds * sampleRate);
  const frameCount = endFrame - startFrame;

  if (frameCount <= 0) {
    throw new Error('የድምፅ መጀመሪያና መጨረሻ ጊዜ ትክክል አይደለም።');
  }

  const bytesPerSample = 2;
  const blockAlign = channels * bytesPerSample;
  const dataSize = frameCount * blockAlign;
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);

  const writeString = (offset, value) => {
    for (let i = 0; i < value.length; i++) {
      view.setUint8(offset + i, value.charCodeAt(i));
    }
  };

  writeString(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeString(8, 'WAVE');
  writeString(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, channels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * blockAlign, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, 16, true);
  writeString(36, 'data');
  view.setUint32(40, dataSize, true);

  let offset = 44;

  for (let i = startFrame; i < endFrame; i++) {
    for (let channel = 0; channel < channels; channel++) {
      const sample = Math.max(-1, Math.min(1, audioBuffer.getChannelData(channel)[i]));
      const value = sample < 0 ? sample * 0x8000 : sample * 0x7fff;
      view.setInt16(offset, value, true);
      offset += 2;
    }
  }

  return new File(
    [buffer],
    `qene-clip-${Date.now()}.wav`,
    { type: 'audio/wav' }
  );
}

export default function PostQene({ onDone }) {
  const { user, setAuthOpen } = useAuth();

  const [f, setF] = useState({
    title: '',
    artist: '',
    verse: '',
    context: ''
  });

  const [audioFile, setAudioFile] = useState(null);
  const [audioUrl, setAudioUrl] = useState('');
  const [duration, setDuration] = useState(0);
  const [startTime, setStartTime] = useState(0);
  const [endTime, setEndTime] = useState(0);
  const [previewing, setPreviewing] = useState(false);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const audioRef = useRef(null);

  const set = (key) => (e) => {
    setF((previous) => ({
      ...previous,
      [key]: e.target.value
    }));
  };

  useEffect(() => {
    return () => {
      if (audioUrl) URL.revokeObjectURL(audioUrl);
    };
  }, [audioUrl]);

  if (!user) {
    return (
      <div className="py-12 text-center">
        <p className="mb-4">ቅኔ ለመጠየቅ መጀመሪያ ይግቡ።</p>
        <button className="btn" onClick={() => setAuthOpen(true)}>
          ግባ
        </button>
      </div>
    );
  }

  const handleAudioChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('audio/')) {
      setError('እባክዎ ትክክለኛ የድምፅ ፋይል ይምረጡ።');
      return;
    }

    if (file.size > 50 * 1024 * 1024) {
      setError('የድምፅ ፋይሉ ከ50MB መብለጥ የለበትም።');
      return;
    }

    const url = URL.createObjectURL(file);

    setAudioFile(file);
    setAudioUrl(url);
    setDuration(0);
    setStartTime(0);
    setEndTime(0);
    setPreviewing(false);
    setError('');
  };

  const handleLoadedMetadata = () => {
    const audio = audioRef.current;
    if (!audio || !Number.isFinite(audio.duration)) return;

    setDuration(audio.duration);
    setStartTime(0);
    setEndTime(audio.duration);
  };

  const previewClip = async () => {
    const audio = audioRef.current;
    if (!audio || endTime <= startTime) {
      setError('እባክዎ ትክክለኛ የመጀመሪያና መጨረሻ ጊዜ ይምረጡ።');
      return;
    }

    try {
      if (previewing) {
        audio.pause();
        audio.currentTime = startTime;
        setPreviewing(false);
        return;
      }

      audio.currentTime = startTime;
      await audio.play();
      setPreviewing(true);
      setError('');
    } catch {
      setError('ድምፁን ማጫወት አልተቻለም።');
    }
  };

  const handleTimeUpdate = () => {
    const audio = audioRef.current;
    if (audio && previewing && audio.currentTime >= endTime) {
      audio.pause();
      audio.currentTime = startTime;
      setPreviewing(false);
    }
  };

  const makeSelectedClip = async () => {
    const AudioContextClass =
      window.AudioContext || window.webkitAudioContext;

    if (!AudioContextClass) {
      throw new Error('ይህ ብራውዘር የድምፅ መቁረጥን አይደግፍም።');
    }

    const audioContext = new AudioContextClass();

    try {
      const arrayBuffer = await audioFile.arrayBuffer();
      const decoded = await audioContext.decodeAudioData(arrayBuffer);

      const clip = encodeWav(
        decoded,
        startTime,
        endTime
      );

      return clip;
    } finally {
      await audioContext.close();
    }
  };

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');

    try {
      let selectedAudio = null;

      if (audioFile) {
        if (!duration || endTime <= startTime || endTime > duration) {
          throw new Error('እባክዎ ትክክለኛ የድምፅ ክፍል ይምረጡ።');
        }

        if (audioRef.current) {
          audioRef.current.pause();
          setPreviewing(false);
        }

        selectedAudio = await makeSelectedClip();
      }

      const result = await createQene(user, {
        ...f,
        audioFile: selectedAudio
      });

      onDone(result.id);
    } catch (err) {
      setError(err.message || 'ቅኔውን መላክ አልተቻለም።');
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <h2 className="font-serif text-2xl font-bold">ቅኔ ጠይቅ</h2>

      <label className="block">
        <span className="mb-1 block text-sm">የመዝሙሩ ርዕስ</span>
        <input
          required
          className="field"
          value={f.title}
          onChange={set('title')}
        />
      </label>

      <label className="block">
        <span className="mb-1 block text-sm">ዘማሪ/ት (አማራጭ)</span>
        <input
          className="field"
          value={f.artist}
          onChange={set('artist')}
        />
      </label>

      <label className="block">
        <span className="mb-1 block text-sm">ቅኔው / ግጥሙ</span>
        <textarea
          required
          rows={5}
          className="field verse text-lg"
          value={f.verse}
          onChange={set('verse')}
        />
      </label>

      <label className="block">
        <span className="mb-1 block text-sm">
          ተጨማሪ ማብራሪያ / ጥያቄ (አማራጭ)
        </span>
        <textarea
          rows={3}
          className="field"
          value={f.context}
          onChange={set('context')}
        />
      </label>

      <div className="space-y-3 rounded-xl border border-ink/10 bg-branna/40 p-4">
        <div>
          <h3 className="font-bold">የመዝሙር ድምፅ (አማራጭ)</h3>
          <p className="mt-1 text-sm text-ink/60">
            መዝሙሩን ይምረጡ፤ ከዚያ የሚፈልጉትን የድምፅ ክፍል ይቁረጡ።
          </p>
        </div>

        <input
          type="file"
          accept="audio/*"
          onChange={handleAudioChange}
          className="block w-full text-sm"
        />

        {audioUrl && (
          <div className="space-y-3">
            <audio
              ref={audioRef}
              src={audioUrl}
              controls
              onLoadedMetadata={handleLoadedMetadata}
              onTimeUpdate={handleTimeUpdate}
              onEnded={() => setPreviewing(false)}
              className="w-full"
            />

            {duration > 0 && (
              <>
                <p className="text-sm text-ink/60">
                  የመዝሙሩ ርዝመት: {duration.toFixed(1)} ሰከንድ
                </p>

                <div className="grid grid-cols-2 gap-3">
                  <label className="block">
                    <span className="mb-1 block text-sm">መጀመሪያ (ሰከንድ)</span>
                    <input
                      type="number"
                      className="field"
                      min="0"
                      max={duration}
                      step="0.1"
                      value={startTime}
                      onChange={(e) => {
                        setStartTime(Math.max(0, Number(e.target.value)));
                        setPreviewing(false);
                        if (audioRef.current) audioRef.current.pause();
                      }}
                    />
                  </label>

                  <label className="block">
                    <span className="mb-1 block text-sm">መጨረሻ (ሰከንድ)</span>
                    <input
                      type="number"
                      className="field"
                      min="0"
                      max={duration}
                      step="0.1"
                      value={endTime}
                      onChange={(e) => {
                        setEndTime(Math.min(duration, Math.max(0, Number(e.target.value))));
                        setPreviewing(false);
                        if (audioRef.current) audioRef.current.pause();
                      }}
                    />
                  </label>
                </div>

                <p className="text-sm text-ink/70">
                  የተመረጠው ክፍል: {Math.max(0, endTime - startTime).toFixed(1)} ሰከንድ
                </p>

                <button
                  type="button"
                  className="btn w-full"
                  onClick={previewClip}
                  disabled={endTime <= startTime || endTime > duration}
                >
                  {previewing ? 'ቅድመ እይታን አቁም' : 'የተመረጠውን ክፍል አዳምጥ'}
                </button>
              </>
            )}
          </div>
        )}
      </div>

      {error && <p className="text-umber">{error}</p>}

      <button className="btn w-full" disabled={busy}>
        {busy ? 'በመላክ ላይ…' : 'ቅኔ ጠይቅ'}
      </button>
    </form>
  );
}

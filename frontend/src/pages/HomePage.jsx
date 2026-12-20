import { useRef, useState } from 'react';
import {
  Mic,
  Square,
  Video,
  Image as ImageIcon,
  FileText,
  Sparkles,
  Clock,
  Users,
  Bookmark,
  Check,
  ChefHat,
  Flame,
} from 'lucide-react';
import { generateRecipe, saveRecipe, transcribeMedia, uploadFileToS3 } from '../services/api';

const FALLBACK_DISH_IMG =
  'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=900&q=80';

export default function HomePage({ lang, t, onOpenCookGpt }) {
  const [ingredientsText, setIngredientsText] = useState('');
  const [recording, setRecording] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState('');
  const [videoFile, setVideoFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [recipe, setRecipe] = useState(null);
  const [saved, setSaved] = useState(false);

  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);

  const toggleRecording = async () => {
    setError('');
    if (recording) {
      mediaRecorderRef.current?.stop();
      setRecording(false);
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      audioChunksRef.current = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunksRef.current.push(e.data);
      };
      recorder.onstop = async () => {
        stream.getTracks().forEach((tr) => tr.stop());
        const blob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        const file = new File([blob], `voice-${Date.now()}.webm`, { type: 'audio/webm' });
        setTranscribing(true);
        try {
          const s3Key = await uploadFileToS3(file, 'audio');
          const transcript = await transcribeMedia(s3Key, lang);
          setIngredientsText((prev) => (prev ? `${prev}\n${transcript}` : transcript));
        } catch (err) {
          setError(err.message);
        } finally {
          setTranscribing(false);
        }
      };
      recorder.start();
      mediaRecorderRef.current = recorder;
      setRecording(true);
    } catch {
      setError('Microphone permission is required for voice recording.');
    }
  };

  const handleImageSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  };

  const handleVideoSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setVideoFile(file);
  };

  const handleGenerate = async () => {
    if (!ingredientsText.trim() && !imageFile && !videoFile) {
      setError('Please provide ingredients via audio, video, image, or text.');
      return;
    }
    setError('');
    setLoading(true);
    setSaved(false);

    try {
      let imageS3Key = null;
      let videoS3Key = null;
      if (imageFile) imageS3Key = await uploadFileToS3(imageFile, 'images');
      if (videoFile) videoS3Key = await uploadFileToS3(videoFile, 'videos');

      const result = await generateRecipe({
        ingredientsText,
        imageS3Key,
        videoS3Key,
        language: lang,
      });
      setRecipe({ ...result, imageUrl: FALLBACK_DISH_IMG });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!recipe || saved) return;
    try {
      await saveRecipe(recipe);
      setSaved(true);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div>
      <header className="hero-header">
        <div className="hero-badge">
          <Sparkles size={14} />
          <span>{t.home.badge}</span>
        </div>
        <h1>{t.home.title}</h1>
        <p>{t.home.subtitle}</p>
      </header>

      <section className="input-grid" aria-label="Recipe Inputs">
        {/* A. Audio Recording */}
        <div className="input-card">
          <div className="input-card-head">
            <div className="icon-pill">
              <Mic size={20} />
            </div>
            <div>
              <h3>{t.home.audioTitle}</h3>
              <p>{t.home.audioDesc}</p>
            </div>
          </div>
          <button
            type="button"
            className={recording ? 'btn-primary' : 'btn-olive'}
            onClick={toggleRecording}
            disabled={transcribing}
          >
            {recording ? <Square size={16} /> : <Mic size={16} />}
            <span>{recording ? t.home.stopRecording : t.home.startRecording}</span>
          </button>
          {transcribing && <p style={{ color: 'var(--terracotta)', fontWeight: 600 }}>{t.home.transcribing}</p>}
        </div>

        {/* B. Video Upload / Recording */}
        <div className="input-card">
          <div className="input-card-head">
            <div className="icon-pill">
              <Video size={20} />
            </div>
            <div>
              <h3>{t.home.videoTitle}</h3>
              <p>{t.home.videoDesc}</p>
            </div>
          </div>
          <label className="upload-zone">
            <input
              type="file"
              accept="video/*"
              capture="environment"
              hidden
              onChange={handleVideoSelect}
            />
            <Video size={22} style={{ color: 'var(--olive)', marginBottom: 6 }} />
            <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>
              {videoFile ? videoFile.name : t.home.chooseVideo}
            </div>
          </label>
        </div>

        {/* C. Image Upload */}
        <div className="input-card">
          <div className="input-card-head">
            <div className="icon-pill">
              <ImageIcon size={20} />
            </div>
            <div>
              <h3>{t.home.imageTitle}</h3>
              <p>{t.home.imageDesc}</p>
            </div>
          </div>
          <label className="upload-zone">
            <input type="file" accept="image/*" hidden onChange={handleImageSelect} />
            {imagePreview ? (
              <img
                src={imagePreview}
                alt="Ingredient preview"
                style={{ width: '100%', maxHeight: 110, objectFit: 'cover', borderRadius: 10 }}
              />
            ) : (
              <>
                <ImageIcon size={22} style={{ color: 'var(--olive)', marginBottom: 6 }} />
                <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{t.home.chooseImage}</div>
              </>
            )}
          </label>
        </div>

        {/* D. Text Input */}
        <div className="input-card">
          <div className="input-card-head">
            <div className="icon-pill">
              <FileText size={20} />
            </div>
            <div>
              <h3>{t.home.textTitle}</h3>
              <p>{t.home.textDesc}</p>
            </div>
          </div>
          <textarea
            className="text-area-input"
            value={ingredientsText}
            onChange={(e) => setIngredientsText(e.target.value)}
            placeholder={t.home.textPlaceholder}
          />
        </div>
      </section>

      {error && (
        <div
          style={{
            marginBottom: 18,
            padding: '12px 16px',
            borderRadius: 12,
            background: 'rgba(200, 90, 50, 0.12)',
            color: 'var(--terracotta-dark)',
            fontWeight: 600,
          }}
        >
          {error}
        </div>
      )}

      <div style={{ display: 'flex', justifyContent: 'center' }}>
        <button
          type="button"
          className="btn-primary"
          onClick={handleGenerate}
          disabled={loading || transcribing}
          style={{ minWidth: 260 }}
        >
          <Sparkles size={18} />
          <span>{loading ? t.home.generating : t.home.generateBtn}</span>
        </button>
      </div>

      {recipe && (
        <article className="recipe-result">
          <div className="recipe-hero">
            <img src={recipe.imageUrl || FALLBACK_DISH_IMG} alt={recipe.name} className="recipe-photo" />
            <div>
              <h2 style={{ fontSize: '1.8rem', marginBottom: 6 }}>{recipe.name}</h2>
              <p style={{ color: 'var(--text-secondary)' }}>{recipe.subtitle}</p>
              <div className="meta-pills">
                <span className="meta-pill">
                  <Clock size={15} /> {t.home.prepTime}: {recipe.prepTime}
                </span>
                <span className="meta-pill">
                  <Flame size={15} /> {t.home.cookTime}: {recipe.cookTime}
                </span>
                <span className="meta-pill">
                  <Users size={15} /> {t.home.servings}: {recipe.servings}
                </span>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
                <button type="button" className="btn-primary" onClick={handleSave} disabled={saved}>
                  {saved ? <Check size={17} /> : <Bookmark size={17} />}
                  <span>{saved ? t.home.savedBtn : t.home.saveBtn}</span>
                </button>
                <button type="button" className="btn-olive" onClick={() => onOpenCookGpt(recipe)}>
                  <ChefHat size={17} />
                  <span>{t.home.openCookGpt}</span>
                </button>
              </div>
            </div>
          </div>

          <div className="recipe-body">
            <div>
              <h3 style={{ marginBottom: 14, fontSize: '1.2rem' }}>{t.home.ingredientsHeading}</h3>
              <ul className="ingredient-list">
                {(recipe.ingredients || []).map((ing, idx) => (
                  <li key={idx} className="ingredient-item">
                    <span style={{ fontWeight: 600 }}>{ing.item}</span>
                    <span style={{ color: 'var(--olive-dark)', fontWeight: 600 }}>{ing.quantity}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 style={{ marginBottom: 14, fontSize: '1.2rem' }}>{t.home.stepsHeading}</h3>
              <ol className="step-list">
                {(recipe.steps || []).map((st, idx) => (
                  <li key={idx} className="step-item">
                    <div className="step-num">{st.stepNumber || idx + 1}</div>
                    <div>
                      <p style={{ fontWeight: 500 }}>{st.instruction}</p>
                      {st.tip && (
                        <p style={{ fontSize: '0.82rem', color: 'var(--olive-dark)', marginTop: 4 }}>
                          {st.tip}
                        </p>
                      )}
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </article>
      )}
    </div>
  );
}

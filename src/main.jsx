import React from "react";
import { createRoot } from "react-dom/client";
import { jsPDF } from "jspdf";
import {
  BookOpen,
  BrainCircuit,
  Download,
  History,
  Lightbulb,
  Loader2,
  Moon,
  Sparkles,
  Sun,
  WandSparkles
} from "lucide-react";
import "./styles.css";

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL
  || (typeof window !== "undefined" && window.location && window.location.hostname === "localhost"
    ? "http://localhost:3001"
    : "");

const initialForm = {
  course: "",
  interests: "",
  problems: "",
  count: 3
};

function App() {
  const [form, setForm] = React.useState(initialForm);
  const [ideas, setIdeas] = React.useState([]);
  const [recentIdeas, setRecentIdeas] = React.useState([]);
  const [selectedIdeaId, setSelectedIdeaId] = React.useState(null);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState("");
  const [persisted, setPersisted] = React.useState(false);
  const [theme, setTheme] = React.useState(() => {
    if (typeof window === "undefined") {
      return "light";
    }

    const savedTheme = window.localStorage.getItem("theme");
    if (savedTheme === "dark" || savedTheme === "light") {
      return savedTheme;
    }

    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  });

  React.useEffect(() => {
    fetch(`${apiBaseUrl}/api/ideas`)
      .then((response) => response.json())
      .then((data) => setRecentIdeas(data.ideas || []))
      .catch(() => setRecentIdeas([]));
  }, []);

  React.useEffect(() => {
    document.documentElement.dataset.theme = theme;
    window.localStorage.setItem("theme", theme);
  }, [theme]);

  const selectedIdea = ideas.find((idea) => idea.id === selectedIdeaId) || ideas[0];
  const isDarkMode = theme === "dark";

  async function handleSubmit(event) {
    event.preventDefault();
    setLoading(true);
    setError("");

    try {
      const response = await fetch(`${apiBaseUrl}/api/generate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form)
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || "Generation failed.");
      }

      setIdeas(data.ideas || []);
      setSelectedIdeaId(data.ideas?.[0]?.id || null);
      setPersisted(Boolean(data.persisted));
      setRecentIdeas((current) => [...(data.ideas || []), ...current].slice(0, 6));
    } catch (submitError) {
      setError(submitError.message);
    } finally {
      setLoading(false);
    }
  }

  function updateField(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  function exportIdeaPdf(idea) {
    if (!idea) {
      return;
    }

    const doc = new jsPDF({ unit: "pt", format: "a4" });
    const margin = 48;
    let y = 56;

    doc.setFont("helvetica", "bold");
    doc.setFontSize(18);
    y = writeWrapped(doc, idea.title, margin, y, 500, 22);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.setTextColor(84, 95, 113);
    doc.text(`Course: ${form.course}`, margin, y + 10);
    y += 36;

    y = writeSection(doc, "Description", [idea.description], margin, y);
    y = writeSection(doc, "Objectives", idea.objectives, margin, y);
    y = writeSection(doc, "Features", idea.features, margin, y);
    y = writeSection(doc, "Recommended Tech Stack", idea.techStack, margin, y);
    // y = writeSection(doc, "Why It Looks Advanced", [idea.advancedWhy], margin, y);

    doc.save(`${slugify(idea.title)}.pdf`);
  }

  return (
    <main className="app-shell">
      <section className="hero">
        <div className="hero-copy">
          <div className="hero-topline">
            <div className="eyebrow">
              <Sparkles size={16} />
              Programming Capstone Idea Generator
            </div>
            <button
              className="theme-toggle"
              type="button"
              aria-pressed={isDarkMode}
              aria-label={isDarkMode ? "Switch to light mode" : "Switch to dark mode"}
              title={isDarkMode ? "Switch to light mode" : "Switch to dark mode"}
              onClick={() => setTheme(isDarkMode ? "light" : "dark")}
            >
              {isDarkMode ? <Sun size={18} /> : <Moon size={18} />}
            </button>
          </div>
          <h1>Turn rough student problems into adviser-ready programming capstone ideas.</h1>
          <p>
            Generate software project titles, descriptions, objectives, core features, tech stacks,
            and technical positioning for programming capstone proposals.
          </p>
        </div>

      </section>

      <section className="workspace">
        <form className="generator-panel" onSubmit={handleSubmit}>
          <div className="panel-title">
            <WandSparkles size={20} />
            <h2>Student Profile</h2>
          </div>

          <Field
            label="Course"
            value={form.course}
            onChange={(value) => updateField("course", value)}
            placeholder="Information Technology, Computer Science, Software Engineering"
          />
          <Field
            label="Interests"
            value={form.interests}
            onChange={(value) => updateField("interests", value)}
            placeholder="AI, mobile apps, scheduling, inventory, student productivity"
            multiline
          />
          <Field
            label="Problems Observed"
            value={form.problems}
            onChange={(value) => updateField("problems", value)}
            placeholder="Describe a problem that could be solved with software..."
            multiline
          />

          <label className="range-field">
            <span>Ideas to generate</span>
            <input
              type="range"
              min="1"
              max="5"
              value={form.count}
              onChange={(event) => updateField("count", Number(event.target.value))}
            />
            <strong>{form.count}</strong>
          </label>

          {error ? <p className="error-text">{error}</p> : null}

          <button className="primary-action" type="submit" disabled={loading}>
            {loading ? <Loader2 className="spin" size={18} /> : <BrainCircuit size={18} />}
            {loading ? "Generating..." : "Generate Capstone Ideas"}
          </button>
        </form>

        <section className="results-panel">
          <div className="results-toolbar">
            <div>
              <div className="panel-title compact">
                <Lightbulb size={20} />
              <h2>Generated Capstone Ideas</h2>
              </div>
              <p>{persisted ? "Generated by Gemini and saved to Neon." : "Generated by Gemini API."}</p>
            </div>
            <button
              className="icon-action"
              type="button"
              title="Export selected idea as PDF"
              aria-label="Export selected idea as PDF"
              disabled={!selectedIdea}
              onClick={() => exportIdeaPdf(selectedIdea)}
            >
              <Download size={18} />
            </button>
          </div>

          {ideas.length === 0 ? <EmptyState /> : null}

          {ideas.length > 0 ? (
            <div className="idea-grid">
              <div className="idea-list">
                {ideas.map((idea) => (
                  <button
                    className={idea.id === selectedIdea?.id ? "idea-tab active" : "idea-tab"}
                    type="button"
                    key={idea.id}
                    onClick={() => setSelectedIdeaId(idea.id)}
                  >
                    <span>{idea.title}</span>
                    <small>{idea.techStack?.slice(0, 3).join(" / ")}</small>
                  </button>
                ))}
              </div>

              <IdeaDetail idea={selectedIdea} onExport={() => exportIdeaPdf(selectedIdea)} />
            </div>
          ) : null}
        </section>
      </section>

      <section className="history-panel">
        <div className="panel-title">
          <History size={20} />
          <h2>Recent Saved Capstone Ideas</h2>
        </div>
        <div className="history-list">
          {recentIdeas.length === 0 ? (
            <p>No saved capstone ideas yet. Connect Neon and generate a batch to build history.</p>
          ) : (
            recentIdeas.map((idea) => (
              <article key={idea.id} className="history-item">
                <h3>{idea.title}</h3>
                <p>{idea.description}</p>
              </article>
            ))
          )}
        </div>
      </section>
    </main>
  );
}

function Field({ label, value, onChange, placeholder, multiline = false }) {
  const Input = multiline ? "textarea" : "input";

  return (
    <label className="field">
      <span>{label}</span>
      <Input
        value={value}
        placeholder={placeholder}
        rows={multiline ? 4 : undefined}
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  );
}

function EmptyState() {
  return (
    <div className="empty-state">
      <BookOpen size={34} />
      <h3>Ready for your first batch</h3>
      <p>Fill in the profile and generate multiple programming capstone concepts for comparison.</p>
    </div>
  );
}

function IdeaDetail({ idea, onExport }) {
  if (!idea) {
    return null;
  }

  return (
    <article className="idea-detail">
      <div className="detail-header">
        <h3>{idea.title}</h3>
        <button className="secondary-action" type="button" onClick={onExport}>
          <Download size={16} />
          Export PDF
        </button>
      </div>
      <p>{idea.description}</p>

      <InfoSection title="Objectives" items={idea.objectives} />
      <InfoSection title="Features" items={idea.features} />

      <section className="info-section">
        <h4>Recommended Tech Stack</h4>
        <div className="stack-list">
          {idea.techStack?.map((tech) => (
            <span key={tech}>{tech}</span>
          ))}
        </div>
      </section>

      
    </article>
  );
}

function InfoSection({ title, items = [] }) {
  return (
    <section className="info-section">
      <h4>{title}</h4>
      <ul>
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </section>
  );
}

function writeSection(doc, title, lines, x, y) {
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.setTextColor(18, 26, 41);
  doc.text(title, x, y);
  y += 18;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(46, 58, 78);

  for (const line of lines || []) {
    y = writeWrapped(doc, `- ${line}`, x, y, 500, 14);
  }

  return y + 12;
}

function writeWrapped(doc, text, x, y, width, lineHeight) {
  const lines = doc.splitTextToSize(text, width);
  doc.text(lines, x, y);
  return y + lines.length * lineHeight;
}

function slugify(value) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}

createRoot(document.getElementById("root")).render(<App />);

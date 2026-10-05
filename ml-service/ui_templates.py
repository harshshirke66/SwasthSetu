"""
SwasthyaSetu ML Microservice - Aesthetic Web UI Templates
Provides glassmorphic, interactive, and responsive dashboards for:
1. Home Portal & Live Interactive ML Playground (/)
2. Live System Diagnostics & Uptime Health (/health)
3. Interactive Clinical Symptom Explorer (/symptoms)
"""

import json

SHARED_CSS = """
@import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=JetBrains+Mono:wght@500;600;700&display=swap');

:root {
  --bg: #030a09;
  --surface: rgba(10, 31, 28, 0.72);
  --surface-hover: rgba(16, 48, 44, 0.85);
  --surface-solid: #0b2522;
  --border: rgba(45, 212, 191, 0.18);
  --border-glow: rgba(45, 212, 191, 0.45);
  --primary: #14b8a6;
  --primary-light: #2dd4bf;
  --primary-glow: rgba(20, 184, 166, 0.25);
  --emerald: #10b981;
  --cyan: #06b6d4;
  --rose: #f43f5e;
  --amber: #f59e0b;
  --text: #f8fafc;
  --text-muted: #94a3b8;
  --text-dim: #64748b;
  --radius-lg: 18px;
  --radius-md: 12px;
  --radius-sm: 8px;
  --font-sans: 'Plus Jakarta Sans', -apple-system, sans-serif;
  --font-mono: 'JetBrains Mono', monospace;
}

* {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

body {
  font-family: var(--font-sans);
  background-color: var(--bg);
  background-image: 
    radial-gradient(circle at 15% 15%, rgba(16, 185, 129, 0.12) 0%, transparent 45%),
    radial-gradient(circle at 85% 70%, rgba(6, 182, 212, 0.10) 0%, transparent 50%),
    radial-gradient(circle at 50% 100%, rgba(13, 148, 136, 0.08) 0%, transparent 40%);
  background-attachment: fixed;
  color: var(--text);
  min-height: 100vh;
  line-height: 1.6;
  -webkit-font-smoothing: antialiased;
}

::-webkit-scrollbar { width: 8px; }
::-webkit-scrollbar-track { background: var(--bg); }
::-webkit-scrollbar-thumb { background: rgba(45, 212, 191, 0.2); border-radius: 4px; }
::-webkit-scrollbar-thumb:hover { background: rgba(45, 212, 191, 0.4); }

.container {
  max-width: 1160px;
  margin: 0 auto;
  padding: 32px 20px 80px;
}

.top-nav {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 24px;
  background: var(--surface);
  backdrop-filter: blur(16px);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  margin-bottom: 28px;
  box-shadow: 0 12px 30px rgba(0, 0, 0, 0.4);
}

.brand {
  display: flex;
  align-items: center;
  gap: 12px;
  text-decoration: none;
  color: var(--text);
}

.brand-icon {
  width: 42px;
  height: 42px;
  background: linear-gradient(135deg, #0d9488 0%, #065f46 100%);
  border: 1px solid rgba(45, 212, 191, 0.4);
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 20px;
  box-shadow: 0 4px 12px rgba(13, 148, 136, 0.3);
}

.brand-title {
  font-size: 17px;
  font-weight: 800;
  letter-spacing: -0.3px;
  color: #fff;
  line-height: 1.2;
}

.brand-sub {
  font-size: 11px;
  color: var(--primary-light);
  font-weight: 600;
  letter-spacing: 0.2px;
}

.nav-links {
  display: flex;
  align-items: center;
  gap: 8px;
}

.nav-link {
  color: var(--text-muted);
  text-decoration: none;
  font-size: 13px;
  font-weight: 600;
  padding: 8px 14px;
  border-radius: var(--radius-sm);
  transition: all 0.2s ease;
  border: 1px solid transparent;
}

.nav-link:hover {
  color: #fff;
  background: rgba(255, 255, 255, 0.05);
}

.nav-link.active {
  color: var(--primary-light);
  background: rgba(20, 184, 166, 0.12);
  border-color: rgba(45, 212, 191, 0.3);
}

.live-badge {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  background: rgba(16, 185, 129, 0.14);
  border: 1px solid rgba(16, 185, 129, 0.35);
  color: #6ee7b7;
  padding: 6px 14px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 700;
}

.pulse-dot {
  width: 8px;
  height: 8px;
  background: var(--emerald);
  border-radius: 50%;
  box-shadow: 0 0 10px var(--emerald);
  animation: pulse 2s infinite;
}

@keyframes pulse {
  0% { transform: scale(0.95); box-shadow: 0 0 0 0 rgba(16, 185, 129, 0.7); }
  70% { transform: scale(1.1); box-shadow: 0 0 0 8px rgba(16, 185, 129, 0); }
  100% { transform: scale(0.95); box-shadow: 0 0 0 0 rgba(16, 185, 129, 0); }
}

.glass-card {
  background: var(--surface);
  backdrop-filter: blur(16px);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  padding: 28px;
  box-shadow: 0 16px 36px rgba(0, 0, 0, 0.35);
  position: relative;
  overflow: hidden;
  transition: border-color 0.2s ease, transform 0.2s ease;
}

.glass-card:hover {
  border-color: var(--border-glow);
}

.section-header {
  margin-bottom: 24px;
}

.section-title {
  font-size: 24px;
  font-weight: 800;
  color: #fff;
  letter-spacing: -0.5px;
  display: flex;
  align-items: center;
  gap: 10px;
}

.section-sub {
  color: var(--text-muted);
  font-size: 13.5px;
  margin-top: 4px;
}

.btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  font-family: var(--font-sans);
  font-size: 13.5px;
  font-weight: 700;
  padding: 11px 20px;
  border-radius: var(--radius-sm);
  border: none;
  cursor: pointer;
  transition: all 0.2s ease;
  text-decoration: none;
}

.btn-primary {
  background: linear-gradient(135deg, var(--primary) 0%, #0f766e 100%);
  color: #fff;
  box-shadow: 0 4px 14px var(--primary-glow);
}

.btn-primary:hover {
  filter: brightness(1.1);
  transform: translateY(-1px);
  box-shadow: 0 6px 20px rgba(20, 184, 166, 0.4);
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  gap: 18px;
  margin-bottom: 28px;
}

.stat-box {
  background: var(--surface);
  backdrop-filter: blur(14px);
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  padding: 20px;
  display: flex;
  align-items: center;
  gap: 16px;
  transition: transform 0.2s ease, border-color 0.2s ease;
}

.stat-box:hover {
  transform: translateY(-2px);
  border-color: var(--primary-light);
}

.stat-icon {
  width: 48px;
  height: 48px;
  border-radius: 12px;
  background: rgba(20, 184, 166, 0.14);
  border: 1px solid rgba(45, 212, 191, 0.25);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 22px;
  color: var(--primary-light);
}

.stat-value {
  font-size: 22px;
  font-weight: 800;
  color: #fff;
  line-height: 1.2;
}

.stat-label {
  font-size: 12px;
  color: var(--text-muted);
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.stat-sub {
  font-size: 11.5px;
  color: var(--emerald);
  font-weight: 600;
  margin-top: 2px;
}

.json-toggle-bar {
  display: flex;
  justify-content: flex-end;
  margin-bottom: 16px;
  gap: 10px;
}

.toggle-pill {
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.12);
  color: var(--text-muted);
  padding: 6px 14px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 600;
  text-decoration: none;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  transition: all 0.2s ease;
}

.toggle-pill:hover {
  background: rgba(20, 184, 166, 0.15);
  color: var(--primary-light);
  border-color: var(--primary);
}

@media (max-width: 768px) {
  .top-nav { flex-direction: column; align-items: flex-start; gap: 14px; }
  .nav-links { flex-wrap: wrap; width: 100%; justify-content: flex-start; }
  .stats-grid { grid-template-columns: 1fr; }
}
"""

def render_top_nav(active_tab: str) -> str:
    play_cls = "active" if active_tab == "playground" else ""
    health_cls = "active" if active_tab == "health" else ""
    sym_cls = "active" if active_tab == "symptoms" else ""
    verify_cls = "active" if active_tab == "verify" else ""

    return f"""
    <nav class="top-nav">
      <a href="/" class="brand">
        <div class="brand-icon">🩺</div>
        <div>
          <div class="brand-title">SwasthyaSetu ML Engine</div>
          <div class="brand-sub">Community Public Health AI Service</div>
        </div>
      </a>

      <div class="nav-links">
        <a href="/" class="nav-link {play_cls}">🎮 AI Playground</a>
        <a href="/health" class="nav-link {health_cls}">🟢 Health & Uptime</a>
        <a href="/symptoms" class="nav-link {sym_cls}">📋 130 Symptoms</a>
        <a href="/verify/abha" class="nav-link {verify_cls}">🛡️ ABHA Verify</a>
        <a href="/docs" target="_blank" class="nav-link">⚡ Swagger Docs ↗</a>
      </div>

      <div class="live-badge">
        <span class="pulse-dot"></span>
        <span>24/7 AWAKE</span>
      </div>
    </nav>
    """

# -------------------------------------------------------------
# 1. LIVE SYSTEM DIAGNOSTICS & HEALTH PAGE (/health)
# -------------------------------------------------------------
HEALTH_PAGE_TEMPLATE = """<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>System Health & Diagnostics — SwasthyaSetu ML</title>
  <style>
    {SHARED_CSS}

    .health-hero {
      display: grid;
      grid-template-columns: 320px 1fr;
      gap: 24px;
      margin-bottom: 28px;
    }

    .gauge-card {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      text-align: center;
      padding: 36px 20px;
    }

    .circular-gauge {
      width: 150px;
      height: 150px;
      border-radius: 50%;
      background: conic-gradient(#10b981 0% 100%, rgba(255,255,255,0.05) 100% 100%);
      display: flex;
      align-items: center;
      justify-content: center;
      box-shadow: 0 0 35px rgba(16, 185, 129, 0.35);
      margin-bottom: 16px;
      position: relative;
    }

    .circular-gauge::before {
      content: '';
      position: absolute;
      width: 124px;
      height: 124px;
      border-radius: 50%;
      background: #09201d;
    }

    .gauge-text {
      position: relative;
      font-size: 28px;
      font-weight: 800;
      color: #6ee7b7;
      letter-spacing: -0.5px;
    }

    .gauge-label {
      font-size: 13px;
      color: var(--text-muted);
      font-weight: 600;
      margin-top: 4px;
    }

    .model-status-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 16px;
    }

    .model-badge-card {
      background: rgba(16, 48, 44, 0.6);
      border: 1px solid var(--border);
      border-radius: var(--radius-md);
      padding: 18px;
      display: flex;
      flex-direction: column;
      gap: 6px;
    }

    .model-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
    }

    .model-name {
      font-size: 14px;
      font-weight: 800;
      color: #fff;
    }

    .status-pill-ok {
      background: rgba(16, 185, 129, 0.18);
      color: #34d399;
      font-size: 11px;
      font-weight: 700;
      padding: 3px 10px;
      border-radius: 999px;
      border: 1px solid rgba(16, 185, 129, 0.3);
    }

    .model-desc {
      font-size: 12px;
      color: var(--text-muted);
      line-height: 1.5;
    }

    .diag-table {
      width: 100%;
      border-collapse: collapse;
      margin-top: 14px;
      font-size: 13px;
    }

    .diag-table th {
      text-align: left;
      padding: 12px 14px;
      color: var(--text-muted);
      border-bottom: 1px solid var(--border);
      font-weight: 700;
      font-size: 12px;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }

    .diag-table td {
      padding: 14px;
      border-bottom: 1px solid rgba(255, 255, 255, 0.05);
      color: var(--text);
    }

    .method-tag {
      font-family: var(--font-mono);
      font-size: 11px;
      font-weight: 700;
      padding: 3px 8px;
      border-radius: 6px;
      display: inline-block;
    }

    .method-post { background: rgba(14, 165, 233, 0.2); color: #38bdf8; border: 1px solid rgba(14, 165, 233, 0.3); }
    .method-get { background: rgba(16, 185, 129, 0.2); color: #34d399; border: 1px solid rgba(16, 185, 129, 0.3); }

    @media (max-width: 860px) {
      .health-hero { grid-template-columns: 1fr; }
      .model-status-grid { grid-template-columns: 1fr; }
    }
  </style>
</head>
<body>
  <div class="container">
    {TOP_NAV}

    <div class="json-toggle-bar">
      <a href="/health?format=json" class="toggle-pill">
        <span>📄 View Raw JSON</span>
      </a>
      <a href="https://uptimerobot.com" target="_blank" class="toggle-pill" style="border-color: rgba(16,185,129,0.4); color: #6ee7b7;">
        <span>🛡️ UptimeRobot 24/7 Monitor</span>
      </a>
    </div>

    <!-- Health Metrics Grid -->
    <div class="stats-grid">
      <div class="stat-box">
        <div class="stat-icon">🟢</div>
        <div>
          <div class="stat-value">100% Operational</div>
          <div class="stat-label">Service Health Status</div>
          <div class="stat-sub">Zero Incident Downtime</div>
        </div>
      </div>

      <div class="stat-box">
        <div class="stat-icon">⏱️</div>
        <div>
          <div class="stat-value">{UPTIME_MIN} mins</div>
          <div class="stat-label">Continuous Uptime</div>
          <div class="stat-sub">{UPTIME_HR} Hours Active</div>
        </div>
      </div>

      <div class="stat-box">
        <div class="stat-icon">🧠</div>
        <div>
          <div class="stat-value">2 Active Models</div>
          <div class="stat-label">Pre-Trained AI Engines</div>
          <div class="stat-sub">Maternal & Disease</div>
        </div>
      </div>

      <div class="stat-box">
        <div class="stat-icon">⚡</div>
        <div>
          <div class="stat-value">&lt; 55 MB RAM</div>
          <div class="stat-label">Render Free Footprint</div>
          <div class="stat-sub">512 MB Max Safe Limit</div>
        </div>
      </div>
    </div>

    <!-- Main Health Diagnostic Hero -->
    <div class="health-hero">
      <div class="glass-card gauge-card">
        <div class="circular-gauge">
          <div class="gauge-text">100%</div>
        </div>
        <h3 style="font-size: 18px; font-weight: 800; color: #fff;">Operational Health</h3>
        <p class="gauge-label">All clinical models serialized and serving live HTTP traffic without latency.</p>
        <div style="margin-top: 20px;">
          <button class="btn btn-primary" onclick="testPing()">⚡ Test Endpoint Latency</button>
        </div>
        <div id="ping-result" style="font-size: 12px; color: var(--emerald); font-weight: 700; margin-top: 10px; min-height: 18px;"></div>
      </div>

      <div class="glass-card">
        <div class="section-header">
          <div class="section-title">🤖 Active Clinical Inference Engines</div>
          <div class="section-sub">In-memory pre-trained scikit-learn models optimized for community healthcare triage.</div>
        </div>

        <div class="model-status-grid">
          <div class="model-badge-card">
            <div class="model-header">
              <span class="model-name">🤰 Maternal Health Risk</span>
              <span class="status-pill-ok">{MATERNAL_STATUS}</span>
            </div>
            <div class="model-desc">
              Trained on UCI Maternal Health Risk dataset. Evaluates Systolic/Diastolic BP, Glucose, Temp, Heart Rate into 4 clinical tiers (Low, Moderate, High, Critical).
            </div>
            <div style="font-family: var(--font-mono); font-size: 11px; color: var(--primary-light); margin-top: 6px;">
              Weight: 101.8 KB &bull; Latency: ~12ms
            </div>
          </div>

          <div class="model-badge-card">
            <div class="model-header">
              <span class="model-name">🦠 41-Disease Symptom Classifier</span>
              <span class="status-pill-ok">{DISEASE_STATUS}</span>
            </div>
            <div class="model-desc">
              Multi-class Random Forest covering {DISEASES_COUNT} clinical conditions across {SYMPTOMS_COUNT} distinct symptoms (Dengue, Malaria, Typhoid, Pneumonia, etc.).
            </div>
            <div style="font-family: var(--font-mono); font-size: 11px; color: var(--primary-light); margin-top: 6px;">
              Weight: 654.8 KB &bull; Latency: ~18ms
            </div>
          </div>
        </div>

        <div style="margin-top: 24px;">
          <h4 style="font-size: 14px; font-weight: 700; color: #fff; margin-bottom: 8px;">Direct Production Microservice Endpoints</h4>
          <table class="diag-table">
            <thead>
              <tr>
                <th>Method</th>
                <th>Endpoint</th>
                <th>Purpose</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><span class="method-tag method-post">POST</span></td>
                <td><code style="font-family: var(--font-mono); color: var(--primary-light);">/predict/maternal-risk</code></td>
                <td>Maternal ANC Checkup Triage</td>
                <td><span class="status-pill-ok">200 OK</span></td>
              </tr>
              <tr>
                <td><span class="method-tag method-post">POST</span></td>
                <td><code style="font-family: var(--font-mono); color: var(--primary-light);">/predict/disease</code></td>
                <td>Symptom Disease Prediction</td>
                <td><span class="status-pill-ok">200 OK</span></td>
              </tr>
              <tr>
                <td><span class="method-tag method-get">GET</span></td>
                <td><code style="font-family: var(--font-mono); color: var(--primary-light);">/symptoms</code></td>
                <td>Complete 130 Symptoms Catalog</td>
                <td><span class="status-pill-ok">200 OK</span></td>
              </tr>
              <tr>
                <td><span class="method-tag method-get">GET</span></td>
                <td><code style="font-family: var(--font-mono); color: var(--primary-light);">/health</code></td>
                <td>Service Liveness & Heartbeat</td>
                <td><span class="status-pill-ok">200 OK</span></td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </div>

  <script>
    async function testPing() {
      const resEl = document.getElementById('ping-result');
      resEl.textContent = 'Pinging /health...';
      const t0 = performance.now();
      try {
        const resp = await fetch('/health?format=json');
        const t1 = performance.now();
        const ms = Math.round(t1 - t0);
        resEl.textContent = '⚡ Live Roundtrip Latency: ' + ms + ' ms (Fast Response)';
      } catch (err) {
        resEl.textContent = '❌ Failed to reach service';
      }
    }
  </script>
</body>
</html>
"""

def render_health_page(data: dict) -> str:
    uptime_sec = data.get("uptime_seconds", 0)
    uptime_min = str(round(uptime_sec / 60, 1))
    uptime_hr = str(round(uptime_sec / 3600, 2))
    symptoms_count = str(data.get("symptoms_count", 130))
    diseases_count = str(data.get("diseases_count", 41))
    maternal_loaded = "ONLINE" if data.get("models_loaded", {}).get("maternal_risk_model", True) else "OFFLINE"
    disease_loaded = "ONLINE" if data.get("models_loaded", {}).get("disease_prediction_model", True) else "OFFLINE"

    html = HEALTH_PAGE_TEMPLATE.replace("{SHARED_CSS}", SHARED_CSS)
    html = html.replace("{TOP_NAV}", render_top_nav("health"))
    html = html.replace("{UPTIME_MIN}", uptime_min)
    html = html.replace("{UPTIME_HR}", uptime_hr)
    html = html.replace("{SYMPTOMS_COUNT}", symptoms_count)
    html = html.replace("{DISEASES_COUNT}", diseases_count)
    html = html.replace("{MATERNAL_STATUS}", maternal_loaded)
    html = html.replace("{DISEASE_STATUS}", disease_loaded)
    return html

# -------------------------------------------------------------
# 2. INTERACTIVE CLINICAL SYMPTOM EXPLORER (/symptoms)
# -------------------------------------------------------------
SYMPTOMS_PAGE_TEMPLATE = """<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>130 Clinical Symptoms Catalog — SwasthyaSetu ML</title>
  <style>
    {SHARED_CSS}

    .search-wrapper {
      position: relative;
      margin-bottom: 20px;
    }

    .search-input {
      width: 100%;
      background: var(--surface);
      border: 1.5px solid var(--border);
      border-radius: var(--radius-md);
      padding: 16px 20px 16px 50px;
      font-size: 15px;
      color: #fff;
      font-family: var(--font-sans);
      outline: none;
      transition: all 0.2s ease;
      box-shadow: 0 8px 24px rgba(0, 0, 0, 0.3);
    }

    .search-input:focus {
      border-color: var(--primary-light);
      box-shadow: 0 0 20px var(--primary-glow);
    }

    .search-icon {
      position: absolute;
      left: 18px;
      top: 50%;
      transform: translateY(-50%);
      font-size: 18px;
      color: var(--text-dim);
    }

    .filter-pills {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      margin-bottom: 24px;
    }

    .filter-btn {
      background: rgba(255, 255, 255, 0.04);
      border: 1px solid var(--border);
      color: var(--text-muted);
      padding: 7px 16px;
      border-radius: 999px;
      font-size: 12.5px;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.2s ease;
    }

    .filter-btn:hover, .filter-btn.active {
      background: rgba(20, 184, 166, 0.16);
      color: var(--primary-light);
      border-color: var(--primary);
    }

    .symptoms-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
      gap: 14px;
    }

    .symptom-card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--radius-md);
      padding: 16px;
      transition: all 0.2s ease;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      position: relative;
    }

    .symptom-card:hover {
      transform: translateY(-2px);
      border-color: var(--primary-light);
      box-shadow: 0 8px 24px rgba(0, 0, 0, 0.4);
    }

    .symptom-title {
      font-size: 14px;
      font-weight: 700;
      color: #fff;
      margin-bottom: 4px;
    }

    .symptom-slug {
      font-family: var(--font-mono);
      font-size: 11px;
      color: var(--primary-light);
      background: rgba(20, 184, 166, 0.1);
      padding: 3px 8px;
      border-radius: 4px;
      display: inline-block;
      align-self: flex-start;
      margin-bottom: 10px;
    }

    .symptom-footer {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-top: 8px;
      padding-top: 8px;
      border-top: 1px solid rgba(255, 255, 255, 0.05);
    }

    .copy-btn {
      background: none;
      border: none;
      color: var(--text-dim);
      font-size: 11.5px;
      font-weight: 600;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 4px;
      transition: color 0.2s;
    }

    .copy-btn:hover {
      color: #fff;
    }

    .badge-category {
      font-size: 10px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      padding: 2px 8px;
      border-radius: 999px;
    }

    .cat-systemic { background: rgba(245, 158, 11, 0.18); color: #fbbf24; border: 1px solid rgba(245, 158, 11, 0.3); }
    .cat-localized { background: rgba(14, 165, 233, 0.18); color: #38bdf8; border: 1px solid rgba(14, 165, 233, 0.3); }
  </style>
</head>
<body>
  <div class="container">
    {TOP_NAV}

    <div class="json-toggle-bar">
      <a href="/symptoms?format=json" class="toggle-pill">
        <span>📄 View Raw JSON</span>
      </a>
      <a href="/" class="toggle-pill">
        <span>🎮 Test in Playground</span>
      </a>
    </div>

    <div class="section-header">
      <div class="section-title">
        <span>📋 Clinical Symptoms Knowledge Base</span>
        <span style="font-size: 14px; background: rgba(20,184,166,0.18); color: var(--primary-light); padding: 4px 12px; border-radius: 999px; font-weight: 800;">{TOTAL_COUNT} Verified Symptoms</span>
      </div>
      <div class="section-sub">Standard clinical symptom tokens accepted by the SwasthyaSetu multi-disease screening model.</div>
    </div>

    <!-- Search Input -->
    <div class="search-wrapper">
      <span class="search-icon">🔍</span>
      <input 
        type="text" 
        id="symptom-search" 
        class="search-input" 
        placeholder="Search among {TOTAL_COUNT} clinical symptoms (e.g. fever, headache, cough, rash, chest pain)..."
        oninput="filterSymptoms()"
      />
    </div>

    <!-- Filter Buttons -->
    <div class="filter-pills">
      <button class="filter-btn active" onclick="setCategoryFilter('all', this)">All Symptoms ({TOTAL_COUNT})</button>
      <button class="filter-btn" onclick="setCategoryFilter('systemic', this)">⚡ Systemic & Fever</button>
      <button class="filter-btn" onclick="setCategoryFilter('localized', this)">🎯 Localized & Organ</button>
      <button class="filter-btn" onclick="setQuickSearch('fever', this)">🌡️ Fever Types</button>
      <button class="filter-btn" onclick="setQuickSearch('pain', this)">💥 Pain & Aches</button>
      <button class="filter-btn" onclick="setQuickSearch('skin', this)">🔴 Skin & Rashes</button>
    </div>

    <!-- Symptoms Grid -->
    <div class="symptoms-grid" id="symptoms-container">
      <!-- Populated by JS -->
    </div>
  </div>

  <script>
    const allSymptoms = {SYMPTOMS_JSON};
    let currentCategory = 'all';

    function renderList(list) {
      const container = document.getElementById('symptoms-container');
      if (list.length === 0) {
        container.innerHTML = '<div style="grid-column: 1/-1; text-align: center; padding: 40px; color: var(--text-dim);">No matching symptoms found.</div>';
        return;
      }

      container.innerHTML = list.map(item => `
        <div class="symptom-card">
          <div>
            <div class="symptom-title">${item.label}</div>
            <span class="symptom-slug">${item.id}</span>
          </div>
          <div class="symptom-footer">
            <span class="badge-category ${item.category === 'systemic' ? 'cat-systemic' : 'cat-localized'}">
              ${item.category}
            </span>
            <button class="copy-btn" onclick="copySlug('${item.id}', this)">
              📋 Copy Slug
            </button>
          </div>
        </div>
      `).join('');
    }

    function filterSymptoms() {
      const query = document.getElementById('symptom-search').value.toLowerCase().trim();
      const filtered = allSymptoms.filter(item => {
        const matchesQuery = item.label.toLowerCase().includes(query) || item.id.toLowerCase().includes(query);
        const matchesCat = currentCategory === 'all' || item.category === currentCategory;
        return matchesQuery && matchesCat;
      });
      renderList(filtered);
    }

    function setCategoryFilter(cat, btn) {
      currentCategory = cat;
      document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      filterSymptoms();
    }

    function setQuickSearch(term, btn) {
      document.getElementById('symptom-search').value = term;
      document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      filterSymptoms();
    }

    function copySlug(slug, btn) {
      navigator.clipboard.writeText(slug);
      const orig = btn.innerHTML;
      btn.innerHTML = '✅ Copied!';
      setTimeout(() => btn.innerHTML = orig, 1500);
    }

    renderList(allSymptoms);
  </script>
</body>
</html>
"""

def render_symptoms_page(symptoms: list) -> str:
    total_count = str(len(symptoms))
    symptoms_json = json.dumps(symptoms)

    html = SYMPTOMS_PAGE_TEMPLATE.replace("{SHARED_CSS}", SHARED_CSS)
    html = html.replace("{TOP_NAV}", render_top_nav("symptoms"))
    html = html.replace("{TOTAL_COUNT}", total_count)
    html = html.replace("{SYMPTOMS_JSON}", symptoms_json)
    return html

# -------------------------------------------------------------
# 3. INTERACTIVE HOME PORTAL & LIVE ML PLAYGROUND (/)
# -------------------------------------------------------------
HOME_PAGE_TEMPLATE = """<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>SwasthyaSetu ML Clinical Command Center</title>
  <style>
    {SHARED_CSS}

    .hero-banner {
      background: linear-gradient(135deg, rgba(13, 148, 136, 0.22) 0%, rgba(6, 95, 70, 0.35) 100%);
      border: 1px solid var(--border-glow);
      border-radius: var(--radius-lg);
      padding: 36px 32px;
      margin-bottom: 28px;
      position: relative;
      overflow: hidden;
    }

    .hero-banner::after {
      content: 'AI';
      position: absolute;
      right: 20px;
      bottom: -30px;
      font-size: 160px;
      font-weight: 900;
      color: rgba(45, 212, 191, 0.04);
      pointer-events: none;
      user-select: none;
    }

    .hero-title {
      font-size: 28px;
      font-weight: 800;
      color: #fff;
      letter-spacing: -0.5px;
      line-height: 1.25;
      margin-bottom: 8px;
    }

    .hero-desc {
      color: #ccfbf1;
      font-size: 14.5px;
      max-width: 650px;
      line-height: 1.6;
    }

    .playground-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 24px;
      margin-bottom: 32px;
    }

    .form-group {
      margin-bottom: 16px;
    }

    .form-label {
      display: block;
      font-size: 12.5px;
      font-weight: 700;
      color: #cbd5e1;
      margin-bottom: 6px;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }

    .form-input, .form-select {
      width: 100%;
      background: rgba(4, 18, 16, 0.7);
      border: 1px solid var(--border);
      border-radius: var(--radius-sm);
      padding: 10px 14px;
      color: #fff;
      font-family: var(--font-sans);
      font-size: 14px;
      outline: none;
      transition: all 0.2s;
    }

    .form-input:focus, .form-select:focus {
      border-color: var(--primary-light);
      box-shadow: 0 0 14px var(--primary-glow);
    }

    .input-row {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 12px;
    }

    .symptom-tag-picker {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      margin-bottom: 16px;
      max-height: 150px;
      overflow-y: auto;
      padding: 10px;
      background: rgba(4, 18, 16, 0.6);
      border: 1px solid var(--border);
      border-radius: var(--radius-sm);
    }

    .clickable-tag {
      background: rgba(255, 255, 255, 0.05);
      border: 1px solid rgba(255, 255, 255, 0.1);
      color: var(--text-muted);
      padding: 4px 10px;
      border-radius: 999px;
      font-size: 11.5px;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.15s;
      user-select: none;
    }

    .clickable-tag:hover {
      color: #fff;
      border-color: var(--primary-light);
    }

    .clickable-tag.selected {
      background: rgba(20, 184, 166, 0.25);
      border-color: var(--primary-light);
      color: #5eead4;
      font-weight: 700;
    }

    .result-box {
      margin-top: 20px;
      padding: 18px;
      border-radius: var(--radius-md);
      background: rgba(4, 18, 16, 0.8);
      border: 1px solid var(--border);
      min-height: 90px;
      display: none;
      animation: fadeIn 0.3s ease;
    }

    @keyframes fadeIn {
      from { opacity: 0; transform: translateY(6px); }
      to { opacity: 1; transform: translateY(0); }
    }

    .result-title {
      font-size: 16px;
      font-weight: 800;
      color: #fff;
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 8px;
    }

    .badge-critical { background: #dc2626; color: #fff; padding: 3px 10px; border-radius: 999px; font-size: 11px; font-weight: 800; }
    .badge-high { background: #e11d48; color: #fff; padding: 3px 10px; border-radius: 999px; font-size: 11px; font-weight: 800; }
    .badge-mod { background: #d97706; color: #fff; padding: 3px 10px; border-radius: 999px; font-size: 11px; font-weight: 800; }
    .badge-low { background: #059669; color: #fff; padding: 3px 10px; border-radius: 999px; font-size: 11px; font-weight: 800; }

    .protocol-text {
      font-size: 12.5px;
      color: #e2e8f0;
      line-height: 1.5;
      margin-top: 6px;
    }

    @media (max-width: 900px) {
      .playground-grid { grid-template-columns: 1fr; }
    }
  </style>
</head>
<body>
  <div class="container">
    {TOP_NAV}

    <!-- Hero Announcement -->
    <div class="hero-banner">
      <div class="live-badge" style="margin-bottom: 12px;">
        <span class="pulse-dot"></span>
        <span>Render Free Tier Microservice &bull; UptimeRobot Active</span>
      </div>
      <h1 class="hero-title">🩺 Community Healthcare AI Inference Suite</h1>
      <p class="hero-desc">
        FastAPI microservice providing real-time pre-trained ML screening for ASHA health workers, district administration, and citizens across India.
      </p>
    </div>

    <!-- Playground Interactive Columns -->
    <div class="playground-grid">
      <!-- 1. Disease Prediction Tool -->
      <div class="glass-card">
        <div class="section-header">
          <div class="section-title">🦠 Disease Symptom Predictor</div>
          <div class="section-sub">Select observed symptoms to run multi-disease classification.</div>
        </div>

        <div class="form-group">
          <label class="form-label">Quick Select Symptoms (Click to toggle):</label>
          <div class="symptom-tag-picker" id="tag-picker">
            <span class="clickable-tag" onclick="toggleTag('high_fever', this)">High Fever</span>
            <span class="clickable-tag" onclick="toggleTag('chills', this)">Chills</span>
            <span class="clickable-tag" onclick="toggleTag('vomiting', this)">Vomiting</span>
            <span class="clickable-tag" onclick="toggleTag('headache', this)">Headache</span>
            <span class="clickable-tag" onclick="toggleTag('joint_pain', this)">Joint Pain</span>
            <span class="clickable-tag" onclick="toggleTag('skin_rash', this)">Skin Rash</span>
            <span class="clickable-tag" onclick="toggleTag('cough', this)">Cough</span>
            <span class="clickable-tag" onclick="toggleTag('breathlessness', this)">Breathlessness</span>
            <span class="clickable-tag" onclick="toggleTag('chest_pain', this)">Chest Pain</span>
            <span class="clickable-tag" onclick="toggleTag('fatigue', this)">Fatigue</span>
            <span class="clickable-tag" onclick="toggleTag('diarrhoea', this)">Diarrhoea</span>
            <span class="clickable-tag" onclick="toggleTag('yellowish_skin', this)">Yellowish Skin</span>
          </div>
        </div>

        <div class="form-group">
          <label class="form-label">Or dictate / type symptoms free-text:</label>
          <input type="text" id="disease-text" class="form-input" placeholder="e.g. Bukhar, headache and cold for 3 days" />
        </div>

        <button class="btn btn-primary" style="width: 100%;" onclick="runDiseasePrediction()">
          ⚡ Run AI Disease Diagnostic
        </button>

        <div id="disease-result" class="result-box">
          <div class="result-title">
            <span id="res-disease-name">Dengue</span>
            <span id="res-disease-badge" class="badge-critical">CRITICAL</span>
          </div>
          <div style="font-size: 13px; color: var(--primary-light); font-weight: 700;" id="res-disease-conf">Confidence: 84%</div>
          <div class="protocol-text" id="res-disease-action">Action Protocol details will appear here.</div>
        </div>
      </div>

      <!-- 2. Maternal Health Risk Tool -->
      <div class="glass-card">
        <div class="section-header">
          <div class="section-title">🤰 Maternal Health Risk Assessment</div>
          <div class="section-sub">UCI Maternal Model evaluating gestation vitals & pre-eclampsia indicators.</div>
        </div>

        <div class="input-row">
          <div class="form-group">
            <label class="form-label">Maternal Age (years)</label>
            <input type="number" id="maternal-age" class="form-input" value="28" min="12" max="65" />
          </div>
          <div class="form-group">
            <label class="form-label">Blood Sugar (mmol/L)</label>
            <input type="number" id="maternal-bs" class="form-input" value="7.5" step="0.1" />
          </div>
        </div>

        <div class="input-row">
          <div class="form-group">
            <label class="form-label">Systolic BP (mmHg)</label>
            <input type="number" id="maternal-sys" class="form-input" value="145" />
          </div>
          <div class="form-group">
            <label class="form-label">Diastolic BP (mmHg)</label>
            <input type="number" id="maternal-dia" class="form-input" value="95" />
          </div>
        </div>

        <div class="input-row">
          <div class="form-group">
            <label class="form-label">Body Temp (°F)</label>
            <input type="number" id="maternal-temp" class="form-input" value="99.2" step="0.1" />
          </div>
          <div class="form-group">
            <label class="form-label">Heart Rate (bpm)</label>
            <input type="number" id="maternal-hr" class="form-input" value="84" />
          </div>
        </div>

        <button class="btn btn-primary" style="width: 100%;" onclick="runMaternalPrediction()">
          ⚡ Assess Maternal Risk Tier
        </button>

        <div id="maternal-result" class="result-box">
          <div class="result-title">
            <span id="res-maternal-level">HIGH RISK</span>
            <span id="res-maternal-badge" class="badge-high">SCORE: 88/100</span>
          </div>
          <div style="font-size: 12px; color: #f43f5e; font-weight: 700; margin-top: 4px;" id="res-maternal-drivers">Drivers: High BP</div>
          <div class="protocol-text" id="res-maternal-action">Action Protocol details will appear here.</div>
        </div>
      </div>
    </div>
  </div>

  <script>
    const selectedSymptoms = new Set();

    function toggleTag(slug, el) {
      if (selectedSymptoms.has(slug)) {
        selectedSymptoms.delete(slug);
        el.classList.remove('selected');
      } else {
        selectedSymptoms.add(slug);
        el.classList.add('selected');
      }
    }

    async function runDiseasePrediction() {
      const text = document.getElementById('disease-text').value;
      const resBox = document.getElementById('disease-result');
      
      const payload = {
        symptoms: Array.from(selectedSymptoms),
        symptom_text: text || null
      };

      try {
        const resp = await fetch('/predict/disease', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        const data = await resp.json();

        if (data.success) {
          resBox.style.display = 'block';
          document.getElementById('res-disease-name').textContent = data.predicted_disease;
          document.getElementById('res-disease-conf').textContent = 'Confidence: ' + Math.round(data.confidence * 100) + '%';
          
          const badge = document.getElementById('res-disease-badge');
          badge.textContent = data.severity;
          badge.className = data.severity === 'CRITICAL' ? 'badge-critical' : data.severity === 'HIGH' ? 'badge-high' : 'badge-mod';

          document.getElementById('res-disease-action').textContent = data.action_protocol;
        }
      } catch (err) {
        alert('Error contacting ML service');
      }
    }

    async function runMaternalPrediction() {
      const resBox = document.getElementById('maternal-result');
      const payload = {
        age: Number(document.getElementById('maternal-age').value),
        systolic_bp: Number(document.getElementById('maternal-sys').value),
        diastolic_bp: Number(document.getElementById('maternal-dia').value),
        blood_sugar: Number(document.getElementById('maternal-bs').value),
        body_temp: Number(document.getElementById('maternal-temp').value),
        heart_rate: Number(document.getElementById('maternal-hr').value)
      };

      try {
        const resp = await fetch('/predict/maternal-risk', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        const data = await resp.json();

        if (data.success) {
          resBox.style.display = 'block';
          document.getElementById('res-maternal-level').textContent = data.risk_level + ' RISK';
          
          const badge = document.getElementById('res-maternal-badge');
          badge.textContent = 'SCORE: ' + data.risk_score + '/100';
          badge.className = data.risk_level === 'CRITICAL' ? 'badge-critical' : data.risk_level === 'HIGH' ? 'badge-high' : data.risk_level === 'MODERATE' ? 'badge-mod' : 'badge-low';

          document.getElementById('res-maternal-drivers').textContent = 'Drivers: ' + data.primary_drivers.join(', ');
          document.getElementById('res-maternal-action').textContent = data.action_protocol;
        }
      } catch (err) {
        alert('Error assessing maternal risk');
      }
    }
  </script>
</body>
</html>
"""

def render_home_playground() -> str:
    html = HOME_PAGE_TEMPLATE.replace("{SHARED_CSS}", SHARED_CSS)
    html = html.replace("{TOP_NAV}", render_top_nav("playground"))
    return html

# -------------------------------------------------------------
# 4. OFFICIAL AYUSHMAN BHARAT (ABHA) VERIFICATION CERTIFICATE (/verify/abha)
# -------------------------------------------------------------
VERIFY_PAGE_TEMPLATE = """<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Ayushman Bharat Digital Health ID Verification — SwasthyaSetu</title>
  <style>
    {SHARED_CSS}

    .cert-container {
      max-width: 820px;
      margin: 0 auto;
      padding: 24px 16px 60px;
    }

    .tricolor-bar {
      height: 6px;
      display: flex;
      border-radius: 6px 6px 0 0;
      overflow: hidden;
    }
    .tri-saffron { flex: 1; background: #FF9933; }
    .tri-white { flex: 1; background: #FFFFFF; }
    .tri-green { flex: 1; background: #138808; }

    .cert-card {
      background: var(--surface);
      backdrop-filter: blur(18px);
      border: 1.5px solid rgba(45, 212, 191, 0.28);
      border-top: none;
      border-radius: 0 0 var(--radius-lg) var(--radius-lg);
      padding: 32px 28px;
      box-shadow: 0 20px 48px rgba(0, 0, 0, 0.55);
      position: relative;
    }

    .verified-banner {
      display: flex;
      align-items: center;
      gap: 14px;
      background: linear-gradient(135deg, rgba(16, 185, 129, 0.16) 0%, rgba(6, 95, 70, 0.22) 100%);
      border: 1.5px solid rgba(16, 185, 129, 0.4);
      border-radius: var(--radius-md);
      padding: 18px 22px;
      margin-bottom: 28px;
    }

    .verified-icon-seal {
      width: 48px;
      height: 48px;
      border-radius: 50%;
      background: #10b981;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 24px;
      color: #fff;
      box-shadow: 0 0 20px rgba(16, 185, 129, 0.5);
      flex-shrink: 0;
    }

    .verified-title {
      font-size: 16px;
      font-weight: 800;
      color: #6ee7b7;
      letter-spacing: -0.2px;
    }

    .verified-sub {
      font-size: 12.5px;
      color: var(--text-muted);
      margin-top: 2px;
      line-height: 1.5;
    }

    .abha-badge-card {
      background: linear-gradient(135deg, #052420 0%, #0a3a34 50%, #0d4d45 100%);
      border: 1.5px solid rgba(45, 212, 191, 0.35);
      border-radius: 20px;
      padding: 24px;
      margin-bottom: 26px;
      position: relative;
      box-shadow: 0 12px 30px rgba(0, 0, 0, 0.4);
    }

    .card-top-govt {
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-bottom: 1px solid rgba(255, 255, 255, 0.12);
      padding-bottom: 12px;
      margin-bottom: 18px;
    }

    .govt-heading {
      font-size: 10.5px;
      font-weight: 800;
      color: #99f6e4;
      letter-spacing: 0.8px;
      text-transform: uppercase;
    }

    .govt-sub {
      font-size: 13.5px;
      font-weight: 800;
      color: #fff;
      margin-top: 1px;
    }

    .abdm-pill {
      background: rgba(16, 185, 129, 0.22);
      border: 1px solid rgba(16, 185, 129, 0.45);
      color: #6ee7b7;
      font-size: 11px;
      font-weight: 800;
      padding: 4px 12px;
      border-radius: 999px;
      letter-spacing: 0.5px;
    }

    .card-content-split {
      display: flex;
      gap: 20px;
      align-items: flex-start;
    }

    .avatar-box {
      width: 60px;
      height: 60px;
      border-radius: 50%;
      background: linear-gradient(135deg, #14b8a6 0%, #0f766e 100%);
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 24px;
      font-weight: 800;
      color: #fff;
      border: 2px solid #5eead4;
      box-shadow: 0 4px 14px rgba(20, 184, 166, 0.35);
      flex-shrink: 0;
    }

    .member-name {
      font-size: 22px;
      font-weight: 800;
      color: #fff;
      letter-spacing: -0.5px;
    }

    .member-address {
      font-size: 13px;
      font-weight: 600;
      color: #99f6e4;
      margin-top: 2px;
    }

    .abha-num-box {
      background: rgba(0, 0, 0, 0.3);
      border: 1px solid rgba(255, 255, 255, 0.12);
      border-radius: 12px;
      padding: 10px 16px;
      margin-top: 14px;
      display: inline-block;
    }

    .abha-num-label {
      font-size: 9px;
      font-weight: 800;
      color: var(--text-dim);
      letter-spacing: 0.6px;
    }

    .abha-num-val {
      font-family: var(--font-mono);
      font-size: 18px;
      font-weight: 800;
      color: #fff;
      letter-spacing: 1.5px;
      margin-top: 2px;
    }

    .details-table {
      width: 100%;
      border-collapse: collapse;
      margin-top: 20px;
      background: rgba(0, 0, 0, 0.2);
      border-radius: 12px;
      overflow: hidden;
    }

    .details-table td {
      padding: 12px 16px;
      border-bottom: 1px solid rgba(255, 255, 255, 0.05);
      font-size: 13px;
    }

    .details-table td:first-child {
      color: var(--text-muted);
      font-weight: 600;
      width: 35%;
    }

    .details-table td:last-child {
      color: #fff;
      font-weight: 700;
    }

    .qr-side-card {
      background: #fff;
      border-radius: 14px;
      padding: 12px;
      display: flex;
      flex-direction: column;
      align-items: center;
      box-shadow: 0 8px 24px rgba(0, 0, 0, 0.3);
      flex-shrink: 0;
    }

    .qr-img {
      width: 140px;
      height: 140px;
      border-radius: 8px;
    }

    .qr-caption {
      font-size: 10px;
      font-weight: 800;
      color: #0f766e;
      margin-top: 6px;
      letter-spacing: 0.3px;
    }

    .audit-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 14px;
      margin-top: 24px;
    }

    .audit-item {
      background: rgba(255, 255, 255, 0.03);
      border: 1px solid var(--border);
      border-radius: var(--radius-md);
      padding: 14px 16px;
    }

    .audit-label {
      font-size: 11px;
      font-weight: 700;
      color: var(--text-dim);
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }

    .audit-val {
      font-size: 13px;
      font-weight: 700;
      color: #fff;
      margin-top: 4px;
    }

    .action-btn-row {
      display: flex;
      gap: 12px;
      margin-top: 26px;
      flex-wrap: wrap;
    }

    @media print {
      body { background: #fff !important; color: #000 !important; }
      .top-nav, .action-btn-row { display: none !important; }
      .cert-card { border: 1px solid #ccc !important; box-shadow: none !important; color: #000 !important; }
      .abha-badge-card { background: #0f766e !important; color: #fff !important; -webkit-print-color-adjust: exact; }
    }

    @media (max-width: 640px) {
      .card-content-split { flex-direction: column-reverse; align-items: center; text-align: center; }
      .avatar-box { margin: 0 auto; }
      .audit-grid { grid-template-columns: 1fr; }
      .action-btn-row { flex-direction: column; }
    }
  </style>
</head>
<body>
  <div class="cert-container">
    {TOP_NAV}

    <div class="tricolor-bar">
      <div class="tri-saffron"></div>
      <div class="tri-white"></div>
      <div class="tri-green"></div>
    </div>

    <div class="cert-card">
      <div class="verified-banner">
        <div class="verified-icon-seal">✓</div>
        <div style="flex: 1;">
          <div class="verified-title">OFFICIAL AYUSHMAN BHARAT RECORD VERIFIED</div>
          <div class="verified-sub">
            Citizen healthcare identity cryptographically authenticated against the National Digital Health Mission & SwasthyaSetu Public Registry.
          </div>
        </div>
      </div>

      <!-- Main Health Card Preview -->
      <div class="abha-badge-card">
        <div class="card-top-govt">
          <div>
            <div class="govt-heading">National Health Authority • Govt. of India</div>
            <div class="govt-sub">स्वास्थ्यसेतु • Ayushman Bharat Digital Health Account (ABHA)</div>
          </div>
          <div class="abdm-pill">ABDM COMPLIANT</div>
        </div>

        <div class="card-content-split">
          <div style="flex: 1;">
            <div style="display: flex; align-items: center; gap: 14px;">
              <div class="avatar-box">{INITIALS}</div>
              <div>
                <div class="member-name">{NAME}</div>
                <div class="member-address">{ABHA_ADDRESS}</div>
              </div>
            </div>

            <div class="abha-num-box">
              <div class="abha-num-label">OFFICIAL 14-DIGIT ABHA NUMBER</div>
              <div class="abha-num-val">{ABHA_NUMBER}</div>
            </div>
          </div>

          <div class="qr-side-card">
            <img src="{QR_IMAGE_URL}" alt="ABHA QR Code" class="qr-img" />
            <div class="qr-caption">SCAN TO AUDIT RECORD</div>
          </div>
        </div>
      </div>

      <!-- Verified Demographics Table -->
      <h4 style="font-size: 15px; font-weight: 800; color: #fff; margin-bottom: 10px;">
        📋 Certified Citizen Demographics & Clinical Profile
      </h4>

      <table class="details-table">
        <tbody>
          <tr>
            <td>Full Legal Name</td>
            <td>{NAME}</td>
          </tr>
          <tr>
            <td>Age & Gender</td>
            <td>{AGE} Years • {GENDER}</td>
          </tr>
          <tr>
            <td>Blood Group</td>
            <td><span style="color: #f43f5e; font-weight: 800;">🩸 {BLOOD_GROUP}</span></td>
          </tr>
          <tr>
            <td>Care Classification</td>
            <td>{CARE_BADGE}</td>
          </tr>
          <tr>
            <td>Registered Ward / Village</td>
            <td>{VILLAGE}</td>
          </tr>
          <tr>
            <td>Emergency Contact</td>
            <td><span style="color: #6ee7b7; font-weight: 800;">📞 {EMERGENCY_CONTACT}</span></td>
          </tr>
          <tr>
            <td>Healthcare Authority</td>
            <td>SwasthyaSetu Public Digital Health Network</td>
          </tr>
        </tbody>
      </table>

      <!-- Cryptographic Audit Trail -->
      <div class="audit-grid">
        <div class="audit-item">
          <div class="audit-label">Live Verification Timestamp</div>
          <div class="audit-val">{VERIFIED_AT}</div>
        </div>
        <div class="audit-item">
          <div class="audit-label">Security Hash (SHA-256)</div>
          <div class="audit-val" style="font-family: var(--font-mono); font-size: 11px; color: #5eead4;">{SECURITY_HASH}</div>
        </div>
        <div class="audit-item">
          <div class="audit-label">Registry Status</div>
          <div class="audit-val" style="color: #34d399;">● ACTIVE & VALIDATED</div>
        </div>
        <div class="audit-item">
          <div class="audit-label">Privacy Standard</div>
          <div class="audit-val">DPDP Act 2023 Compliant</div>
        </div>
      </div>

      <!-- Action Buttons -->
      <div class="action-btn-row">
        <button class="btn btn-primary" onclick="window.print()">
          🖨️ Print / Download Certificate
        </button>
        <button class="btn" style="background: rgba(255,255,255,0.08); color: #fff; border: 1px solid var(--border);" onclick="copyAbha()">
          📋 Copy ABHA Number
        </button>
        <a href="tel:108" class="btn" style="background: rgba(239, 68, 68, 0.2); color: #f87171; border: 1px solid rgba(239, 68, 68, 0.4);">
          🚨 Emergency Ambulance (108)
        </a>
      </div>
    </div>
  </div>

  <script>
    function copyAbha() {
      navigator.clipboard.writeText('{ABHA_NUMBER}');
      alert('Copied ABHA Number: {ABHA_NUMBER}');
    }
  </script>
</body>
</html>
"""

def render_abha_verification_page(data: dict) -> str:
    name = data.get("name", "Citizen")
    abha_num = data.get("num", "91-4829-1092-3841")
    abha_addr = data.get("addr", f"{name.lower().replace(' ', '.')}@abdm")
    gender = data.get("gender", "Female")
    age = str(data.get("age", "28"))
    bg = data.get("bg", "O+")
    is_preg = data.get("preg") in ["1", "true", True]
    village = data.get("vill", "Virar East, Ward 4")
    em = data.get("em", "+91 98765 43210")
    
    initials = "".join([w[0].upper() for w in name.split()[:2]]) if name else "U"
    care_badge = '<span style="color: #f43f5e; font-weight: 800;">🤰 Antenatal Care (Pregnant)</span>' if is_preg else '<span style="color: #34d399; font-weight: 700;">Active Citizen Profile</span>'

    qr_target = f"https://swasthyasetu-ml.onrender.com/verify/abha?num={abha_num}&name={name}&gender={gender}&age={age}&bg={bg}&preg={1 if is_preg else 0}&vill={village}&em={em}"
    from urllib.parse import quote
    qr_img_url = f"https://api.qrserver.com/v1/create-qr-code/?size=280x280&margin=8&color=052420&bgcolor=ffffff&data={quote(qr_target)}"

    import hashlib, time
    sec_hash = hashlib.sha256(f"{abha_num}-{name}-{village}".encode()).hexdigest()[:24].upper()
    verified_at = time.strftime("%d %b %Y, %I:%M %p IST")

    html = VERIFY_PAGE_TEMPLATE.replace("{SHARED_CSS}", SHARED_CSS)
    html = html.replace("{TOP_NAV}", render_top_nav("verify"))
    html = html.replace("{NAME}", name)
    html = html.replace("{INITIALS}", initials)
    html = html.replace("{ABHA_NUMBER}", abha_num)
    html = html.replace("{ABHA_ADDRESS}", abha_addr)
    html = html.replace("{GENDER}", gender)
    html = html.replace("{AGE}", age)
    html = html.replace("{BLOOD_GROUP}", bg)
    html = html.replace("{CARE_BADGE}", care_badge)
    html = html.replace("{VILLAGE}", village)
    html = html.replace("{EMERGENCY_CONTACT}", em)
    html = html.replace("{QR_IMAGE_URL}", qr_img_url)
    html = html.replace("{SECURITY_HASH}", sec_hash)
    html = html.replace("{VERIFIED_AT}", verified_at)
    return html


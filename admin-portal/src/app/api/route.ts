import { NextResponse } from 'next/server';

export async function GET(request: Request) {
  const acceptHeader = request.headers.get('accept') || '';
  const url = new URL(request.url);

  // Return raw JSON when requested via ?format=json or pure application/json Accept header
  const wantsJson = url.searchParams.get('format') === 'json' ||
    (acceptHeader === 'application/json' && !acceptHeader.includes('html'));

  const apiData = {
    status: 'online',
    service: 'SwasthyaSetu Central Healthcare API Engine',
    database: 'Neon PostgreSQL (Active)',
    timestamp: new Date().toISOString(),
    endpoints: {
      auth: '/api/mobile/login',
      registration: '/api/mobile/register',
      cases: '/api/mobile/cases',
      visits: '/api/mobile/visits',
      earnings: '/api/mobile/earnings',
      worker_status: '/api/admin/workers/[id]/status',
    },
  };

  if (wantsJson) {
    return NextResponse.json(apiData, {
      headers: {
        'Cache-Control': 'no-store',
      },
    });
  }

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>SwasthyaSetu Central API</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@500;600;700;800&family=JetBrains+Mono:wght@500;600;700&display=swap" rel="stylesheet">
  <style>
    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
    }

    body {
      font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif;
      background: #030a0c;
      color: #FFFFFF;
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 20px;
      overflow-x: hidden;
      position: relative;
    }

    /* Ambient background glow */
    .bg-glow {
      position: fixed;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      width: 500px;
      height: 500px;
      background: radial-gradient(circle, rgba(13, 148, 136, 0.25) 0%, rgba(6, 182, 212, 0.12) 40%, transparent 70%);
      filter: blur(80px);
      pointer-events: none;
      z-index: 0;
    }

    /* Compact Gradient Card */
    .api-card {
      position: relative;
      z-index: 1;
      width: 100%;
      max-width: 470px;
      background: linear-gradient(145deg, #072e2a 0%, #0d4a43 40%, #0f5c53 75%, #083c48 100%);
      border: 1px solid rgba(45, 212, 191, 0.35);
      border-radius: 24px;
      padding: 26px;
      box-shadow: 0 24px 60px rgba(0, 0, 0, 0.7), 
                  0 0 45px rgba(20, 184, 166, 0.2),
                  inset 0 1px 0 rgba(255, 255, 255, 0.15);
      animation: floatIn 0.35s ease-out;
    }

    @keyframes floatIn {
      from {
        opacity: 0;
        transform: translateY(12px) scale(0.98);
      }
      to {
        opacity: 1;
        transform: translateY(0) scale(1);
      }
    }

    /* Top Row */
    .card-top {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 16px;
    }

    .brand-wrap {
      display: flex;
      align-items: center;
      gap: 10px;
    }

    .logo-badge {
      width: 36px;
      height: 36px;
      border-radius: 10px;
      background: linear-gradient(135deg, #2DD4BF, #0D9488);
      display: flex;
      align-items: center;
      justify-content: center;
      box-shadow: 0 4px 14px rgba(45, 212, 191, 0.4);
    }

    .logo-badge svg {
      width: 20px;
      height: 20px;
      stroke: #FFFFFF;
      fill: none;
      stroke-width: 2.2;
      stroke-linecap: round;
      stroke-linejoin: round;
    }

    .brand-title {
      font-size: 15px;
      font-weight: 800;
      letter-spacing: -0.2px;
      color: #FFFFFF;
    }

    .status-badge {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      background: rgba(16, 185, 129, 0.2);
      border: 1px solid rgba(16, 185, 129, 0.4);
      padding: 5px 12px;
      border-radius: 999px;
      font-size: 11.5px;
      font-weight: 800;
      color: #34D399;
      letter-spacing: 0.4px;
    }

    .status-dot {
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background: #10B981;
      box-shadow: 0 0 8px #10B981;
      animation: pulse 1.8s infinite;
    }

    @keyframes pulse {
      0%, 100% { opacity: 1; transform: scale(1); }
      50% { opacity: 0.4; transform: scale(0.85); }
    }

    /* Engine Titles */
    .engine-info {
      margin-bottom: 20px;
    }

    .engine-name {
      font-size: 21px;
      font-weight: 800;
      letter-spacing: -0.5px;
      line-height: 1.25;
      color: #FFFFFF;
      margin-bottom: 4px;
    }

    .engine-sub {
      font-size: 12.5px;
      color: #99F6E4;
      display: flex;
      align-items: center;
      gap: 6px;
      font-weight: 600;
    }

    .engine-sub span {
      opacity: 0.6;
    }

    /* Endpoints Box */
    .endpoints-label {
      font-size: 11px;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.8px;
      color: #5EEAD4;
      margin-bottom: 10px;
      display: flex;
      justify-content: space-between;
      align-items: center;
    }

    .endpoints-label a {
      color: #A7F3D0;
      text-decoration: none;
      font-size: 11px;
      font-weight: 700;
      text-transform: none;
      letter-spacing: 0;
      transition: opacity 0.2s;
    }

    .endpoints-label a:hover {
      text-decoration: underline;
    }

    .endpoints-list {
      display: flex;
      flex-direction: column;
      gap: 8px;
      margin-bottom: 0;
    }

    .endpoint-row {
      background: rgba(0, 0, 0, 0.25);
      border: 1px solid rgba(255, 255, 255, 0.08);
      border-radius: 12px;
      padding: 10px 14px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      cursor: pointer;
      transition: all 0.2s ease;
    }

    .endpoint-row:hover {
      background: rgba(0, 0, 0, 0.4);
      border-color: rgba(45, 212, 191, 0.4);
      transform: translateX(2px);
    }

    .endpoint-left {
      display: flex;
      align-items: center;
      gap: 10px;
      overflow: hidden;
    }

    .method {
      font-family: 'JetBrains Mono', monospace;
      font-size: 10.5px;
      font-weight: 800;
      padding: 3px 7px;
      border-radius: 6px;
      letter-spacing: 0.5px;
      flex-shrink: 0;
    }

    .method-post {
      background: rgba(16, 185, 129, 0.25);
      color: #34D399;
      border: 1px solid rgba(16, 185, 129, 0.4);
    }

    .method-get {
      background: rgba(56, 189, 248, 0.25);
      color: #38BDF8;
      border: 1px solid rgba(56, 189, 248, 0.4);
    }

    .path {
      font-family: 'JetBrains Mono', monospace;
      font-size: 13px;
      font-weight: 600;
      color: #F1F5F9;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .copy-hint {
      font-size: 11px;
      color: #5EEAD4;
      font-weight: 700;
      opacity: 0.7;
      flex-shrink: 0;
      transition: opacity 0.2s;
    }

    .endpoint-row:hover .copy-hint {
      opacity: 1;
    }

    /* Toast Notification */
    #toast {
      position: fixed;
      bottom: 24px;
      left: 50%;
      transform: translateX(-50%) translateY(50px);
      background: #0D9488;
      color: #FFFFFF;
      font-size: 12.5px;
      font-weight: 700;
      padding: 8px 18px;
      border-radius: 999px;
      box-shadow: 0 8px 24px rgba(0, 0, 0, 0.4);
      opacity: 0;
      transition: all 0.25s cubic-bezier(0.16, 1, 0.3, 1);
      z-index: 100;
      pointer-events: none;
    }

    #toast.show {
      opacity: 1;
      transform: translateX(-50%) translateY(0);
    }
  </style>
</head>
<body>
  <div class="bg-glow"></div>

  <!-- Compact Gradient Card -->
  <div class="api-card">
    <!-- Top Brand & Status -->
    <div class="card-top">
      <div class="brand-wrap">
        <div class="logo-badge">
          <svg viewBox="0 0 24 24"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>
        </div>
        <div class="brand-title">SwasthyaSetu API</div>
      </div>
      <div class="status-badge">
        <div class="status-dot"></div>
        <span>ONLINE</span>
      </div>
    </div>

    <!-- Engine Header -->
    <div class="engine-info">
      <h1 class="engine-name">Central Healthcare API</h1>
      <div class="engine-sub">
        Neon PostgreSQL (Active) <span>&bull;</span> v2.4 <span>&bull;</span> &lt; 20ms Latency
      </div>
    </div>

    <!-- Endpoints List -->
    <div class="endpoints-label">
      <span>Active Endpoints (Click to Copy)</span>
      <a href="/api?format=json" target="_blank">{ } Raw JSON</a>
    </div>

    <div class="endpoints-list">
      <!-- 1. Auth -->
      <div class="endpoint-row" onclick="copyPath('/api/mobile/login', this)">
        <div class="endpoint-left">
          <span class="method method-post">POST</span>
          <span class="path">/api/mobile/login</span>
        </div>
        <span class="copy-hint">Copy</span>
      </div>

      <!-- 2. Register -->
      <div class="endpoint-row" onclick="copyPath('/api/mobile/register', this)">
        <div class="endpoint-left">
          <span class="method method-post">POST</span>
          <span class="path">/api/mobile/register</span>
        </div>
        <span class="copy-hint">Copy</span>
      </div>

      <!-- 3. Cases -->
      <div class="endpoint-row" onclick="copyPath('/api/mobile/cases', this)">
        <div class="endpoint-left">
          <span class="method method-get">GET</span>
          <span class="path">/api/mobile/cases</span>
        </div>
        <span class="copy-hint">Copy</span>
      </div>

      <!-- 4. Visits -->
      <div class="endpoint-row" onclick="copyPath('/api/mobile/visits', this)">
        <div class="endpoint-left">
          <span class="method method-post">POST</span>
          <span class="path">/api/mobile/visits</span>
        </div>
        <span class="copy-hint">Copy</span>
      </div>

      <!-- 5. Earnings -->
      <div class="endpoint-row" onclick="copyPath('/api/mobile/earnings', this)">
        <div class="endpoint-left">
          <span class="method method-get">GET</span>
          <span class="path">/api/mobile/earnings</span>
        </div>
        <span class="copy-hint">Copy</span>
      </div>

      <!-- 6. Worker Status -->
      <div class="endpoint-row" onclick="copyPath('/api/admin/workers/[id]/status', this)">
        <div class="endpoint-left">
          <span class="method method-post">POST</span>
          <span class="path">/api/admin/workers/[id]/status</span>
        </div>
        <span class="copy-hint">Copy</span>
      </div>
    </div>
  </div>

  <div id="toast">Copied URL to clipboard!</div>

  <script>
    function copyPath(path, el) {
      const fullUrl = window.location.origin + path;
      navigator.clipboard.writeText(fullUrl).then(() => {
        const hint = el.querySelector('.copy-hint');
        if (hint) {
          const oldText = hint.innerText;
          hint.innerText = 'Copied!';
          hint.style.color = '#34D399';
          setTimeout(() => {
            hint.innerText = oldText;
            hint.style.color = '';
          }, 1500);
        }

        const toast = document.getElementById('toast');
        toast.innerText = 'Copied ' + path;
        toast.classList.add('show');
        setTimeout(() => {
          toast.classList.remove('show');
        }, 1800);
      });
    }
  </script>
</body>
</html>`;

  return new NextResponse(html, {
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}
